import { LicenseOption, Variante } from '../../fonts/models/font-item';

/** RF-12 a RF-15 · Todos los valores los calcula el backend. */
export interface CartItem {
  id: number;
  tipo: 'PESO' | 'FAMILIA';
  tipografiaId: number;
  nombre: string;
  slug: string;
  artista: string;
  pesos: Variante[];
  formatos: string[];
  licenciaId: number;
  precioBase: number;
  /** Suma de los pesos por separado; null si la familia no ahorra. */
  precioAnterior: number | null;
  porcentajeAhorro: number;
  precioLicencia: number;
  subtotal: number;
  /** Si tiene texto, el producto no se puede comprar y no suma. */
  aviso: string | null;
}

export interface FamilySuggestion {
  tipografiaId: number;
  nombre: string;
  pesosElegidos: number;
  pesosFamilia: number;
  licenciaId: number;
  totalPesos: number;
  totalFamilia: number;
  ahorro: number;
}

export interface Cart {
  items: CartItem[];
  sugerencias: FamilySuggestion[];
  resumen: { fuentes: number; productos: number; licencias: number; ahorro: number; total: number };
  licencias: LicenseOption[];
}

/** Solo identificadores: nunca se envían precios (RF-15). */
export interface AddToCart { tipografiaId: number; licenciaId: number; varianteIds?: number[]; familia?: true; }
