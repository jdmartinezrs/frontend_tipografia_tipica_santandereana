/** RF-16 · Compra creada y confirmada por el servidor. Nunca incluye datos de la tarjeta. */
export interface Purchase {
  id: number;
  referencia: string;
  estado: 'PENDIENTE' | 'PAGADA' | 'FALLIDA' | 'CANCELADA';
  total: number;
  metodoPago: 'TARJETA' | 'PSE' | 'NEQUI' | null;
  fecha: string;
  /** `peso` nulo = familia completa. */
  items: { nombre: string; peso: string | null; licencia: string; subtotal: number }[];
  /** RF-19 · Código usado; los `subtotal` van antes de este descuento. */
  cupon: string | null;
  descuento: number;
  /** Solo al crear una compra que se paga en la pasarela. */
  urlPago: string | null;
}
