import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Corte from '../models/Corte';
import Abate from '../models/Abate';

/**
 * Controller responsável pelas operações CRUD da entidade Corte,
 * assegurando que os cortes manipulados pertençam a abates do produtor autenticado (multi-tenant)
 * e populando as referências necessárias.
 */
export class CorteController {
  /**
   * Cria um novo corte vinculado a um abate do produtor autenticado.
   * Rota: POST /cortes
   */
  static async criar(req: Request, res: Response): Promise<void> {
    try {
      const produtorId = req.user?.id;
      if (!produtorId) {
        res.status(401).json({ mensagem: 'Produtor não identificado no token de autenticação.' });
        return;
      }

      const { abateId, tipoCarne, pesoGramas, precoPorKg, precoTotal, situacao, validoAte } = req.body;

      if (!abateId) {
        res.status(400).json({ mensagem: 'O campo abateId é obrigatório.' });
        return;
      }

      if (!mongoose.Types.ObjectId.isValid(abateId)) {
        res.status(400).json({ mensagem: 'ID de abate inválido.' });
        return;
      }

      // Regra de segurança multi-tenant: o abate deve pertencer ao produtor autenticado
      const abateExiste = await Abate.findOne({ _id: abateId, produtorId });
      if (!abateExiste) {
        res.status(400).json({
          mensagem: 'Abate não encontrado ou não pertence ao produtor autenticado.',
        });
        return;
      }

      // Calcula precoTotal caso não tenha sido enviado diretamente
      const precoTotalFinal =
        precoTotal !== undefined
          ? precoTotal
          : pesoGramas && precoPorKg
          ? Number(((pesoGramas / 1000) * precoPorKg).toFixed(2))
          : undefined;

      const corte = await Corte.create({
        abateId,
        tipoCarne,
        pesoGramas,
        precoPorKg,
        precoTotal: precoTotalFinal,
        situacao: situacao || 'disponivel',
        validoAte,
      });

      // Popula os dados do abate referenciado
      await corte.populate('abateId');

      res.status(201).json({
        mensagem: 'Corte criado com sucesso.',
        corte,
      });
    } catch (error: any) {
      if (error.name === 'ValidationError') {
        res.status(400).json({ mensagem: error.message });
        return;
      }
      console.error('Erro ao criar corte:', error);
      res.status(500).json({ mensagem: 'Erro interno ao criar corte.' });
    }
  }

  /**
   * Lista todos os cortes pertencentes aos abates do produtor autenticado.
   * Rota: GET /cortes
   */
  static async listar(req: Request, res: Response): Promise<void> {
    try {
      const produtorId = req.user?.id;
      if (!produtorId) {
        res.status(401).json({ mensagem: 'Produtor não identificado no token de autenticação.' });
        return;
      }

      // Obtém os abates pertencentes ao produtor para filtrar os cortes
      const abatesDoProdutor = await Abate.find({ produtorId }).select('_id');
      const abatesIds = abatesDoProdutor.map((a) => a._id);

      const filtro: Record<string, any> = {
        abateId: { $in: abatesIds },
      };

      const { abateId, situacao } = req.query;

      if (abateId) {
        if (!mongoose.Types.ObjectId.isValid(String(abateId))) {
          res.status(400).json({ mensagem: 'ID de abate inválido no filtro.' });
          return;
        }

        const pertenceAoProdutor = abatesIds.some((id) => id.toString() === String(abateId));
        if (!pertenceAoProdutor) {
          res.status(400).json({ mensagem: 'O abate informado não pertence ao produtor autenticado.' });
          return;
        }
        filtro.abateId = abateId;
      }

      if (situacao) {
        filtro.situacao = String(situacao);
      }

      const cortes = await Corte.find(filtro).populate('abateId').sort({ criadoEm: -1 });

      res.status(200).json(cortes);
    } catch (error) {
      console.error('Erro ao listar cortes:', error);
      res.status(500).json({ mensagem: 'Erro interno ao listar cortes.' });
    }
  }

