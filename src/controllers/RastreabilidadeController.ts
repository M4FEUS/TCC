import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Corte from '../models/Corte';

/**
 * Controller responsável pela consulta pública de rastreabilidade de cortes.
 */
export class RastreabilidadeController {
  /**
   * Busca a cadeia completa de rastreabilidade de um corte pelo seu ID.
   * Realiza deep populate no abate e no respectivo produtor (origem),
   * ocultando dados sensíveis como senhaCriptografada.
   * Rota pública: GET /rastreabilidade/:id
   */
  static async buscarHistorico(req: Request, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);

      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ mensagem: 'ID de corte inválido.' });
        return;
      }

      const corte = await Corte.findById(id).populate({
        path: 'abateId',
        populate: {
          path: 'produtorId',
          select: '-senhaCriptografada',
        },
      });

      if (!corte) {
        res.status(404).json({ mensagem: 'Corte não encontrado para rastreabilidade.' });
        return;
      }

      const abate = corte.abateId as any;
      const produtor = abate?.produtorId as any;

      res.status(200).json({
        mensagem: 'Dados de rastreabilidade recuperados com sucesso.',
        produtor: produtor
          ? {
              id: produtor._id,
              nome: produtor.nome,
              email: produtor.email,
              telefone: produtor.telefone,
              localizacao: produtor.localizacao,
            }
          : null,
        abate: abate
          ? {
              id: abate._id,
              codigoLote: abate.codigoLote,
              dataAbate: abate.dataAbate,
              qtdAnimais: abate.qtdAnimais,
              pesoTotalKg: abate.pesoTotalKg,
              observacoes: abate.observacoes,
            }
          : null,
        corte: {
          id: corte._id,
          tipoCarne: corte.tipoCarne,
          pesoGramas: corte.pesoGramas,
          precoPorKg: corte.precoPorKg,
          precoTotal: corte.precoTotal,
          situacao: corte.situacao,
          validoAte: corte.validoAte,
          criadoEm: corte.criadoEm,
        },
      });
    } catch (error) {
      console.error('Erro ao buscar histórico de rastreabilidade:', error);
      res.status(500).json({ mensagem: 'Erro interno ao consultar rastreabilidade.' });
    }
  }
}

export default RastreabilidadeController;
