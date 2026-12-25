import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { of, throwError } from 'rxjs';
import { PhotoPreparer } from '../../settings/services/photo-preparer';
import { UbicacionesService } from '../../settings/services/ubicaciones.service';
import { AdminArtistsService } from '../admin-artists.service';
import { AdminArtistDialog } from './admin-artist-dialog';

describe('AdminArtistDialog (RF-10)', () => {
  const roda = { artistaId: 7, nombre: 'Roda Bole', pais: 'Colombia', biografia: 'Diseña letras.', fotoUrl: 'https://cdn/a.jpg', estado: 'ACTIVO' };
  const photo = new Blob(['x'], { type: 'image/jpeg' });
  const bitmap = { width: 800, height: 600, close: vi.fn() };
  let service: { get: ReturnType<typeof vi.fn>; save: ReturnType<typeof vi.fn> };
  let preparer: { validar: ReturnType<typeof vi.fn>; decodificar: ReturnType<typeof vi.fn>; preparar: ReturnType<typeof vi.fn> };
  let crop: { open: ReturnType<typeof vi.fn> };
  let ref: { close: ReturnType<typeof vi.fn>; disableClose: boolean };

  function create(artistId: number | null) {
    TestBed.configureTestingModule({
      imports: [AdminArtistDialog],
      providers: [
        { provide: AdminArtistsService, useValue: service }, { provide: PhotoPreparer, useValue: preparer }, { provide: Dialog, useValue: crop },
        { provide: UbicacionesService, useValue: { paises: () => throwError(() => new Error('sin servicio')) } },
        { provide: DialogRef, useValue: ref }, { provide: DIALOG_DATA, useValue: { artistId } },
      ],
    });
    const fixture = TestBed.createComponent(AdminArtistDialog);
    fixture.detectChanges();
    return { fixture, d: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }
  const input = () => ({ files: [new File(['x'], 'foto.webp', { type: 'image/webp' })], value: 'x' }) as unknown as HTMLInputElement;

  beforeEach(() => {
    service = { get: vi.fn(() => of(roda)), save: vi.fn(() => of(roda)) };
    preparer = { validar: vi.fn(() => null), decodificar: vi.fn(async () => bitmap), preparar: vi.fn(async () => photo) };
    crop = { open: vi.fn(() => ({ closed: of({ sx: 0, sy: 0, lado: 300 }) })) };
    ref = { close: vi.fn(), disableClose: false };
    URL.createObjectURL = vi.fn(() => 'blob:foto');
    URL.revokeObjectURL = vi.fn();
  });

  it('RN-6 · nombre y país son obligatorios, también si solo tienen espacios', () => {
    const { d, fixture, el } = create(null);
    d.form.patchValue({ nombre: '   ' });
    d.save();
    fixture.detectChanges();
    expect(service.save).not.toHaveBeenCalled();
    expect(el.querySelectorAll('[role=alert]').length).toBe(2);
  });

  it('crea con la foto recortada y cierra con el mensaje', async () => {
    const { d } = create(null);
    d.form.setValue({ nombre: ' Roda Bole ', pais: 'Colombia', biografia: '' });
    await d.onFile(input());
    expect(d.photoUrl()).toBe('blob:foto');
    d.save();
    expect(service.save).toHaveBeenCalledWith(null, { nombre: 'Roda Bole', pais: 'Colombia', biografia: '', foto: photo, quitarFoto: false });
    expect(ref.close).toHaveBeenCalledWith('Agregaste a Roda Bole.');
  });

  it('cancelar el recorte no cambia la foto', async () => {
    crop.open.mockReturnValue({ closed: of(undefined) });
    const { d } = create(7);
    await d.onFile(input());
    expect(d.photoUrl()).toBe('https://cdn/a.jpg');
    expect(d.busy()).toBe(false);
  });

  it('al editar carga los datos, conserva la foto y permite quitarla', () => {
    const { d, el } = create(7);
    expect(el.querySelector('h2')!.textContent).toBe('Roda Bole');
    expect(d.form.getRawValue()).toEqual({ nombre: 'Roda Bole', pais: 'Colombia', biografia: 'Diseña letras.' });
    d.save();
    expect(service.save).toHaveBeenLastCalledWith(7, expect.objectContaining({ foto: null, quitarFoto: false }));
    d.saving.set(false);
    d.removePhoto();
    d.save();
    expect(service.save).toHaveBeenLastCalledWith(7, expect.objectContaining({ foto: null, quitarFoto: true }));
  });

  it('RN-8 · si falla, muestra el mensaje, no cierra y permite reintentar', () => {
    service.save.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 503, error: { mensaje: 'No se pudo guardar la foto. Inténtalo más tarde.' } })));
    const { d, fixture, el } = create(7);
    d.save();
    fixture.detectChanges();
    expect(el.textContent).toContain('No se pudo guardar la foto. Inténtalo más tarde.');
    expect(ref.close).not.toHaveBeenCalled();
    expect(ref.disableClose).toBe(false);
    expect(d.busy()).toBe(false);
  });
});
