import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

/** RF-03 · Recuperación de contraseña. Contrato en docs/specs/RF-03-recuperacion-password.md. */
@Injectable({ providedIn: 'root' })
export class PasswordRecoveryService {
  private http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/auth/password`;

  solicitar(email: string): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${this.baseUrl}/olvido`, { email });
  }

  validar(token: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/validar`, { token });
  }

  restablecer(token: string, passwordNueva: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/restablecer`, { token, passwordNueva });
  }
}

/** Lee el mensaje de error del backend (`mensaje`) o, si no hay, `message`. */
export function apiErrorMessage(error: HttpErrorResponse, fallback: string): string {
  if (error.status === 0) return 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';
  const body: unknown = error.error;
  if (body && typeof body === 'object') {
    for (const key of ['mensaje', 'message']) {
      const value = (body as Record<string, unknown>)[key];
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
  }
  return fallback;
}
