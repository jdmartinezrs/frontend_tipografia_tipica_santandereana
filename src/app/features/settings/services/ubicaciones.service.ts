import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface Pais { iso2: string; nombre: string; indicativo: string | null }
export interface Departamento { iso: string; nombre: string }
export interface Ciudad { id: number; nombre: string }

/** RF-04 · Listas de ubicación del backend (que consulta CountryStateCity). Guarda en memoria lo ya pedido. */
@Injectable({ providedIn: 'root' })
export class UbicacionesService {
  private http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/ubicaciones`;
  private cache = new Map<string, Observable<unknown>>();

  paises(): Observable<Pais[]> {
    return this.memo('paises', `${this.baseUrl}/paises`);
  }

  departamentos(paisIso2: string): Observable<Departamento[]> {
    return this.memo(`d:${paisIso2}`, `${this.baseUrl}/paises/${encodeURIComponent(paisIso2)}/departamentos`);
  }

  ciudades(paisIso2: string, departamentoIso: string): Observable<Ciudad[]> {
    return this.memo(`c:${paisIso2}:${departamentoIso}`,
      `${this.baseUrl}/paises/${encodeURIComponent(paisIso2)}/departamentos/${encodeURIComponent(departamentoIso)}/ciudades`);
  }

  private memo<T>(key: string, url: string): Observable<T> {
    let cached = this.cache.get(key) as Observable<T> | undefined;
    if (!cached) {
      cached = this.http.get<T>(url).pipe(shareReplay({ bufferSize: 1, refCount: false }));
      this.cache.set(key, cached);
      // Si falla, no se guarda el error: el siguiente intento vuelve a consultar.
      cached.subscribe({ error: () => this.cache.delete(key) });
    }
    return cached;
  }
}
