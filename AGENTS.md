# Diretrizes do Projeto — TCC 2: API de Desintermediação e Rastreabilidade

## Stack Tecnológica
- Runtime: Node.js com TypeScript
- Framework: Express.js
- Banco de Dados: MongoDB via Mongoose
- Autenticação: Stateless via JWT (Bearer Token)
- Documentação: Swagger/OpenAPI

## Regras de Negócio e Arquitetura
1. **Modelagem de Coleções:** Produtor, Abate, Corte, Consumidor, Pedido.
2. **Estoque por Peso Real:** Cada documento da coleção `Corte` representa um item único com seu peso exato (`pesoGramas`), preço dinâmico e status (`disponivel`, `reservado`, `vendido`).
3. **Controle de Concorrência:** Operações de reserva e fechamento de pedidos com múltiplos cortes DEVEM utilizar sessões de transação atômica do Mongoose (`startSession()` / `session.withTransaction()`) e estratégia de bloqueio otimista para prevenir dupla venda de itens físicos.
4. **Camadas:**
   - `models/`: apenas schemas e tipagens de documentos Mongoose.
   - `controllers/`: tratamento de requisição, status HTTP e retorno padronizado.
   - `services/`: lógica de negócio, operações de banco e transações.
   - `middlewares/`: validação de token JWT e permissões de perfil (Super Admin, Produtor, Consumidor).

   Gere mensagens de commit curtas e claras baseadas nas alterações fornecidas. O texto deve ser escrito obrigatoriamente em português do Brasil (pt-BR). Use o padrão de Conventional Commits (ex: feat:, fix:, docs:).