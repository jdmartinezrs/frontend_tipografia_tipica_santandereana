export type FontStatus = 'PUBLICADA' | 'OCULTA';
export type VariantUploadStatus = 'CREADO' | 'ACTUALIZADO' | 'RECHAZADO';

export interface AdminFont {
  id: number;
  nombre: string;
  descripcion?: string | null;
  artistaId?: number;
  artista?: string | { id?: number; nombre: string };
  artistaNombre?: string;
  categoriaId?: number;
  categoria?: string | { id?: number; nombre: string };
  estado: FontStatus;
  precioFamilia?: number | null;
  gratuita?: boolean;
  variantes?: FontVariant[];
}

export interface FontVariant {
  id?: number;
  archivo?: string;
  nombreArchivo?: string;
  peso: string | number;
  estilo?: string;
  formato?: string;
  /** Sin precio en las fuentes gratuitas. */
  precio?: number | null;
  tienePreview?: boolean;
  estado?: VariantUploadStatus;
  motivo?: string;
  aviso?: string;
}

export interface PageResponse<T> {
  content: T[];
  totalPages: number;
  totalElements?: number;
  number?: number;
  size?: number;
}

export interface ArtistOption {
  id: number;
  nombre: string;
}

export interface CategoryOption {
  id: number;
  nombre: string;
}

export interface CreateAdminFont {
  nombre: string;
  descripcion?: string;
  artistaId: number;
  categoriaId: number;
  precioFamilia?: number;
  gratuita?: boolean;
}

/** Al quitar la marca, `precio` se aplica a los pesos que no tengan uno. */
export interface FreeFontChange { gratuita: boolean; precio?: number; precioFamilia?: number; }

/** `pesos` trae solo los que cambian; `precioFamilia` null quita la oferta de familia. */
export interface FontPrices { pesos: { id: number; precio: number }[]; precioFamilia: number | null; }

export interface VariantUploadResult {
  archivo: string;
  estado: VariantUploadStatus;
  peso?: string | number;
  estilo?: string;
  formato?: string;
  motivo?: string;
  aviso?: string;
  tienePreview: boolean;
}

export interface VariantUploadResponse {
  resultados: VariantUploadResult[];
}
