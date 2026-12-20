import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { AppButton } from '../../../../shared/components/app-button/app-button';
import { FormField } from '../../../../shared/components/form-field/form-field';
import { SelectField, SelectOption } from '../../../../shared/components/select-field/select-field';
import { AuthService, Usuario } from '../../../auth/services/auth.service';
import { apiErrorMessage } from '../../../auth/services/password-recovery.service';
import { ProfileService, ProfileUpdateRequest, TipoCliente } from '../../services/profile.service';
import { UbicacionesService } from '../../services/ubicaciones.service';
import { UbicacionCascade } from '../../ubicacion-cascade';
import { PrivacySection } from '../../components/privacy-section/privacy-section';
import { ProfilePhoto } from '../../components/profile-photo/profile-photo';

/** Tiempo que el aviso de éxito permanece visible. */
export const AVISO_MS = 2800;

export const TIPOS_CLIENTE: SelectOption[] = [
  { value: 'PERSONA', label: 'Persona' },
  { value: 'EMPRESA', label: 'Empresa' },
  { value: 'AGENCIA', label: 'Agencia' },
];

/** Si se elige país, departamento y ciudad son obligatorios (ubicación completa o ninguna). */
export function ubicacionCompleta(group: AbstractControl): ValidationErrors | null {
  const pais = group.get('pais')?.value;
  for (const name of ['departamento', 'ciudad']) {
    const control = group.get(name)!;
    const missing = !!pais && !control.value;
    const errors = { ...(control.errors ?? {}) };
    delete errors['required'];
    control.setErrors(missing ? { ...errors, required: true } : Object.keys(errors).length ? errors : null);
  }
  return null;
}

