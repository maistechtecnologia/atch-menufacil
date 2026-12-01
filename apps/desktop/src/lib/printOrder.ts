/**
 * O cupom (print_receipt, em Rust) lê order_number e table_number como texto.
 * A API Java manda números, e o serde recusa o pedido inteiro ("expected a string").
 */
export function orderJsonParaImpressao(order: unknown): string {
  const parsed = typeof order === 'string' ? JSON.parse(order) : order;
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return JSON.stringify(parsed);
  }
  const copia: Record<string, unknown> = { ...(parsed as Record<string, unknown>) };
  for (const campo of ['order_number', 'table_number']) {
    const valor = copia[campo];
    if (typeof valor === 'number') copia[campo] = String(valor);
  }
  return JSON.stringify(copia);
}
