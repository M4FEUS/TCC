import { Router } from 'express';
import { CorteController } from '../controllers/CorteController';
import { protegerRota } from '../middlewares/authMiddleware';

const router = Router();

// Protege todas as rotas de Corte exigindo autenticação JWT
router.use(protegerRota);

router.post('/', CorteController.criar);
router.get('/', CorteController.listar);
router.get('/:id', CorteController.buscarPorId);
router.put('/:id', CorteController.atualizar);
router.delete('/:id', CorteController.deletar);

export default router;
