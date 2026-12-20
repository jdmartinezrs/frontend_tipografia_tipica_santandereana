export interface FontItem {
  id: number | string;
  nombre: string;
  slug: string;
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
