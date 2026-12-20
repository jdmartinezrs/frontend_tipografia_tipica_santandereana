import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface Politica { version: string; vigenteDesde: string; }
export interface ConsentimientoItem { tipo: 'TRATAMIENTO' | 'MARKETING'; versionPolitica: string; aceptado: boolean; fecha: string; }
export interface Privacidad {
  versionVigente: string;
  versionAceptada: string | null;
  aceptadaEn: string | null;
  requiereAceptar: boolean;
  marketing: boolean;
  historial: ConsentimientoItem[];
}

/** RNF-01 · Política de tratamiento de datos y derechos del titular. */
@Injectable({ providedIn: 'root' })
export class PrivacyService {
  private http = inject(HttpClient);
  private api = environment.apiUrl;

  politica() { return this.http.get<Politica>(`${this.api}/privacidad/politica`); }
  estado() { return this.http.get<Privacidad>(`${this.api}/usuarios/me/privacidad`); }
  aceptar(version: string) { return this.http.post<Privacidad>(`${this.api}/usuarios/me/consentimiento`, { version }); }
  marketing(acepta: boolean) { return this.http.put<Privacidad>(`${this.api}/usuarios/me/marketing`, { acepta }); }
  datos() { return this.http.get(`${this.api}/usuarios/me/datos`, { responseType: 'blob' }); }
  eliminarCuenta(password: string) { return this.http.delete<void>(`${this.api}/usuarios/me`, { body: { password } }); }
}
