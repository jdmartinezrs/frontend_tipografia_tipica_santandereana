import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';
import { PrivacyService } from './privacy.service';

/** RNF-01 · Rutas del backend para la privacidad del titular. */
describe('PrivacyService', () => {
  const api = environment.apiUrl;
  let service: PrivacyService;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(PrivacyService);
    backend = TestBed.inject(HttpTestingController);
  });
  afterEach(() => backend.verify());

  it('acepta la versión indicada', () => {
    service.aceptar('1.0').subscribe();
    const req = backend.expectOne(`${api}/usuarios/me/consentimiento`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ version: '1.0' });
    req.flush({});
  });

  it('cambia las promociones y descarga los datos', () => {
    service.marketing(false).subscribe();
    const m = backend.expectOne(`${api}/usuarios/me/marketing`);
    expect(m.request.method).toBe('PUT');
    expect(m.request.body).toEqual({ acepta: false });
    m.flush({});
    service.datos().subscribe();
    expect(backend.expectOne(`${api}/usuarios/me/datos`).request.responseType).toBe('blob');
  });

  it('elimina la cuenta enviando la contraseña', () => {
    service.eliminarCuenta('Clave123').subscribe();
    const req = backend.expectOne(`${api}/usuarios/me`);
    expect(req.request.method).toBe('DELETE');
    expect(req.request.body).toEqual({ password: 'Clave123' });
    req.flush(null);
  });
});
