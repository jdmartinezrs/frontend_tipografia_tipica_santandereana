import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AdminFont,
  ArtistOption,
  CategoryOption,
  CreateAdminFont,
  FontStatus,
  FontPrices,
  FreeFontChange,
  PageResponse,
  VariantUploadResponse,
} from './admin-fonts.models';

@Injectable({ providedIn: 'root' })
export class AdminFontsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin`;

  list(q: string, page: number, size: number): Observable<PageResponse<AdminFont>> {
    const params = new HttpParams().set('q', q).set('page', page).set('size', size);
    return this.http.get<unknown>(`${this.baseUrl}/tipografias`, { params }).pipe(map((response) => normalizeFontPage(response, page, size)));
  }

  get(id: number): Observable<AdminFont> {
    return this.http.get<AdminFont>(`${this.baseUrl}/tipografias/${id}`);
  }

  create(font: CreateAdminFont): Observable<AdminFont> {
    return this.http.post<AdminFont>(`${this.baseUrl}/tipografias`, font);
  }

  uploadVariants(id: number, files: File[], precio?: number, precios?: Record<string, number>): Observable<VariantUploadResponse> {
    const data = new FormData();
    files.forEach((file) => data.append('files', file));
    if (precio !== undefined) data.append('precio', String(precio));
    if (precios && Object.keys(precios).length) data.append('precios', JSON.stringify(precios));
    return this.http.post<VariantUploadResponse>(`${this.baseUrl}/tipografias/${id}/variantes`, data);
  }

  setStatus(id: number, estado: FontStatus): Observable<AdminFont> {
    return this.http.patch<AdminFont>(`${this.baseUrl}/tipografias/${id}/estado`, { estado });
  }

  setFree(id: number, change: FreeFontChange): Observable<AdminFont> {
    return this.http.patch<AdminFont>(`${this.baseUrl}/tipografias/${id}/gratuita`, change);
  }

  setPrices(id: number, prices: FontPrices): Observable<AdminFont> {
    return this.http.put<AdminFont>(`${this.baseUrl}/tipografias/${id}/precios`, prices);
  }

  listArtists(): Observable<ArtistOption[]> {
    return this.http.get<ArtistOption[]>(`${this.baseUrl}/artistas`);
  }

  listCategories(): Observable<CategoryOption[]> {
    return this.http.get<CategoryOption[]>(`${this.baseUrl}/categorias`);
  }
}

function normalizeFontPage(response: unknown, requestedPage: number, requestedSize: number): PageResponse<AdminFont> {
  let payload: unknown = response;
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    const object = payload as Record<string, unknown>;
    // A few API deployments wrap the actual page in `data`.
    if (object['data'] && typeof object['data'] === 'object') payload = object['data'];
  }

  if (Array.isArray(payload)) {
    return {
      content: payload.slice(requestedPage * requestedSize, (requestedPage + 1) * requestedSize) as AdminFont[],
      totalPages: Math.max(1, Math.ceil(payload.length / requestedSize)),
      totalElements: payload.length,
      number: requestedPage,
      size: requestedSize,
    };
  }

  if (!payload || typeof payload !== 'object') throw new Error('El servidor devolvió un formato de fuentes no reconocido.');
  const pageObject = payload as Record<string, unknown>;
  const rows = pageObject['content'] ?? pageObject['items'] ?? pageObject['tipografias'] ?? pageObject['fuentes'];
  if (!Array.isArray(rows)) throw new Error('El servidor devolvió un formato de fuentes no reconocido.');

  const totalElements = numericValue(pageObject['totalElements'] ?? pageObject['total_elements'] ?? pageObject['total'] ?? pageObject['totalRegistros']);
  const reportedPages = numericValue(pageObject['totalPages'] ?? pageObject['total_pages'] ?? pageObject['totalPaginas'] ?? pageObject['pageCount']);
  const totalPages = reportedPages ?? (totalElements != null ? Math.ceil(totalElements / requestedSize) : Math.ceil(rows.length / requestedSize));
  return {
    content: rows as AdminFont[],
    totalPages: Math.max(1, totalPages),
    totalElements,
    number: numericValue(pageObject['number'] ?? pageObject['page']) ?? requestedPage,
    size: numericValue(pageObject['size'] ?? pageObject['pageSize']) ?? requestedSize,
  };
}

function numericValue(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return undefined;
}
