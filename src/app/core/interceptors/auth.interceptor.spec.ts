import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../features/auth/services/auth.service';
import { authInterceptor } from './auth.interceptor';

/** RF-02 · RN-13: renovación automática del token de acceso. */
describe('authInterceptor', () => {
  const api = environment.apiUrl;
  let http: HttpClient;
  let backend: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    sessionStorage.clear(); localStorage.clear();
    localStorage.setItem('accessToken', 'viejo');
    localStorage.setItem('refreshToken', 'refresh-1');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  afterEach(() => backend.verify());

  const nuevos = { accessToken: 'nuevo', refreshToken: 'refresh-2', tokenType: 'Bearer', expiresIn: 900 };

  it('añade el token de acceso', () => {
    http.get(`${api}/usuarios/me`).subscribe();
    expect(backend.expectOne(`${api}/usuarios/me`).request.headers.get('Authorization')).toBe('Bearer viejo');
  });

  it('ante un 401 renueva una vez y reintenta con el token nuevo', () => {
    let body: unknown;
    http.get(`${api}/usuarios/me`).subscribe((b) => (body = b));
    backend.expectOne(`${api}/usuarios/me`).flush(null, { status: 401, statusText: 'Unauthorized' });

    const refresh = backend.expectOne(`${api}/auth/refresh`);
    expect(refresh.request.body).toEqual({ refreshToken: 'refresh-1' });
    expect(refresh.request.headers.has('Authorization')).toBe(false);
    refresh.flush(nuevos);

    const retry = backend.expectOne(`${api}/usuarios/me`);
    expect(retry.request.headers.get('Authorization')).toBe('Bearer nuevo');
    retry.flush({ ok: true });
    expect(body).toEqual({ ok: true });
    expect(localStorage.getItem('refreshToken')).toBe('refresh-2');
  });

  it('peticiones simultáneas comparten una sola renovación', () => {
    http.get(`${api}/a`).subscribe();
    http.get(`${api}/b`).subscribe();
    backend.expectOne(`${api}/a`).flush(null, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne(`${api}/b`).flush(null, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne(`${api}/auth/refresh`).flush(nuevos);       // expectOne falla si hubo dos
    backend.expectOne(`${api}/a`).flush({});
    backend.expectOne(`${api}/b`).flush({});
  });

  it('si la renovación falla cierra la sesión local y lleva al login', () => {
    let error: unknown;
    http.get(`${api}/usuarios/me`).subscribe({ error: (e) => (error = e) });
    backend.expectOne(`${api}/usuarios/me`).flush(null, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne(`${api}/auth/refresh`).flush({ mensaje: 'Refresh token inválido' }, { status: 401, statusText: 'Unauthorized' });
    expect(error).toBeTruthy();
    expect(auth.accessToken()).toBeNull();
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/auth/login'], { queryParams: { motivo: 'expirada' } });
    expect(localStorage.getItem('cierreSesion')).toMatch(/\|expirada$/);     // avisa a las demás pestañas
  });

  // RF-06 CA-2
  it('una sesión cerrada por inactividad lleva al login con ese motivo', () => {
    http.get(`${api}/usuarios/me`).subscribe({ error: () => undefined });
    backend.expectOne(`${api}/usuarios/me`).flush(null, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne(`${api}/auth/refresh`).flush(
      { status: 401, mensaje: 'Tu sesión se cerró por inactividad. Inicia sesión de nuevo.' }, { status: 401, statusText: 'Unauthorized' });
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/auth/login'], { queryParams: { motivo: 'inactividad' } });
  });

  // RF-06 RN-12
  it('si otra pestaña ya renovó, usa su token sin reutilizar el refresh token anterior', async () => {
    // Simula que otra pestaña tenía el candado y renovó antes de que esta entrara.
    vi.stubGlobal('navigator', { ...navigator, locks: { request: (_n: string, cb: () => Promise<unknown>) => {
      localStorage.setItem('accessToken', 'de-otra-pestana');
      localStorage.setItem('refreshToken', 'refresh-otra');
      return cb();
    } } });
    try {
      http.get(`${api}/usuarios/me`).subscribe();
      backend.expectOne(`${api}/usuarios/me`).flush(null, { status: 401, statusText: 'Unauthorized' });
      await Promise.resolve(); await Promise.resolve();
      backend.expectNone(`${api}/auth/refresh`);
      expect(backend.expectOne(`${api}/usuarios/me`).request.headers.get('Authorization')).toBe('Bearer de-otra-pestana');
    } finally { vi.unstubAllGlobals(); }
  });

  it('otros errores no disparan la renovación', () => {
    http.get(`${api}/x`).subscribe({ error: () => undefined });
    backend.expectOne(`${api}/x`).flush(null, { status: 403, statusText: 'Forbidden' });
    backend.expectNone(`${api}/auth/refresh`);
  });
});