  /**
   * Busca um corte por ID, populando sua referência de abate e checando a posse do produtor.
   * Rota: GET /cortes/:id
   */
  static async buscarPorId(req: Request, res: Response): Promise<void> {
    try {
      const produtorId = req.user?.id;
      if (!produtorId) {
        res.status(401).json({ mensagem: 'Produtor não identificado no token de autenticação.' });
        return;
      }

      const id = String(req.params.id);
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ mensagem: 'ID de corte inválido.' });
        return;
      }

      const corte = await Corte.findById(id).populate('abateId');
      if (!corte) {
        res.status(404).json({ mensagem: 'Corte não encontrado.' });
        return;
      }

      // Validação multi-tenant: valida se o abate pertence ao produtor
      const abateId = (corte.abateId as any)?._id || corte.abateId;
      const abateDoProdutor = await Abate.findOne({ _id: abateId, produtorId });
      if (!abateDoProdutor) {
        res.status(404).json({ mensagem: 'Corte não encontrado.' });
        return;
      }

      res.status(200).json(corte);
    } catch (error) {
      console.error('Erro ao buscar corte por ID:', error);
      res.status(500).json({ mensagem: 'Erro interno ao buscar corte.' });
    }
  }

  /**
   * Atualiza um corte existente de um abate do produtor autenticado.
   * Rota: PUT /cortes/:id
   */
  static async atualizar(req: Request, res: Response): Promise<void> {
    try {
      const produtorId = req.user?.id;
      if (!produtorId) {
        res.status(401).json({ mensagem: 'Produtor não identificado no token de autenticação.' });
        return;
      }

      const id = String(req.params.id);
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ mensagem: 'ID de corte inválido.' });
        return;
      }

      const corte = await Corte.findById(id);
      if (!corte) {
        res.status(404).json({ mensagem: 'Corte não encontrado.' });
        return;
      }

      // Validação multi-tenant do corte existente
      const abateAtual = await Abate.findOne({ _id: corte.abateId, produtorId });
      if (!abateAtual) {
        res.status(404).json({ mensagem: 'Corte não encontrado.' });
        return;
      }

      const { abateId, tipoCarne, pesoGramas, precoPorKg, precoTotal, situacao, validoAte } = req.body;

      // Se um novo abateId foi enviado, assegura que também pertence ao mesmo produtor
      if (abateId && abateId.toString() !== corte.abateId.toString()) {
        if (!mongoose.Types.ObjectId.isValid(abateId)) {
          res.status(400).json({ mensagem: 'Novo ID de abate inválido.' });
          return;
        }
        const novoAbate = await Abate.findOne({ _id: abateId, produtorId });
        if (!novoAbate) {
          res.status(400).json({ mensagem: 'O novo abate informado não pertence ao produtor autenticado.' });
          return;
        }
        corte.abateId = abateId;
      }

      if (tipoCarne !== undefined) corte.tipoCarne = tipoCarne;
      if (pesoGramas !== undefined) corte.pesoGramas = pesoGramas;
      if (precoPorKg !== undefined) corte.precoPorKg = precoPorKg;
      if (situacao !== undefined) corte.situacao = situacao;
      if (validoAte !== undefined) corte.validoAte = validoAte;

      if (precoTotal !== undefined) {
        corte.precoTotal = precoTotal;
      } else if (pesoGramas !== undefined || precoPorKg !== undefined) {
        corte.precoTotal = Number(((corte.pesoGramas / 1000) * corte.precoPorKg).toFixed(2));
      }

      await corte.save();
      await corte.populate('abateId');

      res.status(200).json({
        mensagem: 'Corte atualizado com sucesso.',
        corte,
      });
    } catch (error: any) {
      if (error.name === 'ValidationError') {
        res.status(400).json({ mensagem: error.message });
        return;
      }
      if (error.name === 'VersionError') {
        res.status(409).json({
          mensagem: 'Conflito de concorrência: o corte foi modificado por outra operação. Tente novamente.',
        });
        return;
      }
      console.error('Erro ao atualizar corte:', error);
      res.status(500).json({ mensagem: 'Erro interno ao atualizar corte.' });
    }
  }

  /**
   * Deleta um corte pertencente a um abate do produtor autenticado.
   * Rota: DELETE /cortes/:id
   */
  static async deletar(req: Request, res: Response): Promise<void> {
    try {
      const produtorId = req.user?.id;
      if (!produtorId) {
        res.status(401).json({ mensagem: 'Produtor não identificado no token de autenticação.' });
        return;
      }

      const id = String(req.params.id);
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ mensagem: 'ID de corte inválido.' });
        return;
      }

      const corte = await Corte.findById(id);
      if (!corte) {
        res.status(404).json({ mensagem: 'Corte não encontrado.' });
        return;
      }

      const abate = await Abate.findOne({ _id: corte.abateId, produtorId });
      if (!abate) {
        res.status(404).json({ mensagem: 'Corte não encontrado.' });
        return;
      }

      await corte.deleteOne();

      res.status(200).json({ mensagem: 'Corte deletado com sucesso.' });
    } catch (error) {
      console.error('Erro ao deletar corte:', error);
      res.status(500).json({ mensagem: 'Erro interno ao deletar corte.' });
    }
  }
}

export default CorteController;
