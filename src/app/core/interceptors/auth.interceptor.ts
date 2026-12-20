import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService, motivoDeError } from '../../features/auth/services/auth.service';
import { environment } from '../../../environments/environment';

/** Peticiones de autenticación que no llevan el token de acceso ni se reintentan. */
function esPublicaDeAuth(request: HttpRequest<unknown>): boolean {
  const api = environment.apiUrl;
  return request.url === `${api}/auth/login`
    || request.url === `${api}/auth/refresh`
    || (request.method === 'POST' && request.url === `${api}/auth/logout`)
    || (request.method === 'POST' && request.url === `${api}/usuarios`)
    || request.url.startsWith(`${api}/auth/password/`);
}

function conToken(request: HttpRequest<unknown>, token: string) {
  return request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

/**
 * Añade el token de acceso y, si el backend responde 401 (token vencido o sesión cerrada),
 * lo renueva una vez y reintenta (RF-02 RN-13). Si no se puede renovar (p. ej. sesión inactiva, RF-06),
 * cierra la sesión y lleva al login.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (esPublicaDeAuth(request)) return next(request);
  const auth = inject(AuthService);
  const router = inject(Router);
  const accessToken = auth.accessToken();
  if (!accessToken) return next(request);

  return next(conToken(request, accessToken)).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) return throwError(() => error);
      return auth.refreshAccessToken().pipe(
        catchError((refreshError: unknown) => {
          // RF-06 CA-2 · Sesión cerrada (por inactividad o vencida): al login con el motivo.
          const motivo = motivoDeError(refreshError);
          void router.navigate(['/auth/login'], motivo ? { queryParams: { motivo } } : {});
          return throwError(() => refreshError);
        }),
        switchMap((nuevo) => next(conToken(request, nuevo))),
      );
    }),
  );
};
