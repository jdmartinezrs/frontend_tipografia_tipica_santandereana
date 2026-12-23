import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { CatalogService } from '../../catalog.service';
import { FontCatalogPage, FontItem } from '../../models/font-item';
import { FontsPage } from './fonts-page';

describe('FontsPage', () => {
  let catalog: { list: ReturnType<typeof vi.fn>; filterOptions: ReturnType<typeof vi.fn> };
  let page: FontsPage;
  const item: FontItem = { id: 1, nombre: 'Fuente', slug: 'fuente', artista: 'Artista', categoria: 'Display', precioDesde: 9000, previewUrl: null, totalVariantes: 1 };

  beforeEach(() => {
    catalog = {
      list: vi.fn().mockReturnValue(of({ content: [item], totalPages: 2, totalElements: 13 })),
      filterOptions: vi.fn().mockReturnValue(of({ categorias: [{ id: 3, nombre: 'Display' }], artistas: [{ id: 5, nombre: 'Ana' }], precioMin: 9000, precioMax: 45000 })),
    };
    TestBed.configureTestingModule({ imports: [FontsPage], providers: [provideRouter([]), { provide: CatalogService, useValue: catalog }] });
    page = TestBed.createComponent(FontsPage).componentInstance;
  });

  it('carga doce fuentes y debouncea la búsqueda reiniciando página', async () => {
    expect(catalog.list).toHaveBeenCalledWith('', 0, 12, {});
    vi.useFakeTimers();
    page.changePage(1);
    catalog.list.mockClear();
    page.searchControl.setValue('serif');
    await vi.advanceTimersByTimeAsync(299);
    expect(catalog.list).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(catalog.list).toHaveBeenCalledWith('serif', 0, 12, expect.objectContaining({ categoriaId: null }));
    expect(page.page()).toBe(0);
    vi.useRealTimers();
  });

  it('pagina en el servidor', () => {
    page.changePage(1);
    page.previewText.set('conservado');
    page.searchControl.setValue('serif');
    page.changePage(1);
    expect(catalog.list).toHaveBeenLastCalledWith('', 1, 12, {});
    expect(page.page()).toBe(1);
    expect(page.previewText()).toBe('conservado');
    expect(page.searchControl.value).toBe('serif');
    expect(page.totalPages()).toBe(2);
  });

  it('previewText solo actualiza la vista y no consulta el catálogo', () => {
    const callCount = catalog.list.mock.calls.length;
    page.onPreviewInput({ target: { value: 'Texto para muestra' } } as unknown as Event);
    expect(page.previewText()).toBe('Texto para muestra');
    expect(catalog.list).toHaveBeenCalledTimes(callCount);
  });

  it('maneja lista vacía y error del servidor', () => {
    catalog.list.mockReturnValueOnce(of({ content: [], totalPages: 0 } satisfies FontCatalogPage));
    page.load();
    expect(page.items()).toEqual([]);
    catalog.list.mockReturnValueOnce(throwError(() => ({ error: { message: 'Catálogo no disponible' } })));
    page.load();
    expect(page.error()).toBe('Catálogo no disponible');
  });

  it('cancela una petición anterior al iniciar otra búsqueda', () => {
    let cancelled = false;
    const previous = new Observable<FontCatalogPage>(() => () => { cancelled = true; });
    catalog.list.mockReturnValueOnce(previous).mockReturnValueOnce(of({ content: [], totalPages: 1 }));
    page.load();
    page.changePage(1);
    expect(cancelled).toBe(true);
  });
  it('reserva la misma barra inferior con una o doce tarjetas', () => {
    const fixture = TestBed.createComponent(FontsPage);
    const renderedPage = fixture.componentInstance;
    fixture.detectChanges();
    const root = fixture.nativeElement.querySelector('div.flex.h-full');
    const paginationClasses = root.querySelector('nav[aria-label="Paginación de fuentes"]').className;
    renderedPage.items.set(Array.from({ length: 12 }, (_, id) => ({ ...item, id })));
    fixture.detectChanges();
    expect(root.querySelector('nav[aria-label="Paginación de fuentes"]').className).toBe(paginationClasses);
    renderedPage.items.set([item]);
    fixture.detectChanges();
    expect(root.querySelector('nav[aria-label="Paginación de fuentes"]').className).toBe(paginationClasses);
  });

  // RF-07 RN-4 y RN-8
  it('combina búsqueda y filtros, vuelve a la página 1 y carga las opciones', async () => {
    expect(page.options().categorias[0].nombre).toBe('Display');
    vi.useFakeTimers();
    page.changePage(1);
    catalog.list.mockClear();
    page.filters.patchValue({ q: 'serif', categoriaId: 3, artistaId: 5, precioMin: 10000, precioMax: 40000 });
    await vi.advanceTimersByTimeAsync(300);
    expect(catalog.list).toHaveBeenCalledOnce();
    expect(catalog.list).toHaveBeenCalledWith('serif', 0, 12, { categoriaId: 3, artistaId: 5, precioMin: 10000, precioMax: 40000 });
    expect(page.page()).toBe(0);
    expect(page.hasFilters()).toBe(true);
    vi.useRealTimers();
  });

  it('un rango de precio inválido muestra el error y no consulta', async () => {
    vi.useFakeTimers();
    catalog.list.mockClear();
    page.filters.patchValue({ precioMin: 50000, precioMax: 10000 });
    await vi.advanceTimersByTimeAsync(300);
    expect(page.rangeError()).toContain('no puede ser mayor');
    expect(catalog.list).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  // RF-07 CA-3 · RN-7
  it('sin coincidencias informa y permite limpiar los filtros', async () => {
    const fixture = TestBed.createComponent(FontsPage);
    const p = fixture.componentInstance;
    vi.useFakeTimers();
    catalog.list.mockReturnValue(of({ content: [], totalPages: 0, totalElements: 0 }));
    p.filters.patchValue({ q: 'zzz' });
    await vi.advanceTimersByTimeAsync(300);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('No encontramos fuentes con esos criterios.');
    expect(el.textContent).toContain('0 fuentes');
    catalog.list.mockClear();
    p.clearFilters();
    expect(catalog.list).toHaveBeenCalledWith('', 0, 12, { categoriaId: null, artistaId: null, precioMin: null, precioMax: null });
    expect(p.filters.getRawValue().q).toBe('');
    expect(p.hasFilters()).toBe(false);
    vi.useRealTimers();
  });

  it('sin fuentes y sin filtros dice que aún no hay fuentes publicadas', () => {
    catalog.list.mockReturnValue(of({ content: [], totalPages: 0, totalElements: 0 }));
    const fixture = TestBed.createComponent(FontsPage);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Aún no hay fuentes publicadas.');
  });
});
