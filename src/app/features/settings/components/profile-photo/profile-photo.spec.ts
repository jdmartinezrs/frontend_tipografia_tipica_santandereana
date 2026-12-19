import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { Dialog } from '@angular/cdk/dialog';
import { AuthService, Usuario } from '../../../auth/services/auth.service';
import { PhotoPreparer } from '../../services/photo-preparer';
import { ProfileService } from '../../services/profile.service';
import { ProfilePhoto } from './profile-photo';

/** RF-05 · CA-8 */
describe('ProfilePhoto (RF-05)', () => {
  const user = {
    usuarioId: 5, nombre: 'Ana', apellidos: 'Pérez', username: 'ana', email: 'ana@correo.com', rol: 'CLIENTE',
    tipoCliente: 'PERSONA', ciudad: null, telefono: null, estado: 'ACTIVO', intentosFallidos: 0,
    bloqueadoHasta: null, fechaRegistro: '2026-01-01T00:00:00Z', fotoUrl: null,
  } as Usuario;
  let currentUser: ReturnType<typeof signal<Usuario | null>>;
  let profile: { uploadPhoto: ReturnType<typeof vi.fn>; removePhoto: ReturnType<typeof vi.fn> };
  let preparer: { validar: ReturnType<typeof vi.fn>; decodificar: ReturnType<typeof vi.fn>; preparar: ReturnType<typeof vi.fn> };
  const bitmap = { width: 800, height: 600, close: vi.fn() };
  const blob = new Blob(['x'], { type: 'image/jpeg' });
  const zona = { sx: 10, sy: 20, lado: 300 };
  let dialog: { open: ReturnType<typeof vi.fn> };

  function create() {
    TestBed.configureTestingModule({
      imports: [ProfilePhoto],
      providers: [
        { provide: AuthService, useValue: { currentUser } },
        { provide: ProfileService, useValue: profile },
        { provide: PhotoPreparer, useValue: preparer },
        { provide: Dialog, useValue: dialog },
      ],
    });
    const fixture = TestBed.createComponent(ProfilePhoto);
    fixture.detectChanges();
    return { fixture, comp: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }

  function fileInput(file: File) {
    return { files: [file], value: 'C:\\fakepath\\foto.jpg' } as unknown as HTMLInputElement;
  }

  beforeEach(() => {
    currentUser = signal<Usuario | null>(user);
    profile = {
      uploadPhoto: vi.fn(() => of({ ...user, fotoUrl: 'https://cdn/usuarios/5/a.jpg' })),
      removePhoto: vi.fn(() => of({ ...user, fotoUrl: null })),
    };
    preparer = { validar: vi.fn(() => null), decodificar: vi.fn(async () => bitmap), preparar: vi.fn(async () => blob) };
    dialog = { open: vi.fn(() => ({ closed: of(zona) })) };
  });

  it('sin foto muestra las iniciales y el botón "Subir foto"', () => {
    const { el } = create();
    expect(el.textContent).toContain('AP');
    expect(el.textContent).toContain('Subir foto');
    expect(el.textContent).not.toContain('Quitar foto');
  });

  it('sube la foto preparada y actualiza el usuario de la sesión', async () => {
    const { comp } = create();
    const avisos: string[] = [];
    comp.saved.subscribe((m) => avisos.push(m));
    const input = fileInput(new File(['x'], 'foto.webp', { type: 'image/webp' }));
    await comp.onFile(input);
    // El editor y el recorte final usan el mismo bitmap decodificado.
    expect(dialog.open).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ data: { bitmap } }));
    expect(preparer.preparar).toHaveBeenCalledWith(bitmap, 'image/webp', zona);
    expect(bitmap.close).toHaveBeenCalled();
    expect(profile.uploadPhoto).toHaveBeenCalledWith(blob);
    expect(currentUser()?.fotoUrl).toBe('https://cdn/usuarios/5/a.jpg');
    expect(input.value).toBe('');
    expect(avisos[0]).toContain('actualizó');
  });

  it('si cancela el editor no sube nada', async () => {
    dialog.open.mockReturnValue({ closed: of(undefined) });
    const { comp } = create();
    await comp.onFile(fileInput(new File(['x'], 'foto.jpg', { type: 'image/jpeg' })));
    expect(preparer.preparar).not.toHaveBeenCalled();
    expect(profile.uploadPhoto).not.toHaveBeenCalled();
    expect(comp.busy()).toBe(false);
  });

  it('un archivo inválido no llega al servidor', async () => {
    preparer.validar.mockReturnValue('Selecciona una imagen (JPG, PNG o WebP).');
    const { comp } = create();
    await comp.onFile(fileInput(new File(['x'], 'doc.pdf', { type: 'application/pdf' })));
    expect(profile.uploadPhoto).not.toHaveBeenCalled();
    expect(comp.error()).toContain('Selecciona una imagen');
  });

  it('muestra el mensaje del backend si la subida falla', async () => {
    profile.uploadPhoto.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 503, error: { mensaje: 'No se pudo guardar la foto. Inténtalo más tarde.' } })));
    const { comp } = create();
    await comp.onFile(fileInput(new File(['x'], 'foto.jpg', { type: 'image/jpeg' })));
    expect(comp.error()).toBe('No se pudo guardar la foto. Inténtalo más tarde.');
    expect(comp.busy()).toBe(false);
    expect(currentUser()?.fotoUrl).toBeNull();
  });

  it('con foto permite quitarla', () => {
    currentUser.set({ ...user, fotoUrl: 'https://cdn/usuarios/5/a.jpg' });
    const { comp, el, fixture } = create();
    expect(el.querySelector('img')?.getAttribute('src')).toBe('https://cdn/usuarios/5/a.jpg');
    comp.remove();
    fixture.detectChanges();
    expect(profile.removePhoto).toHaveBeenCalled();
    expect(currentUser()?.fotoUrl).toBeNull();
    expect(el.textContent).toContain('AP');
  });
});
