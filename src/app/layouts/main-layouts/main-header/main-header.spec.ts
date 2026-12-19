import { TestBed } from '@angular/core/testing';
import { computed, signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { AuthService, Usuario } from '../../../features/auth/services/auth.service';
import { MainHeader } from './main-header';

/** RF-05 · CA-9: el avatar reemplaza al buscador. */
describe('MainHeader · avatar (RF-05)', () => {
  const cliente = {
    usuarioId: 5, nombre: 'Ana', apellidos: 'Pérez', username: 'ana', email: 'ana@correo.com', rol: 'CLIENTE',
    tipoCliente: 'PERSONA', ciudad: null, telefono: null, estado: 'ACTIVO', intentosFallidos: 0,
    bloqueadoHasta: null, fechaRegistro: '2026-01-01T00:00:00Z', fotoUrl: null,
  } as Usuario;
  let currentUser: ReturnType<typeof signal<Usuario | null>>;

  function create() {
    TestBed.configureTestingModule({
      imports: [MainHeader],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { currentUser, isCliente: computed(() => currentUser()?.rol === 'CLIENTE'), logout: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(MainHeader);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  beforeEach(() => { currentUser = signal<Usuario | null>(cliente); });

  it('ya no muestra el buscador', () => {
    const { el } = create();
    expect(el.querySelector('input[type="search"]')).toBeNull();
  });

  it('muestra las iniciales sin foto y enlaza a Configuración', () => {
    const { el } = create();
    const link = el.querySelector('a[aria-label="Ir a Configuración"]');
    expect(link?.getAttribute('href')).toBe('/settings');
    expect(link?.textContent).toContain('AP');
  });

  it('muestra la foto y cambia al instante cuando se actualiza', () => {
    const { el, fixture } = create();
    currentUser.set({ ...cliente, fotoUrl: 'https://cdn/usuarios/5/a.jpg' });
    fixture.detectChanges();
    expect(el.querySelector('a img')?.getAttribute('src')).toBe('https://cdn/usuarios/5/a.jpg');
  });

  it('un administrador no ve el avatar', () => {
    currentUser.set({ ...cliente, rol: 'ADMIN' });
    const { el } = create();
    expect(el.querySelector('a[aria-label="Ir a Configuración"]')).toBeNull();
  });
});
