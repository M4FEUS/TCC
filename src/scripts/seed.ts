import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { criptografarSenha } from '../utils/password';
import Produtor from '../models/Produtor';
import Abate from '../models/Abate';
import Corte from '../models/Corte';
import Consumidor from '../models/Consumidor';
import Pedido from '../models/Pedido';

dotenv.config();

const MONGO_URI =
  process.env.MONGO_URI || 'mongodb://localhost:27017/tcc?directConnection=true';

async function seed(): Promise<void> {
  console.log('🌱 Iniciando seed da base de dados...');

  try {
    await mongoose.connect(MONGO_URI);
    console.log(` Conectado ao MongoDB: ${MONGO_URI}`);

    // Limpeza opcional das coleções para garantir estado determinístico
    console.log('🧹 Limpando coleções antigas...');
    await Pedido.deleteMany({});
    await Corte.deleteMany({});
    await Abate.deleteMany({});
    await Consumidor.deleteMany({});
    await Produtor.deleteMany({});

    const senhaPadrao = '123456';
    const senhaHash = await criptografarSenha(senhaPadrao);

    // 1. Cadastrar Produtor
    console.log('👤 Criando Produtor...');
    const produtor = await Produtor.create({
      nome: 'Fazenda Esperança UTFPR',
      email: 'produtor@fazenda.com',
      senhaCriptografada: senhaHash,
      telefone: '(45) 99888-7766',
      localizacao: 'Cascavel - PR',
    });

    // 2. Cadastrar Abate
    console.log('🥩 Criando Lote de Abate...');
    const abate = await Abate.create({
      produtorId: produtor._id,
      codigoLote: 'LOTE-UTFPR-2026-A',
      dataAbate: new Date('2026-10-15'),
      qtdAnimais: 8,
      pesoTotalKg: 2400,
      observacoes: 'Lote de novilhas Angus criadas a pasto com certificação e rastreabilidade sanitária.',
    });

    // 3. Cadastrar Cortes com peso real e preço dinâmico
    console.log('🏷️  Criando Cortes com peso real e controle de estoque...');
    const cortesDados = [
      {
        abateId: abate._id,
        tipoCarne: 'Picanha',
        pesoGramas: 1250,
        precoPorKg: 85,
        precoTotal: Math.round(((1250 * 85) / 1000) * 100) / 100,
        situacao: 'disponivel' as const,
      },
      {
        abateId: abate._id,
        tipoCarne: 'Costela Bovina',
        pesoGramas: 3200,
        precoPorKg: 42,
        precoTotal: Math.round(((3200 * 42) / 1000) * 100) / 100,
        situacao: 'disponivel' as const,
      },
      {
        abateId: abate._id,
        tipoCarne: 'Filé Mignon',
        pesoGramas: 1600,
        precoPorKg: 78,
        precoTotal: Math.round(((1600 * 78) / 1000) * 100) / 100,
        situacao: 'disponivel' as const,
      },
      {
        abateId: abate._id,
        tipoCarne: 'Contrafilé',
        pesoGramas: 1950,
        precoPorKg: 58,
        precoTotal: Math.round(((1950 * 58) / 1000) * 100) / 100,
        situacao: 'disponivel' as const,
      },
    ];

    const cortes = await Corte.insertMany(cortesDados);

    // 4. Cadastrar Consumidor
    console.log('🛒 Criando Consumidor...');
    const consumidor = await Consumidor.create({
      nome: 'Carlos Consumidor',
      email: 'consumidor@email.com',
      senhaCriptografada: senhaHash,
      telefone: '(45) 99111-2233',
      enderecoEntrega: 'Rua das Palmeiras, 450 - Centro, Cascavel - PR',
    });

    console.log('\n======================================================');
    console.log(' SEED CONCLUÍDO COM SUCESSO!');
    console.log('======================================================');
    console.log('🔑 Credenciais para teste no Swagger/Postman:');
    console.log(`   - Produtor:   ${produtor.email} | Senha: ${senhaPadrao}`);
    console.log(`   - Consumidor: ${consumidor.email} | Senha: ${senhaPadrao}`);
    console.log('📋 IDs gerados:');
    console.log(`   - Produtor ID: ${produtor._id}`);
    console.log(`   - Abate ID:    ${abate._id}`);
    console.log(`   - Consumidor:  ${consumidor._id}`);
    console.log('🥩 Cortes disponíveis:');
    cortes.forEach((c) => {
      console.log(
        `   - [${c._id}] ${c.tipoCarne}: ${c.pesoGramas}g (R$ ${c.precoTotal.toFixed(2)})`
      );
    });
    console.log(`\n🔍 Teste de Rastreabilidade Pública no Navegador:`);
    console.log(`   http://localhost:3000/api/v1/rastreabilidade/${cortes[0]._id}`);
    console.log('======================================================\n');
  } catch (erro) {
    console.error('❌ Erro ao executar seed:', erro);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Conexão com MongoDB encerrada.');
  }
}

seed();
