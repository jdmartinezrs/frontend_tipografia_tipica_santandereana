import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { PasswordRecoveryService } from '../../services/password-recovery.service';
import { ResetPasswordPage } from './reset-password-page';

describe('ResetPasswordPage', () => {
  let service: { validar: ReturnType<typeof vi.fn>; restablecer: ReturnType<typeof vi.fn> };

  function create(token: string | null) {
    TestBed.configureTestingModule({
      imports: [ResetPasswordPage],
      providers: [
        provideRouter([]),
        { provide: PasswordRecoveryService, useValue: service },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(token ? { token } : {}) } } },
      ],
    });
    const fixture = TestBed.createComponent(ResetPasswordPage);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  const invalido = new HttpErrorResponse({ status: 400, error: { mensaje: 'El enlace no es válido o ha expirado. Solicita uno nuevo.' } });

  beforeEach(() => {
    service = { validar: vi.fn().mockReturnValue(of(undefined)), restablecer: vi.fn().mockReturnValue(of(undefined)) };
  });

  // F-3
  it('sin token queda inválido y no llama al backend', () => {
    const page = create(null);
    expect(page.state()).toBe('invalido');
    expect(service.validar).not.toHaveBeenCalled();
  });

  // F-4
  it('token aceptado muestra el formulario', () => {
    const page = create('abc');
    expect(service.validar).toHaveBeenCalledWith('abc');
    expect(page.state()).toBe('formulario');
  });

  it('token rechazado muestra el mensaje del backend', () => {
    service.validar.mockReturnValue(throwError(() => invalido));
    const page = create('vencido');
    expect(page.state()).toBe('invalido');
    expect(page.error()).toContain('ha expirado');
  });

  // F-2
  it('exige longitud, letra + número y que las contraseñas coincidan', () => {
    const page = create('abc');
    const { password, confirm } = page.form.controls;
    password.setValue('corta1'); expect(password.hasError('minlength')).toBe(true);
    password.setValue('solotexto'); expect(password.hasError('pattern')).toBe(true);
    password.setValue('12345678'); expect(password.hasError('pattern')).toBe(true);
    password.setValue('NuevaClave123'); expect(password.valid).toBe(true);
    confirm.setValue('OtraClave123'); expect(confirm.hasError('mismatch')).toBe(true);
    confirm.setValue('NuevaClave123'); expect(page.form.valid).toBe(true);
    page.onSubmit();
    expect(service.restablecer).toHaveBeenCalledWith('abc', 'NuevaClave123');
  });

  it('no envía si el formulario es inválido', () => {
    const page = create('abc');
    page.form.controls.password.setValue('NuevaClave123');
    page.form.controls.confirm.setValue('Distinta123');
    page.onSubmit();
    expect(service.restablecer).not.toHaveBeenCalled();
  });

  // F-5
  it('tras restablecer queda en listo', () => {
    const page = create('abc');
    page.form.setValue({ password: 'NuevaClave123', confirm: 'NuevaClave123' });
    page.onSubmit();
    expect(page.state()).toBe('listo');
  });

  it('si el enlace vence mientras escribe pasa a inválido', () => {
    service.restablecer.mockReturnValue(throwError(() => invalido));
    const page = create('abc');
    page.form.setValue({ password: 'NuevaClave123', confirm: 'NuevaClave123' });
    page.onSubmit();
    expect(page.state()).toBe('invalido');
  });
});
