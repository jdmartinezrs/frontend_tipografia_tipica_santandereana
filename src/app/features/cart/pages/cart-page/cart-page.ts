import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { formatPrice } from '../../../../shared/utils/price';
import { apiErrorMessage } from '../../../auth/services/password-recovery.service';
import { LicenseOption, Variante } from '../../../fonts/models/font-item';
import { FontLoader, previewFamily } from '../../../fonts/services/font-loader.service';
import { Cart, CartItem, FamilySuggestion } from '../../models/cart';
import { CartService } from '../../services/cart.service';

/** RF-12 a RF-15 · Productos, licencias, sugerencia de familia y resumen calculado por el servidor. */
@Component({
  selector: 'app-cart-page',
  imports: [RouterLink],
  templateUrl: './cart-page.html',
})
export class CartPage {
  private readonly service = inject(CartService);
  private readonly fontLoader = inject(FontLoader);

  readonly cart = this.service.cart;
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly saving = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly expanded = signal<ReadonlySet<number>>(new Set());
  private readonly loadedFonts = signal<ReadonlySet<string>>(new Set());
  readonly hasUnavailable = computed(() => this.cart()?.items.some((i) => i.aviso) ?? false);
  readonly canPay = computed(() => !!this.cart()?.items.length && !this.hasUnavailable() && !this.saving());
  readonly price = formatPrice;

  constructor() {
    this.reload();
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

  remove(item: CartItem): void { this.save(this.service.remove(item.id), `Quitaste ${item.nombre} del carrito.`); }

  /** RF-14 · Al agregar la familia, el backend quita los pesos sueltos (RF-13). */
  takeFamily(s: FamilySuggestion): void {
    this.save(this.service.add({ tipografiaId: s.tipografiaId, licenciaId: s.licenciaId, familia: true }), `Ahora llevas la familia completa de ${s.nombre}.`);
  }

  /** RN-10 · El pago es otro requisito. */
  pay(): void { this.notice.set('El pago estará disponible próximamente.'); }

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

  private save(request: Observable<Cart>, done: string, undo?: () => void): void {
    this.saving.set(true);
    this.error.set('');
    this.notice.set('');
    request.subscribe({
      next: () => { this.notice.set(done); this.saving.set(false); },
      error: (e: HttpErrorResponse) => {
        undo?.();
        this.error.set(apiErrorMessage(e, 'No se pudo actualizar el carrito. Inténtalo de nuevo.'));
        this.saving.set(false);
      },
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
