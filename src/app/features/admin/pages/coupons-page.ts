import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Dialog } from '@angular/cdk/dialog';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, finalize, map, of, startWith, Subject, switchMap, tap } from 'rxjs';
import { AppButton } from '../../../shared/components/app-button/app-button';
import { FormField } from '../../../shared/components/form-field/form-field';
import { apiErrorMessage } from '../../auth/services/password-recovery.service';
import { formatPrice } from '../../../shared/utils/price';
import { AdminCoupon, AdminCouponsService, CouponStatus } from '../admin-coupons.service';
import { AdminCouponDialog } from '../components/admin-coupon-dialog';

export const COUPONS_PAGE_SIZE = 10;

const STATUS: Record<CouponStatus, { label: string; style: string }> = {
  ACTIVO: { label: 'Activo', style: 'bg-emerald-700 text-white' },
  PROGRAMADO: { label: 'Programado', style: 'bg-sky-800 text-white' },
  AGOTADO: { label: 'Agotado', style: 'bg-gray-300 text-gray-800' },
  VENCIDO: { label: 'Vencido', style: 'bg-gray-300 text-gray-800' },
  INACTIVO: { label: 'Inactivo', style: 'bg-gray-300 text-gray-800' },
};

/** RF-19 RN-13 · Cupones con su uso y su situación actual. */

@Component({
  selector: 'app-admin-coupons-page',
  imports: [ReactiveFormsModule, FormField, AppButton],
  template: `
    <div class="mx-auto w-full max-w-5xl space-y-5">
      <header class="flex flex-wrap items-center justify-between gap-4">
        <h1 class="text-3xl font-bold text-brand-yellow">Cupones</h1>
        <app-button (click)="openDialog(null)">+ Crear cupón</app-button>
      </header>
      <app-form-field class="block" id="admin-coupon-search" label="" placeholder="Buscar por código" [control]="searchControl" />
      @if (notice(); as n) {
        <p [attr.role]="n.error ? 'alert' : 'status'" class="rounded-xl px-4 py-3 text-sm"
          [class]="n.error ? 'bg-red-50 text-red-900' : 'bg-white/15 text-white'">{{ n.text }}</p>
      }
      <section aria-label="Listado de cupones" class="rounded-3xl bg-gradient-to-b from-brand-yellow to-brand-gold px-4 pt-2 pb-4 text-[#2b1b3d] shadow-xl sm:px-6">
        @if (error()) {
          <div class="py-10 text-center"><p role="alert" class="mb-4 font-semibold text-red-900">{{ error() }}</p><app-button (click)="load()">Reintentar</app-button></div>
        } @else if (loading() && coupons().length === 0) {
          <p class="py-12 text-center" role="status">Cargando cupones…</p>
        } @else if (coupons().length === 0) {
          <p class="py-12 text-center" role="status">{{ q() ? 'No encontramos cupones con ese código.' : 'Aún no hay cupones.' }}</p>
        } @else {
          <div class="overflow-x-auto transition-opacity" [class.opacity-60]="loading()">
            <table class="w-full min-w-[820px] border-separate border-spacing-y-1.5 text-left">
              <thead><tr class="text-base">
                <th scope="col" class="px-5 font-medium">Código</th><th scope="col" class="px-3 font-medium">Descuento</th>
                <th scope="col" class="px-3 font-medium">Vigencia</th><th scope="col" class="px-3 font-medium">Usos</th>
                <th scope="col" class="px-3 font-medium">Estado</th><th scope="col" class="px-3 font-medium">Acciones</th>
              </tr></thead>
              <tbody>
                @for (c of coupons(); track c.id) {
                  <tr class="[&>td]:bg-brand-yellow-soft [&>td]:py-1.5">
                    <td class="max-w-56 truncate rounded-l-xl px-5 font-semibold" [title]="c.codigo">{{ c.codigo }}</td>
                    <td class="max-w-52 px-3 text-sm"><strong>{{ discount(c) }}</strong><span class="block truncate text-xs" [title]="scope(c)">{{ scope(c) }}</span></td>
                    <td class="px-3 text-sm whitespace-nowrap">{{ date(c.inicio) }}<span class="block text-xs">{{ c.fin ? 'hasta ' + date(c.fin) : 'sin fecha final' }}</span></td>
                    <td class="px-3 text-sm whitespace-nowrap">{{ c.usos }}{{ c.limiteTotal === null ? '' : ' de ' + c.limiteTotal }}</td>
                    <td class="px-3"><span class="inline-block w-24 rounded-full py-1 text-center text-xs font-semibold" [class]="status[c.situacion].style">{{ status[c.situacion].label }}</span></td>
                    <td class="rounded-r-xl px-3">
                      <div class="flex items-center gap-3 text-sm">
                        <button type="button" class="cursor-pointer rounded-lg bg-brand-yellow px-4 py-1 shadow-sm hover:brightness-95"
                          [attr.aria-label]="'Editar ' + c.codigo" (click)="openDialog(c)">Editar</button>
                        <button type="button" class="cursor-pointer px-1 py-1 font-medium underline-offset-2 hover:underline disabled:opacity-50"
                          [class]="c.activo ? 'text-red-700' : 'text-emerald-800'" [disabled]="changingId() === c.id"
                          [attr.aria-label]="(c.activo ? 'Desactivar ' : 'Activar ') + c.codigo"
                          (click)="toggleActive(c)">{{ changingId() === c.id ? 'Guardando…' : c.activo ? 'Desactivar' : 'Activar' }}</button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <nav aria-label="Paginación de cupones" class="mt-2 flex flex-wrap items-center justify-center gap-4 text-sm font-medium">
            <button type="button" class="cursor-pointer rounded-full border border-[#2b1b3d]/40 px-4 py-1.5 disabled:cursor-default disabled:opacity-40" [disabled]="page() <= 0 || loading()" (click)="changePage(page() - 1)">Anterior</button>
            <span>Página {{ page() + 1 }} de {{ totalPages() }}</span>
            <button type="button" class="cursor-pointer rounded-full border border-[#2b1b3d]/40 px-4 py-1.5 disabled:cursor-default disabled:opacity-40" [disabled]="page() + 1 >= totalPages() || loading()" (click)="changePage(page() + 1)">Siguiente</button>
          </nav>
        }
      </section>
    </div>
  `,
})
export class AdminCouponsPage {
  private readonly service = inject(AdminCouponsService);
  private readonly dialog = inject(Dialog);
  private readonly destroyRef = inject(DestroyRef);
  private readonly queries = new Subject<void>();
  readonly q = signal('');
  readonly page = signal(0);
  readonly coupons = signal<AdminCoupon[]>([]);
  readonly totalPages = signal(1);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly notice = signal<{ text: string; error: boolean } | null>(null);
  readonly changingId = signal<number | null>(null);
  readonly status = STATUS;
  readonly searchControl = new FormControl('', { nonNullable: true });

