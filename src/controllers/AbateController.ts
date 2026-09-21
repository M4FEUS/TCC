import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Abate from '../models/Abate';

/**
 * Controller responsável pelas operações CRUD da entidade Abate,
 * garantindo o isolamento multi-tenant por produtor autenticado via JWT.
 */
export class AbateController {
  /**
   * Cria um novo registro de abate para o produtor autenticado.
   * Rota: POST /abates
   */
  static async criar(req: Request, res: Response): Promise<void> {
    try {
      const produtorId = req.user?.id;
      if (!produtorId) {
        res.status(401).json({ mensagem: 'Produtor não identificado no token de autenticação.' });
        return;
      }

      const { codigoLote, dataAbate, qtdAnimais, pesoTotalKg, observacoes } = req.body;

      const abate = await Abate.create({
        produtorId,
        codigoLote,
        dataAbate,
        qtdAnimais,
        pesoTotalKg,
        observacoes,
      });

      res.status(201).json({
        mensagem: 'Abate criado com sucesso.',
        abate,
      });
    } catch (error: any) {
      if (error.name === 'ValidationError') {
        res.status(400).json({ mensagem: error.message });
        return;
      }
      console.error('Erro ao criar abate:', error);
      res.status(500).json({ mensagem: 'Erro interno ao criar abate.' });
    }
  }

  /**
   * Lista todos os abates pertencentes ao produtor autenticado.
   * Rota: GET /abates
   */
  static async listar(req: Request, res: Response): Promise<void> {
    try {
      const produtorId = req.user?.id;
      if (!produtorId) {
        res.status(401).json({ mensagem: 'Produtor não identificado no token de autenticação.' });
        return;
      }

      const abates = await Abate.find({ produtorId }).sort({ criadoEm: -1 });

      res.status(200).json(abates);
    } catch (error) {
      console.error('Erro ao listar abates:', error);
      res.status(500).json({ mensagem: 'Erro interno ao listar abates.' });
    }
  }

  /**
   * Busca um abate específico por ID, garantindo que pertença ao produtor autenticado.
   * Rota: GET /abates/:id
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
        res.status(400).json({ mensagem: 'ID de abate inválido.' });
        return;
      }

      const abate = await Abate.findOne({ _id: id, produtorId });
      if (!abate) {
        res.status(404).json({ mensagem: 'Abate não encontrado.' });
        return;
      }

      res.status(200).json(abate);
    } catch (error) {
      console.error('Erro ao buscar abate por ID:', error);
      res.status(500).json({ mensagem: 'Erro interno ao buscar abate.' });
    }
  }

  /**
   * Atualiza os dados de um abate existente do produtor autenticado.
   * Rota: PUT /abates/:id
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
        res.status(400).json({ mensagem: 'ID de abate inválido.' });
        return;
      }

      const { codigoLote, dataAbate, qtdAnimais, pesoTotalKg, observacoes } = req.body;

      const abate = await Abate.findOneAndUpdate(
        { _id: id, produtorId },
        { codigoLote, dataAbate, qtdAnimais, pesoTotalKg, observacoes },
        { new: true, runValidators: true }
      );

      if (!abate) {
        res.status(404).json({ mensagem: 'Abate não encontrado.' });
        return;
      }

      res.status(200).json({
        mensagem: 'Abate atualizado com sucesso.',
        abate,
      });
    } catch (error: any) {
      if (error.name === 'ValidationError') {
        res.status(400).json({ mensagem: error.message });
        return;
      }
      console.error('Erro ao atualizar abate:', error);
      res.status(500).json({ mensagem: 'Erro interno ao atualizar abate.' });
    }
  }

  /**
   * Deleta um abate pertencente ao produtor autenticado.
   * Rota: DELETE /abates/:id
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
        res.status(400).json({ mensagem: 'ID de abate inválido.' });
        return;
      }

      const abate = await Abate.findOneAndDelete({ _id: id, produtorId });
      if (!abate) {
        res.status(404).json({ mensagem: 'Abate não encontrado.' });
        return;
      }

      res.status(200).json({ mensagem: 'Abate deletado com sucesso.' });
    } catch (error) {
      console.error('Erro ao deletar abate:', error);
      res.status(500).json({ mensagem: 'Erro interno ao deletar abate.' });
    }
  }
}

export default AbateController;
