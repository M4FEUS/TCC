import { Document, Schema, model } from 'mongoose';

export interface IConsumidor extends Document {
  nome: string;
  email: string;
  senhaCriptografada: string;
  telefone?: string;
  enderecoEntrega: string;
  criadoEm: Date;
  atualizadoEm: Date;
}

const ConsumidorSchema = new Schema<IConsumidor>(
  {
    nome: {
      type: String,
      required: [true, 'O nome é obrigatório'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'O email é obrigatório'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    senhaCriptografada: {
      type: String,
      required: [true, 'A senha é obrigatória'],
    },
    telefone: {
      type: String,
      trim: true,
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

export const Consumidor = model<IConsumidor>('Consumidor', ConsumidorSchema);

export default Consumidor;
