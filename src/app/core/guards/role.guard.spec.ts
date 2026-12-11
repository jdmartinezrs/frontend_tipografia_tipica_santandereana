import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { AuthService } from '../../features/auth/services/auth.service';
import { roleGuard } from './role.guard';

describe('roleGuard', () => {
  const currentUser = signal({ usuarioId: 1, nombre: 'Test', apellidos: null, username: 'test', email: 'test@example.com', rol: 'CLIENTE' as 'ADMIN' | 'CLIENTE', tipoCliente: 'PERSONA' as const, ciudad: null, telefono: null, estado: 'ACTIVO' as const, intentosFallidos: 0, bloqueadoHasta: null, fechaRegistro: '2026-12-11T10:30:00-05:00' });

  beforeEach(() => TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: AuthService, useValue: { currentUser } }],
  }));

  it('redirects an ADMIN reaching a CLIENTE route to /admin/dashboard', () => {
    currentUser.set({ ...currentUser(), rol: 'ADMIN' });
    const router = TestBed.inject(Router);
    const result = TestBed.runInInjectionContext(() => roleGuard({ data: { roles: ['CLIENTE'] } } as unknown as ActivatedRouteSnapshot, {} as never));
    expect(router.serializeUrl(result as ReturnType<Router['parseUrl']>)).toBe('/admin/dashboard');
  });

  it('redirects a CLIENTE reaching an ADMIN route to /fuentes', () => {
    currentUser.set({ ...currentUser(), rol: 'CLIENTE' });
    const router = TestBed.inject(Router);
    const result = TestBed.runInInjectionContext(() => roleGuard({ data: { roles: ['ADMIN'] } } as unknown as ActivatedRouteSnapshot, {} as never));
    expect(router.serializeUrl(result as ReturnType<Router['parseUrl']>)).toBe('/fuentes');
  });
});
