import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { catchError, debounceTime, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
import { AppButton } from '../../../shared/components/app-button/app-button';
import { FormField } from '../../../shared/components/form-field/form-field';
import { formError } from '../../../shared/utils/form-errors';
import { apiErrorMessage } from '../../auth/services/password-recovery.service';
import { AdminCoupon, AdminCouponsService, CouponFont, CouponType } from '../admin-coupons.service';
import { AdminFontsService } from '../admin-fonts.service';

/** Acepta miles con punto o coma en pesos ("5.000") y decimales en porcentajes ("12,5"); null si no es válido. */
export function parseDiscount(text: string, tipo: CouponType): number | null {
  const t = text.trim();
  if (tipo === 'FIJO') {
    if (!/^(\d{1,8}|\d{1,3}([.,]\d{3}){1,2})$/.test(t)) return null;
    const pesos = Number(t.replace(/[.,]/g, ''));
    return pesos > 0 && pesos < 1e8 ? pesos : null;
  }
  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(t)) return null;
  const percent = Number(t.replace(',', '.'));
  return percent > 0 && percent <= 100 ? percent : null;
}

/** Hoy en Colombia, igual que en el servidor. */
export function today(): string { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date()); }

const LIMIT = Validators.pattern(/^\s*([1-9]\d{0,6})?\s*$/);

function coherent(group: AbstractControl): ValidationErrors | null {
  const { tipo, valor, inicio, fin } = group.getRawValue() as { tipo: CouponType; valor: string; inicio: string; fin: string };
  const errors: ValidationErrors = {};
  if (valor.trim() && parseDiscount(valor, tipo) === null) errors['valor'] = tipo === 'PORCENTAJE' ? 'Escribe un porcentaje entre 0,01 y 100' : 'Escribe un valor en pesos, sin decimales';
  if (fin && inicio && fin < inicio) errors['fin'] = 'No puede ser anterior a la fecha de inicio';
  return Object.keys(errors).length ? errors : null;
}

