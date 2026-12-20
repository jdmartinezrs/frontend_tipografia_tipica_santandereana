import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, finalize, map, Observable, of, shareReplay, tap, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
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

  login(request: LoginRequest, remember = false) {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, request).pipe(
      tap((tokens) => this.saveTokens(tokens, remember)),
    );
  }

  accessToken(): string | null {
    return sessionStorage.getItem(ACCESS_TOKEN_KEY) ?? localStorage.getItem(ACCESS_TOKEN_KEY);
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

  logout() {
    this.currentUser.set(null);
    const refreshToken = this.refreshToken();
    if (!refreshToken) {
      this.clearTokens();
      return of(void 0);
    }

    return this.http.post<void>(`${environment.apiUrl}/auth/logout`, { refreshToken }).pipe(
      catchError(() => of(void 0)),
      tap(() => this.clearTokens()),
    );
  }

  /**
   * RF-02 · Renueva el token de acceso con el refresh token. Las peticiones simultáneas que reciben 401
   * comparten una sola renovación: el backend rota el refresh token y uno reutilizado cerraría la sesión.
   */
  refreshAccessToken(): Observable<string> {
    if (this.refreshing) return this.refreshing;
    const refreshToken = this.refreshToken();
    if (!refreshToken) return throwError(() => new Error('Sin sesión'));
    const remember = localStorage.getItem(REFRESH_TOKEN_KEY) !== null;
    this.refreshing = this.http.post<LoginResponse>(`${environment.apiUrl}/auth/refresh`, { refreshToken }).pipe(
      tap((tokens) => this.saveTokens(tokens, remember)),
      map((tokens) => tokens.accessToken),
      catchError((error) => {
        this.endSession();
        return throwError(() => error);
      }),
      finalize(() => (this.refreshing = null)),
      shareReplay(1),
    );
    return this.refreshing;
  }

  /** Cierra la sesión solo en este navegador (sin llamar al backend): tokens inválidos o vencidos. */
  endSession() {
    this.clearTokens();
    this.currentUser.set(null);
  }

  private refreshing: Observable<string> | null = null;

  private refreshToken(): string | null {
    return sessionStorage.getItem(REFRESH_TOKEN_KEY) ?? localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  private saveTokens(tokens: LoginResponse, remember: boolean) {
    this.clearTokens();
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    storage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
  }

  private clearTokens() {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }
}
