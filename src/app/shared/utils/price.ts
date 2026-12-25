/** Precio en formato colombiano: $1.250 */
export function formatPrice(value: number): string { return `$${value.toLocaleString('es-CO')}`; }
