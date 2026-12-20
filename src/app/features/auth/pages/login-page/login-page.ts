import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthCard } from '../../components/auth-card/auth-card';
import { LoginForm, LoginValue } from '../../components/login-form/login-form';
import { AuthService } from '../../services/auth.service';
import { MENSAJES_CIERRE, MotivoCierre, USUARIO_RECORDADO_KEY } from '../../../../core/services/session-keys';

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
      @if (aviso() && !error()) {
        <p role="status" class="mb-4 rounded-xl border border-[#2b1b3d]/15 bg-[#FFF1A8] px-4 py-3 text-sm font-semibold text-[#2b1b3d]">{{ aviso() }}</p>
      }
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
  /** RF-06 · Motivo por el que se cerró la sesión anterior (?motivo=inactividad|expirada). */
  aviso = signal(MENSAJES_CIERRE[this.route.snapshot.queryParamMap.get('motivo') as Exclude<MotivoCierre, ''>] ?? '');

  onLogin(value: LoginValue) {
    if (this.submitting()) return;
    this.submitting.set(true);
    this.error.set('');

    const username = value.username.trim();
    this.auth.login({ username, password: value.password })
      .subscribe({
        next: () => {
          if (value.remember) localStorage.setItem(USUARIO_RECORDADO_KEY, username);
          else localStorage.removeItem(USUARIO_RECORDADO_KEY);
          this.aviso.set('');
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

  /**
   * RF-02: se muestra el mensaje del backend tal cual. Es genérico a propósito ("Usuario o contraseña
   * incorrectos.") para no revelar qué cuentas existen, así que aquí no se intenta adivinar cuál campo falló.
   */
  private loginErrorMessage(error: HttpErrorResponse): string {
    const message = this.responseMessage(error.error);
    if (message) return message;
    if (error.status === 0) return 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';
    if (error.status === 429) return 'Demasiados intentos desde esta conexión. Intenta más tarde.';
    if (error.status === 400 || error.status === 401 || error.status === 403) return 'Usuario o contraseña incorrectos.';
    return 'Ocurrió un error al iniciar sesión. Inténtalo de nuevo.';
  }

  private responseMessage(body: unknown): string | null {
    if (!body || typeof body !== 'object') return null;
    const value = (body as Record<string, unknown>)['mensaje'];
    return typeof value === 'string' && value.trim() ? value.trim() : null;
  }

}
