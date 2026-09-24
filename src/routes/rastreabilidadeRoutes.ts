import { Router } from 'express';
import { RastreabilidadeController } from '../controllers/RastreabilidadeController';

const router = Router();

/**
 * @openapi
 * /rastreabilidade/{id}:
 *   get:
 *     summary: Consulta pública do histórico e cadeia de rastreabilidade de um corte
 *     description: Retorna os dados do produtor (origem), do lote de abate (processamento) e do corte (produto final). Não exige autenticação.
 *     tags:
 *       - Rastreabilidade
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID do corte de carne
 *     responses:
 *       200:
 *         description: Histórico de rastreabilidade recuperado com sucesso.
 *       400:
 *         description: ID de corte inválido.
 *       404:
 *         description: Corte não encontrado para rastreabilidade.
 *       500:
 *         description: Erro interno no servidor.
 */
router.get('/:id', RastreabilidadeController.buscarHistorico);

export default router;
