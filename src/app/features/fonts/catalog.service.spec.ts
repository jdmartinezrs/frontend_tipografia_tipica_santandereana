import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CatalogService } from './catalog.service';

describe('CatalogService', () => {
  let service: CatalogService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(CatalogService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('arma la URL de catálogo con q, page y size', () => {
    let result: unknown;
    service.list('serif', 2, 12).subscribe((page) => { result = page; });
    const req = http.expectOne((request) => request.url === 'http://localhost:8080/api/catalogo/tipografias');
    expect(req.request.params.get('q')).toBe('serif');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('size')).toBe('12');
    req.flush({ content: [], totalPages: 3 });
    expect(result).toMatchObject({ content: [], totalPages: 3 });
  });

  it('obtiene por slug codificado', () => {
    service.getBySlug('fuente serif').subscribe();
    const req = http.expectOne('http://localhost:8080/api/catalogo/tipografias/fuente%20serif');
    expect(req.request.method).toBe('GET');
    req.flush({ id: 1, nombre: 'Fuente', slug: 'fuente-serif' });
  });
});
