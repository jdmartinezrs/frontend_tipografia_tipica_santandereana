import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogRef, DIALOG_DATA } from '@angular/cdk/dialog';
import { firstValueFrom } from 'rxjs';
import { FormField } from '../../../shared/components/form-field/form-field';
import { SelectField, SelectOption } from '../../../shared/components/select-field/select-field';
import { AppButton } from '../../../shared/components/app-button/app-button';
import { formatPrice } from '../../../shared/utils/price';
import { AdminFontsService } from '../admin-fonts.service';
import { AdminFont, ArtistOption, CategoryOption, FontVariant, VariantUploadResult } from '../admin-fonts.models';

export interface AdminFontDialogData { fontId?: number; }
interface SelectedFile { file: File; price: FormControl<string>; }
interface WeightPrice { id: number; saved: string; control: FormControl<string>; }

const PRICE = [Validators.pattern(/^\d+(\.\d{1,2})?$/), Validators.min(0.01)];

@Component({
  selector: 'app-admin-font-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, FormField, SelectField, AppButton],
  template: `
    <section role="dialog" aria-modal="true" aria-labelledby="admin-font-dialog-title" class="max-h-[92vh] w-[min(760px,calc(100vw-2rem))] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#fff4c2] to-[#f4d982] p-6 font-sans text-[#2b1b3d] shadow-2xl sm:p-8">
      <h2 id="admin-font-dialog-title" class="text-2xl font-bold">{{ isEdit ? 'Gestionar fuente' : 'Agregar nueva fuente' }}</h2>
      @if (loading()) { <p class="mt-4" role="status">Cargando fuente…</p> }
      @if (error()) { <p class="mt-4 rounded-xl bg-red-100 p-3 text-sm text-red-900" role="alert">{{ error() }}</p> }

      @if (!isEdit && !fontId()) {
        <div class="mt-5 grid gap-4 sm:grid-cols-2">
          <app-form-field id="font-name" label="Nombre de la fuente" [control]="name" placeholder="Nombre" />
          @if (nameError()) { <p class="sm:col-span-2 -mt-3 text-sm text-red-800" role="alert">{{ nameError() }}</p> }
          <app-select-field id="font-artist" label="Artista" [control]="artistId" [options]="artistOptions()" />
          <app-select-field id="font-category" label="Categoría" [control]="categoryId" [options]="categoryOptions()" />
          <label class="sm:col-span-2 flex cursor-pointer items-start gap-3 rounded-2xl bg-white/60 p-4">
            <input type="checkbox" [formControl]="free" class="mt-1 size-4 accent-[#2b1b3d]" />
            <span><span class="block text-sm font-semibold">Fuente gratuita</span><span class="block text-xs">El cliente solo paga la licencia si elige una distinta a la personal.</span></span>
          </label>
          @if (!free.value) {
            <app-form-field id="font-price" label="Precio por peso" [control]="price" placeholder="Precio" />
            <app-form-field id="font-family-price" label="Precio familia completa (opcional)" [control]="familyPrice" placeholder="Precio" />
          }
        </div>
        <label for="font-description" class="mt-4 block text-sm font-semibold">Descripción</label>
        <textarea id="font-description" [formControl]="description" rows="3" class="mt-1 w-full rounded-[14px] bg-white p-3 text-[#2b2b2b] shadow-md focus:outline-2 focus:outline-[#2b1b3d]"></textarea>
      } @else if (font()) {
        <div class="mt-4 grid gap-3 rounded-2xl bg-white/60 p-4 sm:grid-cols-3">
          <p><span class="font-semibold">Nombre:</span> {{ font()!.nombre }}</p>
          <p><span class="font-semibold">Artista:</span> {{ artistName(font()!) }}</p>
          <p><span class="font-semibold">Categoría:</span> {{ categoryName(font()!) }}</p>
        </div>
        @if (isEdit) {
          <label class="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl bg-white/60 p-4">
            <input type="checkbox" [formControl]="free" class="mt-1 size-4 accent-[#2b1b3d]" />
            <span><span class="block text-sm font-semibold">Fuente gratuita</span><span class="block text-xs">El cliente solo paga la licencia si elige una distinta a la personal.</span></span>
          </label>
        }
        @if (!free.value) {
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            @if (showBasePrice()) {
              <div (input)="applyToAll()">
                <app-form-field id="edit-font-price" label="Precio por peso" [control]="price" placeholder="Precio" />
                @if (isEdit && !freeChanged() && weightPrices().length > 1) {
                  <p class="mt-2 text-xs">Al cambiarlo se aplica a todos los pesos de abajo.</p>
                }
              </div>
            }
            @if (isEdit) {
              <div>
                <app-form-field id="edit-font-family-price" label="Precio familia completa (opcional)" [control]="familyPrice" placeholder="No se vende como familia" />
                @if (familyCheck(); as check) {
                  <p class="mt-2 text-xs" [class.font-semibold]="check.blocked" [class.text-red-800]="check.blocked" [attr.role]="check.blocked ? 'alert' : null">{{ check.text }}</p>
                }
              </div>
            }
          </div>
        }
        @if (freeChanged()) {
            <p class="mt-3 text-sm">{{ free.value ? 'Los precios guardados se conservan por si dejas de ofrecerla gratis.' : 'El precio por peso se aplica a los pesos que no tengan uno.' }}</p>
        }
        <h3 class="mt-5 font-semibold">Pesos existentes</h3>
        @if (!(font()!.variantes?.length)) { <p class="mt-2 text-sm">Esta fuente aún no tiene pesos.</p> }
        @for (variant of font()!.variantes ?? []; track $index) {
          <div class="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/70 px-4 py-3 text-sm">
            <span>{{ variant.peso }} {{ variant.estilo === 'ITALICA' ? 'Cursiva' : '' }}<span class="block text-xs">{{ variant.tienePreview ? 'Con vista previa' : 'Sin vista previa' }}</span></span>
            @if (weightPrice(variant); as w) {
              <span class="text-right">
                <input [formControl]="w.control" inputmode="decimal" autocomplete="off" [attr.aria-label]="'Precio de ' + variant.peso + (variant.estilo === 'ITALICA' ? ' Cursiva' : '')"
                  [attr.aria-invalid]="w.control.touched && w.control.invalid ? true : null" class="h-10 w-32 rounded-lg border border-[#2b1b3d]/20 bg-white px-3 text-right text-[15px]" />
                @if (w.control.touched && w.control.invalid) { <span role="alert" class="mt-1 block text-xs font-medium text-[#7a1f1f]">Precio no válido</span> }
              </span>
            } @else { <span>{{ free.value || font()!.gratuita ? 'Gratis' : (variant.precio ?? '—') }}</span> }
          </div>
        }
      }

      @if (fontId() && results().length === 0) {
        <label for="font-files" class="mt-5 block text-sm font-semibold">{{ isEdit ? 'Agregar o reemplazar archivos (opcional)' : 'Archivos de fuente' }}</label>
        <div class="mt-2 rounded-2xl border-2 border-dashed border-[#2b1b3d]/40 bg-white/55 p-6 text-center" (dragover)="$event.preventDefault()" (drop)="onDrop($event)">
          <input id="font-files" type="file" multiple accept=".ttf,.otf,.woff2" class="sr-only" [disabled]="uploading()" (change)="onFileInput($event)" />
          <label for="font-files" class="cursor-pointer font-medium underline">Arrastra tus archivos aquí o haz clic para seleccionarlos</label>
          <p class="mt-1 text-xs">TTF, OTF o WOFF2 · máximo 10 MB por archivo</p>
        </div>
        @if (fileError()) { <p class="mt-2 text-sm text-red-800" role="alert">{{ fileError() }}</p> }
        @if (duplicateWarning()) { <p class="mt-2 text-sm text-amber-900" role="status">{{ duplicateWarning() }}</p> }
        @for (entry of files(); track $index) {
          <div class="mt-3 grid items-center gap-2 rounded-xl bg-white/70 p-3 sm:grid-cols-[1fr_130px_auto]">
            <span class="min-w-0 break-all text-sm">{{ entry.file.name }} · {{ formatSize(entry.file.size) }}</span>
            @if (!free.value) { <input aria-label="Precio para {{ entry.file.name }}" [formControl]="entry.price" inputmode="decimal" class="h-10 rounded-lg border border-[#2b1b3d]/20 bg-white px-3" /> } @else { <span class="text-sm">Gratis</span> }
            <button type="button" class="rounded-full px-3 py-2 text-sm underline disabled:opacity-50" [disabled]="uploading()" (click)="removeFile(entry)">Quitar</button>
          </div>
        }
      }

      @if (uploading()) { <p class="mt-4 font-semibold" role="status">{{ progress() ? 'Subiendo ' + progress() : 'Guardando' }}…</p> }
      @if (nothingToSave()) { <p class="mt-4 text-sm" role="status">No hay cambios por guardar.</p> }
      @if (results().length) {
        <h3 class="mt-5 font-semibold">Resultado de la subida</h3>
        @for (result of results(); track $index) {
          <div class="mt-2 rounded-xl bg-white/70 p-3 text-sm">
            <p class="font-semibold">{{ result.archivo }} · {{ result.estado }}</p>
            <p>{{ result.peso ?? 'Peso no detectado' }} {{ result.estilo ?? '' }}{{ result.formato ? ' · ' + result.formato : '' }}</p>
            @if (result.motivo) { <p class="text-red-800">{{ result.motivo }}</p> }
            @if (result.aviso) { <p>{{ result.aviso }}</p> }
            @if (!result.tienePreview) { <p class="text-amber-900">Sin vista previa disponible.</p> }
          </div>
        }
      }
      <div class="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" class="rounded-full border border-[#2b1b3d]/25 bg-[#fff9e6] px-5 py-2.5 text-sm font-semibold" [disabled]="uploading()" (click)="close()">{{ results().length ? 'Cerrar' : 'Cancelar' }}</button>
        @if (fontId() && results().length) {
          @if (hasPublishableResult()) { <button type="button" class="rounded-full bg-[#2b1b3d] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50" [disabled]="uploading()" (click)="publish()">Publicar ahora</button> }
        } @else {
          <app-button [type]="'button'" [disabled]="uploading() || loading()" (click)="save()">{{ submitLabel() }}</app-button>
        }
      </div>
    </section>
  `,
})
export class AdminFontDialog implements OnInit {
  private readonly service = inject(AdminFontsService);
  private readonly data = inject<AdminFontDialogData>(DIALOG_DATA);
  readonly dialogRef = inject<DialogRef<boolean>>(DialogRef);
  readonly isEdit = !!this.data.fontId;
  readonly fontId = signal<number | null>(this.data.fontId ?? null);
  readonly font = signal<AdminFont | null>(null);
  readonly loading = signal(false);
  readonly uploading = signal(false);
  readonly progress = signal('');
  readonly error = signal('');
  readonly nameError = signal('');
  readonly fileError = signal('');
  readonly duplicateWarning = signal('');
  readonly files = signal<SelectedFile[]>([]);
  readonly results = signal<VariantUploadResult[]>([]);
  readonly artistOptions = signal<SelectOption[]>([]);
  readonly categoryOptions = signal<SelectOption[]>([]);
  readonly name = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(100)] });
  readonly artistId = new FormControl('', { nonNullable: true, validators: [Validators.required] });
  readonly categoryId = new FormControl('', { nonNullable: true, validators: [Validators.required] });
  readonly price = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/), Validators.min(0.01)] });
  readonly familyPrice = new FormControl('', { nonNullable: true, validators: [Validators.pattern(/^\d+(\.\d{1,2})?$/), Validators.min(0.01)] });
  /** Precio de cada peso ya guardado. */
  readonly weightPrices = signal<WeightPrice[]>([]);
  readonly nothingToSave = signal(false);
  readonly free = new FormControl(false, { nonNullable: true });
  readonly description = new FormControl('', { nonNullable: true });
  private precioBase = 0;
  private uploadFailed = false;

  ngOnInit(): void {
    this.service.listArtists().subscribe({ next: (items: ArtistOption[]) => this.artistOptions.set(items.map((item) => ({ value: String(item.id), label: item.nombre }))), error: (e) => this.setError(e) });
    this.service.listCategories().subscribe({ next: (items: CategoryOption[]) => this.categoryOptions.set(items.map((item) => ({ value: String(item.id), label: item.nombre }))), error: (e) => this.setError(e) });
    if (this.fontId()) {
      this.loading.set(true);
      this.service.get(this.fontId()!).subscribe({ next: (font) => { this.showFont(font); this.free.setValue(!!font.gratuita); if (font.precioFamilia) this.familyPrice.setValue(String(font.precioFamilia)); const savedPrice = font.variantes?.find((variant) => variant.precio != null)?.precio; if (savedPrice != null) { this.price.setValue(String(savedPrice)); this.precioBase = savedPrice; } this.loading.set(false); }, error: (e) => { this.setError(e); this.loading.set(false); } });
    }
  }

  submitLabel(): string { return this.uploadFailed ? 'Reintentar subida' : !this.fontId() ? 'Guardar y subir archivos' : this.isEdit ? (this.files().length ? 'Guardar y subir archivos' : 'Guardar cambios') : 'Subir archivos'; }
  artistName(font: AdminFont): string { return typeof font.artista === 'string' ? font.artista : font.artista?.nombre ?? font.artistaNombre ?? '—'; }
  categoryName(font: AdminFont): string { return typeof font.categoria === 'string' ? font.categoria : font.categoria?.nombre ?? '—'; }
  formatSize(size: number): string { return `${(size / 1024 / 1024).toFixed(2)} MB`; }
  hasPublishableResult(): boolean { return this.results().some((r) => r.estado === 'CREADO' || r.estado === 'ACTUALIZADO'); }

  onFileInput(event: Event): void { this.addFiles(Array.from((event.target as HTMLInputElement).files ?? [])); (event.target as HTMLInputElement).value = ''; }
  onDrop(event: DragEvent): void { event.preventDefault(); if (!this.uploading()) this.addFiles(Array.from(event.dataTransfer?.files ?? [])); }
  removeFile(entry: SelectedFile): void { this.files.update((items) => items.filter((item) => item !== entry)); }

  private addFiles(incoming: File[]): void {
    const valid: SelectedFile[] = [];
    const invalid: string[] = [];
    for (const file of incoming) {
      const ext = file.name.toLowerCase().split('.').pop();
      if (!['ttf', 'otf', 'woff2'].includes(ext ?? '')) { invalid.push(`${file.name}: formato no permitido`); continue; }
      if (file.size > 10 * 1024 * 1024) { invalid.push(`${file.name}: supera 10 MB`); continue; }
      valid.push({ file, price: new FormControl(String(this.price.value || this.precioBase || ''), { nonNullable: true, validators: [Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/), Validators.min(0.01)] }) });
    }
    this.files.update((items) => [...items, ...valid]);
    const names = this.files().map((item) => item.file.name.toLowerCase());
    this.duplicateWarning.set(new Set(names).size !== names.length ? 'Hay archivos con el mismo nombre; revisa los precios individuales.' : '');
    this.fileError.set(invalid.join('. '));
  }

  async save(): Promise<void> {
    if (this.uploading()) return;
    this.error.set(''); this.nameError.set(''); this.nothingToSave.set(false);
    if (this.isEdit && this.font()) { await this.saveEdit(); return; }
    if (!this.fontId()) {
      this.name.markAsTouched(); this.artistId.markAsTouched(); this.categoryId.markAsTouched(); this.price.markAsTouched(); this.familyPrice.markAsTouched();
      if (this.name.invalid || this.artistId.invalid || this.categoryId.invalid || (!this.free.value && (this.price.invalid || this.familyPrice.invalid))) return;
      this.precioBase = this.free.value ? 0 : Number(this.price.value);
      this.loading.set(true);
      try {
        const payload = { nombre: this.name.value.trim(), artistaId: Number(this.artistId.value), categoriaId: Number(this.categoryId.value), gratuita: this.free.value, precioFamilia: !this.free.value && this.familyPrice.value ? Number(this.familyPrice.value) : undefined, descripcion: this.description.value.trim() || undefined };
        const created = await firstValueFrom(this.service.create(payload));
        this.fontId.set(created.id);
        this.font.set({ ...created, gratuita: this.free.value });
      } catch (e) {
        const message = this.serverMessage(e);
        if ((e as { status?: number })?.status === 409) this.nameError.set('Ya existe una fuente con ese nombre');
        else this.error.set(message);
        this.loading.set(false); return;
      }
      this.loading.set(false);
    }
    await this.upload();
  }

  /** Fuentes gratuitas RN-5 · La casilla no coincide con lo guardado. */
  freeChanged(): boolean { return this.isEdit && !!this.font() && this.free.value !== !!this.font()!.gratuita; }

  private showFont(font: AdminFont): void {
    this.font.set(font);
    this.weightPrices.set((font.variantes ?? []).filter((v) => v.id != null).map((v) => {
      const saved = v.precio == null ? '' : String(v.precio);
      return { id: v.id!, saved, control: new FormControl(saved, { nonNullable: true, validators: [Validators.required, ...PRICE] }) };
    }));
  }

  /** Solo se edita si la fuente ya se vende con precio. */
  weightPrice(v: FontVariant): WeightPrice | undefined { return this.isEdit && !this.free.value && !this.freeChanged() ? this.weightPrices().find((w) => w.id === v.id) : undefined; }
  /** Con un solo peso basta su propio precio. */
  showBasePrice(): boolean { return !this.isEdit || this.freeChanged() || this.font()?.variantes?.length !== 1 || !this.precioBase; }
  /** Precios de una fuente RN-7 · El precio de familia es aparte: aquí se ve si quedó desfasado. */
  familyCheck(): { text: string; blocked: boolean } | null {
    const prices = this.weightPrices().map((w) => Number(w.control.value));
    if (this.freeChanged() || prices.length < 2 || prices.some((p) => !(p > 0))) return null;
    const sum = Math.round(prices.reduce((a, b) => a + b, 0) * 100) / 100;
    const separate = `Los ${prices.length} pesos por separado suman ${formatPrice(sum)}`;
    const family = Number(this.familyPrice.value);
    if (!this.familyPrice.value || !(family > 0)) return { text: `${separate}.`, blocked: false };
    const highest = Math.max(...prices);
    if (family < highest) return { text: `La familia no puede costar menos que uno de sus pesos (${formatPrice(highest)}). ${separate}.`, blocked: true };
    if (family >= sum) return { text: `${separate}: la familia no ofrece ahorro.`, blocked: false };
    return { text: `${separate}: el cliente ahorra ${Math.floor((1 - family / sum) * 100)} %.`, blocked: false };
  }
  /** Así ningún precio escrito arriba se pierde al guardar. */
  applyToAll(): void { if (this.isEdit && !this.freeChanged()) this.weightPrices().forEach((w) => w.control.setValue(this.price.value)); }

  /** Precios de una fuente RN-6 · Marca de gratuita, precios y, si hay, archivos. */
  private async saveEdit(): Promise<void> {
    const hasFiles = this.files().length > 0;
    const freeChanged = this.freeChanged();
    if (!(await this.applyFree())) return;
    const prices = await this.savePrices();
    if (prices === 'error') return;
    if (hasFiles) await this.upload();
    else if (freeChanged || prices === 'saved') this.dialogRef.close(true);
    else this.nothingToSave.set(true);
  }

  private async savePrices(): Promise<'saved' | 'same' | 'error'> {
    if (this.free.value) return 'same';
    const changed = this.weightPrices().filter((w) => w.control.value !== w.saved);
    const family = this.familyPrice.value ? Number(this.familyPrice.value) : null;
    if (!changed.length && family === (this.font()!.precioFamilia ?? null)) return 'same';
    changed.forEach((w) => w.control.markAsTouched());
    this.familyPrice.markAsTouched();
    if (this.familyPrice.invalid || changed.some((w) => w.control.invalid) || this.familyCheck()?.blocked) return 'error';
    this.uploading.set(true);
    try {
      this.showFont(await firstValueFrom(this.service.setPrices(this.fontId()!, { pesos: changed.map((w) => ({ id: w.id, precio: Number(w.control.value) })), precioFamilia: family })));
      return 'saved';
    } catch (e) { this.error.set(this.serverMessage(e)); return 'error'; }
    finally { this.uploading.set(false); }
  }

  async applyFree(): Promise<boolean> {
    if (!this.freeChanged()) return true;
    const gratuita = this.free.value;
    if (!gratuita && (this.price.invalid || this.familyPrice.invalid)) { this.price.markAsTouched(); this.familyPrice.markAsTouched(); return false; }
    this.uploading.set(true); this.error.set('');
    try {
      const change = gratuita ? { gratuita } : { gratuita, precio: Number(this.price.value), ...(this.familyPrice.value ? { precioFamilia: Number(this.familyPrice.value) } : {}) };
      this.showFont(await firstValueFrom(this.service.setFree(this.fontId()!, change)));
      return true;
    } catch (e) { this.error.set(this.serverMessage(e)); return false; }
    finally { this.uploading.set(false); }
  }

  private async upload(): Promise<void> {
    const selected = this.files();
    const free = this.free.value;
    if (this.isEdit && !free && this.price.invalid) { this.price.markAsTouched(); return; }
    if (!selected.length || (!free && selected.some((item) => item.price.invalid))) { selected.forEach((item) => item.price.markAsTouched()); if (!selected.length) this.fileError.set('Selecciona al menos un archivo de fuente.'); return; }
    if (!(await this.applyFree())) return;
    this.uploading.set(true); this.error.set('');
    const uploaded: VariantUploadResult[] = [];
    try {
      for (let start = 0; start < selected.length; start += 3) {
        const batch = selected.slice(start, start + 3);
        this.progress.set(`${Math.min(start + batch.length, selected.length)} de ${selected.length} archivos`);
        const basePrice = this.precioBase || Number(this.price.value);
        const perFile: Record<string, number> = {};
        if (!free) for (const item of batch) if (Number(item.price.value) !== basePrice) perFile[item.file.name] = Number(item.price.value);
        const response = await firstValueFrom(this.service.uploadVariants(this.fontId()!, batch.map((item) => item.file), free ? undefined : basePrice, Object.keys(perFile).length ? perFile : undefined));
        uploaded.push(...(Array.isArray(response) ? response : response.resultados ?? []));
      }
      this.uploadFailed = false;
      this.results.set(uploaded);
      this.files.set([]);
    } catch (e) { this.uploadFailed = true; this.error.set(this.serverMessage(e)); }
    finally { this.uploading.set(false); this.progress.set(''); }
  }

  async publish(): Promise<void> {
    if (!this.fontId() || !this.hasPublishableResult() || this.uploading()) return;
    this.uploading.set(true);
    try { await firstValueFrom(this.service.setStatus(this.fontId()!, 'PUBLICADA')); this.dialogRef.close(true); }
    catch (e) { this.error.set(this.serverMessage(e)); }
    finally { this.uploading.set(false); }
  }

  close(): void { this.dialogRef.close(!!this.fontId()); }
  private serverMessage(error: unknown): string { const body = (error as { error?: { mensaje?: string; message?: string } })?.error; return body?.mensaje ?? body?.message ?? (error as { message?: string })?.message ?? 'No se pudo completar la operación.'; }
  private setError(error: unknown): void { this.error.set(this.serverMessage(error)); }
}
