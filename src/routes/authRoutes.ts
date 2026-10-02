import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';

const router = Router();

/**
 * @openapi
 * /auth/login:
 *   post:
 *     summary: Autenticação de usuário (Produtor ou Consumidor)
 *     description: Realiza o login validando credenciais (email e senha) e retorna o token JWT para acesso às rotas protegidas da API.
 *     tags:
 *       - Autenticação
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - senha
 *               - tipoUsuario
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: produtor@email.com
 *               senha:
 *                 type: string
 *                 format: password
 *                 example: "123456"
 *               tipoUsuario:
 *                 type: string
 *                 enum: [produtor, consumidor]
 *                 example: produtor
 *     responses:
 *       200:
 *         description: Login realizado com sucesso. Retorna o token JWT e dados do usuário autenticado.
 *       400:
 *         description: Campos obrigatórios ausentes ou tipoUsuario inválido.
 *       401:
 *         description: Credenciais inválidas (email ou senha incorretos).
 *       500:
 *         description: Erro interno ao processar o login.
 */
router.post('/login', AuthController.login);

/**
 * @openapi
 * /auth/register:
 *   post:
 *     summary: Registro de novo Produtor ou Consumidor
 *     description: Realiza o cadastro de um novo usuário. Se 'tipoUsuario' for 'consumidor', o campo 'enderecoEntrega' é obrigatório. Se for 'produtor', pode ser informado o campo opcional 'localizacao'.
 *     tags:
 *       - Autenticação
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nome
 *               - email
 *               - senha
 *               - tipoUsuario
 *             properties:
 *               nome:
 *                 type: string
 *                 example: Fazenda Esperança
 *               email:
 *                 type: string
 *                 format: email
 *                 example: contato@fazendaesperanca.com
 *               senha:
 *                 type: string
 *                 format: password
 *                 example: "123456"
 *               tipoUsuario:
 *                 type: string
 *                 enum: [produtor, consumidor]
 *                 example: produtor
 *               telefone:
 *                 type: string
 *                 example: "(45) 99999-8888"
 *               localizacao:
 *                 type: string
 *                 description: Localização geográfica ou município da propriedade (específico para produtores).
 *                 example: Cascavel - PR
 *               enderecoEntrega:
 *                 type: string
 *                 description: Endereço completo para entrega física das carnes (obrigatório para consumidores).
 *                 example: Rua das Palmeiras, 123 - Centro, Curitiba - PR
 *     responses:
 *       201:
 *         description: Usuário cadastrado com sucesso. Retorna dados do perfil e token JWT.
 *       400:
 *         description: Campos obrigatórios ausentes ou tipoUsuario inválido.
 *       409:
 *         description: E-mail já cadastrado no sistema.
 *       500:
 *         description: Erro interno ao processar o registro.
 */
router.post('/register', AuthController.register);
router.post('/registro', AuthController.register);

export default router;
