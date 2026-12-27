import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Purchase } from '../models/purchase';

const CHECKOUT = 'https://checkout.wompi.co/';

/** RF-16 · Los datos de pago se escriben en Wompi, nunca en esta aplicación. */
@Injectable({ providedIn: 'root' })
export class PurchaseService {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);
  private readonly url = `${environment.apiUrl}/compras`;

  /** `total` es el que se mostró: el servidor solo lo compara con el suyo. */
  start(total: number): Observable<Purchase> { return this.http.post<Purchase>(this.url, { total }); }
  confirm(transaccionId: string): Observable<Purchase> { return this.http.post<Purchase>(`${this.url}/confirmar`, { transaccionId }); }
  get(id: string): Observable<Purchase> { return this.http.get<Purchase>(`${this.url}/${encodeURIComponent(id)}`); }

  /** Solo sale hacia la pasarela; cualquier otra dirección se rechaza. */
  goToCheckout(url: string): boolean {
    if (!url.startsWith(CHECKOUT)) return false;
    this.document.location.assign(url);
    return true;
  }
}
