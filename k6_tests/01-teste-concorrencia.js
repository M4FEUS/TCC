/**
 * Teste 1 — Concorrência / Bloqueio Otimista
 * ---------------------------------------------
 * Objetivo: validar que, quando N usuários tentam comprar o MESMO
 * corte simultaneamente, apenas 1 pedido é criado com sucesso e os
 * demais são rejeitados de forma consistente (sem dupla venda).
 *
 * Como rodar:
 *   k6 run -e BASE_URL=http://localhost:3000 -e CORTE_ID=<id> -e TOKENS_FILE=./tokens.json 01-teste-concorrencia.js
 *
 * Pré-requisitos:
 *   1. Ter um corte cadastrado com situacao "disponivel" e anotar seu _id.
 *   2. Ter N consumidores cadastrados e um arquivo tokens.json com os
 *      tokens JWT de cada um (ver script gerar-tokens.js).
 *   3. Ter um produtorId válido (dono do corte) para o body do pedido.
 */

import http from 'k6/http';

// Respostas esperadas do negócio (201 criado, 200 listagem, 400 corte já reservado)
// não contam como falha técnica na métrica http_req_failed. Ver Seção 4.2 do TCC.
http.setResponseCallback(http.expectedStatuses(200, 201, 400));
import { check } from 'k6';
import { SharedArray } from 'k6/data';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const CORTE_ID = __ENV.CORTE_ID;
const PRODUTOR_ID = __ENV.PRODUTOR_ID;

// Carrega os tokens dos consumidores de teste (um por VU)
const tokens = new SharedArray('tokens', function () {
  return JSON.parse(open(__ENV.TOKENS_FILE || './tokens.json'));
});

export const options = {
  scenarios: {
    corrida_pelo_mesmo_corte: {
      executor: 'per-vu-iterations',
      vus: tokens.length,   // 1 VU por consumidor/token disponível
      iterations: 1,        // cada VU faz exatamente 1 tentativa de compra
      maxDuration: '30s',
    },
  },
};

export default function () {
  const token = tokens[__VU - 1];

  const payload = JSON.stringify({
    produtorId: PRODUTOR_ID,
    cortesIds: [CORTE_ID],
    enderecoEntrega: 'Rua de Teste, 123 - Teste k6',
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  };

  const res = http.post(`${BASE_URL}/api/v1/pedidos`, payload, params);

  check(res, {
    'resposta é 201 (sucesso) ou 400 (corte indisponível)': (r) =>
      r.status === 201 || r.status === 400,
  });

  // Log estruturado para análise posterior (grep no stdout do k6)
  console.log(
    JSON.stringify({
      vu: __VU,
      status: res.status,
      corpo: res.json() ? res.json().mensagem : null,
      tempo_ms: res.timings.duration,
    })
  );
}