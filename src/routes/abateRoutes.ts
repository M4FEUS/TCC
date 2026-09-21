import { Router } from 'express';
import { AbateController } from '../controllers/AbateController';
import { protegerRota } from '../middlewares/authMiddleware';

const router = Router();

// Protege todas as rotas de Abate exigindo autenticação JWT
router.use(protegerRota);

router.post('/', AbateController.criar);
router.get('/', AbateController.listar);
router.get('/:id', AbateController.buscarPorId);
router.put('/:id', AbateController.atualizar);
router.delete('/:id', AbateController.deletar);

export default router;
