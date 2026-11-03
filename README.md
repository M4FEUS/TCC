# 🥩 API de Desintermediação e Rastreabilidade na Cadeia Produtiva de Carne Bovina

Projeto de back-end desenvolvido para o Trabalho de Conclusão de Curso (TCC) em Engenharia de Computação. A API implementa uma arquitetura *Headless* robusta para a desintermediação comercial, conectando produtores rurais a consumidores finais. O sistema garante rastreabilidade sanitária de ponta a ponta e integridade transacional no gerenciamento de itens físicos únicos sob acesso concorrente.

---

## 📌 Sumário
- [Destaques da Arquitetura](#-destaques-da-arquitetura)
- [Stack Tecnológica](#-stack-tecnológica)
- [Estrutura do Projeto](#-estrutura-do-projeto)
- [Controle de Concorrência (Replica Set)](#-controle-de-concorrência-e-mongodb-replica-set)
- [Variáveis de Ambiente](#-variáveis-de-ambiente)
- [Como Executar o Projeto](#-como-executar-o-projeto)
- [População de Dados (Seed) e Testes de Carga](#-população-de-dados-seed-e-testes-de-carga)
- [Documentação da API (Swagger)](#-documentação-da-api-swagger)
- [Testes Automatizados E2E (Postman)](#-testes-automatizados-e2e-postman)

---

## 🚀 Destaques da Arquitetura

1. **Gestão de Estoque Dinâmico por Peso Real:**
   - Diferente de e-commerces tradicionais com SKU genérico, a API trata cada corte como um item físico único. O preço total é calculado dinamicamente com base no peso exato em gramas no momento da consulta, respeitando um ciclo de vida estrito (`disponivel` ➔ `reservado` ➔ `vendido`).
2. **Prevenção de Dupla Venda (Transações ACID + Bloqueio Otimista):**
   - Utiliza sessões de transação atômica no MongoDB (`session.withTransaction()`) em conjunto com o controle de concorrência otimista do Mongoose (`optimisticConcurrency: true`). Isso garante, em nível de banco de dados, que requisições simultâneas não resultem na venda do mesmo item físico para consumidores diferentes.
3. **Isolamento Multi-tenant e Autenticação Stateless:**
   - Rotas protegidas via JWT (JSON Web Tokens) com segregação rigorosa de acesso entre Produtores e Consumidores. O modelo multi-tenant garante que cada produtor interaja apenas com os dados e estoques do seu respectivo locatário.
4. **Rastreabilidade Pública Segura:**
   - Endpoint público que reconstrói a cadeia de custódia completa do produto (Produtor ➔ Abate ➔ Corte), omitindo estruturalmente dados sensíveis ou financeiros para garantir a transparência ao consumidor final de forma segura.

---

## 🛠️ Stack Tecnológica

- **Linguagem / Runtime:** Node.js (v18+) com TypeScript
- **Framework HTTP:** Express.js (v5)
- **Banco de Dados:** MongoDB (v7) com Mongoose ODM
- **Segurança:** JWT e Bcrypt.js (salt rounds = 10)
- **Infraestrutura:** Docker e Docker Compose
- **Documentação:** OpenAPI 3.0 / Swagger UI
- **Validação:** Postman Collection (Testes E2E) e k6 (Testes de Carga)

---

## 📁 Estrutura do Projeto

```text
├── docs/
│   └── postman/                   # Coleções e ambientes para homologação da banca
├── src/
│   ├── config/                    # Configurações de banco de dados e Swagger
│   ├── controllers/               # Tratamento de requisições, validações e respostas HTTP
│   ├── middlewares/               # Interceptadores (validação JWT, autorização)
│   ├── models/                    # Schemas, tipagens e controle de concorrência (Mongoose)
│   ├── routes/                    # Mapeamento dos endpoints REST
│   ├── services/                  # Regras de negócio e orquestração de transações
│   ├── utils/                     # Utilitários de segurança (criptografia e tokens)
│   ├── app.ts                     # Configuração do pipeline do Express
│   └── server.ts                  # Ponto de entrada do servidor HTTP
├── seed.js                        # Script nativo para popular o banco e preparar testes
├── docker-compose.yml             # Orquestração da API e do MongoDB Replica Set
├── Dockerfile                     # Imagem de produção/desenvolvimento
└── package.json                   # Dependências e scripts de execução
```

---

## 🔒 Controle de Concorrência e MongoDB Replica Set

O motor de transações atômicas multi-documento (`startSession()` e `withTransaction()`) requer obrigatoriamente que o MongoDB opere em uma topologia de Replica Set. Em instâncias standalone, o banco rejeitará as transações de compra.

O serviço `PedidoService` depende dessa arquitetura para alterar a situação do corte e gerar o pedido em uma única operação indivisível, sofrendo rollback automático caso qualquer etapa falhe ou o item já tenha sido reservado.

### Configuração Automática via Docker Compose (Recomendado)

O arquivo `docker-compose.yml` está pré-configurado para inicializar um Replica Set de nó único (`rs0`) de forma automatizada por meio de um healthcheck:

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

*(Se optar por instalar o MongoDB diretamente no host sem Docker, inicie o daemon com a flag `--replSet rs0` e execute `rs.initiate()` no terminal do mongosh).*

---

## ⚙️ Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto (ou utilize o modelo `.env.example`):

```bash
cp .env.example .env
```

| Variável | Descrição | Exemplo Padrão |
| :--- | :--- | :--- |
| `PORT` | Porta de escuta do servidor Express | `3000` |
| `NODE_ENV` | Ambiente de execução da aplicação | `development` |
| `MONGO_URI` | URI do MongoDB (Requer directConnection=true para Replica Set único) | `mongodb://localhost:27017/tcc?directConnection=true` |
| `JWT_SECRET` | Chave criptográfica de alta entropia para assinatura dos tokens | `tcc_chave_secreta_jwt_2026` |

> **Atenção:** Ao executar a API via Docker, o host do banco na rede interna é o nome do serviço: `mongodb://mongodb:27017/tcc?directConnection=true`

---

## 💻 Como Executar o Projeto

### Opção 1: Inicialização Completa (Docker Compose)
Sobem simultaneamente o banco de dados configurado e a aplicação Node.js transpilada.

```bash
docker-compose up -d --build
docker-compose logs -f app
```

### Opção 2: Desenvolvimento Local (Watch Mode)
Ideal para modificações em tempo real utilizando `ts-node-dev`.

```bash
docker-compose up -d mongodb
npm install
npm run dev
```

---

## 🌱 População de Dados (Seed) e Testes de Carga

Para preparar o ambiente para a demonstração funcional e fornecer a base de dados necessária para os testes de estresse com o k6, utilize o script `seed.js`.

Desenvolvido em JavaScript puro (API `fetch` nativa, sem dependências), ele simula tráfego HTTP real criando produtores, abates, cortes e múltiplos consumidores.

```bash
# Execução padrão (50 cortes, 50 consumidores):
npm run seed

# Execução parametrizada para cenários de carga volumosos:
# node seed.js <BASE_URL> <N_CORTES> <K_CONSUMIDORES>
node seed.js http://localhost:3000 100 50
```

### Artefatos gerados para auditoria e testes:
- `tokens.json`: Array com tokens JWT dos consumidores para simular requisições concorrentes.
- `cortes-disponiveis.json`: ObjectIDs dos itens gerados.
- `seed-output.json`: Relatório consolidado da operação com IDs de referência.

*(Nota: O script é idempotente. A geração de sufixos de timestamp garante que múltiplas execuções não resultem em colisões de e-mail ou erros HTTP 409).*

---

## 📖 Documentação da API (Swagger)

A especificação OpenAPI 3.0 interativa está disponível em:  
👉 **[http://localhost:3000/api-docs](http://localhost:3000/api-docs)**

Utilize o botão **Authorize** informando `Bearer <token_jwt>` para interagir com as rotas protegidas diretamente pelo navegador.

---

## 🧪 Testes Automatizados E2E (Postman)

A suíte de testes de ponta a ponta foi desenhada para homologar o ciclo completo da regra de negócio, a consistência dos cálculos de preço e o funcionamento determinístico do bloqueio otimista.

### 1. Preparação
1. Importe os arquivos localizados na pasta `docs/postman/` para o seu Workspace.
2. Selecione o ambiente **TCC - Local** no canto superior direito.
3. Certifique-se de que a variável `base_url` aponta para a API em execução.

### 2. Fluxo de Execução (Pipeline E2E)
A coleção encadeia os identificadores dinamicamente. A execução deve seguir rigorosamente a sequência lógica:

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
│      └─ Cadastra corte de 1100g a R$ 80/kg; extrai 'corte_id'          │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   Passo B: Rastreabilidade Pública                     │
├────────────────────────────────────────────────────────────────────────┤
│ 04 - Rastreabilidade do Corte                                          │
│      └─ GET /rastreabilidade/:corte_id (Rota pública)                  │
│      └─ Valida árvore genealógica e garante omissão de dados sensíveis │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│              Passo C: Consumidor e Motor Transacional                  │
├────────────────────────────────────────────────────────────────────────┤
│ 05 - Registrar Consumidor                                              │
│      └─ POST /auth/register                                            │
│      └─ Cria consumidor e endereço; extrai 'token_consumidor'          │
│                                                                        │
│ 06 - Criar Pedido                                                      │
│      └─ POST /pedidos (Bearer token_consumidor)                        │
│      └─ Transação atômica reserva o corte físico e gera o pedido       │
│                                                                        │
│ 07 - Validar Bloqueio Otimista (Prevenção de Dupla Venda)              │
│      └─ POST /pedidos (Bearer token_consumidor)                        │
│      └─ Tenta comprar o mesmo 'corte_id' imediatamente                 │
│      └─ Valida HTTP 400 (Corte não disponível)                         │
└────────────────────────────────────────────────────────────────────────┘
```

Para validar a integridade de todo o sistema de uma só vez, utilize o recurso **Run Collection** do Postman. O resultado esperado é a aprovação de 100% das asserções (status 201 de sucesso nas criações e status 400 atestando a eficiência do bloqueio de dupla venda).

---

## 📄 Licença

Este projeto foi desenvolvido para fins acadêmicos como parte do Trabalho de Conclusão de Curso (TCC). Todos os direitos reservados aos autores.