@Component({
  selector: 'app-settings-page',
  imports: [ReactiveFormsModule, FormField, SelectField, AppButton, ProfilePhoto, PrivacySection],
  styles: [`
    .aviso { animation: aviso-entra 200ms ease-out, aviso-sale 400ms ease-in 2.4s forwards; }
    @keyframes aviso-entra { from { opacity: 0; transform: translateY(-6px); } }
    @keyframes aviso-sale { to { opacity: 0; transform: translateY(-6px); } }
  `],
  template: `
    <div class="mx-auto w-full max-w-3xl pb-10">
      <h1 class="text-2xl font-bold text-brand-yellow">Configuración</h1>
      <p class="mb-6 text-sm text-white/80">Consulta y actualiza la información de tu perfil.</p>

      @if (success()) {
        <p role="status" class="aviso mb-4 rounded-xl bg-[#FFF1A8] px-4 py-3 text-sm font-semibold text-[#2a1a05] shadow-md">{{ success() }}</p>
      }

      <section class="rounded-[36px] bg-gradient-to-b from-[#FFD556] via-[#E9BC45] to-[#D4A53A] px-8 py-8 text-[#2a1a05] shadow-2xl sm:px-10">
        @if (!user()) {
          <p role="status">Cargando tu perfil…</p>
        } @else if (mode() === 'view') {
          <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 class="text-xl font-bold">Mi perfil</h2>
            <app-button (click)="edit()">Editar perfil</app-button>
          </div>
          <div class="mb-7">
            <app-profile-photo (saved)="onPhotoSaved($event)" />
          </div>
          <dl class="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
            <div><dt class="text-xs font-semibold uppercase tracking-wide opacity-70">Nombre</dt><dd class="mt-1 font-medium">{{ fullName() }}</dd></div>
            <div><dt class="text-xs font-semibold uppercase tracking-wide opacity-70">Username</dt><dd class="mt-1 font-medium">{{ user()!.username }}</dd></div>
            <div><dt class="text-xs font-semibold uppercase tracking-wide opacity-70">Correo electrónico</dt><dd class="mt-1 break-all font-medium">{{ user()!.email }}</dd></div>
            <div><dt class="text-xs font-semibold uppercase tracking-wide opacity-70">Tipo de cliente</dt><dd class="mt-1 font-medium">{{ tipoLabel() }}</dd></div>
            <div><dt class="text-xs font-semibold uppercase tracking-wide opacity-70">Teléfono</dt><dd class="mt-1 font-medium">{{ user()!.telefono || 'Sin registrar' }}</dd></div>
            <div><dt class="text-xs font-semibold uppercase tracking-wide opacity-70">Ubicación</dt><dd class="mt-1 font-medium">{{ locationLabel() }}</dd></div>
          </dl>
        } @else {
          <h2 class="mb-1 text-xl font-bold">Editar perfil</h2>
          <p class="mb-6 text-sm">Cambia solo lo que necesites; los demás datos se conservan.</p>
          @if (error()) {
            <p role="alert" aria-live="assertive" class="mb-4 rounded-xl border border-red-800/20 bg-red-100 px-4 py-3 text-sm font-semibold text-[#7a1f1f]">{{ error() }}</p>
          }
          <form [formGroup]="form" (ngSubmit)="save()" class="flex flex-col gap-6" novalidate>
            <fieldset class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <legend class="mb-3 text-sm font-bold uppercase tracking-wide opacity-80">Datos personales</legend>
              <app-form-field id="nombre" label="Nombres" autocomplete="given-name" [control]="form.controls.nombre" />
              <app-form-field id="apellidos" label="Apellidos" autocomplete="family-name" [control]="form.controls.apellidos" />
              <app-form-field id="email" label="Correo electrónico" type="email" autocomplete="email" [control]="form.controls.email" />
              <app-select-field id="tipoCliente" label="Tipo de cliente" [control]="form.controls.tipoCliente" [options]="tipos" />
              <app-form-field id="telefono" label="Teléfono" type="tel" autocomplete="tel" placeholder="Opcional" [control]="form.controls.telefono" />
              <div class="flex flex-col gap-1.5">
                <span class="text-sm font-semibold">Username</span>
                <p class="flex h-12 items-center rounded-[14px] bg-white/50 px-4 text-[15px]">{{ user()!.username }}</p>
              </div>
            </fieldset>

            <fieldset class="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <legend class="mb-3 text-sm font-bold uppercase tracking-wide opacity-80">Ubicación</legend>
              <app-select-field id="pais" label="País" placeholder="Selecciona un país" [control]="form.controls.pais" [options]="paises()" />
              <app-select-field id="departamento" label="Departamento / estado" placeholder="Selecciona un departamento" [control]="form.controls.departamento" [options]="departamentos()" />
              <app-select-field id="ciudad" label="Ciudad" placeholder="Selecciona una ciudad" [control]="form.controls.ciudad" [options]="ciudades()" />
              @if (locationLoading()) {
                <p role="status" class="text-sm sm:col-span-3">Cargando ubicaciones…</p>
              }
              @if (locationError()) {
                <p role="alert" class="text-sm font-semibold text-[#7a1f1f] sm:col-span-3">
                  {{ locationError() }}
                  <button type="button" class="ml-2 underline" (click)="retryLocations()">Reintentar</button>
                </p>
              }
            </fieldset>

            @if (emailChanged()) {
              <fieldset class="rounded-2xl bg-white/40 p-4">
                <legend class="sr-only">Confirmar cambio de correo</legend>
                <p class="mb-3 text-sm">Por seguridad, para cambiar tu correo ingresa tu contraseña actual. Enviaremos un aviso a tu correo anterior.</p>
                <app-form-field id="passwordActual" label="Contraseña actual" type="password" autocomplete="current-password" [control]="form.controls.passwordActual" />
              </fieldset>
            }

            <div class="flex flex-wrap justify-end gap-3">
              <button type="button" class="rounded-full px-6 py-3 text-[15px] font-medium hover:underline" (click)="cancel()" [disabled]="saving()">Cancelar</button>
              <app-button type="submit" [disabled]="saving()">{{ saving() ? 'Guardando…' : 'Guardar cambios' }}</app-button>
            </div>
          </form>
        }
      </section>

      <!-- RNF-01 · Privacidad y datos -->
      <app-privacy-section />
    </div>
  `,
})
export class SettingsPage {
  private auth = inject(AuthService);
  private profile = inject(ProfileService);
  private ubicaciones = inject(UbicacionesService);
  private fb = inject(NonNullableFormBuilder);
  private destroyRef = inject(DestroyRef);

  readonly tipos = TIPOS_CLIENTE;
  readonly user = this.auth.currentUser;
  readonly mode = signal<'view' | 'edit'>('view');
  readonly saving = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  /** El aviso se lee unos segundos y se va solo (la animación lo desvanece justo antes). */
  private avisoTimer?: ReturnType<typeof setTimeout>;
  readonly emailChanged = signal(false);

  readonly fullName = computed(() => [this.user()?.nombre, this.user()?.apellidos].filter(Boolean).join(' '));
  readonly tipoLabel = computed(() => TIPOS_CLIENTE.find((t) => t.value === this.user()?.tipoCliente)?.label ?? 'Sin definir');
  readonly locationLabel = computed(() => {
    const u = this.user()?.ubicacion;
    if (u) return `${u.ciudad.nombre}, ${u.departamento.nombre}, ${u.pais.nombre}`;
    return this.user()?.ciudad?.nombre ?? 'Sin registrar';
  });

