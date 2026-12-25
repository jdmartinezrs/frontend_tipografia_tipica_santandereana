import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AdminArtistsService } from './admin-artists.service';

describe('AdminArtistsService (RF-10)', () => {
  const base = 'http://localhost:8080/api/admin/artistas';
  const form = { nombre: 'Roda', pais: 'Colombia', biografia: '', foto: null, quitarFoto: false };
  let service: AdminArtistsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AdminArtistsService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('crea con los datos y la foto en una sola petición', () => {
    service.save(null, { ...form, foto: new Blob(['x'], { type: 'image/png' }) }).subscribe();
    const { request } = http.expectOne(base);
    expect(request.method).toBe('POST');
    expect(request.body.get('nombre')).toBe('Roda');
    expect((request.body.get('foto') as File).name).toBe('foto.png');
    expect(request.body.has('quitarFoto')).toBe(false);
  });

  it('actualiza y solo pide quitar la foto si se indicó', () => {
    service.save(7, { ...form, quitarFoto: true }).subscribe();
    const quitar = http.expectOne(`${base}/7`).request;
    expect(quitar.method).toBe('PUT');
    expect(quitar.body.get('quitarFoto')).toBe('true');
    service.save(7, form).subscribe();
    const conservar = http.expectOne(`${base}/7`).request;
    expect(conservar.body.has('quitarFoto')).toBe(false);
    expect(conservar.body.has('foto')).toBe(false);
  });
});
