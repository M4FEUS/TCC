import { Request, Response, NextFunction } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';

export interface UsuarioPayload {
  id: string;
  role: string;
  [key: string]: any;
}

declare global {
  namespace Express {
    interface Request {
      user?: UsuarioPayload;
    }
  }
}

export const protegerRota = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      mensagem: 'Acesso negado. Token de autenticação não fornecido ou em formato inválido.',
    });
    return;
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    res.status(401).json({
      mensagem: 'Acesso negado. Token não encontrado.',
    });
    return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    res.status(401).json({
      mensagem: 'Erro de autenticação: JWT_SECRET não configurado no servidor.',
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, secret) as JwtPayload & { id?: string; _id?: string; role?: string };

    const userId = decoded.id || decoded._id;
    const role = decoded.role;

    if (!userId || !role) {
      res.status(401).json({
        mensagem: 'Token inválido: identificador (id) ou perfil (role) ausente.',
      });
      return;
    }

    req.user = {
      id: String(userId),
      role: String(role),
    };

    next();
  } catch (error) {
    res.status(401).json({
      mensagem: 'Token inválido ou expirado.',
    });
    return;
  }
};

export default protegerRota;
