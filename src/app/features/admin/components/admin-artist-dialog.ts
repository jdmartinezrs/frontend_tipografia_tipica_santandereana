import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { catchError, firstValueFrom, of } from 'rxjs';
import { AppButton } from '../../../shared/components/app-button/app-button';
import { FormField } from '../../../shared/components/form-field/form-field';
import { UserAvatar } from '../../../shared/components/user-avatar/user-avatar';
import { formError } from '../../../shared/utils/form-errors';
import { apiErrorMessage } from '../../auth/services/password-recovery.service';
import { Recorte } from '../../settings/components/photo-crop-dialog/crop-math';
import { PhotoCropDialog } from '../../settings/components/photo-crop-dialog/photo-crop-dialog';
import { PhotoPreparer } from '../../settings/services/photo-preparer';
import { UbicacionesService } from '../../settings/services/ubicaciones.service';
import { AdminArtistsService } from '../admin-artists.service';

export const BIO_MAX = 2000;
const NOT_BLANK = Validators.pattern(/\S/);

/** RF-10 RN-6 · Agregar o editar un artista. Al guardar se cierra con el mensaje para la lista. */
@Component({
  selector: 'app-admin-artist-dialog',
  imports: [ReactiveFormsModule, FormField, AppButton, UserAvatar],
  template: `
    <section class="max-h-[92vh] w-[min(760px,calc(100vw-2rem))] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#fff4c2] to-[#f4d982] p-6 font-sans text-[#2b1b3d] sm:p-8">
      <h2 id="admin-artist-dialog-title" class="text-2xl font-bold break-words">{{ title() }}</h2>
      @if (error()) { <p class="mt-4 rounded-xl bg-red-100 p-3 text-sm text-red-900" role="alert">{{ error() }}</p> }

      @if (loading()) {
        <p class="py-16 text-center" role="status">Cargando artista…</p>
      } @else if (!loadFailed()) {
        <form [formGroup]="form" (ngSubmit)="save()" class="mt-5" novalidate>
          <div class="grid gap-6 sm:grid-cols-[180px_minmax(0,1fr)]">
            <div class="flex flex-col items-center gap-3">
              <app-user-avatar [fotoUrl]="photoUrl()" [nombre]="form.controls.nombre.value.trim() || 'Artista'" [size]="160" class="shadow-lg ring-4 ring-white" />
              <button type="button" [disabled]="busy()" (click)="file.click()"
                class="w-full cursor-pointer rounded-full bg-brand-yellow-soft px-5 py-2.5 text-sm font-semibold shadow-md disabled:cursor-not-allowed disabled:opacity-50">{{ photoUrl() ? 'Cambiar foto' : 'Elegir foto' }}</button>
              @if (photoUrl()) {
                <button type="button" [disabled]="busy()" (click)="removePhoto()" class="cursor-pointer text-sm underline underline-offset-2 disabled:opacity-50">Quitar foto</button>
              }
              <input #file type="file" accept="image/jpeg,image/png,image/webp" class="hidden" aria-label="Elegir foto del artista" (change)="onFile(file)" />
              @if (photoError()) { <p role="alert" class="text-center text-xs font-semibold text-[#7a1f1f]">{{ photoError() }}</p> }
            </div>

            <div class="space-y-4">
              <app-form-field class="block" id="artist-name" label="Nombre completo" [control]="form.controls.nombre" />
              <div class="flex flex-col gap-1.5">
                <label for="artist-country" class="text-sm font-semibold text-[#2a1a05]">País</label>
                <!-- Sugiere países, pero acepta texto: así funciona aunque el servicio de ubicaciones no responda. -->
                <input id="artist-country" list="artist-countries" autocomplete="off" formControlName="pais"
                  [attr.aria-invalid]="invalid('pais') ? true : null" [attr.aria-describedby]="invalid('pais') ? 'artist-country-error' : null"
                  class="h-12 w-full rounded-[14px] border-2 border-transparent bg-white px-4 text-[15px] text-[#2b2b2b] shadow-md focus:border-[#2b1b3d] focus:outline-none" />
                <datalist id="artist-countries">@for (p of countries(); track p) { <option [value]="p"></option> }</datalist>
                @if (invalid('pais')) { <span id="artist-country-error" role="alert" class="text-xs font-medium text-[#7a1f1f]">{{ message('pais') }}</span> }
              </div>
              <div>
                <label for="artist-bio" class="text-sm font-semibold text-[#2a1a05]">Biografía (opcional)</label>
                <textarea id="artist-bio" formControlName="biografia" rows="5" [attr.maxlength]="bioMax" aria-describedby="artist-bio-count"
                  class="mt-1.5 block w-full resize-y rounded-[14px] border-2 border-transparent bg-white p-3 text-[15px] text-[#2b2b2b] shadow-md focus:border-[#2b1b3d] focus:outline-none"></textarea>
                <p id="artist-bio-count" class="mt-1 text-right text-xs">{{ form.controls.biografia.value.length }} de {{ bioMax }}</p>
              </div>
            </div>
          </div>
          <div class="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
            <button type="button" class="cursor-pointer rounded-full bg-gray-200 px-7 py-3 text-[15px] font-medium shadow-md disabled:opacity-50" [disabled]="saving()" (click)="ref.close()">Cancelar</button>
            <app-button type="submit" [disabled]="busy()">{{ saving() ? 'Guardando…' : 'Guardar' }}</app-button>
          </div>
        </form>
      } @else {
        <div class="mt-6 text-right"><app-button (click)="ref.close()">Cerrar</app-button></div>
      }
    </section>
  `,
})
export class AdminArtistDialog implements OnInit {
  private readonly service = inject(AdminArtistsService);
  private readonly locations = inject(UbicacionesService);
  private readonly preparer = inject(PhotoPreparer);
  private readonly dialog = inject(Dialog);
  private readonly destroyRef = inject(DestroyRef);
  private readonly artistId = inject<{ artistId: number | null }>(DIALOG_DATA).artistId;
  readonly ref = inject<DialogRef<string>>(DialogRef);
  readonly bioMax = BIO_MAX;

