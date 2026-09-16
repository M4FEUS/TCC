import mongoose from 'mongoose';

export const connectDB = async (): Promise<void> => {
  try {
    const mongoURI = process.env.MONGO_URI;

    if (!mongoURI) {
      throw new Error('A variável de ambiente MONGO_URI não foi definida no arquivo .env');
    }

    await mongoose.connect(mongoURI);
    console.log('MongoDB Conectado');
  } catch (error) {
    console.error('Erro ao conectar ao MongoDB:', error);
    process.exit(1);
  }
};

export default connectDB;
