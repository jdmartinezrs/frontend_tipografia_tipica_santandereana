import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AdminFontsService } from './admin-fonts.service';

describe('AdminFontsService', () => {
  let service: AdminFontsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AdminFontsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('normaliza una respuesta de lista directa y prepara sus páginas', () => {
    let result: unknown;
    service.list('', 0, 10).subscribe((page) => { result = page; });
    const request = http.expectOne((req) => req.url === 'http://localhost:8080/api/admin/tipografias');
    expect(request.request.params.get('page')).toBe('0');
    expect(request.request.params.get('size')).toBe('10');
    request.flush([{ id: 1, nombre: 'Fuente A', estado: 'OCULTA' }, { id: 2, nombre: 'Fuente B', estado: 'OCULTA' }]);
    expect(result).toMatchObject({ content: [{ id: 1 }, { id: 2 }], totalPages: 1, totalElements: 2 });
  });

  it('acepta respuestas paginadas envueltas en data', () => {
    let result: unknown;
    service.list('serif', 1, 10).subscribe((page) => { result = page; });
    const request = http.expectOne((req) => req.url === 'http://localhost:8080/api/admin/tipografias');
    expect(request.request.params.get('q')).toBe('serif');
    request.flush({ data: { content: [{ id: 3, nombre: 'Serif', estado: 'PUBLICADA' }], totalPages: 4, totalElements: 31 } });
    expect(result).toMatchObject({ content: [{ id: 3 }], totalPages: 4, totalElements: 31 });
  });

  it('envía archivos repetidos, precio como texto y precios individuales en FormData', () => {
    const files = [new File(['a'], 'regular.ttf'), new File(['b'], 'bold.otf')];
    service.uploadVariants(7, files, 12, { 'regular.ttf': 12, 'bold.otf': 15 }).subscribe();
    const request = http.expectOne('http://localhost:8080/api/admin/tipografias/7/variantes');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.has('Content-Type')).toBe(false);
    const body = request.request.body as FormData;
    expect(body.getAll('files')).toEqual(files);
    expect(body.get('precio')).toBe('12');
    expect(body.get('precios')).toBe('{"regular.ttf":12,"bold.otf":15}');
    request.flush({ resultados: [] });
  });

  it('omite precios individuales si no se proporcionan', () => {
    service.uploadVariants(7, [new File(['a'], 'a.ttf')], 8).subscribe();
    const request = http.expectOne('http://localhost:8080/api/admin/tipografias/7/variantes');
    const body = request.request.body as FormData;
    expect(body.getAll('files')).toHaveLength(1);
    expect(body.get('precio')).toBe('8');
    expect(body.has('precios')).toBe(false);
    request.flush({ resultados: [] });
  });
});