  readonly title = signal(this.artistId == null ? 'Agregar artista' : 'Editar artista');
  readonly loading = signal(this.artistId != null);
  readonly loadFailed = signal(false);
  readonly saving = signal(false);
  readonly preparing = signal(false);
  readonly busy = computed(() => this.saving() || this.preparing());
  readonly error = signal('');
  readonly photoError = signal('');
  readonly countries = signal<string[]>([]);
  /** Foto que se ve en el círculo: la guardada o la recién elegida. */
  readonly photoUrl = signal<string | null>(null);
  private newPhoto: Blob | null = null;
  private hadPhoto = false;

  readonly form = new FormGroup({
    nombre: new FormControl('', { nonNullable: true, validators: [Validators.required, NOT_BLANK, Validators.maxLength(100)] }),
    pais: new FormControl('', { nonNullable: true, validators: [Validators.required, NOT_BLANK, Validators.maxLength(100)] }),
    biografia: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(BIO_MAX)] }),
  });

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.releasePreview());
    this.locations.paises().pipe(catchError(() => of([])), takeUntilDestroyed(this.destroyRef))
      .subscribe((items) => this.countries.set(items.map((p) => p.nombre)));
    if (this.artistId == null) return;
    this.service.get(this.artistId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (a) => {
        this.title.set(a.nombre);
        this.form.setValue({ nombre: a.nombre, pais: a.pais, biografia: a.biografia ?? '' });
        this.photoUrl.set(a.fotoUrl);
        this.hadPhoto = !!a.fotoUrl;
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.error.set(apiErrorMessage(e, 'No se pudo cargar el artista.'));
        this.loadFailed.set(true);
        this.loading.set(false);
      },
    });
  }

  invalid(name: 'pais'): boolean { const c = this.form.controls[name]; return c.touched && c.invalid; }
  message(name: 'pais'): string { return formError(this.form.controls[name]); }

  /** La foto se recorta con el mismo editor de la foto de perfil (RF-05) y se envía al guardar. */
  async onFile(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file || this.busy()) return;
    const problem = this.preparer.validar(file);
    this.photoError.set(problem ?? '');
    if (problem) return;
    this.preparing.set(true);
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await this.preparer.decodificar(file);
      const zone = await firstValueFrom(this.dialog.open<Recorte>(PhotoCropDialog, {
        data: { bitmap }, role: 'dialog', ariaModal: true, ariaLabelledBy: 'crop-dialog-title', ariaDescribedBy: 'crop-dialog-description',
        panelClass: 'logout-dialog-panel', backdropClass: 'logout-dialog-backdrop',
        width: 'min(26rem, calc(100vw - 2rem))', maxWidth: 'calc(100vw - 2rem)', autoFocus: 'first-tabbable', restoreFocus: true,
      }).closed);
      if (!zone) return;
      const photo = await this.preparer.preparar(bitmap, file.type, zone);
      this.releasePreview();
      this.newPhoto = photo;
      this.photoUrl.set(URL.createObjectURL(photo));
    } catch (e) {
      this.photoError.set(e instanceof Error ? e.message : 'No pudimos procesar la imagen.');
    } finally {
      bitmap?.close?.();
      this.preparing.set(false);
    }
  }

  removePhoto(): void {
    this.releasePreview();
    this.newPhoto = null;
    this.photoUrl.set(null);
    this.photoError.set('');
  }

  save(): void {
    if (this.busy()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.error.set('');
    this.setSaving(true);
    this.service.save(this.artistId, {
      nombre: v.nombre.trim(), pais: v.pais.trim(), biografia: v.biografia.trim(),
      foto: this.newPhoto, quitarFoto: this.hadPhoto && !this.photoUrl(),
    }).subscribe({
      next: (a) => this.ref.close(this.artistId == null ? `Agregaste a ${a.nombre}.` : `Se guardaron los cambios de ${a.nombre}.`),
      error: (e: HttpErrorResponse) => { this.setSaving(false); this.error.set(apiErrorMessage(e, 'No se pudo guardar el artista.')); },
    });
  }

  /** Mientras guarda no se cierra con Esc ni pulsando fuera. */
  private setSaving(value: boolean): void { this.saving.set(value); this.ref.disableClose = value; }

  private releasePreview(): void {
    const url = this.photoUrl();
    if (this.newPhoto && url) URL.revokeObjectURL(url);
  }
}
