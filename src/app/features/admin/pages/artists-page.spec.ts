import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Dialog } from '@angular/cdk/dialog';
import { of, throwError } from 'rxjs';
import { AdminArtistRow, AdminArtistsService } from '../admin-artists.service';
import { AdminArtistsPage } from './artists-page';

describe('AdminArtistsPage (RF-10)', () => {
  const activo: AdminArtistRow = { id: 1, nombre: 'Carlos Rueda', pais: 'Colombia', fotoUrl: null, estado: 'ACTIVO', totalFuentes: 4 };
  const inactivo: AdminArtistRow = { ...activo, id: 2, nombre: 'Chachan', estado: 'INACTIVO', totalFuentes: 1 };
  const response = { items: [activo, inactivo], page: 0, size: 10, totalElements: 7, totalPages: 2 };
  let service: { list: ReturnType<typeof vi.fn>; setStatus: ReturnType<typeof vi.fn> };
  let dialog: { open: ReturnType<typeof vi.fn> };

  function create() {
    service = { list: vi.fn(() => of(response)), setStatus: vi.fn(() => of({})) };
    dialog = { open: vi.fn(() => ({ closed: of(undefined) })) };
    TestBed.configureTestingModule({ imports: [AdminArtistsPage], providers: [{ provide: AdminArtistsService, useValue: service }, { provide: Dialog, useValue: dialog }] });
    const fixture = TestBed.createComponent(AdminArtistsPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, page: fixture.componentInstance, text: () => { fixture.detectChanges(); return el.textContent!.replace(/\s+/g, ' '); } };
  }

  it('RN-5 · muestra nombre, cantidad de fuentes, estado y la acción contraria', () => {
    const { el, text } = create();
    expect(service.list).toHaveBeenCalledWith('', 0, 10);
    for (const t of ['Carlos Rueda', '4 fuentes', 'Activo', '1 fuenteInactivo', 'Inactivo', 'Página 1 de 2']) expect(text()).toContain(t);
    expect(el.querySelector('[aria-label="Desactivar Carlos Rueda"]')).not.toBeNull();
    expect(el.querySelector('[aria-label="Activar Chachan"]')).not.toBeNull();
  });

  it('RN-5 · pagina en el servidor y la búsqueda vuelve a la primera página', async () => {
    const { page } = create();
    page.changePage(1);
    expect(service.list).toHaveBeenLastCalledWith('', 1, 10);
    vi.useFakeTimers();
    page.searchControl.setValue(' roda ');
    await vi.advanceTimersByTimeAsync(300);
    vi.useRealTimers();
    expect(service.list).toHaveBeenLastCalledWith('roda', 0, 10);
  });

  it('RN-10 · desactivar avisa el efecto en el catálogo y recarga', () => {
    const { page, text } = create();
    page.toggleStatus(activo);
    expect(service.setStatus).toHaveBeenCalledWith(1, 'INACTIVO');
    expect(service.list).toHaveBeenCalledTimes(2);
    expect(text()).toContain('Carlos Rueda quedó inactivo. Su perfil y sus fuentes ya no se ven');
    page.toggleStatus(inactivo);
    expect(service.setStatus).toHaveBeenLastCalledWith(2, 'ACTIVO');
  });

  it('muestra el mensaje del servidor si no se pudo cambiar el estado o cargar', () => {
    const { page, text } = create();
    service.setStatus.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404, error: { mensaje: 'Artista no encontrado' } })));
    page.toggleStatus(activo);
    expect(text()).toContain('Artista no encontrado');
    service.list.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    page.load();
    expect(text()).toContain('No se pudieron cargar los artistas.');
  });

  it('abre el modal y recarga solo si se guardó', () => {
    const { page, text } = create();
    page.openDialog(null);
    expect(service.list).toHaveBeenCalledTimes(1);
    dialog.open.mockReturnValue({ closed: of('Se guardaron los cambios.') });
    page.openDialog(1);
    expect(dialog.open).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ data: { artistId: 1 } }));
    expect(service.list).toHaveBeenCalledTimes(2);
    expect(text()).toContain('Se guardaron los cambios.');
  });

  it('RN-5 · tras agregar vuelve a la primera página; tras editar se queda donde estaba', () => {
    const { page } = create();
    dialog.open.mockReturnValue({ closed: of('Listo.') });
    page.changePage(1);
    page.openDialog(1);
    expect(service.list).toHaveBeenLastCalledWith('', 1, 10);
    page.openDialog(null);
    expect(service.list).toHaveBeenLastCalledWith('', 0, 10);
  });
});
