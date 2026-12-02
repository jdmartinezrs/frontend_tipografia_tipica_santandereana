import { Component, inject } from '@angular/core';
import { DialogRef } from '@angular/cdk/dialog';

@Component({
  selector: 'app-logout-confirm-dialog',
  template: `
    <section class="rounded-3xl bg-gradient-to-b from-[#fff4c2] to-[#f4d982] p-7 font-sans text-[#2b1b3d] shadow-2xl sm:p-8">
      <div class="mb-5 flex size-12 items-center justify-center rounded-full bg-[#2b1b3d]/10 text-[#2b1b3d]">
        <svg class="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </div>

      <h2 id="logout-dialog-title" class="text-xl font-bold sm:text-2xl">¿Cerrar sesión?</h2>
      <p id="logout-dialog-description" class="mt-2 text-sm leading-6 text-[#352642]">
        Tendrás que volver a iniciar sesión para acceder a tu cuenta.
      </p>

      <div class="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          class="rounded-full border border-[#2b1b3d]/25 bg-[#fff9e6] px-5 py-2.5 text-sm font-semibold text-[#2b1b3d] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b1b3d]"
          (click)="dialogRef.close(false)"
        >
          Cancelar
        </button>
        <button
          type="button"
          class="rounded-full bg-[#2b1b3d] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#4a3b5c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b1b3d]"
          (click)="dialogRef.close(true)"
        >
          Cerrar sesión
        </button>
      </div>
    </section>
  `,
})
export class LogoutConfirmDialog {
  readonly dialogRef = inject<DialogRef<boolean>>(DialogRef);
}
