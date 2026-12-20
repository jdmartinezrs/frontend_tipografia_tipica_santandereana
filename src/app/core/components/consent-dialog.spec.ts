import { TestBed } from '@angular/core/testing';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { PrivacyService } from '../services/privacy.service';
import { ConsentDialog } from './consent-dialog';

/** RNF-01 RN-4 · Ventana de aceptación de la política vigente. */
describe('ConsentDialog', () => {
  const aceptar = vi.fn();
  const close = vi.fn();
  const crear = (anterior: string | null = null) => {
    TestBed.configureTestingModule({
      imports: [ConsentDialog],
      providers: [
        { provide: DIALOG_DATA, useValue: { version: '1.0', anterior } },
        { provide: DialogRef, useValue: { close } },
        { provide: PrivacyService, useValue: { aceptar } },
      ],
    });
    const fixture = TestBed.createComponent(ConsentDialog);
    fixture.detectChanges();
    return fixture;
  };
  beforeEach(() => { aceptar.mockReset(); close.mockReset(); });

  it('acepta la versión vigente y se cierra', () => {
    aceptar.mockReturnValue(of({}));
    const fixture = crear();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('versión 1.0');
    fixture.componentInstance.aceptar();
    expect(aceptar).toHaveBeenCalledWith('1.0');
    expect(close).toHaveBeenCalledWith('aceptada');
  });

  it('si falla muestra el mensaje y no se cierra', () => {
    aceptar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409, error: { mensaje: 'La política cambió.' } })));
    const c = crear('0.9').componentInstance;
    c.aceptar();
    expect(c.error()).toBe('La política cambió.');
    expect(close).not.toHaveBeenCalled();
  });
});
