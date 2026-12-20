import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { PrivacyService, Privacidad } from '../../../../core/services/privacy.service';
import { AuthService } from '../../../auth/services/auth.service';
import { PrivacySection } from './privacy-section';

/** RNF-01 · Privacidad y datos en Configuración. */
describe('PrivacySection', () => {
  const base: Privacidad = { versionVigente: '1.0', versionAceptada: '1.0', aceptadaEn: '2026-12-20T10:00:00Z', requiereAceptar: false, marketing: false, historial: [] };
  const privacy = { estado: vi.fn(), marketing: vi.fn(), datos: vi.fn(), eliminarCuenta: vi.fn() };
  const endSession = vi.fn();

  const crear = () => {
    TestBed.configureTestingModule({
      imports: [PrivacySection],
      providers: [provideRouter([]), { provide: PrivacyService, useValue: privacy }, { provide: AuthService, useValue: { endSession } }],
    });
    const fixture = TestBed.createComponent(PrivacySection);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    Object.values(privacy).forEach((f) => f.mockReset());
    endSession.mockReset();
    privacy.estado.mockReturnValue(of(base));
  });

  it('muestra la versión aceptada', () => {
    const el = crear().nativeElement as HTMLElement;
    expect(el.textContent).toContain('versión 1.0');
  });

  it('activa y desactiva las promociones (RN-6)', () => {
    privacy.marketing.mockReturnValue(of({ ...base, marketing: true }));
    const fixture = crear();
    fixture.componentInstance.cambiarMarketing(true);
    expect(privacy.marketing).toHaveBeenCalledWith(true);
    expect(fixture.componentInstance.estado()?.marketing).toBe(true);
    expect(fixture.componentInstance.mensaje()).toContain('Recibirás');
  });

  it('eliminar la cuenta pide la contraseña, cierra la sesión y lleva al login (RN-8, RN-10)', () => {
    privacy.eliminarCuenta.mockReturnValue(of(void 0));
    const fixture = crear();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const c = fixture.componentInstance;
    c.eliminar();
    expect(privacy.eliminarCuenta).not.toHaveBeenCalled();             // sin contraseña no hace nada
    c.password = 'Clave123';
    c.eliminar();
    expect(privacy.eliminarCuenta).toHaveBeenCalledWith('Clave123');
    expect(endSession).toHaveBeenCalledWith('cuenta-eliminada');
    expect(navigate).toHaveBeenCalledWith(['/auth/login'], { queryParams: { motivo: 'cuenta-eliminada' } });
  });

  it('con contraseña incorrecta muestra el mensaje y no cierra la sesión', () => {
    privacy.eliminarCuenta.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 400, error: { mensaje: 'La contraseña no es válida.' } })));
    const c = crear().componentInstance;
    c.password = 'mala';
    c.eliminar();
    expect(c.error()).toBe('La contraseña no es válida.');
    expect(endSession).not.toHaveBeenCalled();
    expect(c.ocupado()).toBe(false);
  });
});
