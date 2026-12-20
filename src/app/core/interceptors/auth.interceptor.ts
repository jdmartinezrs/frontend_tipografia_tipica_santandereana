import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../../features/auth/services/auth.service';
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
 * lo renueva una vez y reintenta (RF-02 RN-13). Si no se puede renovar, cierra la sesión y lleva al login.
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
          void router.navigateByUrl('/auth/login');
          return throwError(() => refreshError);
        }),
        switchMap((nuevo) => next(conToken(request, nuevo))),
      );
    }),
  );
};
