import mongoose from 'mongoose';
import Corte from '../models/Corte';
import Pedido, { IPedido } from '../models/Pedido';

export class PedidoService {
  static async criarPedido(dados: {
    consumidorId: string;
    produtorId: string;
    cortesIds: string[];
    enderecoEntrega: string;
  }): Promise<IPedido> {
    const session = await mongoose.startSession();

    try {
      let pedido: IPedido | undefined;

      await session.withTransaction(async () => {
        const cortes = await Corte.find({
          _id: { $in: dados.cortesIds },
          situacao: 'disponivel',
        }).session(session);

        if (cortes.length !== dados.cortesIds.length) {
          throw new Error('Um ou mais cortes já foram vendidos ou não estão disponíveis.');
        }

        let precoTotal = 0;
        for (const corte of cortes) {
          precoTotal += corte.precoTotal;
          corte.situacao = 'reservado';
          await corte.save({ session });
        }

        const pedidoCriado = await Pedido.create(
          [
            {
              consumidorId: dados.consumidorId,
              produtorId: dados.produtorId,
              cortes: dados.cortesIds,
              precoTotal,
              enderecoEntrega: dados.enderecoEntrega,
              situacao: 'pendente',
            },
          ],
          { session }
        );

        pedido = pedidoCriado[0];
      });

      return pedido!;
    } finally {
      await session.endSession();
    }
  }
}

export default PedidoService;