  form = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    apellidos: ['', Validators.maxLength(100)],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    tipoCliente: [''],
    telefono: ['', [Validators.maxLength(20), Validators.pattern(/^\+?[\d\s-]{0,20}$/)]],
    pais: [''],
    departamento: [{ value: '', disabled: true }],
    ciudad: [{ value: '', disabled: true }],
    passwordActual: [''],
  }, { validators: ubicacionCompleta });

  // RN-6: cascada país → departamento → ciudad compartida con el registro.
  readonly cascade = new UbicacionCascade(this.ubicaciones, this.form.controls, this.destroyRef);
  readonly paises = this.cascade.paises;
  readonly departamentos = this.cascade.departamentos;
  readonly ciudades = this.cascade.ciudades;
  readonly locationLoading = this.cascade.loading;
  readonly locationError = this.cascade.error;

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.avisoTimer));
    const c = this.form.controls;
    c.email.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((email) => {
      const changed = email.trim().toLowerCase() !== (this.user()?.email ?? '').toLowerCase();
      this.emailChanged.set(changed);
      c.passwordActual.setValidators(changed ? [Validators.required, Validators.maxLength(72)] : []);
      if (!changed) c.passwordActual.reset('');
      c.passwordActual.updateValueAndValidity({ emitEvent: false });
    });
  }

  edit() {
    const u = this.user();
    if (!u) return;
    this.success.set('');
    this.error.set('');
    this.form.reset({
      nombre: u.nombre, apellidos: u.apellidos ?? '', email: u.email, tipoCliente: u.tipoCliente ?? '',
      telefono: u.telefono ?? '', passwordActual: '',
    }, { emitEvent: false });
    this.emailChanged.set(false);
    this.form.controls.passwordActual.clearValidators();
    this.mode.set('edit');
    this.form.controls.departamento.disable({ emitEvent: false });
    this.form.controls.ciudad.disable({ emitEvent: false });
    this.loadInitialLocation(u);
  }

  cancel() {
    this.mode.set('view');
    this.error.set('');
  }

  retryLocations() {
    const u = this.user();
    if (u) this.loadInitialLocation(u);
  }

  save() {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    if (v.pais && !(v.departamento && v.ciudad)) {
      this.form.markAllAsTouched();
      this.error.set('Completa el departamento y la ciudad, o deja la ubicación sin cambios.');
      return;
    }
    const changes = this.changes();
    if (Object.keys(changes).length === 0) {
      this.error.set('');
      this.mode.set('view');
      this.avisar('No hiciste cambios en tu perfil.');
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.profile.update(changes).subscribe({
      next: (updated) => {
        this.auth.currentUser.set(updated);
        this.saving.set(false);
        this.mode.set('view');
        this.avisar('Tu perfil se actualizó correctamente.');
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        const message = apiErrorMessage(e, 'No fue posible guardar los cambios. Inténtalo de nuevo.');
        if (e.status === 409 && /correo|email/i.test(message)) this.serverError('email', message);   // CA-3
        else if (e.status === 400 && /contraseña/i.test(message)) this.serverError('passwordActual', message);
        else this.error.set(message);
      },
    });
  }

  /** Solo los campos que el cliente modificó: puede cambiar uno, varios o todos. */
  changes(): ProfileUpdateRequest {
    const u = this.user()!;
    const v = this.form.getRawValue();
    const r: ProfileUpdateRequest = {};
    if (v.nombre.trim() !== u.nombre) r.nombre = v.nombre.trim();
    if (v.apellidos.trim() !== (u.apellidos ?? '')) r.apellidos = v.apellidos.trim();
    if (v.email.trim().toLowerCase() !== u.email.toLowerCase()) {
      r.email = v.email.trim();
      r.passwordActual = v.passwordActual;
    }
    if (v.tipoCliente && v.tipoCliente !== u.tipoCliente) r.tipoCliente = v.tipoCliente as TipoCliente;
    if (v.telefono.trim() !== (u.telefono ?? '')) r.telefono = v.telefono.trim();
    const ub = u.ubicacion;
    const ubicacionCambio = v.ciudad && (!ub || ub.pais.iso2 !== v.pais || ub.departamento.iso !== v.departamento || String(ub.ciudad.id) !== v.ciudad);
    if (ubicacionCambio) r.ubicacion = { paisIso2: v.pais, departamentoIso: v.departamento, ciudadId: Number(v.ciudad) };
    return r;
  }

  private serverError(control: 'email' | 'passwordActual', message: string) {
    const c = this.form.controls[control];
    c.setErrors({ ...(c.errors ?? {}), server: message });
    c.markAsTouched();
  }

  onPhotoSaved(mensaje: string) {
    this.avisar(mensaje);
  }

  private avisar(mensaje: string) {
    clearTimeout(this.avisoTimer);
    this.success.set(mensaje);
    this.avisoTimer = setTimeout(() => this.success.set(''), AVISO_MS);
  }

  private loadInitialLocation(u: Usuario) {
    const ub = u.ubicacion;
    this.form.controls.pais.setValue(ub ? ub.pais.iso2 : '', { emitEvent: false });
    this.cascade.load(ub ? { pais: ub.pais.iso2, departamento: ub.departamento.iso, ciudad: String(ub.ciudad.id) } : null);
  }
}
