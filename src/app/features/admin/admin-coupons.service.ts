import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type CouponType = 'PORCENTAJE' | 'FIJO';
export type CouponStatus = 'ACTIVO' | 'INACTIVO' | 'PROGRAMADO' | 'VENCIDO' | 'AGOTADO';
export interface CouponFont { id: number; nombre: string; }

/** Fechas en formato AAAA-MM-DD. `fin` y los límites nulos = sin límite; `tipografias` vacío = todo el carrito. */
export interface AdminCoupon {
  id: number;
  codigo: string;
  tipo: CouponType;
  valor: number;
  inicio: string;
  fin: string | null;
  limiteTotal: number | null;
  limitePorCliente: number | null;
  activo: boolean;
  situacion: CouponStatus;
  usos: number;
  tipografias: CouponFont[];
}

export type CouponForm = Pick<AdminCoupon, 'codigo' | 'tipo' | 'valor' | 'inicio' | 'fin' | 'limiteTotal' | 'limitePorCliente'> & { tipografiaIds: number[] };
export interface AdminCouponPage { items: AdminCoupon[]; page: number; size: number; totalElements: number; totalPages: number; }

/** RF-19 · Gestión de cupones. */
@Injectable({ providedIn: 'root' })
export class AdminCouponsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/cupones`;

  list(q: string, page: number, size: number): Observable<AdminCouponPage> {
    return this.http.get<AdminCouponPage>(this.baseUrl, { params: new HttpParams().set('q', q).set('page', page).set('size', size) });
  }
  save(id: number | null, form: CouponForm): Observable<AdminCoupon> {
    return id == null ? this.http.post<AdminCoupon>(this.baseUrl, form) : this.http.put<AdminCoupon>(`${this.baseUrl}/${id}`, form);
  }
  setActive(id: number, activo: boolean): Observable<AdminCoupon> { return this.http.patch<AdminCoupon>(`${this.baseUrl}/${id}/estado`, { activo }); }
}
