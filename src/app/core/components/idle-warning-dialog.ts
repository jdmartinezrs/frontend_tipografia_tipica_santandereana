import { Component, inject, Signal } from '@angular/core';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';

export interface IdleWarningData { secondsLeft: Signal<number>; }
export type IdleWarningResult = 'seguir' | 'cerrar';

/** RF-06 RN-8 · Aviso previo al cierre por inactividad. */
@Component({
  selector: 'app-idle-warning-dialog',
  template: `
    <section class="rounded-3xl bg-gradient-to-b from-[#fff4c2] to-[#f4d982] p-7 font-sans text-[#2b1b3d] shadow-2xl sm:p-8">
      <div class="mb-5 flex size-12 items-center justify-center rounded-full bg-[#2b1b3d]/10">
        <svg class="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </div>
      <h2 id="idle-dialog-title" class="text-xl font-bold sm:text-2xl">¿Sigues ahí?</h2>
      <p id="idle-dialog-description" class="mt-2 text-sm leading-6 text-[#352642]">
        Por seguridad, tu sesión se cerrará en <strong>{{ data.secondsLeft() }} segundos</strong> por inactividad.
      </p>
      <div class="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" (click)="ref.close('cerrar')"
          class="rounded-full border border-[#2b1b3d]/25 bg-[#fff9e6] px-5 py-2.5 text-sm font-semibold transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b1b3d]">
          Cerrar sesión
        </button>
        <button type="button" (click)="ref.close('seguir')"
          class="rounded-full bg-[#2b1b3d] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#4a3b5c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b1b3d]">
          Seguir conectado
        </button>
      </div>
    </section>
  `,
})
export class IdleWarningDialog {
  readonly data = inject<IdleWarningData>(DIALOG_DATA);
  readonly ref = inject<DialogRef<IdleWarningResult>>(DialogRef);
}
