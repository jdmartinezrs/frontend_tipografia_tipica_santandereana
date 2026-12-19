import { HttpErrorResponse } from '@angular/common/http';
import { Dialog } from '@angular/cdk/dialog';
import { firstValueFrom } from 'rxjs';
import { PhotoCropDialog } from '../photo-crop-dialog/photo-crop-dialog';
import { Recorte } from '../photo-crop-dialog/crop-math';
import { Component, inject, output, signal } from '@angular/core';
import { AuthService, Usuario } from '../../../auth/services/auth.service';
import { apiErrorMessage } from '../../../auth/services/password-recovery.service';
import { UserAvatar } from '../../../../shared/components/user-avatar/user-avatar';
import { PhotoPreparer } from '../../services/photo-preparer';
import { ProfileService } from '../../services/profile.service';

/** RF-05 · Foto de perfil en Configuración: se guarda al instante, independiente de "Editar perfil". */
@Component({
  selector: 'app-profile-photo',
  imports: [UserAvatar],
  template: `
    @if (user(); as u) {
      <div class="flex flex-wrap items-center gap-5">
        <div class="relative">
          <app-user-avatar [fotoUrl]="u.fotoUrl" [nombre]="u.nombre" [apellidos]="u.apellidos" [size]="96"
            class="rounded-full shadow-lg ring-4 ring-[#FFF1A8]" />
          @if (busy()) {
            <span class="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-xs font-semibold text-white" role="status">
              Guardando…
            </span>
          }
        </div>
        <div class="flex flex-col gap-2">
          <div class="flex flex-wrap gap-2">
            <button type="button" (click)="input.click()" [disabled]="busy()"
              class="cursor-pointer rounded-full bg-[#FFF1A8] px-5 py-2 text-sm font-medium shadow-md disabled:cursor-not-allowed disabled:opacity-50">
              {{ u.fotoUrl ? 'Cambiar foto' : 'Subir foto' }}
            </button>
            @if (u.fotoUrl) {
              <button type="button" (click)="remove()" [disabled]="busy()"
                class="cursor-pointer rounded-full px-4 py-2 text-sm font-medium underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-50">
                Quitar foto
              </button>
            }
          </div>
          @if (error()) {
            <p role="alert" class="text-xs font-semibold text-[#7a1f1f]">{{ error() }}</p>
          }
        </div>
        <input #input type="file" accept="image/jpeg,image/png,image/webp" class="hidden"
          aria-label="Elegir foto de perfil" (change)="onFile(input)" />
      </div>
    }
  `,
})
export class ProfilePhoto {
  private auth = inject(AuthService);
  private profile = inject(ProfileService);
  private preparer = inject(PhotoPreparer);
  private dialog = inject(Dialog);

  readonly saved = output<string>();
  readonly user = this.auth.currentUser;
  readonly busy = signal(false);
  readonly error = signal('');

  async onFile(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = '';                    // permite volver a elegir el mismo archivo
    if (!file || this.busy()) return;
    const invalido = this.preparer.validar(file);
    if (invalido) { this.error.set(invalido); return; }
    this.error.set('');
    let bitmap: ImageBitmap;
    try {
      bitmap = await this.preparer.decodificar(file);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'No pudimos leer esa imagen.');
      return;
    }
    let foto: Blob;
    try {
      const zona = await this.encuadrar(bitmap);
      if (!zona) return;                    // canceló el editor
      this.busy.set(true);
      foto = await this.preparer.preparar(bitmap, file.type, zona);
    } catch (e) {
      this.busy.set(false);
      this.error.set(e instanceof Error ? e.message : 'No pudimos procesar la imagen.');
      return;
    } finally {
      bitmap.close?.();
    }
    this.profile.uploadPhoto(foto).subscribe({
      next: (u) => this.done(u, 'Tu foto de perfil se actualizó.'),
      error: (e: HttpErrorResponse) => this.fail(e, 'No se pudo subir la foto.'),
    });
  }

  /** Abre el editor para mover y escalar la foto; devuelve la zona elegida o undefined si cancela. */
  private encuadrar(bitmap: ImageBitmap): Promise<Recorte | undefined> {
    const ref = this.dialog.open<Recorte>(PhotoCropDialog, {
      data: { bitmap },
      role: 'dialog', ariaModal: true,
      ariaLabelledBy: 'crop-dialog-title', ariaDescribedBy: 'crop-dialog-description',
      panelClass: 'logout-dialog-panel', backdropClass: 'logout-dialog-backdrop',
      width: 'min(26rem, calc(100vw - 2rem))', maxWidth: 'calc(100vw - 2rem)',
      autoFocus: 'first-tabbable', restoreFocus: true,
    });
    return firstValueFrom(ref.closed);
  }

  remove() {
    if (this.busy()) return;
    this.error.set('');
    this.busy.set(true);
    this.profile.removePhoto().subscribe({
      next: (u) => this.done(u, 'Quitaste tu foto de perfil.'),
      error: (e: HttpErrorResponse) => this.fail(e, 'No se pudo quitar la foto.'),
    });
  }

  private done(u: Usuario, mensaje: string) {
    this.busy.set(false);
    this.auth.currentUser.set(u);          // el avatar del encabezado se actualiza al instante
    this.saved.emit(mensaje);
  }

  private fail(e: HttpErrorResponse, fallback: string) {
    this.busy.set(false);
    this.error.set(apiErrorMessage(e, fallback));
  }
}
