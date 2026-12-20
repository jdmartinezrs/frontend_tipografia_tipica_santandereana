import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { UbicacionesService } from '../../../settings/services/ubicaciones.service';
import { RegisterForm } from './register-form';

describe('RegisterForm · ubicación (RF-04)', () => {
  let ubicaciones: { paises: ReturnType<typeof vi.fn>; departamentos: ReturnType<typeof vi.fn>; ciudades: ReturnType<typeof vi.fn> };

  function create() {
    TestBed.configureTestingModule({
      imports: [RegisterForm],
      providers: [provideRouter([]), { provide: UbicacionesService, useValue: ubicaciones }],
    });
    const fixture = TestBed.createComponent(RegisterForm);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  function fillPersonal(form: RegisterForm['form']) {
    form.patchValue({ firstName: 'Ana', lastName: 'Pérez', email: 'ana@correo.com', username: 'ana', password: 'Clave123', confirmPassword: 'Clave123', aceptaTratamiento: true });
  }

  beforeEach(() => {
    ubicaciones = {
      paises: vi.fn(() => of([{ iso2: 'CO', nombre: 'Colombia', indicativo: '+57' }, { iso2: 'EC', nombre: 'Ecuador', indicativo: '+593' }])),
      departamentos: vi.fn((p: string) => of(p === 'CO' ? [{ iso: 'SAN', nombre: 'Santander' }] : [{ iso: 'P', nombre: 'Pichincha' }])),
      ciudades: vi.fn(() => of([{ id: 20768, nombre: 'Bucaramanga' }])),
    };
  });

  it('preselecciona Colombia y carga sus departamentos', () => {
    const form = create();
    expect(form.form.controls.pais.value).toBe('CO');
    expect(ubicaciones.departamentos).toHaveBeenCalledWith('CO');
    expect(form.form.controls.departamento.enabled).toBe(true);
    expect(form.form.controls.ciudad.disabled).toBe(true);
  });

  it('cambiar el país limpia departamento y ciudad y sugiere su indicativo', () => {
    const form = create();
    form.form.controls.departamento.setValue('SAN');
    form.form.controls.ciudad.setValue('20768');
    form.form.controls.pais.setValue('EC');
    expect(form.form.controls.departamento.value).toBe('');
    expect(form.form.controls.ciudad.value).toBe('');
    expect(form.form.controls.dialCode.value).toBe('+593');
  });

  it('no permite registrarse sin ciudad', () => {
    const form = create();
    const emitted = vi.fn();
    form.submitted.subscribe(emitted);
    fillPersonal(form.form);
    form.onSubmit();
    expect(emitted).not.toHaveBeenCalled();
    form.form.controls.departamento.setValue('SAN');
    form.form.controls.ciudad.setValue('20768');
    form.onSubmit();
    expect(emitted).toHaveBeenCalledWith(expect.objectContaining({ pais: 'CO', departamento: 'SAN', ciudad: '20768' }));
  });

  it('envía el tipo de cliente y solo exige apellidos a una persona', () => {
    const form = create();
    const emitted = vi.fn();
    form.submitted.subscribe(emitted);
    fillPersonal(form.form);
    form.form.patchValue({ lastName: '', departamento: 'SAN', ciudad: '20768' });
    expect(form.form.controls.tipoCliente.value).toBe('PERSONA');
    form.onSubmit();
    expect(emitted).not.toHaveBeenCalled();                 // persona sin apellidos
    form.form.controls.tipoCliente.setValue('EMPRESA');
    form.onSubmit();
    expect(emitted).toHaveBeenCalledWith(expect.objectContaining({ tipoCliente: 'EMPRESA', lastName: '' }));
  });

  // RNF-01 RN-1
  it('no permite registrarse sin aceptar la política', () => {
    const form = create();
    const emitted = vi.fn();
    form.submitted.subscribe(emitted);
    expect(form.form.controls.aceptaTratamiento.value).toBe(false);          // sin marcar por defecto
    fillPersonal(form.form);
    form.form.patchValue({ departamento: 'SAN', ciudad: '20768', aceptaTratamiento: false });
    form.onSubmit();
    expect(emitted).not.toHaveBeenCalled();
    form.form.controls.aceptaTratamiento.setValue(true);
    form.onSubmit();
    expect(emitted).toHaveBeenCalledWith(expect.objectContaining({ aceptaTratamiento: true }));
  });

  it('si la API falla muestra el error y permite reintentar', () => {
    ubicaciones.paises.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 503, error: { mensaje: 'No disponible' } })));
    const form = create();
    expect(form.cascade.error()).toBe('No disponible');
    form.cascade.load();
    expect(form.cascade.error()).toBe('');
    expect(form.cascade.paises().length).toBe(2);
  });
});
