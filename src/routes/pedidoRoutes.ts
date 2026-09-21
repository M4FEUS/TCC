import { Router } from 'express';
import { PedidoController } from '../controllers/PedidoController';
import { protegerRota } from '../middlewares/authMiddleware';

const router = Router();

// Protege todas as rotas de Pedido exigindo autenticação JWT
router.use(protegerRota);

router.post('/', PedidoController.criar);
router.get('/meus-pedidos', PedidoController.listarMeusPedidos);

export default router;
