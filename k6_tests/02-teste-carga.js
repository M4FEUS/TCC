/**
 * Teste 2 — Carga Geral (Desempenho)
 * ---------------------------------------------
 * Objetivo: medir tempo de resposta, throughput e taxa de erro da API
 * sob diferentes níveis de carga, combinando leitura (listar cortes)
 * e escrita (criar pedido) em proporção realista.
 *
 * Como rodar:
 *   k6 run -e BASE_URL=http://localhost:3000 -e TOKENS_FILE=./tokens.json -e CORTES_FILE=./cortes-disponiveis.json -e PRODUTOR_ID=<id> 02-teste-carga.js
 *
 * Pré-requisitos:
 *   1. Ter pelo menos tantos cortes "disponivel" quanto o pico de VUs
 *      de escrita esperado (cada iteração de escrita consome 1 corte
 *      diferente, para não artificialmente colidir no bloqueio otimista).
 *   2. cortes-disponiveis.json: array de IDs de cortes disponíveis.
 *   3. tokens.json: array de tokens JWT de consumidores de teste.
 *
 * Em paralelo à execução, rodar em outro terminal:
 *   docker stats --no-stream >> docker-stats.log   (a cada poucos segundos)
 * para capturar CPU/memória dos containers durante o teste.
 */

import http from 'k6/http';

// Respostas esperadas do negócio (201 criado, 200 listagem, 400 corte já reservado)
// não contam como falha técnica na métrica http_req_failed. Ver Seção 4.2 do TCC.
http.setResponseCallback(http.expectedStatuses(200, 201, 400));
import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import { Counter, Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const PRODUTOR_ID = __ENV.PRODUTOR_ID;

const tokens = new SharedArray('tokens', function () {
  return JSON.parse(open(__ENV.TOKENS_FILE || './tokens.json'));
});

const cortesDisponiveis = new SharedArray('cortes', function () {
  return JSON.parse(open(__ENV.CORTES_FILE || './cortes-disponiveis.json'));
});

// Métricas customizadas para o relatório final
const pedidosCriados = new Counter('pedidos_criados_sucesso');
const pedidosFalhos = new Counter('pedidos_falhos');
const latenciaListagem = new Trend('latencia_listar_cortes', true);
const latenciaPedido = new Trend('latencia_criar_pedido', true);

export const options = {
  scenarios: {
    // Cenário de leitura: listagem da vitrine de cortes (GET /cortes)
    leitura_vitrine: {
      executor: 'ramping-vus',
      exec: 'listarCortes',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 10 },
        { duration: '1m', target: 50 },
        { duration: '1m', target: 100 },
        { duration: '30s', target: 0 },
      ],
    },
    // Cenário de escrita: criação de pedidos (POST /pedidos)
    escrita_pedidos: {
      executor: 'ramping-vus',
      exec: 'criarPedido',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 5 },
        { duration: '1m', target: 20 },
        { duration: '1m', target: 30 },
        { duration: '30s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<800'],   // 95% das respostas abaixo de 800ms
    http_req_failed: ['rate<0.05'],     // taxa de erro geral abaixo de 5%
  },
};

export function listarCortes() {
  const token = tokens[__VU % tokens.length];
  const params = {
    headers: { Authorization: `Bearer ${token}` },
  };

  const res = http.get(`${BASE_URL}/api/v1/cortes`, params);
  latenciaListagem.add(res.timings.duration);

  check(res, {
    'listagem retornou 200': (r) => r.status === 200,
  });

  sleep(1);
}

export function criarPedido() {
  const token = tokens[__VU % tokens.length];

  // Distribui um corte diferente por par (VU, iteração), de modo que
  // cada VU começa em um offset diferente e avança a cada rodada.
  // O multiplicador 30 é o número de VUs de pico do cenário de escrita.
  // Assim, nenhum par (VU, iteração) repete o mesmo índice enquanto
  // houver cortes suficientes, eliminando colisão artificial.
  const indice = ((__VU - 1) + __ITER * 30) % cortesDisponiveis.length;
  const corteId = cortesDisponiveis[indice];

  const payload = JSON.stringify({
    produtorId: PRODUTOR_ID,
    cortesIds: [corteId],
    enderecoEntrega: 'Rua de Teste, 123 - Teste k6',
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  };

  const res = http.post(`${BASE_URL}/api/v1/pedidos`, payload, params);
  latenciaPedido.add(res.timings.duration);

  const sucesso = check(res, {
    'pedido criado (201) ou corte já reservado por concorrência (400)': (r) =>
      r.status === 201 || r.status === 400,
  });

  if (res.status === 201) {
    pedidosCriados.add(1);
  } else {
    pedidosFalhos.add(1);
  }

  sleep(1);
}