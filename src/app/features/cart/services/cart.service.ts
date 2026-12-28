import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AddToCart, Cart } from '../models/cart';

/** RF-12 a RF-15 · Carrito guardado en el servidor; el encabezado y la página comparten este estado. */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/carrito`;
  private lastRequest = 0;

  private readonly state = signal<Cart | null>(null);
  readonly cart = this.state.asReadonly();
  readonly fontCount = computed(() => this.state()?.resumen.fuentes ?? 0);

  load(): Observable<Cart> { return this.keep(this.http.get<Cart>(this.url)); }
  add(item: AddToCart): Observable<Cart> { return this.keep(this.http.post<Cart>(`${this.url}/items`, item)); }
  changeLicense(itemId: number, licenciaId: number): Observable<Cart> {
    return this.keep(this.http.patch<Cart>(`${this.url}/items/${itemId}`, { licenciaId }));
  }
  remove(itemId: number): Observable<Cart> { return this.keep(this.http.delete<Cart>(`${this.url}/items/${itemId}`)); }

  /** RF-19 · Solo viaja el código: el descuento lo calcula el servidor. */
  applyCoupon(codigo: string): Observable<Cart> { return this.keep(this.http.post<Cart>(`${this.url}/cupon`, { codigo })); }
  removeCoupon(): Observable<Cart> { return this.keep(this.http.delete<Cart>(`${this.url}/cupon`)); }

  /** Al cambiar de usuario: olvida el carrito y descarta las respuestas que sigan en camino. */
  clear(): void { this.lastRequest++; this.state.set(null); }

  /** Una respuesta atrasada no puede pisar a otra más reciente. */
  private keep(request: Observable<Cart>): Observable<Cart> {
    const id = ++this.lastRequest;
    return request.pipe(tap((cart) => { if (id === this.lastRequest) this.state.set(cart); }));
  }
}