/** RF-19 RN-13 · Crear o editar un cupón. Al guardar se cierra con el mensaje para la lista. */
@Component({
  selector: 'app-admin-coupon-dialog',
  imports: [ReactiveFormsModule, FormField, AppButton],
  template: `
    <section class="max-h-[92vh] w-[min(680px,calc(100vw-2rem))] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#fff4c2] to-[#f4d982] p-6 font-sans text-[#2b1b3d] sm:p-8">
      <h2 id="admin-coupon-dialog-title" class="text-2xl font-bold break-words">{{ coupon ? 'Editar ' + coupon.codigo : 'Crear cupón' }}</h2>
      @if (error()) { <p class="mt-4 rounded-xl bg-red-100 p-3 text-sm text-red-900" role="alert">{{ error() }}</p> }
      <form [formGroup]="form" (ngSubmit)="save()" class="mt-5 space-y-5" novalidate>
        <div class="grid gap-4 sm:grid-cols-2">
          @if (!coupon) { <app-form-field class="block sm:col-span-2" id="coupon-code" label="Código" placeholder="Ej.: SANTANDER20" [control]="form.controls.codigo" /> }
          <div class="flex flex-col gap-1.5">
            <label for="coupon-type" [class]="labelStyle">Tipo de descuento</label>
            <select id="coupon-type" formControlName="tipo" [class]="fieldStyle"><option value="PORCENTAJE">Porcentaje</option><option value="FIJO">Valor fijo en pesos</option></select>
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="coupon-value" [class]="labelStyle">{{ form.controls.tipo.value === 'PORCENTAJE' ? 'Porcentaje (%)' : 'Valor ($)' }}</label>
            <input id="coupon-value" formControlName="valor" inputmode="decimal" autocomplete="off" [class]="fieldStyle" [placeholder]="form.controls.tipo.value === 'PORCENTAJE' ? 'Ej.: 20' : 'Ej.: 5.000'"
              [attr.aria-invalid]="problem('valor') ? true : null" [attr.aria-describedby]="problem('valor') ? 'coupon-value-error' : null" />
            @if (problem('valor'); as m) { <span id="coupon-value-error" role="alert" [class]="errorStyle">{{ m }}</span> }
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="coupon-start" [class]="labelStyle">Válido desde</label>
            <input id="coupon-start" type="date" formControlName="inicio" [class]="fieldStyle" [attr.aria-invalid]="problem('inicio') ? true : null" [attr.aria-describedby]="problem('inicio') ? 'coupon-start-error' : null" />
            @if (problem('inicio'); as m) { <span id="coupon-start-error" role="alert" [class]="errorStyle">{{ m }}</span> }
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="coupon-end" [class]="labelStyle">Válido hasta (opcional)</label>
            <input id="coupon-end" type="date" formControlName="fin" [class]="fieldStyle" [attr.aria-invalid]="problem('fin') ? true : null" [attr.aria-describedby]="problem('fin') ? 'coupon-end-error' : null" />
            @if (problem('fin'); as m) { <span id="coupon-end-error" role="alert" [class]="errorStyle">{{ m }}</span> }
          </div>
          <app-form-field class="block" id="coupon-total" label="Usos en total (vacío = sin límite)" [control]="form.controls.limiteTotal" />
          <app-form-field class="block" id="coupon-client" label="Usos por cliente (vacío = sin límite)" [control]="form.controls.limitePorCliente" />
        </div>

        <fieldset>
          <legend [class]="labelStyle">¿A qué aplica?</legend>
          <div class="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
            <label class="flex cursor-pointer items-center gap-2"><input type="radio" formControlName="alcance" value="TODO" class="accent-[#2b1b3d]" /> Todo el carrito</label>
            <label class="flex cursor-pointer items-center gap-2"><input type="radio" formControlName="alcance" value="FUENTES" class="accent-[#2b1b3d]" /> Fuentes específicas</label>
          </div>
        </fieldset>
        @if (form.controls.alcance.value === 'FUENTES') {
          <div>
            @if (selected().length) {
              <ul class="mb-3 flex flex-wrap gap-2" aria-label="Fuentes elegidas">
                @for (f of selected(); track f.id) {
                  <li class="flex max-w-full items-center gap-2 rounded-full bg-[#2b1b3d] py-1 pr-2 pl-4 text-sm text-white"><span class="truncate">{{ f.nombre }}</span>
                    <button type="button" (click)="toggle(f)" [attr.aria-label]="'Quitar ' + f.nombre" class="h-6 w-6 shrink-0 cursor-pointer rounded-full hover:bg-white/20">×</button></li>
                }
              </ul>
            }
            <app-form-field class="block" id="coupon-font-search" label="Buscar fuentes" placeholder="Nombre de la fuente" [control]="fontSearch" />
            <ul class="mt-2 max-h-44 overflow-y-auto rounded-xl bg-white/70 p-2" aria-label="Fuentes disponibles">
              @for (f of fonts(); track f.id) {
                <li><label class="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-brand-yellow-soft">
                  <input type="checkbox" [checked]="isSelected(f.id)" (change)="toggle(f)" class="accent-[#2b1b3d]" /><span class="min-w-0 truncate">{{ f.nombre }}</span></label></li>
              } @empty { <li class="px-2 py-3 text-sm" role="status">{{ fontsFailed() ? 'No se pudieron cargar las fuentes.' : 'No encontramos fuentes.' }}</li> }
            </ul>
            @if (needsFonts()) { <span role="alert" [class]="errorStyle">Elige al menos una fuente</span> }
          </div>
        }

        <div class="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
          <button type="button" class="cursor-pointer rounded-full bg-gray-200 px-7 py-3 text-[15px] font-medium shadow-md disabled:opacity-50" [disabled]="saving()" (click)="ref.close()">Cancelar</button>
          <app-button type="submit" [disabled]="saving()">{{ saving() ? 'Guardando…' : 'Guardar' }}</app-button>
        </div>
      </form>
    </section>
  `,
})
export class AdminCouponDialog {
  private readonly service = inject(AdminCouponsService);
  private readonly fontsService = inject(AdminFontsService);
  readonly coupon = inject<{ coupon: AdminCoupon | null }>(DIALOG_DATA).coupon;
  readonly ref = inject<DialogRef<string>>(DialogRef);
  readonly labelStyle = 'text-sm font-semibold text-[#2a1a05]';
  readonly fieldStyle = 'h-12 w-full rounded-[14px] border-2 border-transparent bg-white px-4 text-[15px] text-[#2b2b2b] shadow-md focus:border-[#2b1b3d] focus:outline-none';
  readonly errorStyle = 'text-xs font-medium text-[#7a1f1f]';

