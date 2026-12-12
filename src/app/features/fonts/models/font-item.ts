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
