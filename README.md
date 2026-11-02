# 🥩 API de Desintermediação e Rastreabilidade na Cadeia Produtiva de Carne Bovina

Projeto desenvolvido como Trabalho de Conclusão de Curso (TCC) em Engenharia de Software / Ciência da Computação. O sistema implementa uma arquitetura backend robusta para desintermediação na comercialização de carne bovina, conectando produtores rurais diretamente a consumidores finais, garantindo rastreabilidade sanitária de ponta a ponta e integridade transacional de estoque físico.

---

## 📌 Sumário
- [Destaques da Arquitetura](#-destaques-da-arquitetura)
- [Stack Tecnológica](#-stack-tecnológica)
- [Estrutura do Projeto](#-estrutura-do-projeto)
- [Controle de Concorrência e MongoDB Replica Set](#-controle-de-concorrência-e-mongodb-replica-set)
- [Variáveis de Ambiente](#-variáveis-de-ambiente)
- [Como Executar o Projeto](#-como-executar-o-projeto)
- [Seed do Banco de Dados](#-seed-do-banco-de-dados)
- [Documentação da API (Swagger / OpenAPI)](#-documentação-da-api-swagger--openapi)
- [Testes Automatizados E2E (Postman)](#-testes-automatizados-e2e-postman)
  - [Importação dos Arquivos](#1-importação-dos-arquivos-no-postman)
  - [Ordem Obrigatória dos Testes](#2-ordem-obrigatória-dos-testes-fluxo-e2e)
  - [Execução Automatizada (Collection Runner)](#3-execução-automatizada-collection-runner)

---

## 🚀 Destaques da Arquitetura

1. **Estoque Físico por Peso Real:**
   - Diferente de e-commerces tradicionais com estoque quantitativo genérico, no comércio de carnes artesanais cada peça cortada possui um peso exato (`pesoGramas`), preço total dinâmico calculado por quilo (`precoTotal = (pesoGramas * precoPorKg) / 1000`) e ciclo de vida estrito (`disponivel` ➔ `reservado` ➔ `vendido`).
2. **Prevenção de Dupla Venda (Bloqueio Otimista + Transação Atômica):**
   - Utilização de sessões de transação ACID no MongoDB (`session.withTransaction()`) aliadas ao controle de concorrência otimista (`optimisticConcurrency: true` no Mongoose). Garante que dois consumidores concorrentes não consigam comprar a mesma peça física de carne.
3. **Rastreabilidade Pública Segura:**
   - Endpoint público que reconstrói toda a linha do tempo do produto (Produtor/Fazenda ➔ Lote de Abate ➔ Corte Físico), omitindo estritamente quaisquer dados sensíveis (senhas, hashes ou informações financeiras).
4. **Autenticação Stateless via JWT:**
   - Rotas protegidas segregadas por perfil de acesso (Produtor e Consumidor) com senhas criptografadas via algoritmo bcrypt (salt rounds = 10).

---

## 🛠️ Stack Tecnológica

- **Linguagem / Runtime:** Node.js (v18+) com TypeScript
- **Framework Web:** Express.js (v5)
- **Banco de Dados:** MongoDB (v7) com Mongoose ODM
- **Autenticação:** JWT (JSON Web Tokens) e Bcrypt.js
- **Conteinerização:** Docker & Docker Compose
- **Documentação:** OpenAPI 3.0 / Swagger UI
- **Testes & Homologação:** Postman Collection E2E

---

## 📁 Estrutura do Projeto

```text
├── docs/
│   └── postman/                   # Arquivos oficiais para testes e avaliação da banca
│       ├── TCC-Local.postman_environment.json
│       └── TCC-Rastreabilidade-E2E.postman_collection.json
├── src/
│   ├── config/                    # Configurações de banco de dados e Swagger
│   ├── controllers/               # Camada de controle de requisição e respostas HTTP
│   ├── middlewares/               # Middlewares de autenticação JWT e validações
│   ├── models/                    # Schemas e tipagens de dados Mongoose
│   ├── routes/                    # Definição e roteamento dos endpoints da API
│   ├── services/                  # Regras de negócio e controle transacional
│   ├── utils/                     # Utilitários de segurança (JWT e Bcrypt)
│   ├── app.ts                     # Configuração da aplicação Express
│   └── server.ts                  # Ponto de entrada do servidor HTTP
├── seed.js                        # Script de seed em JavaScript puro (Node.js 18+) para testes e k6
├── docker-compose.yml             # Orquestração do MongoDB com Replica Set e API
├── Dockerfile                     # Imagem de produção/desenvolvimento da aplicação
└── package.json                   # Dependências e scripts do ecossistema Node.js
```

---

## 🔒 Controle de Concorrência e MongoDB Replica Set

### Por que o Replica Set é Obrigatório?
O MongoDB exige uma topologia de **Replica Set** para habilitar suporte a **Transações Multi-Documento** (`startSession()` e `withTransaction()`). Em instâncias standalone tradicionais, tentativas de iniciar uma transação resultam no erro:
> `MongoServerError: Transaction numbers are only allowed on a replica set member or mongos`

No `PedidoService`, a criação de pedidos envolve a validação concorrente do status dos cortes e a alteração atômica da situação do corte para `reservado`. A transação garante que, caso qualquer etapa falhe, todas as operações sofram rollback instantâneo.

### Configuração Automática via Docker Compose (Recomendado)
O [`docker-compose.yml`](docker-compose.yml) do projeto já está pré-configurado para inicializar um Replica Set de nó único (`rs0`) de forma totalmente automatizada através de `healthcheck`:

```yaml
mongodb:
  image: mongo:7.0
  container_name: tcc_mongodb
  restart: always
  ports:
    - "27017:27017"
  volumes:
    - mongo_data:/data/db
  command: ["--replSet", "rs0", "--bind_ip_all"]
  healthcheck:
    test: ["CMD-SHELL", "mongosh --quiet --eval \"try { if (rs.status().ok === 1) quit(0); } catch(e) {} rs.initiate({_id:'rs0', members:[{_id:0, host:'mongodb:27017'}]}); quit(0);\""]
    interval: 5s
    timeout: 5s
    retries: 5
    start_period: 5s
```

### Configuração Manual no Host (Caso utilize MongoDB sem Docker)
Se optar por rodar um MongoDB instalado localmente na máquina hospedeira sem Docker:
1. Inicie o daemon do MongoDB com suporte a Replica Set:
   ```bash
   mongod --replSet rs0 --dbpath /caminho/para/dados
   ```
2. Abra o terminal `mongosh` e execute uma única vez:
   ```javascript
   rs.initiate({
     _id: "rs0",
     members: [{ _id: 0, host: "localhost:27017" }]
   })
   ```

---

## ⚙️ Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto (ou copie a partir de `.env.example`):

```bash
cp .env.example .env
```

| Variável | Descrição | Exemplo Padrão (Local) |
| :--- | :--- | :--- |
| `PORT` | Porta onde o servidor Express irá responder | `3000` |
| `NODE_ENV` | Modo de execução da aplicação | `development` |
| `MONGO_URI` | URI de conexão com o MongoDB (Requer flag de conexão direta ou replicaSet) | `mongodb://localhost:27017/tcc?directConnection=true` |
| `JWT_SECRET` | Chave secreta de alta entropia para assinatura dos tokens JWT | `tcc_chave_secreta_jwt_2026` |

> **Nota para execução via Docker:** Na rede interna do Docker, o host do MongoDB é `mongodb`:  
> `MONGO_URI=mongodb://mongodb:27017/tcc?directConnection=true`

---

## 💻 Como Executar o Projeto

### Opção 1: Inicialização Completa via Docker Compose (Recomendado)
Sobe o banco MongoDB configurado com Replica Set e a aplicação Node.js:
```bash
docker-compose up -d --build
```
Para visualizar os logs:
```bash
docker-compose logs -f app
```

### Opção 2: MongoDB via Docker + Backend em Modo Desenvolvimento no Host
Ideal para desenvolvimento interativo com recarregamento rápido (`ts-node-dev`):
1. Suba apenas o banco de dados:
   ```bash
   docker-compose up -d mongodb
   ```
2. Instale as dependências:
   ```bash
   npm install
   ```
3. Inicie o servidor em modo watch:
   ```bash
   npm run dev
   ```

### Opção 3: Build de Produção
```bash
npm run build
npm start
```

---

## 🌱 Seed da Base de Dados e Testes de Carga (`seed.js`)

Para preparar o ambiente da API tanto para a demonstração da banca quanto para os testes de estresse com o **k6**, o projeto utiliza um único script em JavaScript nativo: [`seed.js`](seed.js).

Ele foi desenvolvido em **JavaScript puro** (Node.js 18+, utilizando a API `fetch` nativa, sem qualquer dependência externa). Ele simula tráfego HTTP real consumindo os próprios endpoints da API em execução (`/auth/register`, `/abates`, `/cortes`), criando um Produtor, um Lote de Abate, $N$ Cortes com pesos reais e $K$ Consumidores com tokens JWT.

### Como Executar:

```bash
# Execução padrão (50 cortes, 50 consumidores em http://localhost:3000):
npm run seed

# Ou passando parâmetros customizados:
node seed.js <BASE_URL> <N_CORTES> <K_CONSUMIDORES>

# Exemplo para teste de carga volumoso:
node seed.js http://localhost:3000 100 50
```

### Arquivos Gerados Automaticamente na Raiz:
- `tokens.json`: Lista de tokens JWT dos consumidores para autenticar requisições de compra concorrentes.
- `cortes-disponiveis.json`: Lista com os ObjectIDs dos cortes gerados com situação `disponivel`.
- `seed-output.json`: Resumo contendo `baseUrl`, `produtorId`, `abateId`, `corteIdTeste` e timestamps.

> **Idempotência:** Cada execução gera sufixos de timestamp únicos (`Date.now()`), permitindo rodar o seed repetidas vezes no mesmo banco sem colisões ou erros de e-mail duplicado (HTTP 409).

### Variáveis para o k6 Exibidas no Terminal:
```bash
PRODUTOR_ID=6720...
CORTE_ID=6720...   (para o teste de concorrência e dupla venda)
BASE_URL=http://localhost:3000
```

---

## 📖 Documentação da API (Swagger / OpenAPI)

Com a aplicação em execução, acesse a documentação interativa completa no navegador:

👉 **[http://localhost:3000/api-docs](http://localhost:3000/api-docs)**

Na interface do Swagger é possível:
- Testar endpoints públicos (como a rota de rastreabilidade).
- Efetuar login e obter tokens JWT.
- Clicar no botão **Authorize** (canto superior direito) e inserir `Bearer <seu_token>` para disparar requisições autenticadas para rotas de produtor ou consumidor.

---

## 🧪 Testes Automatizados E2E (Postman)

O projeto contém uma suíte automatizada de ponta a ponta desenvolvida para homologação de todas as regras de negócio, consistência de dados e controle de concorrência.

### 1. Importação dos Arquivos no Postman
Os arquivos oficiais estão versionados no repositório na pasta `docs/postman/`:
- **Collection:** [`docs/postman/TCC-Rastreabilidade-E2E.postman_collection.json`](docs/postman/TCC-Rastreabilidade-E2E.postman_collection.json)
- **Environment:** [`docs/postman/TCC-Local.postman_environment.json`](docs/postman/TCC-Local.postman_environment.json)

**Passo a passo:**
1. Abra o Postman Desktop ou Web.
2. Clique no botão **Import** (canto superior esquerdo).
3. Selecione os dois arquivos JSON citados acima.
4. No canto superior direito do Postman, selecione o ambiente **TCC - Local**.
5. Verifique se a variável `base_url` está apontando para `http://localhost:3000/api/v1`.

---

### 2. Ordem Obrigatória dos Testes (Fluxo E2E)

A collection foi projetada para encadear os identificadores dinamicamente via scripts de pré-requisição e testes (gerando e-mails com sufixos temporais únicos `Date.now()`, permitindo múltiplas execuções consecutivas sem colisões).

A execução deve seguir rigorosamente a sequência de 7 passos:

```text
┌────────────────────────────────────────────────────────────────────────┐
│                      Passo A: Cadeia do Produtor                       │
├────────────────────────────────────────────────────────────────────────┤
│ 01 - Registrar Produtor                                                │
│      └─ POST /auth/register                                            │
│      └─ Extrai automaticamente 'token_produtor' e 'produtor_id'        │
│                                                                        │
│ 02 - Criar Abate                                                       │
│      └─ POST /abates (Bearer token_produtor)                           │
│      └─ Registra lote com data e peso total; extrai 'abate_id'         │
│                                                                        │
│ 03 - Criar Corte Picanha                                               │
│      └─ POST /cortes (Bearer token_produtor)                           │
│      └─ Cadastra corte de 1100g a R$ 80/kg (R$ 88,00); extrai 'corte_id'│
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   Passo B: Rastreabilidade Pública                     │
├────────────────────────────────────────────────────────────────────────┤
│ 04 - Rastreabilidade do Corte                                          │
│      └─ GET /rastreabilidade/:corte_id (Rota pública)                  │
│      └─ Valida árvore genealógica do produto e garante que dados       │
│         confidenciais (hash de senha) NUNCA sejam expostos             │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│            Passo C: Consumidor e Motor Transacional                    │
├────────────────────────────────────────────────────────────────────────┤
│ 05 - Registrar Consumidor                                              │
│      └─ POST /auth/register                                            │
│      └─ Cria consumidor com endereço; extrai 'token_consumidor'        │
│                                                                        │
│ 06 - Criar Pedido                                                      │
│      └─ POST /pedidos (Bearer token_consumidor)                        │
│      └─ Transação Mongoose atômica reserva o corte de 1100g            │
│         e cria pedido de R$ 88,00 (status: 'pendente')                 │
│                                                                        │
│ 07 - Validar Bloqueio Otimista (Dupla Venda)                           │
│      └─ POST /pedidos (Bearer token_consumidor)                        │
│      └─ Tenta comprar o mesmo 'corte_id' imediatamente                 │
│      └─ Valida HTTP 400 (Erro de corte indisponível / vendido)         │
│      └─ PROVA DO CONTROLE DE CONCORRÊNCIA E INTEGRIDADE DE ESTOQUE     │
└────────────────────────────────────────────────────────────────────────┘
```

---

### 3. Execução Automatizada (Collection Runner)

Para executar todos os testes sequencialmente de forma automatizada:
1. No Postman, passe o mouse sobre a collection **TCC - Rastreabilidade E2E** e clique nos três pontinhos `...` ➔ **Run collection**.
2. Garanta que todas as 7 requisições estejam marcadas e na ordem `01` a `07`.
3. Certifique-se de que o ambiente **TCC - Local** está selecionado.
4. Clique em **Run TCC - Rastreabilidade E2E**.
5. **Resultado esperado:** 100% dos testes aprovados (verde), sem falhas de asserção.

---

## 📄 Licença

Este projeto foi desenvolvido para fins acadêmicos como parte do Trabalho de Conclusão de Curso (TCC). Todos os direitos reservados aos autores.
