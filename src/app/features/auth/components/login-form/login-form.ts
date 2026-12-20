import { Component, inject, input, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { USUARIO_RECORDADO_KEY } from '../../../../core/services/session-keys';
import { FormField } from '../../../../shared/components/form-field/form-field';
import { AppButton } from '../../../../shared/components/app-button/app-button';

export interface LoginValue {
  username: string;
  password: string;
  remember: boolean;
}

@Component({
  selector: 'app-login-form',
  imports: [ReactiveFormsModule, RouterLink, FormField, AppButton],
  templateUrl: './login-form.html',
})
export class LoginForm {
  private fb = inject(NonNullableFormBuilder);

  submitted = output<LoginValue>();
  submitting = input(false);

  // RF-06 RN-13 · "Recordar mi usuario" solo rellena el username; no guarda la contraseña ni alarga la sesión.
  private readonly recordado = localStorage.getItem(USUARIO_RECORDADO_KEY) ?? '';

  form = this.fb.group({
    username: [this.recordado, Validators.required],
    password: ['', Validators.required],
    remember: [this.recordado !== ''],
  });

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitted.emit(this.form.getRawValue());
  }
}
