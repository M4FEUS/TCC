import mongoose from 'mongoose';
import Corte from '../models/Corte';
import Pedido, { IPedido } from '../models/Pedido';

export interface CriarPedidoDTO {
  consumidorId: string;
  produtorId: string;
  cortesIds: string[];
  enderecoEntrega: string;
}

export class PedidoService {
  /**
   * Cria um novo pedido garantindo atomicidade transacional e bloqueio otimista nos cortes.
   */
  static async criarPedido(dados: {
    consumidorId: string;
    produtorId: string;
    cortesIds: string[];
    enderecoEntrega: string;
  }): Promise<IPedido> {
    const session = await mongoose.startSession();

    try {
      let pedidoCriado: IPedido | null = null;

      await session.withTransaction(async () => {
        // Busca os cortes no banco filtrando por IDs e situação 'disponivel' dentro da sessão
        const cortes = await Corte.find(
          {
            _id: { $in: dados.cortesIds },
            situacao: 'disponivel',
          },
          null,
          { session }
        );

        // Se a quantidade de cortes retornada for menor que a solicitada, aborta a transação
        if (cortes.length < dados.cortesIds.length) {
          throw new Error('Um ou mais cortes já foram vendidos ou não existem');
        }

        // Bloqueio Otimista: itera sobre os cortes, altera a situação para 'reservado' e salva individualmente para checagem de versão (__v)
        let precoTotal = 0;
        for (const corte of cortes) {
          corte.situacao = 'reservado';
          await corte.save({ session });
          precoTotal += corte.precoTotal;
        }

        // Cria o registro na coleção Pedido com situacao 'pendente'
        const pedidos = await Pedido.create(
          [
            {
              consumidorId: dados.consumidorId,
              produtorId: dados.produtorId,
              cortes: dados.cortesIds,
              precoTotal,
              situacao: 'pendente',
              enderecoEntrega: dados.enderecoEntrega,
            },
          ],
          { session }
        );

        pedidoCriado = pedidos[0];
      });

      if (!pedidoCriado) {
        throw new Error('Não foi possível concluir a criação do pedido.');
      }

      return pedidoCriado;
    } finally {
      await session.endSession();
    }
  }
}

export default PedidoService;
