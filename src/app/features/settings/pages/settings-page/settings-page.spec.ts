import { NEVER } from 'rxjs';
import { PrivacyService } from '../../../../core/services/privacy.service';
import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { AuthService, Usuario } from '../../../auth/services/auth.service';
import { ProfileService } from '../../services/profile.service';
import { UbicacionesService } from '../../services/ubicaciones.service';
import { AVISO_MS, SettingsPage } from './settings-page';

describe('SettingsPage (RF-04)', () => {
  const user: Usuario = {
    usuarioId: 5, nombre: 'Ana', apellidos: 'Pérez', username: 'ana', email: 'ana@correo.com', rol: 'CLIENTE',
    tipoCliente: 'PERSONA', ciudad: { ciudadId: 1, nombre: 'Bucaramanga' }, telefono: null, estado: 'ACTIVO',
    intentosFallidos: 0, bloqueadoHasta: null, fechaRegistro: '2026-01-01T00:00:00Z',
    ubicacion: { pais: { iso2: 'CO', nombre: 'Colombia', indicativo: '+57' }, departamento: { iso: 'SAN', nombre: 'Santander' }, ciudad: { id: 20768, nombre: 'Bucaramanga' } },
  };
  let currentUser: ReturnType<typeof signal<Usuario | null>>;
  let profile: { update: ReturnType<typeof vi.fn> };
  let ubicaciones: { paises: ReturnType<typeof vi.fn>; departamentos: ReturnType<typeof vi.fn>; ciudades: ReturnType<typeof vi.fn> };

  function create() {
    TestBed.configureTestingModule({
      imports: [SettingsPage],
      providers: [
        { provide: AuthService, useValue: { currentUser } },
        { provide: ProfileService, useValue: profile },
        { provide: UbicacionesService, useValue: ubicaciones },
        { provide: PrivacyService, useValue: { estado: () => NEVER } },
      ],
    });
    const fixture = TestBed.createComponent(SettingsPage);
    fixture.detectChanges();
    return { fixture, page: fixture.componentInstance };
  }

  beforeEach(() => {
    currentUser = signal<Usuario | null>(user);
    profile = { update: vi.fn((r) => of({ ...user, ...r, apellidos: r.apellidos })) };
    ubicaciones = {
      paises: vi.fn(() => of([{ iso2: 'CO', nombre: 'Colombia', indicativo: '+57' }, { iso2: 'EC', nombre: 'Ecuador', indicativo: '+593' }])),
      departamentos: vi.fn((p: string) => of(p === 'CO' ? [{ iso: 'SAN', nombre: 'Santander' }] : [{ iso: 'P', nombre: 'Pichincha' }])),
      ciudades: vi.fn(() => of([{ id: 20768, nombre: 'Bucaramanga' }])),
    };
  });

  // CA-1
  it('muestra los datos actuales del perfil', () => {
    const { fixture } = create();
    const text = (fixture.nativeElement as HTMLElement).textContent!;
    expect(text).toContain('Ana Pérez');
    expect(text).toContain('ana@correo.com');
    expect(text).toContain('Persona');
    expect(text).toContain('Bucaramanga, Santander, Colombia');
  });

  it('al editar precarga la ubicación guardada', () => {
    const { page } = create();
    page.edit();
    expect(page.form.controls.pais.value).toBe('CO');
    expect(page.form.controls.departamento.value).toBe('SAN');
    expect(page.form.controls.ciudad.value).toBe('20768');
  });

  // CA-2
  it('guarda nombre, tipo, ciudad y correo (mismo correo no pide contraseña)', () => {
    const { page } = create();
    page.edit();
    page.form.controls.nombre.setValue('Ana María');
    page.form.controls.tipoCliente.setValue('EMPRESA');
    page.save();
    // Solo viajan los campos modificados.
    expect(profile.update).toHaveBeenCalledWith({ nombre: 'Ana María', tipoCliente: 'EMPRESA' });
    expect(page.mode()).toBe('view');
    expect(page.success()).toContain('actualizó');
    expect(currentUser()!.nombre).toBe('Ana María');
  });

  it('cambiar solo la ciudad envía solo la ubicación', () => {
    ubicaciones.ciudades.mockReturnValue(of([{ id: 20768, nombre: 'Bucaramanga' }, { id: 20770, nombre: 'Girón' }]));
    const { page } = create();
    page.edit();
    page.form.controls.ciudad.setValue('20770');
    page.save();
    expect(profile.update).toHaveBeenCalledWith({ ubicacion: { paisIso2: 'CO', departamentoIso: 'SAN', ciudadId: 20770 } });
  });

  it('el aviso de éxito desaparece solo a los pocos segundos', () => {
    vi.useFakeTimers();
    try {
      const { page } = create();
      page.edit();
      page.form.controls.nombre.setValue('Otra');
      page.save();
      expect(page.success()).toContain('actualizó');
      vi.advanceTimersByTime(AVISO_MS);
      expect(page.success()).toBe('');
    } finally { vi.useRealTimers(); }
  });

  it('sin cambios no llama al backend', () => {
    const { page } = create();
    page.edit();
    page.save();
    expect(profile.update).not.toHaveBeenCalled();
    expect(page.mode()).toBe('view');
  });

  it('un perfil sin tipo de cliente ni ubicación permite cambiar solo el teléfono', () => {
    currentUser.set({ ...user, tipoCliente: null, ubicacion: null, ciudad: null });
    const { page } = create();
    page.edit();
    page.form.controls.telefono.setValue('3009998877');
    page.save();
    expect(profile.update).toHaveBeenCalledWith({ telefono: '3009998877' });
  });

  // RN-6
  it('al cambiar el país se vacían departamento y ciudad', () => {
    const { page } = create();
    page.edit();
    page.form.controls.pais.setValue('EC');
    expect(page.form.controls.departamento.value).toBe('');
    expect(page.form.controls.ciudad.value).toBe('');
    expect(page.form.controls.ciudad.disabled).toBe(true);
    expect(ubicaciones.departamentos).toHaveBeenLastCalledWith('EC');
    page.save();
    expect(profile.update).not.toHaveBeenCalled();
  });

  it('cambiar el correo exige la contraseña actual', () => {
    const { page } = create();
    page.edit();
    page.form.controls.email.setValue('nuevo@correo.com');
    expect(page.emailChanged()).toBe(true);
    page.save();
    expect(profile.update).not.toHaveBeenCalled();
    page.form.controls.passwordActual.setValue('Clave123');
    page.save();
    expect(profile.update).toHaveBeenCalledWith({ email: 'nuevo@correo.com', passwordActual: 'Clave123' });
  });

  // CA-3
  it('si el correo ya está en uso muestra el error bajo el campo', () => {
    profile.update.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409, error: { mensaje: 'El correo ya está registrado por otro usuario.' } })));
    const { page } = create();
    page.edit();
    page.form.controls.email.setValue('pedro@correo.com');
    page.form.controls.passwordActual.setValue('Clave123');
    page.save();
    expect(page.form.controls.email.errors?.['server']).toBe('El correo ya está registrado por otro usuario.');
    expect(page.mode()).toBe('edit');
  });

  it('un 409 que no es del correo se muestra como error general', () => {
    profile.update.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409, error: { mensaje: 'El registro entra en conflicto con datos existentes' } })));
    const { page } = create();
    page.edit();
    page.form.controls.nombre.setValue('Otro');
    page.save();
    expect(page.form.controls.email.errors).toBeNull();
    expect(page.error()).toContain('conflicto');
  });

  it('si la API de ubicación falla lo indica y permite reintentar', () => {
    ubicaciones.paises.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 503, error: { mensaje: 'No disponible' } })));
    const { page } = create();
    page.edit();
    expect(page.locationError()).toBe('No disponible');
    page.retryLocations();
    expect(page.locationError()).toBe('');
    expect(page.form.controls.pais.value).toBe('CO');
  });
});
