import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';

export interface AlreadyInCartData { mensaje: string; }

/** RN-13 · Aviso de que la selección ya está en el carrito. Se cierra con `true` para abrir el carrito. */
@Component({
  selector: 'app-already-in-cart-dialog',
  template: `
    <section class="rounded-3xl bg-gradient-to-b from-[#fff4c2] to-[#f4d982] p-7 font-sans text-[#2b1b3d] shadow-2xl sm:p-8">
      <div class="mb-5 flex size-12 items-center justify-center rounded-full bg-[#2b1b3d]/10 text-[#2b1b3d]">
        <svg class="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" />
          <path d="M2 3h3l2.5 12h11l2-8H6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </div>

      <h2 id="already-in-cart-title" class="text-xl font-bold sm:text-2xl">Ya está en tu carrito</h2>
      <p id="already-in-cart-description" class="mt-2 text-sm leading-6 text-[#352642]">{{ data.mensaje }}</p>

      <div class="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" (click)="dialogRef.close()"
          class="rounded-full border border-[#2b1b3d]/25 bg-[#fff9e6] px-5 py-2.5 text-sm font-semibold text-[#2b1b3d] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b1b3d]">
          Seguir viendo
        </button>
        <button type="button" (click)="dialogRef.close(true)"
          class="rounded-full bg-[#2b1b3d] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#4a3b5c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b1b3d]">
          Ver carrito
        </button>
      </div>
    </section>
  `,
})
export class AlreadyInCartDialog {
  readonly data = inject<AlreadyInCartData>(DIALOG_DATA);
  readonly dialogRef = inject<DialogRef<boolean>>(DialogRef);
}
