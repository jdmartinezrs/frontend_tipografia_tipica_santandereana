import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';

export interface RegisterRequest {
  nombre: string;
  apellidos?: string;
  username: string;
  email: string;
  password: string;
  telefono?: string;
  tipoCliente: 'PERSONA' | 'EMPRESA' | 'AGENCIA';
  ubicacion: { paisIso2: string; departamentoIso: string; ciudadId: number };
  /** RNF-01 · Autorización obligatoria del tratamiento de datos. */
  aceptaTratamiento: boolean;
}

@Injectable({ providedIn: 'root' })
export class RegistrationService {
  private http = inject(HttpClient);

  register(request: RegisterRequest) {
    return this.http.post(`${environment.apiUrl}/usuarios`, request);
  }
}
