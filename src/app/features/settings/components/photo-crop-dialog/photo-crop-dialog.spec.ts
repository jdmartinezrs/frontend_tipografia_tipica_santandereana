import { TestBed } from '@angular/core/testing';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { PhotoCropDialog, VISOR } from './photo-crop-dialog';

describe('PhotoCropDialog (RF-05)', () => {
  let ref: { close: ReturnType<typeof vi.fn> };

  function create() {
    ref = { close: vi.fn() };
    TestBed.configureTestingModule({
      imports: [PhotoCropDialog],
      providers: [{ provide: DialogRef, useValue: ref }, { provide: DIALOG_DATA, useValue: { bitmap: { width: VISOR * 2, height: VISOR } } }],
    });
    const fixture = TestBed.createComponent(PhotoCropDialog);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('devuelve la zona centrada si no se mueve nada', () => {
    const c = create();
    c.confirm();
    expect(ref.close).toHaveBeenCalledWith({ sx: VISOR / 2, sy: 0, lado: VISOR });
  });

  it('mover y acercar cambia la zona elegida', () => {
    const c = create();
    c.pan(-40, 0);                                // arrastra a la izquierda: se ve más a la derecha
    c.setZoom(2);
    c.confirm();
    const zona = ref.close.mock.calls[0][0];
    expect(zona.lado).toBeCloseTo(VISOR / 2);
    expect(zona.sx).toBeGreaterThan(VISOR / 2);
  });

});
