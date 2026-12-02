# 🥩 API de Desintermediação e Rastreabilidade na Cadeia Produtiva de Carne Bovina

Projeto de back-end desenvolvido para o Trabalho de Conclusão de Curso (TCC) em Engenharia de Computação. A API implementa uma arquitetura *Headless* para a desintermediação comercial, conectando produtores rurais a consumidores finais. O sistema garante rastreabilidade sanitária de ponta a ponta e integridade transacional no gerenciamento de itens físicos únicos sob acesso concorrente.

---

## 📌 Sumário
- [Destaques da Arquitetura](#-destaques-da-arquitetura)
- [Stack Tecnológica](#️-stack-tecnológica)
- [Estrutura do Projeto](#-estrutura-do-projeto)
- [Controle de Concorrência (Replica Set)](#-controle-de-concorrência-e-mongodb-replica-set)
- [Variáveis de Ambiente](#️-variáveis-de-ambiente)
- [Como Executar o Projeto](#-como-executar-o-projeto)
- [População de Dados (Seed)](#-população-de-dados-seed)
- [Testes de Desempenho (k6)](#-testes-de-desempenho-k6)
- [Documentação da API (Swagger)](#-documentação-da-api-swagger)
- [Testes Automatizados E2E (Postman)](#-testes-automatizados-e2e-postman)

---

## 🚀 Destaques da Arquitetura

1. **Gestão de Estoque Dinâmico por Peso Real:**
   - Diferente de e-commerces tradicionais com SKU genérico, a API trata cada corte como um item físico único. O preço total é calculado com base no peso exato em gramas, respeitando o ciclo de vida `disponivel` → `reservado` → `vendido`.
2. **Prevenção de Dupla Venda (Transações ACID + Bloqueio Otimista):**
   - Usa sessões de transação atômica no MongoDB (`session.withTransaction()`) em conjunto com o controle de concorrência otimista do Mongoose (`optimisticConcurrency: true`). Requisições simultâneas não resultam na venda do mesmo item físico para consumidores diferentes.
3. **Isolamento Multi-tenant e Autenticação Stateless:**
   - Rotas protegidas por JWT, com separação entre Produtores e Consumidores. Cada produtor acessa apenas os seus próprios abates e cortes.
4. **Rastreabilidade Pública:**
   - Endpoint público que reconstrói a cadeia de custódia do corte (Produtor → Abate → Corte), omitindo dados sensíveis, como a senha criptografada do produtor.

---

## 🛠️ Stack Tecnológica

- **Linguagem / Runtime:** Node.js (v18 ou superior, testado com v20) com TypeScript
- **Framework HTTP:** Express.js (v5)
- **Banco de Dados:** MongoDB 7.0 em Replica Set, com Mongoose ODM
- **Segurança:** JWT (jsonwebtoken) e bcryptjs (salt rounds = 10)
- **Infraestrutura:** Docker e Docker Compose
- **Documentação:** OpenAPI 3.0 / Swagger UI
- **Validação:** Postman (testes E2E) e k6 (testes de desempenho)

---

## 📁 Estrutura do Projeto

```text
├── .github/workflows/ci.yml   # Build automático no GitHub Actions
├── docs/
│   ├── postman/                   # Collection e ambiente do Postman para a banca
│   └── resultados/
│       └── concorrencia/          # Logs das cinco rodadas de concorrência (Capítulo 4)
├── k6_tests/                      # Scripts de concorrência e carga (k6) e guia de execução
├── src/
│   ├── config/                    # Conexão com o banco e configuração do Swagger
│   ├── controllers/               # Requisições, validações e respostas HTTP
│   ├── middlewares/               # Validação do JWT e autorização
│   ├── models/                    # Schemas Mongoose e controle de concorrência
│   ├── routes/                    # Mapeamento dos endpoints REST (prefixo /api/v1)
│   ├── services/                  # Regras de negócio e transações (PedidoService)
│   ├── utils/                     # Criptografia de senhas e geração de tokens
│   ├── app.ts                     # Configuração do Express
│   └── server.ts                  # Ponto de entrada do servidor HTTP
├── seed.js                        # Prepara o banco com produtor, abate, cortes e consumidores
├── docker-compose.yml             # API e MongoDB em Replica Set
├── Dockerfile                     # Imagem da API (executa em modo de desenvolvimento)
└── package.json                   # Dependências e scripts
├── LICENSE   # Licença MIT
```

---

## 🔒 Controle de Concorrência e MongoDB Replica Set

As transações multi-documento (`startSession()` e `withTransaction()`) exigem que o MongoDB rode como Replica Set. Em uma instância standalone, o banco rejeita as transações de compra.

O `PedidoService` depende disso para alterar a situação do corte e criar o pedido em uma única operação. Se qualquer etapa falhar, ou se o item já tiver sido reservado, a transação é desfeita.

### Configuração automática com Docker Compose (recomendado)

O `docker-compose.yml` inicializa o Replica Set `rs0` com um nó por meio de um healthcheck, sem comandos manuais:

```yaml
mongodb:
  image: mongo:7.0
  command: ["--replSet", "rs0", "--bind_ip_all"]
  healthcheck:
    test: ["CMD-SHELL", "mongosh --quiet --eval \"try { if (rs.status().ok === 1) quit(0); } catch(e) {} rs.initiate({_id:'rs0', members:[{_id:0, host:'mongodb:27017'}]}); quit(0);\""]
    interval: 5s
    timeout: 5s
    retries: 5
    start_period: 5s
```

Para confirmar que o Replica Set está ativo:

```bash
docker exec tcc_mongodb mongosh --quiet --eval "rs.status().ok"
# deve retornar 1
```

### MongoDB instalado no host (sem Docker)

Inicie o `mongod` com `--replSet rs0`, conecte com `mongosh` e execute `rs.initiate()` uma única vez.

---

## ⚙️ Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto a partir do modelo:

```bash
cp .env.example .env
```

| Variável | Descrição | Valor de exemplo |
| :--- | :--- | :--- |
| `PORT` | Porta do servidor Express | `3000` |
| `NODE_ENV` | Ambiente de execução (`development` ou `production`) | `development` |
| `MONGO_URI` | URI do MongoDB. Com `directConnection=true`, funciona com o nó único do Replica Set | `mongodb://localhost:27017/tcc?directConnection=true` |
| `JWT_SECRET` | Chave para assinar os tokens JWT. **Use um valor longo e aleatório** | `troque_por_um_valor_longo_e_aleatorio` |

> **Atenção ao `JWT_SECRET` com Docker:** o `docker-compose.yml` lê o valor de `${JWT_SECRET}`, definido no `.env` da raiz ou no shell. Se a variável não estiver definida, a API sobe com o segredo vazio.
>
> Para gerar um valor seguro:
> ```bash
> openssl rand -hex 32
> ```

> **Atenção ao host do banco:** dentro do Docker, a API acessa o banco pelo nome do serviço. A `MONGO_URI` do compose já está configurada assim (`mongodb://mongodb:27017/tcc?directConnection=true`).

---

## 💻 Como Executar o Projeto

### Opção 1: Docker Compose (API e banco)

```bash
export JWT_SECRET=$(openssl rand -hex 32)   # ou defina no .env
docker compose up -d --build
docker compose logs -f app
```

A imagem da API executa `npm run dev`, com o TypeScript transpilado durante a execução. Esse é o modo usado nos testes deste trabalho.

### Opção 2: Desenvolvimento local (watch mode)

Suba só o banco e rode a API no host:

```bash
docker compose up -d mongodb
npm install
npm run dev
```

### Opção 3: Modo de produção local

Gera a build em JavaScript e executa sem o `ts-node-dev`:

```bash
npm run build
NODE_ENV=production npm start
```

O `npm run build` é o mesmo passo verificado pela integração contínua (GitHub Actions).

> **Porta do MongoDB:** o compose publica a porta `27017` para facilitar o acesso local com o `mongosh`. Em uma máquina remota, remova o bloco `ports` do serviço `mongodb`, para que o banco fique acessível apenas pela rede interna.

---

## 🌱 População de Dados (Seed)

O `seed.js` cria um produtor, um abate, os cortes e os consumidores de teste, usando a própria API. Ele não tem dependências, pois usa o `fetch` nativo do Node.js.

```bash
# Valores padrão: 50 cortes e 50 consumidores
npm run seed

# Valores escolhidos: <BASE_URL> <N_CORTES> <K_CONSUMIDORES>
node seed.js http://localhost:3000 100 50
```

Ao final, o script imprime `PRODUTOR_ID`, `CORTE_ID` e `BASE_URL`, que são usados nos testes do k6.

### Arquivos gerados (locais, não versionados)

- `tokens.json`: tokens JWT dos consumidores de teste.
- `cortes-disponiveis.json`: IDs dos cortes criados.
- `seed-output.json`: resumo da execução, com IDs de referência.

Esses arquivos contêm credenciais de teste e resultados de execução. Por isso estão no `.gitignore`. Cada execução cria e-mails novos, então o seed pode ser repetido no mesmo banco sem gerar erro `409`.

---

## 🧪 Testes de Desempenho (k6)

Os testes de concorrência e de carga estão em `k6_tests/`, e o passo a passo completo está em `k6_tests/GUIA-EXECUCAO.md`.

Os logs das rodadas de concorrência usadas no Capítulo 4 estão em `docs/resultados/concorrencia/`.

**Pré-requisitos:** a API e o banco no ar, e o k6 instalado (ou a imagem oficial `grafana/k6`).

> **Diretório de trabalho:** execute os comandos **de dentro de `k6_tests/`**. O k6 resolve os arquivos lidos por `open()` a partir da pasta do script, e o `seed.js` fica na raiz, por isso é chamado como `../seed.js`.

**Ordem obrigatória:**

1. **Concorrência.** Cada rodada consome um corte, então use um seed novo em cada uma:
   ```bash
   cd k6_tests
   node ../seed.js http://localhost:3000 1 5
   k6 run -e BASE_URL=http://localhost:3000 -e CORTE_ID=<id> -e PRODUTOR_ID=<id> -e TOKENS_FILE=./tokens.json 01-teste-concorrencia.js
   ```
2. **Carga.** Execute depois da concorrência, sempre com um seed novo:
   ```bash
   cd k6_tests
   node ../seed.js http://localhost:3000 200 50
   k6 run -e BASE_URL=http://localhost:3000 -e PRODUTOR_ID=<id> -e TOKENS_FILE=./tokens.json -e CORTES_FILE=./cortes-disponiveis.json --summary-export=carga.json 02-teste-carga.js
   ```

Os scripts configuram as recusas por corte já reservado (HTTP 400) como respostas esperadas, então não entram na taxa de erro técnico. O critério de aprovação é um p95 abaixo de 800 ms e taxa de erro técnico abaixo de 5%.

Se a API estiver em outra máquina, troque `BASE_URL` pelo endereço dela. Rode o k6 fora do servidor da API, para que o gerador de carga não dispute processador com a aplicação.

---

## 📖 Documentação da API (Swagger)

A especificação OpenAPI 3.0 interativa está disponível em:
👉 **[http://localhost:3000/api-docs](http://localhost:3000/api-docs)**

Use o botão **Authorize** com `Bearer <token_jwt>` para testar as rotas protegidas pelo navegador. As rotas da API ficam sob o prefixo `/api/v1`.

---

## 🧪 Testes Automatizados E2E (Postman)

A suíte de testes de ponta a ponta valida o ciclo completo da regra de negócio, o cálculo de preço e o bloqueio otimista.

### 1. Preparação
1. Importe os dois arquivos de `docs/postman/` no Postman: a collection `TCC-Rastreabilidade-E2E` e o ambiente `TCC-Local`.
2. Selecione o ambiente **TCC - Local** no canto superior direito.
3. Confira que `base_url` aponta para `http://localhost:3000/api/v1`.

### 2. Fluxo de execução

A collection encadeia os identificadores automaticamente e gera e-mails novos a cada execução:

```text
Passo A: Cadeia do Produtor
  01 Registrar Produtor   POST /auth/register       extrai token_produtor e produtor_id
  02 Criar Abate          POST /abates              extrai abate_id
  03 Criar Corte Picanha  POST /cortes              extrai corte_id (1100 g a R$ 80/kg)

Passo B: Rastreabilidade Pública
  04 Rastreabilidade      GET  /rastreabilidade/:corte_id   sem dados sensíveis

Passo C: Consumidor e Motor Transacional
  05 Registrar Consumidor POST /auth/register       extrai token_consumidor
  06 Criar Pedido         POST /pedidos             transação reserva o corte e gera o pedido
  07 Validar Bloqueio     POST /pedidos             mesmo corte, deve retornar HTTP 400
```

Para validar tudo de uma vez, use **Run Collection**. O resultado esperado é 24 de 24 testes aprovados.

---

## Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para detalhes.
