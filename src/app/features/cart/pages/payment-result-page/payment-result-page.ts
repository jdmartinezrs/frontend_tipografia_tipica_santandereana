import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { formatPrice } from '../../../../shared/utils/price';
import { apiErrorMessage } from '../../../auth/services/password-recovery.service';
import { Purchase } from '../../models/purchase';
import { CartService } from '../../services/cart.service';
import { PurchaseService } from '../../services/purchase.service';

/** Mientras el pago sigue en proceso se consulta cada 5 segundos, durante un minuto. */
const RETRY_MS = 5000;
const MAX_RETRIES = 12;

const MESSAGES: Record<Purchase['estado'], { title: string; text: string }> = {
  PAGADA: { title: '¡Compra confirmada!', text: 'Tus fuentes y sus licencias ya están en «Mis fuentes».' },
  PENDIENTE: { title: 'Tu pago está en proceso', text: 'Algunos medios, como PSE, tardan unos minutos en confirmar. Puedes cerrar esta página: tu compra se actualizará sola.' },
  FALLIDA: { title: 'El pago no se aprobó', text: 'Tu carrito sigue igual. Puedes intentarlo de nuevo o usar otro medio de pago.' },
  CANCELADA: { title: 'Este pago se canceló', text: 'La compra no está activa.' },
};

/** RF-16 · Resultado del pago. El estado lo decide el servidor, no los datos de la dirección. */
@Component({
  selector: 'app-payment-result-page',
  imports: [RouterLink],
  templateUrl: './payment-result-page.html',
})
export class PaymentResultPage {
  private readonly service = inject(PurchaseService);
  private readonly cart = inject(CartService);
  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;
  private timer?: ReturnType<typeof setTimeout>;
  private retries = 0;

  readonly purchase = signal<Purchase | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly message = computed(() => { const p = this.purchase(); return p && MESSAGES[p.estado]; });
  readonly price = formatPrice;

  constructor() {
    this.check();
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** Wompi vuelve con `id` (transacción); una compra gratuita llega con `compra`. */
  check(): void {
    clearTimeout(this.timer);
    const transaction = this.params.get('id'), own = this.params.get('compra');
    if (!transaction && !own) { this.error.set('No encontramos este pago.'); return; }
    this.loading.set(true);
    this.error.set('');
    (transaction ? this.service.confirm(transaction) : this.service.get(own!)).subscribe({
      next: (p) => {
        this.loading.set(false);
        this.purchase.set(p);
        if (p.estado === 'PAGADA') this.cart.load().subscribe({ error: () => undefined });
        if (p.estado === 'PENDIENTE' && this.retries++ < MAX_RETRIES) this.timer = setTimeout(() => this.check(), RETRY_MS);
      },
      error: (e: HttpErrorResponse) => { this.loading.set(false); this.error.set(apiErrorMessage(e, 'No pudimos consultar el pago.')); },
    });
  }

  licenseName(tipo: string): string { return tipo.charAt(0) + tipo.slice(1).toLowerCase(); }
}
