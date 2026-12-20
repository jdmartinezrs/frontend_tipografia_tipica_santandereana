import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { Dialog } from '@angular/cdk/dialog';
import { Subject, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../features/auth/services/auth.service';
import { IdleService } from './idle.service';

/** RF-06 · CA-1: aviso a los 14 min, cierre a los 15, la actividad reinicia el contador, pestañas sincronizadas. */
describe('IdleService', () => {
  const api = environment.apiUrl;
  let idle: IdleService;
  let backend: HttpTestingController;
  let closed: Subject<string | undefined>;
  const close = vi.fn();
  const open = vi.fn();
  const logout = vi.fn(() => of(void 0));
  const endSession = vi.fn();
  let navigate: ReturnType<typeof vi.spyOn>;

  const min = (n: number) => n * 60_000;
  const avanzar = (ms: number) => vi.advanceTimersByTime(ms);

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'Date'] });
    vi.setSystemTime(new Date('2026-12-20T10:00:00Z'));
    localStorage.clear();
    closed = new Subject();
    open.mockReset().mockImplementation(() => ({ closed, close: close.mockImplementation(() => closed.next(undefined)) }));
    logout.mockClear(); endSession.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: Dialog, useValue: { open } },
        { provide: AuthService, useValue: { logout, endSession } },
      ],
    });
    idle = TestBed.inject(IdleService);
    backend = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  afterEach(() => { idle.stop(); vi.useRealTimers(); });

  it('a los 14 minutos sin actividad muestra "¿Sigues ahí?" con la cuenta regresiva', () => {
    idle.start();
    avanzar(min(14) - 1_000);
    expect(open).not.toHaveBeenCalled();
    avanzar(1_000);
    expect(open).toHaveBeenCalledOnce();
    expect(idle.secondsLeft()).toBe(60);
    avanzar(10_000);
    expect(idle.secondsLeft()).toBe(50);
  });

  it('usa el tiempo que envió el backend (p. ej. 2 min: aviso al minuto)', () => {
    localStorage.setItem('inactividadMinutos', '2');
    idle.start();
    avanzar(min(1) - 1_000);
    expect(open).not.toHaveBeenCalled();
    avanzar(1_000);
    expect(open).toHaveBeenCalledOnce();
    avanzar(min(1));
    expect(logout).toHaveBeenCalledWith('inactividad');
  });

  it('a los 15 minutos cierra la sesión por inactividad y lleva al login', () => {
    idle.start();
    avanzar(min(15));
    expect(logout).toHaveBeenCalledWith('inactividad');
    expect(navigate).toHaveBeenCalledWith(['/auth/login'], { queryParams: { motivo: 'inactividad' } });
  });

  it('la actividad reinicia el contador y avisa al backend como mucho una vez por minuto', () => {
    idle.start();
    avanzar(min(10));
    window.dispatchEvent(new Event('keydown'));
    backend.expectOne(`${api}/auth/actividad`).flush(null);
    window.dispatchEvent(new Event('pointermove'));
    backend.expectNone(`${api}/auth/actividad`);
    avanzar(min(14) - 1_000);
    expect(open).not.toHaveBeenCalled();
    expect(logout).not.toHaveBeenCalled();
    avanzar(1_000);
    expect(open).toHaveBeenCalledOnce();
  });

  it('con el aviso abierto el movimiento del mouse no cuenta; "Seguir conectado" sí', () => {
    idle.start();
    avanzar(min(14));
    window.dispatchEvent(new Event('pointermove'));
    backend.expectNone(`${api}/auth/actividad`);
    closed.next('seguir');
    backend.expectOne(`${api}/auth/actividad`).flush(null);
    avanzar(min(14) - 1_000);
    expect(logout).not.toHaveBeenCalled();
    expect(open).toHaveBeenCalledOnce();
  });

  it('"Cerrar sesión" en el aviso cierra la sesión sin motivo de inactividad', () => {
    idle.start();
    avanzar(min(14));
    closed.next('cerrar');
    expect(logout).toHaveBeenCalledWith();
  });

  it('la actividad en otra pestaña cierra el aviso y reinicia el contador', () => {
    idle.start();
    avanzar(min(14));
    expect(open).toHaveBeenCalledOnce();
    localStorage.setItem('ultimaActividad', String(Date.now()));
    window.dispatchEvent(new StorageEvent('storage', { key: 'ultimaActividad', newValue: String(Date.now()) }));
    expect(close).toHaveBeenCalled();
    avanzar(min(10));
    expect(logout).not.toHaveBeenCalled();
  });

  it('si otra pestaña cierra la sesión, esta también la cierra con el mismo motivo', () => {
    idle.start();
    window.dispatchEvent(new StorageEvent('storage', { key: 'cierreSesion', newValue: `${Date.now()}|inactividad` }));
    expect(endSession).toHaveBeenCalledWith('inactividad', false);
    expect(navigate).toHaveBeenCalledWith(['/auth/login'], { queryParams: { motivo: 'inactividad' } });
  });

  it('al volver a una pestaña dormida tras el límite cierra la sesión enseguida', () => {
    idle.start();
    vi.setSystemTime(Date.now() + min(20));               // los temporizadores no corrieron
    document.dispatchEvent(new Event('visibilitychange'));
    expect(logout).toHaveBeenCalledWith('inactividad');
  });
});
