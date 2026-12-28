import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { formatPrice, priceOrFree } from '../../../../shared/utils/price';
import { apiErrorMessage } from '../../../auth/services/password-recovery.service';
import { LicenseOption, Variante } from '../../../fonts/models/font-item';
import { FontLoader, previewFamily } from '../../../fonts/services/font-loader.service';
import { Cart, CartItem, FamilySuggestion } from '../../models/cart';
import { CartService } from '../../services/cart.service';
import { PurchaseService } from '../../services/purchase.service';

/** Tiempo que se ve un aviso antes de ocultarse. */
const NOTICE_MS = 8000;

/** RF-12 a RF-15 · Productos, licencias, sugerencia de familia y resumen calculado por el servidor. */
@Component({
  selector: 'app-cart-page',
  imports: [RouterLink, ReactiveFormsModule],
  templateUrl: './cart-page.html',
  host: { '(window:pageshow)': 'onPageShow($event)' },
})
export class CartPage {
  private readonly service = inject(CartService);
  private readonly purchases = inject(PurchaseService);
  private readonly router = inject(Router);
  private readonly fontLoader = inject(FontLoader);

  readonly cart = this.service.cart;
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly saving = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  /** RF-19 · El error del cupón se muestra junto a su campo. */
  readonly couponControl = new FormControl('', { nonNullable: true });
  readonly couponError = signal('');
  /** RN-14 · Producto recién quitado que todavía se puede recuperar. */
  readonly removed = signal<CartItem | null>(null);
  private noticeTimer?: ReturnType<typeof setTimeout>;
  readonly expanded = signal<ReadonlySet<number>>(new Set());
  private readonly loadedFonts = signal<ReadonlySet<string>>(new Set());
  readonly hasUnavailable = computed(() => this.cart()?.items.some((i) => i.aviso) ?? false);
  readonly canPay = computed(() => !!this.cart()?.items.length && !this.hasUnavailable() && !this.saving());
  readonly price = formatPrice;
  readonly priceOrFree = priceOrFree;

  constructor() {
    this.reload();
    inject(DestroyRef).onDestroy(() => this.holdNotice());
    effect(() => { const items = this.cart()?.items ?? []; untracked(() => this.loadPreviews(items)); });
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.service.load().subscribe({
      next: () => this.loading.set(false),
      error: (e: HttpErrorResponse) => { this.loadError.set(apiErrorMessage(e, 'No se pudo cargar el carrito.')); this.loading.set(false); },
    });
  }

  changeLicense(item: CartItem, event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.save(this.service.changeLicense(item.id, Number(select.value)), 'Licencia actualizada.', () => { select.value = String(item.licenciaId); });
  }

  remove(item: CartItem): void { this.save(this.service.remove(item.id), () => this.offerUndo(item)); }

  /** RN-14 · Lo vuelve a agregar con sus pesos y su licencia; si falla, se puede reintentar. */
  undoRemove(): void {
    const item = this.removed();
    if (!item || this.saving()) return;
    const what = item.tipo === 'FAMILIA' ? { familia: true as const } : { varianteIds: item.pesos.map((w) => w.id) };
    this.save(this.service.add({ tipografiaId: item.tipografiaId, licenciaId: item.licenciaId, ...what }),
      `${item.nombre} volvió a tu carrito.`, () => this.offerUndo(item));
  }

  /** RF-14 · Al agregar la familia, el backend quita los pesos sueltos (RF-13). */
  takeFamily(s: FamilySuggestion): void {
    this.save(this.service.add({ tipografiaId: s.tipografiaId, licenciaId: s.licenciaId, familia: true }), `Ahora llevas la familia completa de ${s.nombre}.`);
  }

  applyCoupon(): void {
    const code = this.couponControl.value.trim();
    if (this.saving()) return;
    if (!code) { this.couponError.set('Escribe el código del cupón.'); return; }
    this.saveCoupon(this.service.applyCoupon(code), 'Cupón aplicado.', () => this.couponControl.reset());
  }

  removeCoupon(): void { this.saveCoupon(this.service.removeCoupon(), 'Quitaste el cupón.'); }

