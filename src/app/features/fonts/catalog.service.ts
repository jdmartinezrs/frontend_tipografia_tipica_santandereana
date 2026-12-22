import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CatalogFilterOptions, CatalogFilters, FontCatalogPage, FontDetail, FontItem } from './models/font-item';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/catalogo/tipografias`;

  /** RF-07 · Listado paginado con búsqueda y filtros combinables (solo se envían los que tienen valor). */
  list(q: string, page: number, size: number, filters: CatalogFilters = {}): Observable<FontCatalogPage> {
    let params = new HttpParams().set('q', q).set('page', page).set('size', size);
    for (const [key, value] of Object.entries(filters)) {
      if (value !== null && value !== undefined && value !== '') params = params.set(key, value);
    }
    return this.http.get<unknown>(this.baseUrl, { params }).pipe(map((response) => normalizePage(response, page, size)));
  }

  /** RF-07 RN-6 · Categorías, artistas y rango de precios para los filtros. */
  filterOptions(): Observable<CatalogFilterOptions> {
    return this.http.get<CatalogFilterOptions>(`${environment.apiUrl}/catalogo/filtros`);
  }

  /** RF-09 · Ficha de una fuente publicada. */
  getBySlug(slug: string): Observable<FontDetail> {
    return this.http.get<FontDetail>(`${this.baseUrl}/${encodeURIComponent(slug)}`);
  }
}

function normalizePage(response: unknown, page: number, size: number): FontCatalogPage {
  let payload = response;
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    const data = (payload as Record<string, unknown>)['data'];
    if (data && typeof data === 'object') payload = data;
  }
  if (Array.isArray(payload)) {
    return {
      content: payload.slice(page * size, (page + 1) * size) as FontItem[],
      totalPages: Math.max(1, Math.ceil(payload.length / size)),
      totalElements: payload.length,
      number: page,
      size,
    };
  }
  if (!payload || typeof payload !== 'object') throw new Error('El catálogo devolvió una respuesta no reconocida.');
  const result = payload as Record<string, unknown>;
  const content = result['content'] ?? result['items'] ?? result['tipografias'];
  if (!Array.isArray(content)) throw new Error('El catálogo devolvió una respuesta no reconocida.');
  const totalElements = asNumber(result['totalElements'] ?? result['total_elements'] ?? result['total']);
  const totalPages = asNumber(result['totalPages'] ?? result['total_pages']) ?? (totalElements == null ? Math.ceil(content.length / size) : Math.ceil(totalElements / size));
  return {
    content: content as FontItem[],
    totalPages: Math.max(1, totalPages),
    totalElements,
    number: asNumber(result['number'] ?? result['page']) ?? page,
    size: asNumber(result['size'] ?? result['pageSize']) ?? size,
  };
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return undefined;
}
