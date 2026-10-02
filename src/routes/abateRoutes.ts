import { Router } from 'express';
import { AbateController } from '../controllers/AbateController';
import { protegerRota } from '../middlewares/authMiddleware';

const router = Router();

// Protege todas as rotas de Abate exigindo autenticação JWT
router.use(protegerRota);

/**
 * @openapi
 * /abates:
 *   post:
 *     summary: Cadastro de um novo lote de abate
 *     description: Registra um novo lote de abate vinculado automaticamente ao produtor autenticado extraído do token JWT.
 *     tags:
 *       - Abates
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - codigoLote
 *               - dataAbate
 *               - qtdAnimais
 *               - pesoTotalKg
 *             properties:
 *               codigoLote:
 *                 type: string
 *                 example: LOTE-2026-01
 *               dataAbate:
 *                 type: string
 *                 format: date-time
 *                 example: "2026-09-29T10:00:00.000Z"
 *               qtdAnimais:
 *                 type: integer
 *                 minimum: 1
 *                 example: 10
 *               pesoTotalKg:
 *                 type: number
 *                 minimum: 0
 *                 example: 2850.5
 *               observacoes:
 *                 type: string
 *                 example: Lote de novilhos precoces Nelore
 *     responses:
 *       201:
 *         description: Lote de abate criado com sucesso.
 *       400:
 *         description: Dados inválidos ou erro de validação do Mongoose.
 *       401:
 *         description: Acesso negado. Token JWT não fornecido ou inválido.
 *       500:
 *         description: Erro interno ao criar abate.
 *   get:
 *     summary: Listagem dos lotes de abate do produtor
 *     description: Retorna todos os abates cadastrados pelo produtor autenticado, ordenados do mais recente para o mais antigo.
 *     tags:
 *       - Abates
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de abates retornada com sucesso.
 *       401:
 *         description: Acesso negado. Token JWT não fornecido ou inválido.
 *       500:
 *         description: Erro interno ao listar abates.
 */
router.post('/', AbateController.criar);
router.get('/', AbateController.listar);

/**
 * @openapi
 * /abates/{id}:
 *   get:
 *     summary: Busca de abate por ID
 *     description: Retorna os detalhes de um abate específico, garantindo isolamento multi-tenant (o abate deve pertencer ao produtor autenticado).
 *     tags:
 *       - Abates
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID do abate
 *     responses:
 *       200:
 *         description: Dados do abate retornados com sucesso.
 *       400:
 *         description: ID de abate inválido.
 *       401:
 *         description: Acesso negado. Token JWT não fornecido ou inválido.
 *       404:
 *         description: Abate não encontrado para este produtor.
 *       500:
 *         description: Erro interno ao buscar abate.
 *   put:
 *     summary: Atualização de lote de abate
 *     description: Atualiza os dados de um lote de abate existente do produtor autenticado.
 *     tags:
 *       - Abates
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID do abate
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               codigoLote:
 *                 type: string
 *                 example: LOTE-2026-01-REV
 *               dataAbate:
 *                 type: string
 *                 format: date-time
 *               qtdAnimais:
 *                 type: integer
 *               pesoTotalKg:
 *                 type: number
 *               observacoes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Abate atualizado com sucesso.
 *       400:
 *         description: ID inválido ou falha de validação dos campos.
 *       401:
 *         description: Acesso negado. Token JWT não fornecido ou inválido.
 *       404:
 *         description: Abate não encontrado.
 *       500:
 *         description: Erro interno ao atualizar abate.
 *   delete:
 *     summary: Remoção de lote de abate
 *     description: Remove o registro de abate pertencente ao produtor autenticado.
 *     tags:
 *       - Abates
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID do abate
 *     responses:
 *       200:
 *         description: Abate deletado com sucesso.
 *       400:
 *         description: ID de abate inválido.
 *       401:
 *         description: Acesso negado. Token JWT não fornecido ou inválido.
 *       404:
 *         description: Abate não encontrado.
 *       500:
 *         description: Erro interno ao deletar abate.
 */
router.get('/:id', AbateController.buscarPorId);
router.put('/:id', AbateController.atualizar);
router.delete('/:id', AbateController.deletar);

export default router;
