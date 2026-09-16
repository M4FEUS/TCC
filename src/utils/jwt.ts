import jwt, { SignOptions } from 'jsonwebtoken';

export const gerarToken = (payload: object, expiresIn: SignOptions['expiresIn'] = '1d'): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('A variável de ambiente JWT_SECRET não foi definida.');
  }

  return jwt.sign(payload, secret, { expiresIn });
};

export default gerarToken;
