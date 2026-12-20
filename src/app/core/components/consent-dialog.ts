import { Component, inject, signal } from '@angular/core';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { PrivacyService } from '../services/privacy.service';
import { POLITICA_RUTA } from '../../features/legal/politica';

export interface ConsentDialogData { version: string; anterior: string | null; }
export type ConsentDialogResult = 'aceptada' | 'salir';

/** RNF-01 RN-4 · Aceptación obligatoria de la política vigente; no se puede cerrar sin decidir. */
@Component({
  selector: 'app-consent-dialog',
  template: `
    <section class="rounded-3xl bg-gradient-to-b from-[#fff4c2] to-[#f4d982] p-7 font-sans text-[#2b1b3d] shadow-2xl sm:p-8">
      <h2 id="consent-dialog-title" class="text-xl font-bold sm:text-2xl">
        {{ data.anterior ? 'Actualizamos nuestra política' : 'Tratamiento de tus datos' }}
      </h2>
      <p id="consent-dialog-description" class="mt-2 text-sm leading-6 text-[#352642]">
        Para seguir usando la app necesitamos tu autorización para tratar tus datos personales según la
        <a [href]="ruta" target="_blank" rel="noopener" class="font-semibold underline">Política de tratamiento de datos personales</a>
        (versión {{ data.version }}).
      </p>
      @if (error()) {
        <p role="alert" class="mt-4 rounded-xl border border-red-800/20 bg-red-100 px-4 py-3 text-sm font-semibold text-[#7a1f1f]">{{ error() }}</p>
      }
      <div class="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" (click)="ref.close('salir')" [disabled]="saving()"
          class="rounded-full border border-[#2b1b3d]/25 bg-[#fff9e6] px-5 py-2.5 text-sm font-semibold transition hover:bg-white disabled:opacity-50">
          Cerrar sesión
        </button>
        <button type="button" (click)="aceptar()" [disabled]="saving()"
          class="rounded-full bg-[#2b1b3d] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#4a3b5c] disabled:opacity-50">
          {{ saving() ? 'Guardando…' : 'Aceptar y continuar' }}
        </button>
      </div>
    </section>
  `,
})
export class ConsentDialog {
  readonly data = inject<ConsentDialogData>(DIALOG_DATA);
  readonly ref = inject<DialogRef<ConsentDialogResult>>(DialogRef);
  private privacy = inject(PrivacyService);
  readonly ruta = POLITICA_RUTA;
  readonly saving = signal(false);
  readonly error = signal('');

  aceptar() {
    this.saving.set(true);
    this.error.set('');
    this.privacy.aceptar(this.data.version).subscribe({
      next: () => this.ref.close('aceptada'),
      error: (e) => {
        this.saving.set(false);
        this.error.set(e?.error?.mensaje ?? 'No fue posible guardar tu autorización. Inténtalo de nuevo.');
      },
    });
  }
}
