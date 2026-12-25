import { TestBed } from '@angular/core/testing';
import { Dialog } from '@angular/cdk/dialog';
import { Observable, of, throwError } from 'rxjs';
import { AdminFontsService } from '../admin-fonts.service';
import { AdminFontsPage } from './fonts-page';
import { AdminFont } from '../admin-fonts.models';

describe('AdminFontsPage', () => {
  let service: { list: ReturnType<typeof vi.fn>; setStatus: ReturnType<typeof vi.fn> };
  let page: AdminFontsPage;
  const item: AdminFont = { id: 3, nombre: 'Santander', estado: 'OCULTA', artistaNombre: 'Ana' };

  beforeEach(() => {
    service = { list: vi.fn().mockReturnValue(of({ content: [item], totalPages: 2 })), setStatus: vi.fn().mockReturnValue(of(item)) };
    TestBed.configureTestingModule({ imports: [AdminFontsPage], providers: [{ provide: AdminFontsService, useValue: service }, { provide: Dialog, useValue: { open: vi.fn() } }] });
    page = TestBed.createComponent(AdminFontsPage).componentInstance;
  });

  it('solicita páginas de diez elementos y actualiza la página', () => {
    expect(service.list).toHaveBeenCalledWith('', 0, 10);
    page.changePage(1);
    expect(service.list).toHaveBeenLastCalledWith('', 1, 10);
    expect(page.page()).toBe(1);
  });

  it('representa el estado vacío y conserva el error del servidor para reintentar', () => {
    service.list.mockReturnValueOnce(of({ content: [], totalPages: 0 }));
    page.load();
    expect(page.fonts()).toEqual([]);
    service.list.mockReturnValueOnce(throwError(() => ({ error: { message: 'Servicio no disponible' } })));
    page.load();
    expect(page.error()).toBe('Servicio no disponible');
  });

  it('cancela la consulta anterior al cambiar la búsqueda o la página', () => {
    let cancelled = false;
    const previous = new Observable<{ content: AdminFont[]; totalPages: number }>(() => () => { cancelled = true; });
    const current = new Observable<{ content: AdminFont[]; totalPages: number }>(() => undefined);
    service.list.mockReturnValueOnce(previous).mockReturnValueOnce(current);
    page.load();
    page.changePage(1);
    expect(cancelled).toBe(true);
  });

  it('debouncea la búsqueda y reinicia la página', async () => {
    vi.useFakeTimers();
    page.changePage(1);
    service.list.mockClear();
    page.searchControl.setValue('fuente');
    await vi.advanceTimersByTimeAsync(299);
    expect(service.list).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(service.list).toHaveBeenCalledWith('fuente', 0, 10);
    vi.useRealTimers();
  });

  it('muestra nombre, artista, estado y la acción contraria', () => {
    const fixture = TestBed.createComponent(AdminFontsPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    for (const text of ['Santander', 'Ana', 'Oculta', 'Página 1 de 2']) expect(el.textContent).toContain(text);
    expect(el.querySelector('[aria-label="Publicar Santander"]')).not.toBeNull();
    expect(el.querySelector('[aria-label="Editar Santander"]')).not.toBeNull();
  });

  it('muestra el error 409 recibido al publicar', () => {
    service.setStatus.mockReturnValue(throwError(() => ({ error: { mensaje: 'Sin archivos disponibles' }, status: 409 })));
    page.toggleStatus(item);
    expect(page.notice()).toBe('Sin archivos disponibles');
  });

  it('tras agregar vuelve a la primera página sin búsqueda; tras editar se queda donde estaba', () => {
    const open = TestBed.inject(Dialog).open as unknown as ReturnType<typeof vi.fn>;
    open.mockReturnValue({ closed: of(true) });
    page.q.set('jaro');
    page.changePage(1);
    page.openEdit(item);
    expect(service.list).toHaveBeenLastCalledWith('jaro', 1, 10);
    page.openCreate();
    expect(service.list).toHaveBeenLastCalledWith('', 0, 10);
  });
});
