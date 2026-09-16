import { Document, Schema, Types, model } from 'mongoose';

export type SituacaoCorte = 'disponivel' | 'reservado' | 'vendido';

export interface ICorte extends Document {
  abateId: Types.ObjectId;
  tipoCarne: string;
  pesoGramas: number;
  precoPorKg: number;
  precoTotal: number;
  situacao: SituacaoCorte;
  validoAte?: Date;
  criadoEm: Date;
  atualizadoEm: Date;
}

const CorteSchema = new Schema<ICorte>(
  {
    abateId: {
      type: Schema.Types.ObjectId,
      ref: 'Abate',
      required: [true, 'O abateId é obrigatório'],
    },
    tipoCarne: {
      type: String,
      required: [true, 'O tipo de carne é obrigatório'],
      trim: true,
    },
    pesoGramas: {
      type: Number,
      required: [true, 'O peso em gramas é obrigatório'],
      min: [1, 'O peso deve ser maior que zero'],
    },
    precoPorKg: {
      type: Number,
      required: [true, 'O preço por kg é obrigatório'],
      min: [0, 'O preço por kg deve ser positivo'],
    },
    precoTotal: {
      type: Number,
      required: [true, 'O preço total é obrigatório'],
      min: [0, 'O preço total deve ser positivo'],
    },
    situacao: {
      type: String,
      enum: {
        values: ['disponivel', 'reservado', 'vendido'],
        message: '{VALUE} não é uma situação válida',
      },
      default: 'disponivel',
      required: true,
    },
    validoAte: {
      type: Date,
    },
  },
  {
    timestamps: {
      createdAt: 'criadoEm',
      updatedAt: 'atualizadoEm',
    },
    optimisticConcurrency: true,
  }
);

export const Corte = model<ICorte>('Corte', CorteSchema);

export default Corte;
