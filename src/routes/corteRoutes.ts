import { Router } from 'express';
import { CorteController } from '../controllers/CorteController';
import { protegerRota } from '../middlewares/authMiddleware';

const router = Router();

// Protege todas as rotas de Corte exigindo autenticação JWT
router.use(protegerRota);

/**
 * @openapi
 * /cortes:
 *   post:
 *     summary: Cadastro de um novo corte de carne (item físico rastreável)
 *     description: Cria um item único na coleção de cortes vinculado a um lote de abate do produtor autenticado. Possui estoque por peso real e controle de versão (__v). Se o precoTotal não for informado, é calculado automaticamente (pesoGramas/1000 * precoPorKg).
 *     tags:
 *       - Cortes
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - abateId
 *               - tipoCarne
 *               - pesoGramas
 *               - precoPorKg
 *             properties:
 *               abateId:
 *                 type: string
 *                 description: ID do lote de abate de origem (deve pertencer ao produtor autenticado).
 *                 example: 6abbc17ef0d12a34567890ab
 *               tipoCarne:
 *                 type: string
 *                 description: Denominação comercial da peça.
 *                 example: Picanha
 *               pesoGramas:
 *                 type: number
 *                 minimum: 1
 *                 description: Peso exato da peça embalada em gramas.
 *                 example: 1100
 *               precoPorKg:
 *                 type: number
 *                 minimum: 0
 *                 description: Valor cobrado por quilo da carne.
 *                 example: 80.00
 *               precoTotal:
 *                 type: number
 *                 description: Valor total da peça (opcional no envio).
 *                 example: 88.00
 *               situacao:
 *                 type: string
 *                 enum: [disponivel, reservado, vendido]
 *                 default: disponivel
 *                 example: disponivel
 *               validoAte:
 *                 type: string
 *                 format: date-time
 *                 description: Data de validade da embalagem a vácuo.
 *                 example: "2026-11-15T00:00:00.000Z"
 *     responses:
 *       201:
 *         description: Corte criado com sucesso e vinculado ao abate.
 *       400:
 *         description: Dados inválidos ou abate não pertence ao produtor autenticado.
 *       401:
 *         description: Acesso negado. Token JWT não fornecido ou inválido.
 *       500:
 *         description: Erro interno ao criar corte.
 *   get:
 *     summary: Listagem de cortes do produtor autenticado
 *     description: Lista todos os cortes vinculados aos lotes de abate do produtor logado, com dados do abate populados e filtros opcionais por situação ou lote.
 *     tags:
 *       - Cortes
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: abateId
 *         schema:
 *           type: string
 *         description: Filtrar cortes por um lote de abate específico
 *       - in: query
 *         name: situacao
 *         schema:
 *           type: string
 *           enum: [disponivel, reservado, vendido]
 *         description: Filtrar pelo status de disponibilidade do corte
 *     responses:
 *       200:
 *         description: Lista de cortes retornada com sucesso.
 *       400:
 *         description: Parâmetro de filtro inválido.
 *       401:
 *         description: Acesso negado. Token JWT não fornecido ou inválido.
 *       500:
 *         description: Erro interno ao listar cortes.
 */
router.post('/', CorteController.criar);
router.get('/', CorteController.listar);

/**
 * @openapi
 * /cortes/{id}:
 *   get:
 *     summary: Busca de corte por ID
 *     description: Retorna os dados completos do corte incluindo as informações populadas do lote de abate associado.
 *     tags:
 *       - Cortes
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID do corte
 *     responses:
 *       200:
 *         description: Dados do corte retornados com sucesso.
 *       400:
 *         description: ID de corte inválido.
 *       401:
 *         description: Acesso negado. Token JWT não fornecido ou inválido.
 *       404:
 *         description: Corte não encontrado para este produtor.
 *       500:
 *         description: Erro interno ao buscar corte.
 *   put:
 *     summary: Atualização de corte
 *     description: Atualiza os dados de um corte existente. Possui checagem de bloqueio otimista contra conflitos concorrentes (__v).
 *     tags:
 *       - Cortes
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID do corte
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               tipoCarne:
 *                 type: string
 *                 example: Picanha Prime
 *               pesoGramas:
 *                 type: number
 *                 example: 1200
 *               precoPorKg:
 *                 type: number
 *                 example: 85.00
 *               precoTotal:
 *                 type: number
 *                 example: 102.00
 *               situacao:
 *                 type: string
 *                 enum: [disponivel, reservado, vendido]
 *               validoAte:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       200:
 *         description: Corte atualizado com sucesso.
 *       400:
 *         description: Dados inválidos ou ID mal formatado.
 *       401:
 *         description: Acesso negado. Token JWT não fornecido ou inválido.
 *       404:
 *         description: Corte não encontrado.
 *       409:
 *         description: Conflito de concorrência otimista (VersionError). O corte foi alterado simultaneamente por outra operação.
 *       500:
 *         description: Erro interno ao atualizar corte.
 *   delete:
 *     summary: Remoção de corte
 *     description: Exclui um corte pertencente aos lotes de abate do produtor autenticado.
 *     tags:
 *       - Cortes
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID do corte
 *     responses:
 *       200:
 *         description: Corte removido com sucesso.
 *       400:
 *         description: ID de corte inválido.
 *       401:
 *         description: Acesso negado. Token JWT não fornecido ou inválido.
 *       404:
 *         description: Corte não encontrado.
 *       500:
 *         description: Erro interno ao deletar corte.
 */
router.get('/:id', CorteController.buscarPorId);
router.put('/:id', CorteController.atualizar);
router.delete('/:id', CorteController.deletar);

export default router;
