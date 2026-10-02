import { Router } from 'express';
import { PedidoController } from '../controllers/PedidoController';
import { protegerRota } from '../middlewares/authMiddleware';

const router = Router();

// Protege todas as rotas de Pedido exigindo autenticação JWT
router.use(protegerRota);

/**
 * @openapi
 * /pedidos:
 *   post:
 *     summary: Criação transacional de pedido (compra de cortes com bloqueio otimista)
 *     description: Cria um pedido fechando a reserva dos cortes solicitados. Utiliza transação atômica do Mongoose (session.withTransaction) e controle de concorrência por bloqueio otimista (__v) para prevenir dupla venda de itens físicos.
 *     tags:
 *       - Pedidos
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - produtorId
 *               - cortesIds
 *               - enderecoEntrega
 *             properties:
 *               produtorId:
 *                 type: string
 *                 description: ID do produtor responsável pelos cortes.
 *                 example: 6abbc149e0b12a34567890aa
 *               cortesIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Lista de IDs dos cortes de carne que compõem o pedido.
 *                 example: ["6abbc1b4f0d12a34567890cc"]
 *               enderecoEntrega:
 *                 type: string
 *                 description: Endereço completo para entrega da encomenda.
 *                 example: Rua das Palmeiras, 123 - Cascavel, PR
 *     responses:
 *       201:
 *         description: Pedido criado com sucesso e cortes reservados (situação pendente).
 *       400:
 *         description: Um ou mais cortes já foram vendidos/reservados ou dados inválidos (transação abortada).
 *       401:
 *         description: Acesso negado. Token JWT não fornecido ou inválido.
 *       500:
 *         description: Erro interno ao processar a criação do pedido.
 */
router.post('/', PedidoController.criar);

/**
 * @openapi
 * /pedidos/meus-pedidos:
 *   get:
 *     summary: Listagem de pedidos do consumidor autenticado
 *     description: Retorna o histórico de pedidos realizados pelo consumidor logado (extraído de req.user.id), populando todos os dados dos cortes comprados.
 *     tags:
 *       - Pedidos
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de pedidos do consumidor retornada com sucesso.
 *       401:
 *         description: Acesso negado. Token JWT não fornecido ou inválido.
 *       500:
 *         description: Erro interno ao listar pedidos.
 */
router.get('/meus-pedidos', PedidoController.listarMeusPedidos);

export default router;
