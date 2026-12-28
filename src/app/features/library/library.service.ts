import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, from, map, Observable, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

/** RF-23 · Compra pagada. `subtotal` de cada fuente es antes del cupón. */
export interface LibraryPurchase {
  id: number;
  referencia: string;
  fecha: string;
  metodoPago: 'TARJETA' | 'PSE' | 'NEQUI' | null;
  total: number;
  cupon: string | null;
  descuento: number;
  fuentes: LibraryFont[];
}

export interface LibraryFont {
  id: number;
  nombre: string;
  slug: string;
  artista: string;
  enCatalogo: boolean;
  familia: boolean;
  licencia: string;
  subtotal: number;
  /** Agregados a la familia después de la compra: no están incluidos. */
  pesosNuevos: number;
  pesos: LibraryWeight[];
}

export interface LibraryWeight {
  id: number;
  peso: string;
  grosor: number;
  estilo: string;
  previewUrl: string | null;
  archivos: { id: number; formato: string; nombre: string }[];
}

@Injectable({ providedIn: 'root' })
export class LibraryService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/mis-fuentes`;

  list(): Observable<LibraryPurchase[]> { return this.http.get<LibraryPurchase[]>(this.url); }

  /** RF-24 · Sin `fileId` descarga todo el producto en ZIP. */
  download(fontId: number, fileId?: number): Observable<Blob> {
    return this.http.get(`${this.url}/${fontId}/descarga`, { responseType: 'blob', params: fileId === undefined ? {} : { archivo: fileId } })
      .pipe(catchError((e: HttpErrorResponse) => this.readable(e)));
  }

  /** Al pedir un archivo, el mensaje de error también llega como archivo. */
  private readable(e: HttpErrorResponse): Observable<never> {
    if (!(e.error instanceof Blob)) return throwError(() => e);
    return from(e.error.text()).pipe(
      map((text) => { try { return JSON.parse(text) as unknown; } catch { return null; } }),
      switchMap((error) => throwError(() => new HttpErrorResponse({ error, status: e.status, statusText: e.statusText, url: e.url ?? undefined }))),
    );
  }
}
