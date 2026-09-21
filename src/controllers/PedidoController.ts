import { Request, Response } from 'express';
import Pedido from '../models/Pedido';
import PedidoService from '../services/PedidoService';

/**
 * Controller responsável pelas operações relacionadas a Pedidos,
 * orquestrando a criação transacional e a consulta de pedidos do consumidor autenticado.
 */
export class PedidoController {
  /**
   * Cria um novo pedido invocando o PedidoService com controle de transação e bloqueio otimista.
   * Rota: POST /pedidos
   */
  static async criar(req: Request, res: Response): Promise<void> {
    try {
      const consumidorId = req.user?.id;
      if (!consumidorId) {
        res.status(401).json({ mensagem: 'Consumidor não identificado no token de autenticação.' });
        return;
      }

      const { produtorId, cortesIds, enderecoEntrega } = req.body;

      if (!produtorId || !cortesIds || !enderecoEntrega) {
        res.status(400).json({
          mensagem: 'Os campos produtorId, cortesIds e enderecoEntrega são obrigatórios.',
        });
        return;
      }

      if (!Array.isArray(cortesIds) || cortesIds.length === 0) {
        res.status(400).json({
          mensagem: 'O campo cortesIds deve ser um array contendo ao menos um corte.',
        });
        return;
      }

      const pedido = await PedidoService.criarPedido({
        consumidorId,
        produtorId,
        cortesIds,
        enderecoEntrega,
      });

      res.status(201).json({
        mensagem: 'Pedido criado com sucesso.',
        pedido,
      });
    } catch (error: any) {
      console.error('Erro ao criar pedido:', error);
      res.status(400).json({
        mensagem: error.message || 'Erro ao processar a criação do pedido.',
      });
    }
  }

  /**
   * Lista os pedidos realizados pelo consumidor autenticado, populando os cortes associados.
   * Rota: GET /pedidos/meus-pedidos
   */
  static async listarMeusPedidos(req: Request, res: Response): Promise<void> {
    try {
      const consumidorId = req.user?.id;
      if (!consumidorId) {
        res.status(401).json({ mensagem: 'Consumidor não identificado no token de autenticação.' });
        return;
      }

      const pedidos = await Pedido.find({ consumidorId })
        .populate('cortes')
        .sort({ criadoEm: -1 });

      res.status(200).json(pedidos);
    } catch (error) {
      console.error('Erro ao listar pedidos do consumidor:', error);
      res.status(500).json({
        mensagem: 'Erro interno ao listar pedidos.',
      });
    }
  }
}

export default PedidoController;
