import { Router } from 'express';
import authRoutes from './authRoutes';
import abateRoutes from './abateRoutes';
import corteRoutes from './corteRoutes';
import pedidoRoutes from './pedidoRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/abates', abateRoutes);
router.use('/cortes', corteRoutes);
router.use('/pedidos', pedidoRoutes);

export default router;
