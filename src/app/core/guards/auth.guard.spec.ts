import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom, Observable, of } from 'rxjs';
import { signal } from '@angular/core';
import { AuthService } from '../../features/auth/services/auth.service';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  let token: string | null;
  const currentUser = signal(null);
  const loadCurrentUser = vi.fn();
  const endSession = vi.fn();

  beforeEach(() => {
    token = null;
    currentUser.set(null);
    loadCurrentUser.mockReset();
    endSession.mockReset();
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: { accessToken: () => token, currentUser, loadCurrentUser, endSession } }],
    });
  });

  it('sends unauthenticated users to login with their requested URL', () => {
    const router = TestBed.inject(Router);
    const result = TestBed.runInInjectionContext(() => authGuard({} as never, { url: '/admin/fonts' } as never));
    expect(router.serializeUrl(result as ReturnType<Router['parseUrl']>)).toBe('/auth/login?returnUrl=%2Fadmin%2Ffonts');
  });

  it('loads the current user when a token exists and the in-memory user is empty', async () => {
    token = 'access-token';
    loadCurrentUser.mockReturnValue(of({ usuarioId: 1, nombre: 'Admin', username: 'admin', apellidos: null, email: 'a@example.com', rol: 'ADMIN', tipoCliente: null, ciudad: null, telefono: null, estado: 'ACTIVO', intentosFallidos: 0, bloqueadoHasta: null, fechaRegistro: '2026-12-11T10:30:00-05:00' }));
    const result = TestBed.runInInjectionContext(() => authGuard({} as never, { url: '/admin/dashboard' } as never));
    await expect(firstValueFrom(result as Observable<boolean>)).resolves.toBe(true);
    expect(loadCurrentUser).toHaveBeenCalledOnce();
  });

  // RF-06 RN-10
  it('cierra una sesión guardada que superó el tiempo de inactividad', () => {
    token = 'access-token';
    localStorage.setItem('ultimaActividad', String(Date.now() - 16 * 60_000));
    const router = TestBed.inject(Router);
    const result = TestBed.runInInjectionContext(() => authGuard({} as never, { url: '/fuentes' } as never));
    expect(router.serializeUrl(result as ReturnType<Router['parseUrl']>)).toBe('/auth/login?motivo=inactividad');
    expect(endSession).toHaveBeenCalledWith('inactividad');
  });
});
