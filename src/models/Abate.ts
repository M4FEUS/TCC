import { Document, Schema, Types, model } from 'mongoose';

export interface IAbate extends Document {
  produtorId: Types.ObjectId;
  codigoLote: string;
  dataAbate: Date;
  qtdAnimais: number;
  pesoTotalKg: number;
  observacoes?: string;
  criadoEm: Date;
  atualizadoEm: Date;
}

const AbateSchema = new Schema<IAbate>(
  {
    produtorId: {
      type: Schema.Types.ObjectId,
      ref: 'Produtor',
      required: [true, 'O produtorId é obrigatório'],
    },
    codigoLote: {
      type: String,
      required: [true, 'O código do lote é obrigatório'],
      trim: true,
    },
    dataAbate: {
      type: Date,
      required: [true, 'A data do abate é obrigatória'],
    },
    qtdAnimais: {
      type: Number,
      required: [true, 'A quantidade de animais é obrigatória'],
      min: [1, 'A quantidade de animais deve ser de no mínimo 1'],
    },
    pesoTotalKg: {
      type: Number,
      required: [true, 'O peso total em kg é obrigatório'],
      min: [0, 'O peso total deve ser positivo'],
    },
    observacoes: {
      type: String,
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

export const Abate = model<IAbate>('Abate', AbateSchema);

export default Abate;