  readonly saving = signal(false);
  readonly error = signal('');
  readonly fonts = signal<CouponFont[]>([]);
  readonly fontsFailed = signal(false);
  readonly selected = signal<CouponFont[]>(this.coupon?.tipografias ?? []);
  readonly needsFonts = signal(false);
  readonly fontSearch = new FormControl('', { nonNullable: true });
  readonly form = new FormGroup({
    codigo: new FormControl(this.coupon?.codigo ?? '', { nonNullable: true, validators: [Validators.required, Validators.pattern(/^\s*[A-Za-z0-9-]{3,30}\s*$/)] }),
    tipo: new FormControl<CouponType>(this.coupon?.tipo ?? 'PORCENTAJE', { nonNullable: true }),
    valor: new FormControl(this.coupon ? this.coupon.valor.toLocaleString('es-CO') : '', { nonNullable: true, validators: Validators.required }),
    inicio: new FormControl(this.coupon?.inicio ?? today(), { nonNullable: true, validators: Validators.required }),
    fin: new FormControl(this.coupon?.fin ?? '', { nonNullable: true }),
    limiteTotal: new FormControl(String(this.coupon?.limiteTotal ?? ''), { nonNullable: true, validators: LIMIT }),
    limitePorCliente: new FormControl(this.coupon ? String(this.coupon.limitePorCliente ?? '') : '1', { nonNullable: true, validators: LIMIT }),
    alcance: new FormControl<'TODO' | 'FUENTES'>(this.coupon?.tipografias.length ? 'FUENTES' : 'TODO', { nonNullable: true }),
  }, { validators: coherent });

  constructor() {
    this.fontSearch.valueChanges.pipe(
      debounceTime(300), map((v) => v.trim()), distinctUntilChanged(), startWith(''),
      switchMap((q) => this.fontsService.list(q, 0, 50).pipe(map((p) => p.content.map((f) => ({ id: f.id, nombre: f.nombre }))), catchError(() => of(null)))),
      takeUntilDestroyed(inject(DestroyRef)),
    ).subscribe((fonts) => { this.fontsFailed.set(!fonts); this.fonts.set(fonts ?? []); });
  }

  problem(name: 'valor' | 'inicio' | 'fin'): string {
    const c = this.form.controls[name];
    return c.touched ? formError(c) || (this.form.errors?.[name] ?? '') : '';
  }

  isSelected(id: number): boolean { return this.selected().some((f) => f.id === id); }
  toggle(font: CouponFont): void {
    this.selected.update((all) => all.some((f) => f.id === font.id) ? all.filter((f) => f.id !== font.id) : [...all, font]);
    if (this.selected().length) this.needsFonts.set(false);
  }

  save(): void {
    if (this.saving()) return;
    this.form.markAllAsTouched();
    const v = this.form.getRawValue();
    // Sin fuentes elegidas el servidor lo tomaría como "todo el carrito".
    this.needsFonts.set(v.alcance === 'FUENTES' && !this.selected().length);
    if (this.form.invalid || this.needsFonts()) return;
    this.error.set('');
    this.setSaving(true);
    this.service.save(this.coupon?.id ?? null, {
      codigo: v.codigo.trim().toUpperCase(), tipo: v.tipo, valor: parseDiscount(v.valor, v.tipo)!, inicio: v.inicio, fin: v.fin || null,
      limiteTotal: Number(v.limiteTotal) || null, limitePorCliente: Number(v.limitePorCliente) || null,
      tipografiaIds: v.alcance === 'FUENTES' ? this.selected().map((f) => f.id) : [],
    }).subscribe({
      next: (c) => this.ref.close(this.coupon ? `Se guardaron los cambios de ${c.codigo}.` : `Creaste el cupón ${c.codigo}.`),
      error: (e: HttpErrorResponse) => { this.setSaving(false); this.error.set(apiErrorMessage(e, 'No se pudo guardar el cupón.')); },
    });
  }

  /** Mientras guarda no se cierra con Esc ni pulsando fuera. */
  private setSaving(value: boolean): void { this.saving.set(value); this.ref.disableClose = value; }
}
