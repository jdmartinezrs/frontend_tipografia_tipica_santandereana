import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { Usuario } from '../../auth/services/auth.service';

export type TipoCliente = 'PERSONA' | 'EMPRESA' | 'AGENCIA';

/** Edición parcial: solo se envían los campos que cambiaron. En apellidos y teléfono, '' borra el valor. */
export interface ProfileUpdateRequest {
  nombre?: string;
  apellidos?: string;
  email?: string;
  tipoCliente?: TipoCliente;
  telefono?: string;
  ubicacion?: { paisIso2: string; departamentoIso: string; ciudadId: number };
  passwordActual?: string;
}

/** RF-04 · Edición parcial del propio perfil (PATCH /api/usuarios/me). */
@Injectable({ providedIn: 'root' })
export class ProfileService {
  private http = inject(HttpClient);

  update(request: ProfileUpdateRequest) {
    return this.http.patch<Usuario>(`${environment.apiUrl}/usuarios/me`, request);
  }

  /** RF-05 · Sube o reemplaza la foto de perfil (multipart, campo "foto"). */
  uploadPhoto(foto: Blob) {
    const body = new FormData();
    body.append('foto', foto, foto.type === 'image/png' ? 'foto.png' : 'foto.jpg');
    return this.http.put<Usuario>(`${environment.apiUrl}/usuarios/me/foto`, body);
  }

  removePhoto() {
    return this.http.delete<Usuario>(`${environment.apiUrl}/usuarios/me/foto`);
  }
}
