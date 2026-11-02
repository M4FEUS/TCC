/**
 * seed.js
 * ---------------------------------------------
 * Prepara o ambiente de teste da API: cria um produtor, um abate, N cortes
 * disponíveis e K consumidores, e grava os arquivos que os scripts do k6 usam.
 * Node.js 18+ (usa fetch nativo). Sem dependências.
 *
 * Uso:
 *   node seed.js <BASE_URL> <N_CORTES> <K_CONSUMIDORES>
 *
 * Exemplo (local):
 *   node seed.js http://localhost:3000 100 50
 *
 * Arquivos gerados na pasta atual:
 *   tokens.json              tokens JWT dos consumidores (usado pelos scripts k6)
 *   cortes-disponiveis.json  IDs dos cortes disponíveis (usado pelo teste de carga)
 *   seed-output.json         resumo com produtorId, abateId e o primeiro corteId
 *
 * O script imprime, ao final, as variáveis para os comandos do k6.
 * A execução é idempotente no sentido de que cada rodada usa e-mails novos,
 * então pode ser repetida no mesmo banco sem erro 409.
 */

const { writeFileSync } = require('node:fs');

const [, , BASE_URL_ARG, N_ARG, K_ARG] = process.argv;
const BASE_URL = (BASE_URL_ARG || 'http://localhost:3000').replace(/\/$/, '');
const API = `${BASE_URL}/api/v1`;
const N_CORTES = parseInt(N_ARG || '50', 10);
const K_CONSUMIDORES = parseInt(K_ARG || '50', 10);
const SUFIXO = Date.now();

async function chamar(metodo, caminho, corpo, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${caminho}`, {
    method: metodo,
    headers,
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const texto = await res.text();
  let json;
  try {
    json = JSON.parse(texto);
  } catch {
    json = { bruto: texto };
  }
  if (!res.ok) {
    throw new Error(`${metodo} ${caminho} -> HTTP ${res.status}: ${JSON.stringify(json)}`);
  }
  return json;
}

async function criarProdutor() {
  const r = await chamar('POST', '/auth/register', {
    nome: `Produtor Seed ${SUFIXO}`,
    email: `produtor.seed+${SUFIXO}@exemplo.com`,
    senha: 'senhaDeTeste123',
    tipoUsuario: 'produtor',
    localizacao: 'Cornélio Procópio - PR',
  });
  return { token: r.token, id: r.usuario._id };
}

async function criarAbate(token) {
  const r = await chamar('POST', '/abates', {
    codigoLote: `LOTE-SEED-${SUFIXO}`,
    dataAbate: '2026-09-29',
    qtdAnimais: 5,
    pesoTotalKg: 1500,
    observacoes: 'Abate gerado pelo seed.js para os testes de carga',
  }, token);
  return r.abate._id;
}

async function criarCortes(token, abateId, n) {
  const ids = [];
  const tipos = ['Picanha', 'Costela', 'Fraldinha', 'Alcatra', 'Maminha'];
  for (let i = 0; i < n; i++) {
    const r = await chamar('POST', '/cortes', {
      abateId,
      tipoCarne: tipos[i % tipos.length],
      pesoGramas: 800 + ((i * 37) % 600),
      precoPorKg: 80,
      situacao: 'disponivel',
    }, token);
    ids.push(r.corte._id);
  }
  return ids;
}

async function criarConsumidores(k) {
  const tokens = [];
  for (let i = 1; i <= k; i++) {
    const r = await chamar('POST', '/auth/register', {
      nome: `Consumidor Seed ${i}`,
      email: `consumidor.seed.${SUFIXO}.${i}@exemplo.com`,
      senha: 'senhaDeTeste123',
      tipoUsuario: 'consumidor',
      enderecoEntrega: 'Rua de Teste, 123 - Seed',
    });
    tokens.push(r.token);
    if (i % 10 === 0) process.stdout.write(`\rConsumidores criados: ${i}/${k}`);
  }
  process.stdout.write('\n');
  return tokens;
}

async function main() {
  console.log(`Seed em ${API} | ${N_CORTES} cortes | ${K_CONSUMIDORES} consumidores`);

  const produtor = await criarProdutor();
  console.log(`Produtor criado: ${produtor.id}`);

  const abateId = await criarAbate(produtor.token);
  console.log(`Abate criado: ${abateId}`);

  const cortesIds = await criarCortes(produtor.token, abateId, N_CORTES);
  console.log(`Cortes criados: ${cortesIds.length}`);

  const tokensConsumidores = await criarConsumidores(K_CONSUMIDORES);
  console.log(`Consumidores criados: ${tokensConsumidores.length}`);

  writeFileSync('tokens.json', JSON.stringify(tokensConsumidores, null, 2));
  writeFileSync('cortes-disponiveis.json', JSON.stringify(cortesIds, null, 2));
  writeFileSync('seed-output.json', JSON.stringify({
    baseUrl: BASE_URL,
    produtorId: produtor.id,
    abateId,
    corteIdTeste: cortesIds[0],
    totalCortes: cortesIds.length,
    totalConsumidores: tokensConsumidores.length,
    geradoEm: new Date().toISOString(),
  }, null, 2));

  console.log('\nArquivos gerados: tokens.json, cortes-disponiveis.json, seed-output.json');
  console.log('\nVariáveis para o k6:');
  console.log(`  PRODUTOR_ID=${produtor.id}`);
  console.log(`  CORTE_ID=${cortesIds[0]}   (teste de concorrência)`);
  console.log(`  BASE_URL=${BASE_URL}`);
}

main().catch((err) => {
  console.error('\nFalha no seed:', err.message);
  process.exit(1);
});
