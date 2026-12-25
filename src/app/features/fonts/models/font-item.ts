export interface FontItem {
  id: number | string;
  nombre: string;
  slug: string;
  artistaId?: number;
  artista: string;
  categoria: string;
  precioDesde: number;
  previewUrl: string | null;
  totalVariantes: number;
  variantes?: Variante[];
}

export interface Variante {
  id: number;
  peso: string;
  grosor: number;
  estilo: 'NORMAL' | 'ITALICA';
  previewUrl: string | null;
}

/** RF-09 · Peso disponible con su precio y formatos. */
export interface WeightOption extends Variante { precio: number; formatos: string[]; }

export interface LicenseOption { id: number; tipo: string; descripcion: string; precioExtra: number; }

/** RF-09 · Ficha de una fuente. `familia` es null si hay un solo peso o no se vende completa. */
export interface FontDetail {
  id: number;
  nombre: string;
  slug: string;
  descripcion: string | null;
  artista: string;
  artistaInfo: { id: number; nombre: string; pais: string | null; biografia: string | null; fotoUrl: string | null };
  categoria: string;
  precioFamilia: number | null;
  variantes: WeightOption[];
  familia: { precio: number; sumaPesos: number; ahorro: number; porcentajeAhorro: number } | null;
  licencias: LicenseOption[];
}

export interface FontCatalogPage {
  content: FontItem[];
  totalPages: number;
  totalElements?: number;
  number?: number;
  size?: number;
}

/** RF-07 · Filtros combinables del catálogo; los vacíos no se envían. */
export interface CatalogFilters {
  categoriaId?: number | null;
  artistaId?: number | null;
  precioMin?: number | null;
  precioMax?: number | null;
}

export interface FilterOption { id: number; nombre: string; }

/** RF-07 RN-6 · Opciones de los filtros (solo de fuentes publicadas). */
export interface CatalogFilterOptions {
  categorias: FilterOption[];
  artistas: FilterOption[];
  precioMin: number | null;
  precioMax: number | null;
}
