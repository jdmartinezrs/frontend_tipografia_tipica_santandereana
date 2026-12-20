import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Privacidad, PrivacyService } from '../../../../core/services/privacy.service';
import { AuthService } from '../../../auth/services/auth.service';
import { POLITICA_RUTA } from '../../../legal/politica';

/** RNF-01 RN-6 a RN-10 · "Privacidad y datos" en Configuración: autorizaciones, descarga y eliminación de la cuenta. */
@Component({
  selector: 'app-privacy-section',
  imports: [DatePipe, FormsModule],
  template: `
    <section aria-labelledby="privacidad-titulo" class="mt-6 rounded-[36px] bg-gradient-to-b from-[#FFD556] via-[#E9BC45] to-[#D4A53A] px-8 py-8 text-[#2a1a05] shadow-2xl sm:px-10">
      <h2 id="privacidad-titulo" class="text-xl font-bold">Privacidad y datos</h2>

      @if (mensaje()) {
        <p role="status" class="mt-3 rounded-xl bg-[#FFF1A8] px-4 py-3 text-sm font-semibold shadow-md">{{ mensaje() }}</p>
      }
      @if (error()) {
        <p role="alert" class="mt-3 rounded-xl border border-red-800/20 bg-red-100 px-4 py-3 text-sm font-semibold text-[#7a1f1f]">{{ error() }}</p>
      }

      @if (estado(); as e) {
        <p class="mt-3 text-sm">
          @if (e.versionAceptada) {
            Aceptaste la <a [href]="ruta" target="_blank" rel="noopener" class="font-semibold underline">Política de tratamiento de datos</a>
            versión {{ e.versionAceptada }} el {{ e.aceptadaEn | date: 'd MMM y, h:mm a' }}.
          } @else {
            Aún no has aceptado la <a [href]="ruta" target="_blank" rel="noopener" class="font-semibold underline">Política de tratamiento de datos</a>.
          }
        </p>

        <label class="mt-5 flex items-start gap-2.5 text-sm">
          <input type="checkbox" class="mt-0.5 size-5 shrink-0" [checked]="e.marketing" [disabled]="ocupado()"
            (change)="cambiarMarketing($any($event.target).checked)" />
          <span><strong>Novedades y promociones por correo.</strong> Opcional; puedes cambiarlo cuando quieras.</span>
        </label>
      } @else {
        <p role="status" class="mt-3 text-sm">Cargando…</p>
      }

      <div class="mt-6 flex flex-wrap gap-3">
        <button type="button" (click)="descargar()" [disabled]="ocupado()"
          class="rounded-full bg-[#2b1b3d] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#4a3b5c] disabled:opacity-50">
          Descargar mis datos
        </button>
        @if (!confirmando()) {
          <button type="button" (click)="confirmando.set(true); error.set('')"
            class="rounded-full border border-[#7a1f1f]/40 bg-[#fff9e6] px-5 py-2.5 text-sm font-semibold text-[#7a1f1f] transition hover:bg-white">
            Eliminar mi cuenta
          </button>
        }
      </div>

      @if (confirmando()) {
        <form (ngSubmit)="eliminar()" class="mt-5 rounded-2xl border border-[#7a1f1f]/25 bg-[#fff9e6] p-5 text-sm">
          <p class="font-bold text-[#7a1f1f]">Eliminar tu cuenta no se puede deshacer.</p>
          <p class="mt-1">Se borran tus datos personales y tu foto, y se cierran todas tus sesiones. Si tienes compras, se conservan
            sin tus datos personales porque la ley exige guardar las facturas.</p>
          <label for="eliminar-password" class="mt-4 block font-semibold">Escribe tu contraseña para confirmar</label>
          <input id="eliminar-password" name="password" type="password" autocomplete="current-password" required
            [(ngModel)]="password" class="mt-1 w-full rounded-xl border border-[#2b1b3d]/20 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#2b1b3d]" />
          <div class="mt-4 flex flex-wrap justify-end gap-3">
            <button type="button" (click)="cancelar()" [disabled]="ocupado()"
              class="rounded-full border border-[#2b1b3d]/25 px-5 py-2.5 font-semibold transition hover:bg-white disabled:opacity-50">Cancelar</button>
            <button type="submit" [disabled]="ocupado() || !password"
              class="rounded-full bg-[#7a1f1f] px-5 py-2.5 font-semibold text-white shadow-md transition hover:bg-[#5c1717] disabled:opacity-50">
              {{ ocupado() ? 'Eliminando…' : 'Eliminar definitivamente' }}
            </button>
          </div>
        </form>
      }
    </section>
  `,
})
export class PrivacySection {
  private privacy = inject(PrivacyService);
  private auth = inject(AuthService);
  private router = inject(Router);
  readonly ruta = POLITICA_RUTA;
  readonly estado = signal<Privacidad | null>(null);
  readonly ocupado = signal(false);
  readonly confirmando = signal(false);
  readonly mensaje = signal('');
  readonly error = signal('');
  password = '';

  constructor() {
    this.privacy.estado().subscribe({ next: (e) => this.estado.set(e), error: (e) => this.error.set(this.texto(e)) });
  }

  cambiarMarketing(acepta: boolean) {
    this.inicio();
    this.privacy.marketing(acepta).subscribe({
      next: (e) => {
        this.estado.set(e); this.ocupado.set(false);
        this.mensaje.set(acepta ? 'Recibirás novedades y promociones.' : 'Ya no recibirás novedades ni promociones.');
      },
      error: (e) => { this.ocupado.set(false); this.error.set(this.texto(e)); },
    });
  }

  descargar() {
    this.inicio();
    this.privacy.datos().subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'mis-datos.json'; a.click();
        URL.revokeObjectURL(url);
        this.ocupado.set(false);
      },
      error: (e) => { this.ocupado.set(false); this.error.set(this.texto(e)); },
    });
  }

  eliminar() {
    if (!this.password) return;
    this.inicio();
    this.privacy.eliminarCuenta(this.password).subscribe({
      next: () => {
        this.auth.endSession('cuenta-eliminada');
        void this.router.navigate(['/auth/login'], { queryParams: { motivo: 'cuenta-eliminada' } });
      },
      error: (e) => { this.ocupado.set(false); this.error.set(this.texto(e)); },
    });
  }

  cancelar() { this.confirmando.set(false); this.password = ''; this.error.set(''); }

  private inicio() { this.ocupado.set(true); this.error.set(''); this.mensaje.set(''); }

  private texto(e: unknown): string {
    const mensaje = e instanceof HttpErrorResponse ? (e.error as { mensaje?: string } | null)?.mensaje : null;
    if (typeof mensaje === 'string' && mensaje) return mensaje;
    // la descarga pide un blob: el error también llega como blob
    return 'No fue posible completar la acción. Inténtalo de nuevo.';
  }
}
