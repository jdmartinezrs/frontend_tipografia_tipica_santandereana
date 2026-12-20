import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, defer, finalize, firstValueFrom, from, map, Observable, of, shareReplay, tap, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { avisarCierre, INACTIVIDAD_MINUTOS_KEY, MotivoCierre, ULTIMA_ACTIVIDAD_KEY } from '../../../core/services/session-keys';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  /** RF-06 · Minutos sin actividad tras los que el backend cierra la sesión. */
  inactividadMinutos?: number;
}

export type Rol = 'ADMIN' | 'CLIENTE';

export interface CiudadUsuario {
  ciudadId: number;
  nombre: string;
}

export interface UbicacionUsuario {
  pais: { iso2: string; nombre: string; indicativo: string | null };
  departamento: { iso: string; nombre: string };
  ciudad: { id: number; nombre: string };
}

// DTO de GET /api/usuarios/me. El rol se obtiene siempre del backend.
export interface Usuario {
  usuarioId: number;
  nombre: string;
  apellidos: string | null;
  username: string;
  email: string;
  rol: Rol;
  tipoCliente: 'PERSONA' | 'EMPRESA' | 'AGENCIA' | null;
  ciudad: CiudadUsuario | null;
  telefono: string | null;
  estado: 'ACTIVO' | 'INACTIVO';
  intentosFallidos: number;
  bloqueadoHasta: string | null;
  fechaRegistro: string;
  ubicacion?: UbicacionUsuario | null;
  /** RF-05 · URL pública de la foto de perfil, o null. */
  fotoUrl?: string | null;
}

const ACCESS_TOKEN_KEY = 'accessToken';
const REFRESH_TOKEN_KEY = 'refreshToken';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  readonly currentUser = signal<Usuario | null>(null);
  readonly isAdmin = computed(() => this.currentUser()?.rol === 'ADMIN');
  readonly isCliente = computed(() => this.currentUser()?.rol === 'CLIENTE');

  /**
   * Los tokens se guardan en localStorage para que todas las pestañas compartan la sesión (RF-06).
   * Cerrar el navegador no alarga nada: al volver, si pasaron más de 15 min sin actividad, la sesión se cierra.
   */
  login(request: LoginRequest) {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, request).pipe(
      tap((tokens) => {
        localStorage.setItem(ULTIMA_ACTIVIDAD_KEY, String(Date.now()));
        this.saveTokens(tokens);
      }),
    );
  }

  accessToken(): string | null {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  }

  loadCurrentUser() {
    return this.http.get<Usuario>(`${environment.apiUrl}/usuarios/me`).pipe(
      tap((user) => this.currentUser.set(user)),
      catchError((error: HttpErrorResponse) => {
        this.currentUser.set(null);
        if (error.status === 401) this.clearTokens();
        return throwError(() => error);
      }),
    );
  }

  /** Cierra la sesión en el backend y en todas las pestañas. */
  logout(motivo: MotivoCierre = '') {
    this.currentUser.set(null);
    const refreshToken = this.refreshToken();
    if (!refreshToken) {
      this.endSession(motivo);
      return of(void 0);
    }

    return this.http.post<void>(`${environment.apiUrl}/auth/logout`, { refreshToken }).pipe(
      catchError(() => of(void 0)),
      tap(() => this.endSession(motivo)),
    );
  }

  /**
   * RF-02 · Renueva el token de acceso con el refresh token. Las peticiones simultáneas que reciben 401
   * comparten una sola renovación: el backend rota el refresh token y uno reutilizado cerraría la sesión.
   */
  refreshAccessToken(): Observable<string> {
    if (this.refreshing) return this.refreshing;
    const conocido = this.refreshToken();
    if (!conocido) return throwError(() => new Error('Sin sesión'));
    // RF-06 RN-12 · Las pestañas comparten tokens: si otra pestaña ya renovó mientras esperábamos el candado,
    // se usa su token. Reutilizar el refresh token anterior haría que el backend cerrara todas las sesiones.
    const renovar = () => {
      const actual = this.refreshToken();
      if (!actual) return throwError(() => new Error('Sin sesión'));
      if (actual !== conocido && this.accessToken()) return of(this.accessToken()!);
      return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/refresh`, { refreshToken: actual }).pipe(
        tap((tokens) => this.saveTokens(tokens)),
        map((tokens) => tokens.accessToken),
      );
    };
    const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
    const conCandado = locks
      ? defer(() => from(locks.request('auth-refresh', () => firstValueFrom(renovar()))))
      : defer(renovar);
    this.refreshing = conCandado.pipe(
      catchError((error) => {
        this.endSession(motivoDeError(error));
        return throwError(() => error);
      }),
      finalize(() => (this.refreshing = null)),
      shareReplay(1),
    );
    return this.refreshing;
  }

  /**
   * Cierra la sesión en este navegador sin llamar al backend (tokens inválidos o vencidos)
   * y avisa a las demás pestañas, salvo que el aviso venga justamente de otra pestaña.
   */
  endSession(motivo: MotivoCierre = '', avisar = true) {
    this.clearTokens();
    localStorage.removeItem(ULTIMA_ACTIVIDAD_KEY);
    this.currentUser.set(null);
    if (avisar) avisarCierre(motivo);
  }

  private refreshing: Observable<string> | null = null;

  private refreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  private saveTokens(tokens: LoginResponse) {
    this.clearTokens();
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
    if (tokens.inactividadMinutos) localStorage.setItem(INACTIVIDAD_MINUTOS_KEY, String(tokens.inactividadMinutos));
  }

  private clearTokens() {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }
}

/** El backend explica por qué rechazó la renovación; "inactividad" se muestra en el login (RF-06 RN-11). */
export function motivoDeError(error: unknown): MotivoCierre {
  const mensaje = error instanceof HttpErrorResponse ? String((error.error as { mensaje?: string } | null)?.mensaje ?? '') : '';
  if (/inactividad/i.test(mensaje)) return 'inactividad';
  return error instanceof HttpErrorResponse && error.status === 401 ? 'expirada' : '';
}
