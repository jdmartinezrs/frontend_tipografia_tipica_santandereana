import { TestBed } from '@angular/core/testing';
import { Location } from '@angular/common';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { CatalogService } from '../../../fonts/catalog.service';
import { FontItem } from '../../../fonts/models/font-item';
import { FontLoader } from '../../../fonts/services/font-loader.service';
import { ArtistService } from '../../services/artist.service';
import { ArtistPage } from './artist-page';

describe('ArtistPage (RF-10)', () => {
  const roda = { id: 7, nombre: 'Roda Bole', pais: 'Colombia', biografia: 'Estudió Diseño Gráfico.', fotoUrl: 'https://cdn/a.jpg' };
  const font: FontItem = { id: 1, nombre: 'Agbalumo', slug: 'agbalumo', artistaId: 7, artista: 'Roda Bole', categoria: 'Display', precioDesde: 9000, previewUrl: null, totalVariantes: 1 };
  let getProfile: ReturnType<typeof vi.fn>;
  let list: ReturnType<typeof vi.fn>;

  function create(id = '7') {
    const params = convertToParamMap({ id });
    TestBed.configureTestingModule({
      imports: [ArtistPage],
      providers: [
        provideRouter([]),
        { provide: ArtistService, useValue: { getProfile } }, { provide: CatalogService, useValue: { list } },
        { provide: FontLoader, useValue: { load: vi.fn().mockResolvedValue(undefined) } },
        { provide: ActivatedRoute, useValue: { paramMap: new BehaviorSubject(params), snapshot: { paramMap: params } } },
      ],
    });
    const fixture = TestBed.createComponent(ArtistPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, page: fixture.componentInstance, text: () => { fixture.detectChanges(); return el.textContent!.replace(/\s+/g, ' '); } };
  }

  beforeEach(() => {
    getProfile = vi.fn(() => of(roda));
    list = vi.fn(() => of({ content: [font], totalPages: 2, totalElements: 13 }));
  });

  it('CA-1 · muestra foto, biografía y solo las fuentes del artista', () => {
    const { el, text } = create();
    expect(getProfile).toHaveBeenCalledWith('7');
    expect(list).toHaveBeenCalledWith('', 0, 12, { artistaId: 7 });
    expect(el.querySelector('img')!.getAttribute('src')).toBe('https://cdn/a.jpg');
    for (const t of ['Roda Bole', 'Colombia', 'Estudió Diseño Gráfico.', 'Fuentes de Roda Bole', '13 fuentes', 'Agbalumo']) expect(text()).toContain(t);
    expect(el.querySelector('app-font-card a')!.getAttribute('href')).toBe('/fuentes/agbalumo');
  });

  it('RN-2 · sin foto ni biografía muestra iniciales y un aviso', () => {
    getProfile.mockReturnValue(of({ ...roda, fotoUrl: null, biografia: null }));
    const { el, text } = create();
    expect(el.querySelector('img')).toBeNull();
    expect(text()).toContain('Este artista aún no tiene biografía.');
  });

  it('RN-1 · un artista que no existe, inactivo o con id inválido muestra su aviso', () => {
    getProfile.mockReturnValue(throwError(() => ({ status: 404 })));
    expect(create().text()).toContain('No encontramos este artista.');
    expect(list).not.toHaveBeenCalled();
    TestBed.resetTestingModule();
    getProfile.mockClear();
    expect(create('abc').text()).toContain('No encontramos este artista.');
    expect(getProfile).not.toHaveBeenCalled();
  });

  it('RN-4 · busca por nombre desde la primera página y aplica el texto a las tarjetas', async () => {
    const { page, el, text } = create();
    page.changePage(1);
    expect(list).toHaveBeenLastCalledWith('', 1, 12, { artistaId: 7 });
    vi.useFakeTimers();
    page.searchControl.setValue(' agba ');
    await vi.advanceTimersByTimeAsync(300);
    vi.useRealTimers();
    expect(list).toHaveBeenLastCalledWith('agba', 0, 12, { artistaId: 7 });
    page.previewText.set('Mano');
    text();
    expect(el.querySelector('app-font-card')!.textContent).toContain('Mano');
  });

  it('sin fuentes lo indica y un error de fuentes se puede reintentar', () => {
    list.mockReturnValue(of({ content: [], totalPages: 1, totalElements: 0 }));
    const { page, text } = create();
    expect(text()).toContain('Este artista aún no tiene fuentes publicadas.');
    list.mockReturnValue(throwError(() => ({ status: 500 })));
    page.loadFonts();
    expect(text()).toContain('No se pudieron cargar sus fuentes.');
  });

  it('ante otro error permite reintentar', () => {
    getProfile.mockReturnValue(throwError(() => ({ status: 0 })));
    const { page, text } = create();
    expect(text()).toContain('No se pudo cargar el perfil.');
    getProfile.mockReturnValue(of(roda));
    page.reload();
    expect(text()).toContain('Fuentes de Roda Bole');
  });

  it('volver regresa a la página anterior o, si no hay, al catálogo', () => {
    const { page } = create();
    const location = TestBed.inject(Location);
    const back = vi.spyOn(location, 'back').mockImplementation(() => undefined);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const state = vi.spyOn(location, 'getState').mockReturnValue({ navigationId: 1 });
    page.back();
    expect(navigate).toHaveBeenCalledWith('/fuentes');
    state.mockReturnValue({ navigationId: 3 });
    page.back();
    expect(back).toHaveBeenCalledOnce();
  });
});
