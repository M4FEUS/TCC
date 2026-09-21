import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';

const router = Router();

// Rota de Login (POST /auth/login)
router.post('/login', AuthController.login);

// Rota de Registro (POST /auth/register e POST /auth/registro)
router.post('/register', AuthController.register);
router.post('/registro', AuthController.register);

export default router;
