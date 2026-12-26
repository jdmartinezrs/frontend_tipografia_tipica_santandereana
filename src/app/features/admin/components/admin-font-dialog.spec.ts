import { TestBed } from '@angular/core/testing';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { of, throwError } from 'rxjs';
import { AdminFontsService } from '../admin-fonts.service';
import { AdminFontDialog } from './admin-font-dialog';

describe('AdminFontDialog', () => {
  let service: {
    listArtists: ReturnType<typeof vi.fn>; listCategories: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>; get: ReturnType<typeof vi.fn>;
    setFree: ReturnType<typeof vi.fn>; uploadVariants: ReturnType<typeof vi.fn>; setStatus: ReturnType<typeof vi.fn>;
  };
  let dialog: AdminFontDialog;

  beforeEach(() => {
    service = {
      listArtists: vi.fn().mockReturnValue(of([{ id: 1, nombre: 'Artista' }])),
      listCategories: vi.fn().mockReturnValue(of([{ id: 2, nombre: 'Categoría' }])),
      create: vi.fn().mockReturnValue(of({ id: 8, nombre: 'Nueva', estado: 'OCULTA' })),
      get: vi.fn().mockReturnValue(of({ id: 8, nombre: 'Existente', estado: 'OCULTA', variantes: [] })),
      uploadVariants: vi.fn().mockReturnValue(of({ resultados: [{ archivo: 'uno.ttf', estado: 'CREADO', peso: 400, estilo: 'Regular', tienePreview: true }, { archivo: 'dos.ttf', estado: 'RECHAZADO', motivo: 'Inválido', tienePreview: false }] })),
      setStatus: vi.fn().mockReturnValue(of({})),
      setFree: vi.fn((id: number, change: { gratuita: boolean }) => of({ id, nombre: 'Existente', estado: 'OCULTA', gratuita: change.gratuita, variantes: [] })),
    };
    TestBed.configureTestingModule({ imports: [AdminFontDialog], providers: [{ provide: AdminFontsService, useValue: service }, { provide: DIALOG_DATA, useValue: {} }, { provide: DialogRef, useValue: { close: vi.fn() } }] });
    dialog = TestBed.createComponent(AdminFontDialog).componentInstance;
  });

  it('valida los campos obligatorios y los límites del nombre', () => {
    expect(dialog.name.invalid).toBe(true);
    dialog.name.setValue('x'.repeat(101));
    expect(dialog.name.hasError('maxlength')).toBe(true);
    dialog.price.setValue('0');
    expect(dialog.price.invalid).toBe(true);
  });

  it('conserva el id al fallar la subida y reintenta sin recrear', async () => {
    dialog.name.setValue('Nueva'); dialog.artistId.setValue('1'); dialog.categoryId.setValue('2'); dialog.price.setValue('10');
    const file = new File(['font'], 'a.ttf');
    dialog.onFileInput({ target: { files: [file], value: '' } } as unknown as Event);
    service.uploadVariants.mockReturnValueOnce(throwError(() => ({ error: { message: 'Error temporal' } })));
    await dialog.save();
    expect(dialog.fontId()).toBe(8);
    expect(service.create).toHaveBeenCalledTimes(1);
    expect(dialog.submitLabel()).toBe('Reintentar subida');
    await dialog.save();
    expect(service.create).toHaveBeenCalledTimes(1);
    expect(dialog.results().map((result) => result.estado)).toEqual(['CREADO', 'RECHAZADO']);
  });

  it('Fuentes gratuitas RN-4 · crea y sube sin pedir precios', async () => {
    dialog.name.setValue('Nueva'); dialog.artistId.setValue('1'); dialog.categoryId.setValue('2'); dialog.free.setValue(true);
    const file = new File(['font'], 'a.ttf');
    dialog.onFileInput({ target: { files: [file], value: '' } } as unknown as Event);
    await dialog.save();
    expect(service.create).toHaveBeenCalledWith(expect.objectContaining({ gratuita: true, precioFamilia: undefined }));
    expect(service.uploadVariants).toHaveBeenCalledWith(8, [file], undefined, undefined);
  });

  describe('Fuentes gratuitas RN-5 · en una fuente existente', () => {
    function edit(font: object) {
      service.get.mockReturnValue(of({ id: 8, nombre: 'Existente', estado: 'OCULTA', variantes: [], ...font }));
      TestBed.overrideProvider(DIALOG_DATA, { useValue: { fontId: 8 } });
      const fixture = TestBed.createComponent(AdminFontDialog);
      fixture.detectChanges();
      return { page: fixture.componentInstance, el: fixture.nativeElement as HTMLElement, fixture };
    }
    beforeEach(() => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [AdminFontDialog], providers: [{ provide: AdminFontsService, useValue: service }, { provide: DIALOG_DATA, useValue: {} }, { provide: DialogRef, useValue: { close: vi.fn() } }] });
    });

    it('la marca como gratuita', async () => {
      const { page, el, fixture } = edit({ gratuita: false, variantes: [{ peso: 'Regular', precio: 30 }] });
      expect(el.querySelector('#edit-font-price')).not.toBeNull();
      el.querySelector<HTMLInputElement>('input[type=checkbox]')!.click();
      fixture.detectChanges();
      expect(el.querySelector('#edit-font-price')).toBeNull();
      expect(await page.applyFree()).toBe(true);
      expect(service.setFree).toHaveBeenCalledWith(8, { gratuita: true });
      expect(page.freeChanged()).toBe(false);
    });

    it('para quitar la marca exige un precio y muestra el error del servidor', async () => {
      const { page } = edit({ gratuita: true, variantes: [{ peso: 'Regular', precio: null }] });
      page.free.setValue(false);
      expect(await page.applyFree()).toBe(false);
      expect(service.setFree).not.toHaveBeenCalled();
      page.price.setValue('20');
      service.setFree.mockReturnValueOnce(throwError(() => ({ error: { mensaje: 'Indica el precio por peso' } })) as never);
      expect(await page.applyFree()).toBe(false);
      expect(page.error()).toBe('Indica el precio por peso');
      expect(await page.applyFree()).toBe(true);
      expect(service.setFree).toHaveBeenLastCalledWith(8, { gratuita: false, precio: 20 });
    });
  });

  it('sube archivos en lotes de tres', async () => {
    dialog.name.setValue('Nueva'); dialog.artistId.setValue('1'); dialog.categoryId.setValue('2'); dialog.price.setValue('10');
    const files = Array.from({ length: 7 }, (_, i) => new File(['x'], `${i}.ttf`));
    dialog.onFileInput({ target: { files, value: '' } } as unknown as Event);
    await dialog.save();
    expect(service.uploadVariants.mock.calls.map((call) => call[1].length)).toEqual([3, 3, 1]);
  });
});
