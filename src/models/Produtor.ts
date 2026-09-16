import { Document, Schema, model } from 'mongoose';

export interface IProdutor extends Document {
  nome: string;
  email: string;
  senhaCriptografada: string;
  telefone?: string;
  localizacao?: string;
  criadoEm: Date;
  atualizadoEm: Date;
}

const ProdutorSchema = new Schema<IProdutor>(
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
    localizacao: {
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

export const Produtor = model<IProdutor>('Produtor', ProdutorSchema);

export default Produtor;
