import { randomBytes } from 'crypto';

/**
 * Código corto alfanumérico que ve el cliente en el PDF (ej: "xcvg45").
 *
 * Se usan 32 caracteres sin ambigüedad (se excluyen i, l, o, 0 y 1) para que
 * el código se pueda dictar por teléfono sin confusiones. Con 6 caracteres hay
 * 32^6 = ~1.100 millones de combinaciones por tienda.
 */
const CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const CODE_LENGTH = 6;

export function generateDocumentCode(): string {
  // 256 % 32 === 0, así que no hay sesgo en el módulo.
  const bytes = randomBytes(CODE_LENGTH);
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return code;
}
