import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LoginForm } from './login-form';

/** RF-06 RN-13 · "Recordar mi usuario" solo rellena el username. */
describe('LoginForm', () => {
  beforeEach(() => localStorage.clear());

  const crear = () => {
    TestBed.configureTestingModule({ imports: [LoginForm], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(LoginForm);
    fixture.detectChanges();
    return fixture;
  };

  it('rellena el username recordado y deja marcada la casilla, nunca la contraseña', () => {
    localStorage.setItem('usuarioRecordado', 'juan');
    const { componentInstance: form, nativeElement } = crear();
    expect(form.form.getRawValue()).toEqual({ username: 'juan', password: '', remember: true });
    expect((nativeElement as HTMLElement).textContent).toContain('Recordar mi usuario');
  });

  it('sin usuario recordado empieza vacío', () => {
    expect(crear().componentInstance.form.getRawValue()).toEqual({ username: '', password: '', remember: false });
  });
});
