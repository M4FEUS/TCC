import { Document, Schema, Types, model } from 'mongoose';

export type SituacaoPedido = 'pendente' | 'confirmado' | 'entregue';

export interface IPedido extends Document {
  consumidorId: Types.ObjectId;
  produtorId: Types.ObjectId;
  cortes: Types.ObjectId[];
  precoTotal: number;
  situacao: SituacaoPedido;
  enderecoEntrega: string;
  criadoEm: Date;
  atualizadoEm: Date;
}

const PedidoSchema = new Schema<IPedido>(
  {
    consumidorId: {
      type: Schema.Types.ObjectId,
      ref: 'Consumidor',
      required: [true, 'O consumidorId é obrigatório'],
    },
    produtorId: {
      type: Schema.Types.ObjectId,
      ref: 'Produtor',
      required: [true, 'O produtorId é obrigatório'],
    },
    cortes: {
      type: [
        {
          type: Schema.Types.ObjectId,
          ref: 'Corte',
        },
      ],
      required: [true, 'A lista de cortes é obrigatória'],
      validate: {
        validator: (cortes: Types.ObjectId[]) => Array.isArray(cortes) && cortes.length > 0,
        message: 'O pedido deve conter pelo menos um corte',
      },
    },
    precoTotal: {
      type: Number,
      required: [true, 'O preço total é obrigatório'],
      min: [0, 'O preço total deve ser positivo'],
    },
    situacao: {
      type: String,
      enum: {
        values: ['pendente', 'confirmado', 'entregue'],
        message: '{VALUE} não é uma situação válida para o pedido',
      },
      default: 'pendente',
      required: true,
    },
    enderecoEntrega: {
      type: String,
      required: [true, 'O endereço de entrega é obrigatório'],
      trim: true,
    },
  },
  {
    timestamps: {
      createdAt: 'criadoEm',
      updatedAt: 'atualizadoEm',
    },
  }
);

export const Pedido = model<IPedido>('Pedido', PedidoSchema);

export default Pedido;
