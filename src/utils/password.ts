import bcrypt from 'bcryptjs';

/**
 * Gera o salt e retorna o hash da senha com fator de custo 10.
 *
 * @param senha - Senha em texto puro a ser criptografada.
 * @returns Promessa com o hash da senha gerada.
 */
export async function criptografarSenha(senha: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(senha, salt);
}

/**
 * Compara o texto puro com o hash persistido e retorna um booleano.
 *
 * @param senha - Senha em texto puro para validação.
 * @param hash - Hash previamente persistido.
 * @returns Promessa com o booleano indicando correspondência.
 */
export async function compararSenha(senha: string, hash: string): Promise<boolean> {
  return bcrypt.compare(senha, hash);
}