  constructor() {
    this.searchControl.valueChanges.pipe(debounceTime(300), map((v) => v.trim()), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => { this.q.set(value); this.changePage(0); });
    this.queries.pipe(
      startWith(void 0),
      tap(() => { this.loading.set(true); this.error.set(''); }),
      switchMap(() => this.service.list(this.q(), this.page(), COUPONS_PAGE_SIZE).pipe(
        catchError((e: HttpErrorResponse) => { this.error.set(apiErrorMessage(e, 'No se pudieron cargar los cupones.')); return of(null); }))),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((response) => {
      if (response) { this.coupons.set(response.items); this.totalPages.set(Math.max(1, response.totalPages)); }
      this.loading.set(false);
    });
  }

  load(): void { this.queries.next(); }
  changePage(page: number): void { this.page.set(Math.max(0, page)); this.load(); }

  /** Lo recién agregado sale primero: vuelve al inicio y sin búsqueda para que se vea. */
  private showNewest(): void { this.q.set(''); this.searchControl.setValue(''); this.changePage(0); }

  openDialog(coupon: AdminCoupon | null): void {
    const ref = this.dialog.open<string>(AdminCouponDialog, {
      data: { coupon }, role: 'dialog', ariaModal: true, ariaLabelledBy: 'admin-coupon-dialog-title',
      autoFocus: 'first-tabbable', restoreFocus: true, maxWidth: 'calc(100vw - 2rem)',
      panelClass: 'logout-dialog-panel', backdropClass: 'logout-dialog-backdrop',
    });
    ref.closed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((message) => {
      if (message) { this.notice.set({ text: message, error: false }); if (coupon === null) this.showNewest(); else this.load(); }
    });
  }

  toggleActive(c: AdminCoupon): void {
    this.notice.set(null);
    this.changingId.set(c.id);
    this.service.setActive(c.id, !c.activo).pipe(finalize(() => this.changingId.set(null)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.notice.set({ error: false, text: c.activo ? `${c.codigo} quedó inactivo. Ya no descuenta en ningún carrito.` : `${c.codigo} quedó activo.` });
        this.load();
      },
      error: (e: HttpErrorResponse) => this.notice.set({ error: true, text: apiErrorMessage(e, 'No se pudo cambiar el estado del cupón.') }),
    });
  }

  discount(c: AdminCoupon): string { return c.tipo === 'PORCENTAJE' ? `${c.valor.toLocaleString('es-CO')} %` : formatPrice(c.valor); }
  scope(c: AdminCoupon): string { return c.tipografias.length ? c.tipografias.map((t) => t.nombre).join(', ') : 'Todo el carrito'; }
  date(iso: string): string { return iso.split('-').reverse().join('/'); }
}
