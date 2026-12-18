import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AppButton } from '../../../../shared/components/app-button/app-button';
import { FormField } from '../../../../shared/components/form-field/form-field';
import { AuthCard } from '../../components/auth-card/auth-card';
import { apiErrorMessage, PasswordRecoveryService } from '../../services/password-recovery.service';

export type ResetState = 'validando' | 'invalido' | 'formulario' | 'listo';

/** Misma regla que el backend (RN-7): 8 a 72 caracteres, al menos una letra y un número. */
export const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).+$/;

export function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirm');
  if (!confirm) return null;
  const mismatch = !!confirm.value && password !== confirm.value;
  const others = { ...(confirm.errors ?? {}) };
  delete others['mismatch'];
  confirm.setErrors(mismatch ? { ...others, mismatch: true } : Object.keys(others).length ? others : null);
  return mismatch ? { mismatch: true } : null;
}

const ENLACE_INVALIDO = 'El enlace no es válido o ha expirado. Solicita uno nuevo.';

@Component({
  selector: 'app-reset-password-page',
  imports: [AuthCard, ReactiveFormsModule, RouterLink, FormField, AppButton],
  template: `
    <app-auth-card>
      <h1 class="mb-4 text-center text-xl font-bold text-[#2a1a05]">Crea una contraseña nueva</h1>
      @switch (state()) {
        @case ('validando') {
          <p role="status" class="text-center text-[#2a1a05]">Verificando el enlace…</p>
        }
        @case ('invalido') {
          <div role="alert" class="text-center text-[#2a1a05]">
            <p class="mb-6">{{ error() }}</p>
            <a routerLink="/auth/olvide-password" class="font-semibold text-[#2b1b3d] hover:underline">Solicitar un enlace nuevo</a>
          </div>
        }
        @case ('listo') {
          <div role="status" class="text-center text-[#2a1a05]">
            <p class="mb-2">Tu contraseña se cambió correctamente.</p>
            <p class="mb-6 text-sm">Por seguridad cerramos todas tus sesiones. Inicia sesión con tu contraseña nueva.</p>
            <a routerLink="/auth/login" class="font-semibold text-[#2b1b3d] hover:underline">Iniciar sesión</a>
          </div>
        }
        @case ('formulario') {
          @if (error()) {
            <p role="alert" aria-live="assertive" class="mb-4 rounded-xl border border-red-800/20 bg-red-100 px-4 py-3 text-sm font-semibold text-[#7a1f1f]">{{ error() }}</p>
          }
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="flex flex-col gap-[18px]">
            <app-form-field id="password" label="Nueva contraseña" type="password" placeholder="Mínimo 8 caracteres"
              autocomplete="new-password" [control]="form.controls.password" />
            <p class="-mt-3 text-xs text-[#2a1a05]">De 8 a 72 caracteres, con al menos una letra y un número.</p>
            <app-form-field id="confirm" label="Confirmar contraseña" type="password" placeholder="Repite la contraseña"
              autocomplete="new-password" [control]="form.controls.confirm" />
            <div class="mt-4 flex flex-col items-center gap-3.5">
              <app-button type="submit" [disabled]="submitting()">{{ submitting() ? 'Guardando…' : 'Guardar contraseña' }}</app-button>
            </div>
          </form>
        }
      }
    </app-auth-card>
  `,
})
export class ResetPasswordPage implements OnInit {
  private service = inject(PasswordRecoveryService);
  private route = inject(ActivatedRoute);
  private fb = inject(NonNullableFormBuilder);
  private token = '';
  state = signal<ResetState>('validando');
  submitting = signal(false);
  error = signal('');

  form = this.fb.group({
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72), Validators.pattern(PASSWORD_PATTERN)]],
    confirm: ['', Validators.required],
  }, { validators: passwordsMatch });

  ngOnInit() {
    this.token = this.route.snapshot.queryParamMap.get('token')?.trim() ?? '';
    if (!this.token) {
      this.invalid(ENLACE_INVALIDO);
      return;
    }
    this.service.validar(this.token).subscribe({
      next: () => this.state.set('formulario'),
      error: (e: HttpErrorResponse) => this.invalid(apiErrorMessage(e, ENLACE_INVALIDO)),
    });
  }

  onSubmit() {
    if (this.submitting()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.error.set('');
    this.service.restablecer(this.token, this.form.controls.password.value).subscribe({
      next: () => {
        this.submitting.set(false);
        this.state.set('listo');
      },
      error: (e: HttpErrorResponse) => {
        this.submitting.set(false);
        const message = apiErrorMessage(e, 'No fue posible cambiar la contraseña. Inténtalo de nuevo.');
        // El enlace pudo vencer mientras el usuario escribía.
        if (e.status === 400 && message === ENLACE_INVALIDO) this.invalid(message);
        else this.error.set(message);
      },
    });
  }

  private invalid(message: string) {
    this.error.set(message);
    this.state.set('invalido');
  }
}
