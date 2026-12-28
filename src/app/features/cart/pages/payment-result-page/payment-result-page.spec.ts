import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Purchase } from '../../models/purchase';
import { CartService } from '../../services/cart.service';
import { PurchaseService } from '../../services/purchase.service';
import { PaymentResultPage } from './payment-result-page';

const paid: Purchase = {
  id: 5, referencia: 'TTS-1', estado: 'PAGADA', total: 65, metodoPago: 'NEQUI', fecha: '2026-12-26T10:00:00Z', urlPago: null, cupon: null, descuento: 0,
  items: [{ nombre: 'Londrina', peso: null, licencia: 'COMERCIAL', subtotal: 65 }],
};

describe('PaymentResultPage (RF-16)', () => {
  function render(params: Record<string, string>, ...answers: Purchase[]) {
    const service = { confirm: vi.fn(), get: vi.fn(() => of(answers[0])) };
    answers.forEach((a) => service.confirm.mockReturnValueOnce(of(a)));
    const cart = { load: vi.fn(() => of(null)) };
    TestBed.configureTestingModule({
      imports: [PaymentResultPage],
      providers: [provideRouter([]), { provide: PurchaseService, useValue: service }, { provide: CartService, useValue: cart },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(params) } } }],
    });
    const fixture = TestBed.createComponent(PaymentResultPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, service, cart, el, text: () => { fixture.detectChanges(); return el.textContent!.replace(/\s+/g, ' '); } };
  }
  afterEach(() => vi.useRealTimers());

  it('confirma con el servidor y actualiza el carrito, sin creer el estado de la dirección', () => {
    const { service, cart, text } = render({ id: '1-2', status: 'DECLINED' }, paid);
    expect(service.confirm).toHaveBeenCalledWith('1-2');
    for (const t of ['¡Compra confirmada!', 'Londrina', 'Familia completa', 'Licencia Comercial', '$65', 'TTS-1']) expect(text()).toContain(t);
    expect(cart.load).toHaveBeenCalled();
  });

  it('RN-12 · muestra una compra gratuita', () => {
    const { service, text } = render({ compra: '5' }, { ...paid, total: 0 });
    expect(service.get).toHaveBeenCalledWith('5');
    expect(text()).toContain('$0');
  });

  it('RN-10 · un rechazo ofrece volver al carrito', () => {
    const { el, cart, text } = render({ id: '1-2' }, { ...paid, estado: 'FALLIDA' });
    expect(text()).toContain('El pago no se aprobó');
    expect(el.querySelector('a[href="/carrito"]')).not.toBeNull();
    expect(cart.load).not.toHaveBeenCalled();
  });

  it('un pago en proceso se consulta de nuevo hasta confirmarse', () => {
    vi.useFakeTimers();
    const { service, text } = render({ id: '1-2' }, { ...paid, estado: 'PENDIENTE' }, paid);
    expect(text()).toContain('Tu pago está en proceso');
    vi.advanceTimersByTime(5000);
    expect(text()).toContain('¡Compra confirmada!');
    vi.advanceTimersByTime(60000);
    expect(service.confirm).toHaveBeenCalledTimes(2);
  });

  it('avisa si no hay pago o falla la consulta', () => {
    expect(render({}).text()).toContain('No encontramos este pago.');
    TestBed.resetTestingModule();
    const { fixture, service, text } = render({ id: '1-2' }, paid);
    service.confirm.mockReturnValue(throwError(() => ({ status: 503, error: { mensaje: 'No pudimos consultar el pago.' } })));
    fixture.componentInstance.check();
    expect(text()).toContain('No pudimos consultar el pago.');
    expect(text()).toContain('Consultar de nuevo');
  });
});
