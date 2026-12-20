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

  // RF-07 RN-4
  it('envía solo los filtros con valor', () => {
    service.list('', 0, 12, { categoriaId: 3, artistaId: null, precioMin: 0, precioMax: undefined }).subscribe();
    const req = http.expectOne((request) => request.url === 'http://localhost:8080/api/catalogo/tipografias');
    expect(req.request.params.get('categoriaId')).toBe('3');
    expect(req.request.params.get('precioMin')).toBe('0');
    expect(req.request.params.has('artistaId')).toBe(false);
    expect(req.request.params.has('precioMax')).toBe(false);
    req.flush({ content: [], totalPages: 0 });
  });

  it('obtiene las opciones de los filtros', () => {
    service.filterOptions().subscribe();
    http.expectOne('http://localhost:8080/api/catalogo/filtros').flush({ categorias: [], artistas: [], precioMin: null, precioMax: null });
  });

  it('obtiene por slug codificado', () => {
    service.getBySlug('fuente serif').subscribe();
    const req = http.expectOne('http://localhost:8080/api/catalogo/tipografias/fuente%20serif');
    expect(req.request.method).toBe('GET');
    req.flush({ id: 1, nombre: 'Fuente', slug: 'fuente-serif' });
  });
});
