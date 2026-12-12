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
  variantes?: FontVariant[];
}

export interface FontVariant {
  id?: number;
  archivo?: string;
  nombreArchivo?: string;
  peso: string | number;
  estilo?: string;
  formato?: string;
  precio?: number;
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
}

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
