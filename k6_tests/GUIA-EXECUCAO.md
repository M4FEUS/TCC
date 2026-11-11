# Guia de execução dos testes de desempenho

Este guia descreve como preparar o ambiente, gerar os dados e executar os testes de concorrência e de carga, que alimentam o Capítulo 4 do TCC.

## 1. Ambientes possíveis

| Ambiente | BASE_URL | Observação |
|---|---|---|
| Local | `http://localhost:3000` | Referência e teste de validação. |
| Máquina virtual Oracle | `https://<IP ou domínio>` | Ambiente remoto de referência. |
| Cluster institucional | `https://<endereço do cluster>` | Ambiente principal, se disponível. |

Em ambientes remotos com certificado autoassinado, use `--insecure-skip-tls-verify` no comando do k6, e registre isso no Capítulo 4.

**Regra geral:** o k6 deve rodar fora do servidor da API, na sua máquina, para que o gerador de carga não disputar processador com a aplicação.

## 2. Pré-requisitos

- Docker e Docker Compose no servidor da API.
- Node.js 18 ou superior, na máquina que roda o seed e o k6.
- k6 instalado (https://k6.io/docs/get-started/installation/).

## 3. Subir a API e o banco

No servidor da API, na raiz do projeto:

```bash
docker compose up -d
```

Confira se o replica set está ativo. Esse passo é necessário apenas na primeira vez:

```bash
docker exec -it tcc_mongodb mongosh --eval "rs.status().ok"
# se retornar erro "NotYetInitialized", inicialize:
docker exec -it tcc_mongodb mongosh --eval "rs.initiate()"
```

Confirme que a `MONGO_URI` do `.env` contém `replicaSet=rs0`. Sem isso, as transações não funcionam e os testes de concorrência falham.

## 4. Gerar os dados de teste (seed)
> **Diretório de trabalho:** todos os comandos de seed e de k6 devem ser executados **de dentro de `k6_tests/`**. O k6 resolve `open()` a partir da pasta do script, e o `seed.js` fica na raiz do projeto, por isso o seed é chamado como `../seed.js`.


O `seed.js` cria um produtor, um abate, os cortes e os consumidores de teste, e grava os arquivos que o k6 usa. Ele deve ser executado a cada rodada, porque cada corte só pode ser vendido uma vez.

```bash
node ../seed.js <BASE_URL> <N_CORTES> <K_CONSUMIDORES>
```

Ao final, o script mostra as variáveis para os comandos do k6 (`PRODUTOR_ID`, `CORTE_ID` e `BASE_URL`).

## 5. Verificação inicial (opcional, recomendada)

Antes dos testes de desempenho, importe no Postman as duas collections de `docs/postman/` e rode a collection `TCC - Rastreabilidade E2E` com o ambiente `TCC - Local` (ajuste a `base_url` para o ambiente que estiver usando). Os 24 testes devem passar.

## 6. Teste 1: concorrência (bloqueio otimista)

Cada rodada precisa de um corte novo. Para cada rodada, gere os dados com N consumidores, em que N é o número de tentativas simultâneas:

```bash
node ../seed.js <BASE_URL> 1 50
```

Depois execute o teste com as variáveis mostradas pelo seed:

```bash
k6 run \
  -e BASE_URL=<BASE_URL> \
  -e CORTE_ID=<corteId> \
  -e PRODUTOR_ID=<produtorId> \
  -e TOKENS_FILE=./tokens.json \
  01-teste-concorrencia.js
```

Repita por pelo menos 5 rodadas. Para cada rodada, registre o número de reservas aceitas (201), o número de recusas (400) e se houve dupla venda. O critério de aprovação está na Seção 4.2 do Capítulo 4: exatamente uma reserva aceita por rodada.

Os logs das cinco rodadas usadas no Capítulo 4 estão em `docs/resultados/concorrencia/`.

## 7. Teste 2: carga e escalabilidade

Gere os dados com cortes suficientes para o cenário, e com consumidores para os usuários virtuais:

```bash
node ../seed.js <BASE_URL> 200 50
```

Em um terminal separado, registre o uso de recursos durante todo o teste:

```bash
# Ajuste o intervalo se necessário. Use o nome do contêiner da API
while true; do docker stats --no-stream >> docker-stats.log; sleep 5; done
```

Execute o teste de carga:

```bash
k6 run \
  -e BASE_URL=<BASE_URL> \
  -e PRODUTOR_ID=<produtorId> \
  -e TOKENS_FILE=./tokens.json \
  -e CORTES_FILE=./cortes-disponiveis.json \
  --summary-export=resultado-carga.json \
  02-teste-carga.js
```

Ao esgotar os cortes, o teste reutiliza a lista. As respostas 400 que surgirem nessa situação são esperadas (corte já reservado) e não contam como falha técnica. Por isso, o número de cortes deve ser alto o suficiente para reduzir essas respostas, e o texto do Capítulo 4 deve registrar a proporção delas.

## 8. Ordem obrigatória

1. **Concorrência primeiro**, porque ela consome os cortes que o teste de carga usaria.
2. **Carga depois**, sempre com um seed novo.
3. Se um teste falhar no meio, gere um seed novo antes de repetir.

## 9. O que extrair para o Capítulo 4

- **Concorrência:** a tabela por rodada (tentativas, 201, 400, dupla venda) e o tempo de resposta das recusas.
- **Carga:** média, p95, requisições por segundo, taxa de erro e o uso de CPU e memória do `docker-stats.log`, por nível de usuários.
- **Ambiente:** tipo de máquina, memória, processadores, versões do Node, MongoDB e k6, e onde o k6 foi executado.

Os resultados em JSON (`resultado-carga.json`) e o log do Docker devem ser guardados junto aos dados do trabalho, para que a banca possa conferir os números.