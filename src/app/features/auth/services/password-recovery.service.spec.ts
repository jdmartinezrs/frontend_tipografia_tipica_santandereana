import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { apiErrorMessage, PasswordRecoveryService } from './password-recovery.service';

// F-1
describe('PasswordRecoveryService', () => {
  let service: PasswordRecoveryService;
  let http: HttpTestingController;
  const base = 'http://localhost:8080/api/auth/password';

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(PasswordRecoveryService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('solicita el enlace con el correo', () => {
    let mensaje = '';
    service.solicitar('ana@correo.com').subscribe((r) => { mensaje = r.mensaje; });
    const req = http.expectOne(`${base}/olvido`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'ana@correo.com' });
    req.flush({ mensaje: 'Si el correo está registrado…' }, { status: 202, statusText: 'Accepted' });
    expect(mensaje).toBe('Si el correo está registrado…');
  });

  it('valida el token', () => {
    service.validar('abc').subscribe();
    const req = http.expectOne(`${base}/validar`);
    expect(req.request.body).toEqual({ token: 'abc' });
    req.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('restablece la contraseña con token y contraseña nueva', () => {
    service.restablecer('abc', 'NuevaClave123').subscribe();
    const req = http.expectOne(`${base}/restablecer`);
    expect(req.request.body).toEqual({ token: 'abc', passwordNueva: 'NuevaClave123' });
    req.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('extrae el mensaje de error del backend', () => {
    expect(apiErrorMessage(new HttpErrorResponse({ status: 400, error: { status: 400, mensaje: 'Enlace vencido' } }), 'x')).toBe('Enlace vencido');
    expect(apiErrorMessage(new HttpErrorResponse({ status: 400, error: { message: 'Otro' } }), 'x')).toBe('Otro');
    expect(apiErrorMessage(new HttpErrorResponse({ status: 500, error: null }), 'Respaldo')).toBe('Respaldo');
    expect(apiErrorMessage(new HttpErrorResponse({ status: 0 }), 'x')).toContain('No se pudo conectar');
  });
});
