/** Precio en formato colombiano: $1.250 */
export function formatPrice(value: number): string { return `$${value.toLocaleString('es-CO')}`; }

/** Fuentes gratuitas RN-8 · Para precios de productos; los totales usan formatPrice. */
export function priceOrFree(value: number): string { return value === 0 ? 'Gratis' : formatPrice(value); }
