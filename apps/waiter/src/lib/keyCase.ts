/**
 * A API Java fala camelCase; as telas deste app foram escritas com os nomes do
 * contrato antigo (snake_case). Estas funções convertem as chaves na borda da
 * camada de API, nos dois sentidos, como o manager já faz.
 *
 * Só objetos simples e arrays são percorridos: FormData, Blob, File, Date e
 * strings já serializadas passam intactos. Valores (inclusive enums como
 * `dine_in`) nunca são alterados, só as chaves.
 */

function camelToSnake(key: string): string {
  return key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

function snakeToCamel(key: string): string {
  return key.replace(/_([a-z0-9])/g, (_, char: string) => char.toUpperCase());
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function convertKeys(value: unknown, convert: (key: string) => string): unknown {
  if (Array.isArray(value)) return value.map((item) => convertKeys(item, convert));
  if (!isPlainObject(value)) return value;
  const result: Record<string, unknown> = {};
  for (const [key, inner] of Object.entries(value)) {
    result[convert(key)] = convertKeys(inner, convert);
  }
  return result;
}

/** Corpo e parâmetros indo para a API. */
export function toCamelKeys<T = any>(value: unknown): T {
  return convertKeys(value, snakeToCamel) as T;
}

/** Resposta vindo da API. */
export function toSnakeKeys<T = any>(value: unknown): T {
  return convertKeys(value, camelToSnake) as T;
}
