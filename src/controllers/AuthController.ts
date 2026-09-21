import { Request, Response } from 'express';
import Produtor from '../models/Produtor';
import Consumidor from '../models/Consumidor';
import { gerarToken } from '../utils/jwt';
import { compararSenha, criptografarSenha } from '../utils/password';

/**
 * Controller responsável pelos fluxos de autenticação (Login e Registro)
 * de Produtores e Consumidores.
 */
export class AuthController {
  /**
   * Realiza o login de Produtor ou Consumidor.
   *
   * Rota: POST /auth/login
   * Body esperado:
   * - email: string
   * - senha: string
   * - tipoUsuario: 'produtor' | 'consumidor'
   */
  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, senha, tipoUsuario } = req.body;

      if (!email || !senha || !tipoUsuario) {
        res.status(400).json({
          mensagem: 'Os campos email, senha e tipoUsuario são obrigatórios.',
        });
        return;
      }

      const tipo = String(tipoUsuario).toLowerCase().trim();
      if (tipo !== 'produtor' && tipo !== 'consumidor') {
        res.status(400).json({
          mensagem: 'O campo tipoUsuario deve ser "produtor" ou "consumidor".',
        });
        return;
      }

      const emailNormalizado = String(email).toLowerCase().trim();

      // Busca o usuário na coleção correspondente
      const usuario =
        tipo === 'produtor'
          ? await Produtor.findOne({ email: emailNormalizado })
          : await Consumidor.findOne({ email: emailNormalizado });

      // Caso não encontre ou a senha seja inválida, retorna HTTP 401
      if (!usuario) {
        res.status(401).json({
          mensagem: 'Credenciais inválidas.',
        });
        return;
      }

      const senhaValida = await compararSenha(senha, usuario.senhaCriptografada);
      if (!senhaValida) {
        res.status(401).json({
          mensagem: 'Credenciais inválidas.',
        });
        return;
      }

      // Gera o token JWT via gerarToken contendo no payload: { id: usuario._id, role: tipoUsuario }
      const token = gerarToken({
        id: usuario._id,
        role: tipo,
      });

      // Remove a senha criptografada antes de retornar os dados
      const usuarioObj = usuario.toObject();
      delete (usuarioObj as any).senhaCriptografada;

      res.status(200).json({
        mensagem: 'Login realizado com sucesso.',
        usuario: usuarioObj,
        token,
      });
    } catch (error) {
      console.error('Erro no fluxo de login:', error);
      res.status(500).json({
        mensagem: 'Erro interno ao processar o login.',
      });
    }
  }

  /**
   * Realiza o registro de um novo Produtor ou Consumidor.
   *
   * Rota: POST /auth/register
   * Body esperado:
   * - nome: string
   * - email: string
   * - senha: string
   * - tipoUsuario: 'produtor' | 'consumidor'
   * - telefone?: string
   * - localizacao?: string (para Produtor)
   * - enderecoEntrega?: string (para Consumidor, obrigatório)
   */
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const { nome, email, senha, tipoUsuario, telefone, localizacao, enderecoEntrega } = req.body;

      if (!nome || !email || !senha || !tipoUsuario) {
        res.status(400).json({
          mensagem: 'Os campos nome, email, senha e tipoUsuario são obrigatórios.',
        });
        return;
      }

      const tipo = String(tipoUsuario).toLowerCase().trim();
      if (tipo !== 'produtor' && tipo !== 'consumidor') {
        res.status(400).json({
          mensagem: 'O campo tipoUsuario deve ser "produtor" ou "consumidor".',
        });
        return;
      }

      if (tipo === 'consumidor' && !enderecoEntrega) {
        res.status(400).json({
          mensagem: 'O campo enderecoEntrega é obrigatório para consumidor.',
        });
        return;
      }

      const emailNormalizado = String(email).toLowerCase().trim();

      // Verifica se o e-mail já está em uso em qualquer uma das coleções
      const produtorExistente = await Produtor.findOne({ email: emailNormalizado });
      const consumidorExistente = await Consumidor.findOne({ email: emailNormalizado });

      if (produtorExistente || consumidorExistente) {
        res.status(409).json({
          mensagem: 'Já existe um usuário cadastrado com este email.',
        });
        return;
      }

      // Gera o hash da senha utilizando bcryptjs (custo 10)
      const senhaCriptografada = await criptografarSenha(senha);

      let novoUsuario;
      if (tipo === 'produtor') {
        novoUsuario = await Produtor.create({
          nome: String(nome).trim(),
          email: emailNormalizado,
          senhaCriptografada,
          telefone: telefone ? String(telefone).trim() : undefined,
          localizacao: localizacao ? String(localizacao).trim() : undefined,
        });
      } else {
        novoUsuario = await Consumidor.create({
          nome: String(nome).trim(),
          email: emailNormalizado,
          senhaCriptografada,
          telefone: telefone ? String(telefone).trim() : undefined,
          enderecoEntrega: String(enderecoEntrega).trim(),
        });
      }

      // Gera o token JWT para o novo usuário
      const token = gerarToken({
        id: novoUsuario._id,
        role: tipo,
      });

      const usuarioObj = novoUsuario.toObject();
      delete (usuarioObj as any).senhaCriptografada;

      res.status(201).json({
        mensagem: 'Usuário cadastrado com sucesso.',
        usuario: usuarioObj,
        token,
      });
    } catch (error) {
      console.error('Erro no fluxo de registro:', error);
      res.status(500).json({
        mensagem: 'Erro interno ao realizar cadastro.',
      });
    }
  }
}

export const login = AuthController.login;
export const register = AuthController.register;
export default AuthController;
