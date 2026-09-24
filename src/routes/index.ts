import { Router } from 'express';
import authRoutes from './authRoutes';
import abateRoutes from './abateRoutes';
import corteRoutes from './corteRoutes';
import pedidoRoutes from './pedidoRoutes';
import rastreabilidadeRoutes from './rastreabilidadeRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/abates', abateRoutes);
router.use('/cortes', corteRoutes);
router.use('/pedidos', pedidoRoutes);
router.use('/rastreabilidade', rastreabilidadeRoutes);

export default router;
