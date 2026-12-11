import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthCard } from '../../components/auth-card/auth-card';
import { LoginForm, LoginValue } from '../../components/login-form/login-form';
import { AuthService } from '../../services/auth.service';

export function safeReturnUrl(value: string | null, role: 'ADMIN' | 'CLIENTE'): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return null;
  const path = value.split(/[?#]/, 1)[0].split('/').filter(Boolean);
  if (role === 'ADMIN') return path[0] === 'admin' ? value : null;
  return ['fuentes', 'artistas', 'carrito', 'mis-fuentes'].includes(path[0] ?? '') ? value : null;
}

@Component({
  selector: 'app-login-page',
  imports: [AuthCard, LoginForm],
  template: `
    <app-auth-card>
      @if (error()) {
        <p role="alert" aria-live="assertive" class="mb-4 rounded-xl border border-red-800/20 bg-red-100 px-4 py-3 text-sm font-semibold text-[#7a1f1f]">{{ error() }}</p>
      }
      <app-login-form [submitting]="submitting()" (submitted)="onLogin($event)" />
    </app-auth-card>
  `,
})
export class LoginPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  submitting = signal(false);
  error = signal('');

  onLogin(value: LoginValue) {
    if (this.submitting()) return;
    this.submitting.set(true);
    this.error.set('');

    this.auth.login({ username: value.username.trim(), password: value.password }, value.remember)
      .subscribe({
        next: () => {
          this.auth.loadCurrentUser().subscribe({
            next: (user) => {
              this.submitting.set(false);
              const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
              void this.router.navigateByUrl(safeReturnUrl(returnUrl, user.rol) ?? (user.rol === 'ADMIN' ? '/admin/dashboard' : '/fuentes'));
            },
            error: (error: HttpErrorResponse) => {
              this.error.set(this.loginErrorMessage(error));
              this.submitting.set(false);
            },
          });
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(this.loginErrorMessage(error));
          this.submitting.set(false);
        },
      });
  }

  private loginErrorMessage(error: HttpErrorResponse): string {
    const body: unknown = error.error;
    const fieldErrors = this.collectFieldErrors(body);
    const rawMessage = this.responseMessage(body);
    const normalizedMessage = this.normalize(rawMessage ?? '');

    const invalidUsername = fieldErrors.username || /(?:username|user|email|correo).{0,35}(?:not found|not exist|does not exist|unknown|invalido|incorrecto|no encontrado|no existe)/.test(normalizedMessage)
      || /(?:not found|does not exist|no encontrado|no existe).{0,35}(?:username|user|email|correo)/.test(normalizedMessage);
    const invalidPassword = fieldErrors.password || /(?:password|contrasena).{0,35}(?:incorrect|invalid|wrong|invalida|incorrecta|no coincide)/.test(normalizedMessage);

    if (invalidUsername && invalidPassword) return 'El usuario y la contraseña son incorrectos.';
    if (invalidUsername) return 'No se encontró una cuenta con ese correo o nombre de usuario.';
    if (invalidPassword) return 'La contraseña es incorrecta.';
    if (rawMessage) return rawMessage;
    if (error.status === 0) return 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';
    if (error.status === 400 || error.status === 401 || error.status === 403) {
      return 'El correo o la contraseña son incorrectos. Verifica tus datos e inténtalo de nuevo.';
    }
    return 'Ocurrió un error al iniciar sesión. Inténtalo de nuevo.';
  }

  private responseMessage(body: unknown): string | null {
    if (typeof body === 'string' && body.trim()) return body.trim();
    if (!body || typeof body !== 'object') return null;

    const details = body as Record<string, unknown>;
    for (const key of ['message', 'detail', 'title', 'error']) {
      const value = details[key];
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
    return null;
  }

  private collectFieldErrors(body: unknown): { username: boolean; password: boolean } {
    const result = { username: false, password: false };
    const visit = (value: unknown, parentKey = ''): void => {
      if (!value || typeof value !== 'object') return;
      if (Array.isArray(value)) {
        value.forEach((item) => visit(item, parentKey));
        return;
      }

      for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
        const field = this.normalize(key);
        if (/(username|user|email|correo)/.test(field)) result.username = true;
        if (/(password|contrasena)/.test(field)) result.password = true;
        if (typeof nested === 'object' && nested !== null) visit(nested, key);
        else if (parentKey && typeof nested === 'string' && nested.trim()) {
          const parent = this.normalize(parentKey);
          if (/(username|user|email|correo)/.test(parent)) result.username = true;
          if (/(password|contrasena)/.test(parent)) result.password = true;
        }
      }
    };

    visit(body);
    return result;
  }

  private normalize(value: string): string {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }
}