  /** RF-16 · Crea la compra y sale hacia la pasarela; lo gratuito no pasa por ella. */
  pay(): void {
    const total = this.cart()?.resumen.total;
    if (total === undefined || !this.canPay()) return;
    this.saving.set(true);
    this.error.set('');
    this.clearNotice();
    this.purchases.start(total).subscribe({
      next: (p) => {
        if (!p.urlPago) { void this.router.navigate(['/carrito/resultado'], { queryParams: { compra: p.id } }); return; }
        if (this.purchases.goToCheckout(p.urlPago)) return;                       // sigue bloqueado hasta salir de la página
        this.saving.set(false);
        this.error.set('No se pudo abrir la página de pago. Inténtalo de nuevo.');
      },
      error: (e: HttpErrorResponse) => {
        this.error.set(apiErrorMessage(e, 'No se pudo iniciar el pago. Inténtalo de nuevo.'));
        this.saving.set(false);
        if (e.status === 409) this.reload();                                      // el total o los productos cambiaron
      },
    });
  }

  /** Al volver con "Atrás" desde la pasarela, el navegador restaura la página con los botones bloqueados. */
  onPageShow(event: PageTransitionEvent): void {
    if (event.persisted) { this.saving.set(false); this.reload(); }
  }

  toggle(id: number): void {
    const next = new Set(this.expanded());
    if (!next.delete(id)) next.add(id);
    this.expanded.set(next);
  }

  weightName(w: Variante): string { return `${w.peso}${w.estilo === 'ITALICA' ? ' Cursiva' : ''}`; }
  licenseName(l: LicenseOption): string { return l.tipo.charAt(0) + l.tipo.slice(1).toLowerCase(); }
  licenseAvailable(item: CartItem): boolean { return this.cart()?.licencias.some((l) => l.id === item.licenciaId) ?? false; }
  describe(item: CartItem): string { return item.tipo === 'FAMILIA' ? `la familia ${item.nombre}` : `${item.nombre} ${item.pesos.map((w) => this.weightName(w)).join('')}`.trim(); }
  fontFamily(item: CartItem, w: Variante | undefined): string {
    const family = w ? previewFamily(item.slug, w.grosor, w.estilo) : '';
    return this.loadedFonts().has(family) ? `"${family}", sans-serif` : 'sans-serif';
  }

  /** Con el puntero o el foco sobre el aviso, el tiempo se detiene. */
  holdNotice(): void { clearTimeout(this.noticeTimer); }
  releaseNotice(): void {
    this.holdNotice();
    if (this.notice()) this.noticeTimer = setTimeout(() => this.clearNotice(), NOTICE_MS);
  }

  private show(message: string, removed: CartItem | null = null): void {
    this.notice.set(message);
    this.removed.set(removed);
    this.releaseNotice();
  }

  private clearNotice(): void { this.holdNotice(); this.notice.set(''); this.removed.set(null); }

  /** Un producto con aviso ya no está a la venta: el servidor no dejaría recuperarlo. */
  private offerUndo(item: CartItem): void { this.show(`Quitaste ${item.nombre} del carrito.`, item.aviso ? null : item); }

  private save(request: Observable<Cart>, done: string | (() => void), undo?: () => void): void {
    this.saving.set(true);
    this.error.set('');
    this.clearNotice();
    request.subscribe({
      next: () => { if (typeof done === 'string') this.show(done); else done(); this.saving.set(false); },
      error: (e: HttpErrorResponse) => {
        undo?.();
        this.error.set(apiErrorMessage(e, 'No se pudo actualizar el carrito. Inténtalo de nuevo.'));
        this.saving.set(false);
      },
    });
  }

  private saveCoupon(request: Observable<Cart>, done: string, after?: () => void): void {
    this.saving.set(true);
    this.error.set('');
    this.couponError.set('');
    this.clearNotice();
    request.subscribe({
      next: () => { after?.(); this.show(done); this.saving.set(false); },
      error: (e: HttpErrorResponse) => { this.couponError.set(apiErrorMessage(e, 'No se pudo actualizar el cupón. Inténtalo de nuevo.')); this.saving.set(false); },
    });
  }

  private loadPreviews(items: CartItem[]): void {
    for (const item of items) for (const w of item.pesos) {
      const family = previewFamily(item.slug, w.grosor, w.estilo);
      if (!w.previewUrl || this.loadedFonts().has(family)) continue;
      this.fontLoader.load(family, w.previewUrl, w.grosor, w.estilo === 'ITALICA' ? 'italic' : 'normal')
        .then(() => this.loadedFonts.update((all) => new Set(all).add(family)), () => undefined);
    }
  }
}
