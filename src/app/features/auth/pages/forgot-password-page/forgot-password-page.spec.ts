import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { PasswordRecoveryService } from '../../services/password-recovery.service';
import { ForgotPasswordPage } from './forgot-password-page';

describe('ForgotPasswordPage', () => {
  let service: { solicitar: ReturnType<typeof vi.fn> };
  let page: ForgotPasswordPage;

  beforeEach(() => {
    service = { solicitar: vi.fn().mockReturnValue(of({ mensaje: 'Si el correo está registrado, recibirás un enlace.' })) };
    TestBed.configureTestingModule({
      imports: [ForgotPasswordPage],
      providers: [provideRouter([]), { provide: PasswordRecoveryService, useValue: service }],
    });
    page = TestBed.createComponent(ForgotPasswordPage).componentInstance;
  });

  it('no envía un correo inválido', () => {
    page.form.controls.email.setValue('no-es-correo');
    page.onSubmit();
    expect(service.solicitar).not.toHaveBeenCalled();
  });

  // F-6
  it('muestra el mensaje genérico tras enviar', () => {
    page.form.controls.email.setValue('ana@correo.com');
    page.onSubmit();
    expect(service.solicitar).toHaveBeenCalledWith('ana@correo.com');
    expect(page.sent()).toContain('Si el correo está registrado');
  });

  it('muestra un error de conexión y deja reintentar', () => {
    service.solicitar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
    page.form.controls.email.setValue('ana@correo.com');
    page.onSubmit();
    expect(page.sent()).toBe('');
    expect(page.error()).toContain('No se pudo conectar');
    expect(page.submitting()).toBe(false);
  });
});
