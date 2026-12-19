import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { UbicacionesService } from './ubicaciones.service';

describe('UbicacionesService', () => {
  let service: UbicacionesService;
  let http: HttpTestingController;
  const base = 'http://localhost:8080/api/ubicaciones';

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(UbicacionesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('consulta la jerarquía y reutiliza lo ya pedido', () => {
    service.paises().subscribe();
    service.paises().subscribe();
    http.expectOne(`${base}/paises`).flush([{ iso2: 'CO', nombre: 'Colombia', indicativo: '+57' }]);
    service.departamentos('CO').subscribe();
    http.expectOne(`${base}/paises/CO/departamentos`).flush([]);
    service.ciudades('CO', 'SAN').subscribe();
    http.expectOne(`${base}/paises/CO/departamentos/SAN/ciudades`).flush([]);
  });

  it('vuelve a consultar si la primera petición falló', () => {
    service.paises().subscribe({ error: () => undefined });
    http.expectOne(`${base}/paises`).flush({ mensaje: 'x' }, { status: 503, statusText: 'Unavailable' });
    service.paises().subscribe();
    http.expectOne(`${base}/paises`).flush([]);
  });
});
