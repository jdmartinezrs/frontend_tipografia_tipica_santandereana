import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AppButton } from '../../../../shared/components/app-button/app-button';
import { FormField } from '../../../../shared/components/form-field/form-field';
import { AuthCard } from '../../components/auth-card/auth-card';
import { apiErrorMessage, PasswordRecoveryService } from '../../services/password-recovery.service';

@Component({
  selector: 'app-forgot-password-page',
  imports: [AuthCard, ReactiveFormsModule, RouterLink, FormField, AppButton],
  template: `
    <app-auth-card>
      <h1 class="mb-2 text-center text-xl font-bold text-[#2a1a05]">Recupera tu contraseña</h1>
      @if (sent()) {
        <div role="status" class="text-center text-[#2a1a05]">
          <p class="mb-2">{{ sent() }}</p>
          <p class="mb-6 text-sm">Revisa también tu carpeta de spam. El enlace vence en 10 minutos.</p>
          <a routerLink="/auth/login" class="font-semibold text-[#2b1b3d] hover:underline">Volver a iniciar sesión</a>
        </div>
      } @else {
        <p class="mb-6 text-center text-sm text-[#2a1a05]">
          Escribe el correo con el que te registraste y te enviaremos un enlace para crear una contraseña nueva.
        </p>
        @if (error()) {
          <p role="alert" aria-live="assertive" class="mb-4 rounded-xl border border-red-800/20 bg-red-100 px-4 py-3 text-sm font-semibold text-[#7a1f1f]">{{ error() }}</p>
        }
        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="flex flex-col gap-[18px]">
          <app-form-field id="email" label="Correo electrónico" type="email" placeholder="tucorreo@ejemplo.com"
            autocomplete="email" [control]="form.controls.email" />
          <div class="mt-4 flex flex-col items-center gap-3.5">
            <app-button type="submit" [disabled]="submitting()">{{ submitting() ? 'Enviando…' : 'Enviar enlace' }}</app-button>
            <a routerLink="/auth/login" class="text-sm font-semibold text-[#2b1b3d] hover:underline">Volver a iniciar sesión</a>
          </div>
        </form>
      }
    </app-auth-card>
  `,
})
export class ForgotPasswordPage {
  private service = inject(PasswordRecoveryService);
  private fb = inject(NonNullableFormBuilder);
  submitting = signal(false);
  sent = signal('');
  error = signal('');

  form = this.fb.group({ email: ['', [Validators.required, Validators.email]] });

  onSubmit() {
    if (this.submitting()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.error.set('');
    this.service.solicitar(this.form.controls.email.value.trim()).subscribe({
      next: (r) => {
        this.sent.set(r?.mensaje || 'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.');
        this.submitting.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.error.set(apiErrorMessage(e, 'No fue posible enviar la solicitud. Inténtalo de nuevo.'));
        this.submitting.set(false);
      },
    });
  }
}
