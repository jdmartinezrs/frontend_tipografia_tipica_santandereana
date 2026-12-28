import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, tap, throwError } from 'rxjs';
import { FontLoader } from '../../../fonts/services/font-loader.service';
import { Cart, CartItem } from '../../models/cart';
import { CartService } from '../../services/cart.service';
import { PurchaseService } from '../../services/purchase.service';
import { CartPage } from './cart-page';

const w = (id: number, peso: string) => ({ id, peso, grosor: 400, estilo: 'NORMAL' as const, previewUrl: null });
const family: CartItem = {
  id: 7, tipo: 'FAMILIA', tipografiaId: 1, nombre: 'Londrina', slug: 'londrina', artista: 'Roda Bole',
  pesos: [w(10, 'Outline'), w(11, 'Shadow'), w(12, 'Sketch')], formatos: ['WOFF2', 'TTF'], licenciaId: 2,
  precioBase: 50, precioAnterior: 75, porcentajeAhorro: 33, precioLicencia: 15, subtotal: 65, descuento: 0, aviso: null,
};
const single: CartItem = { ...family, id: 8, tipo: 'PESO', pesos: [w(11, 'Shadow')], precioBase: 25, precioAnterior: null, porcentajeAhorro: 0, subtotal: 40 };
const base: Cart = {
  items: [family], sugerencias: [],
  licencias: [{ id: 1, tipo: 'PERSONAL', descripcion: '', precioExtra: 0 }, { id: 2, tipo: 'COMERCIAL', descripcion: '', precioExtra: 15 }],
  resumen: { fuentes: 1, productos: 50, licencias: 15, ahorro: 25, descuento: 0, total: 65 },
  cupon: null,
};
const empty: Cart = { ...base, items: [], resumen: { fuentes: 0, productos: 0, licencias: 0, ahorro: 0, descuento: 0, total: 0 } };

const withCoupon: Cart = { ...base, cupon: { id: 7, codigo: 'PROMO', descripcion: '20 % de descuento en todo el carrito', aviso: null }, resumen: { ...base.resumen, descuento: 13, total: 52 } };

describe('CartPage (RF-12 a RF-15)', () => {
  function render(initial: Cart) {
    const cart = signal<Cart | null>(null);
    const answer = (c: Cart) => of(c).pipe(tap((v) => cart.set(v)));
    const service = {
      cart, load: vi.fn(() => answer(initial)), add: vi.fn(() => answer(base)),
      changeLicense: vi.fn(() => answer(initial)), remove: vi.fn(() => answer(empty)),
      applyCoupon: vi.fn(() => answer(withCoupon)), removeCoupon: vi.fn(() => answer(base)),
    };
    const purchases = { start: vi.fn(() => of({ id: 5, urlPago: 'https://checkout.wompi.co/p/?x' as string | null })), goToCheckout: vi.fn(() => true) };
    TestBed.configureTestingModule({
      imports: [CartPage],
      providers: [provideRouter([]), { provide: CartService, useValue: service }, { provide: PurchaseService, useValue: purchases }, { provide: FontLoader, useValue: { load: vi.fn().mockResolvedValue(undefined) } }],
    });
    const fixture = TestBed.createComponent(CartPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const button = (text: string) => [...el.querySelectorAll('button')].find((b) => b.textContent!.includes(text))!;
    const click = (b: HTMLElement) => { b.click(); fixture.detectChanges(); };
    return { fixture, el, service, purchases, button, click, text: () => el.textContent!.replace(/\s+/g, ' ') };
  }

  it('RF-12 y RF-15 · muestra la selección y el total que envía el servidor', () => {
    const { el, text } = render({ ...base, resumen: { ...base.resumen, total: 999 } });
    for (const t of ['Londrina', 'Familia completa', '3 pesos · Roda Bole', 'WOFF2, TTF', '$50', '$75', '$15', 'Ahorras $25']) expect(text()).toContain(t);
    expect(el.querySelector('[data-total]')!.textContent).toBe('$999');
    expect(el.querySelector('select')!.selectedOptions[0].textContent).toContain('Comercial +$15');
  });

  describe('RF-19 · cupón', () => {
    const submit = (r: ReturnType<typeof render>, code: string) => {
      const input = r.el.querySelector<HTMLInputElement>('#coupon')!;
      input.value = code;
      input.dispatchEvent(new Event('input'));
      r.click(r.button('Aplicar'));
    };

    it('CA-1 · aplica el código y muestra el descuento y el total del servidor', () => {
      const r = render(base);
      submit(r, ' promo ');
      expect(r.service.applyCoupon).toHaveBeenCalledWith('promo');
      for (const t of ['PROMO', '20 % de descuento en todo el carrito', '-$13', 'Cupón aplicado.']) expect(r.text()).toContain(t);
      expect(r.el.querySelector('[data-total]')!.textContent).toBe('$52');
      expect(r.el.querySelector('#coupon')).toBeNull();
      r.click(r.el.querySelector<HTMLElement>('[aria-label="Quitar el cupón PROMO"]')!);
      expect(r.service.removeCoupon).toHaveBeenCalled();
      expect(r.el.querySelector('[data-total]')!.textContent).toBe('$65');
    });

    it('un código no válido explica el motivo y conserva lo escrito', () => {
      const r = render(base);
      submit(r, '  ');
      expect(r.service.applyCoupon).not.toHaveBeenCalled();
      expect(r.text()).toContain('Escribe el código del cupón.');
      r.service.applyCoupon.mockReturnValue(throwError(() => ({ status: 409, error: { mensaje: 'Este cupón ya venció.' } })) as never);
      submit(r, 'VIEJO');
      expect(r.el.querySelector('#coupon-error')!.textContent).toBe('Este cupón ya venció.');
      expect(r.el.querySelector<HTMLInputElement>('#coupon')!.value).toBe('VIEJO');
      expect(r.button('Ir a pagar').disabled).toBe(false);
    });

    it('RN-5 · si el cupón dejó de servir, lo avisa y no muestra descuento', () => {
      const r = render({ ...base, cupon: { ...withCoupon.cupon!, aviso: 'Este cupón ya venció.' } });
      expect(r.text()).toContain('Este cupón ya venció.');
      expect(r.el.querySelector('[data-discount]')).toBeNull();
    });
  });

  it('despliega y oculta los pesos de la familia', () => {
    const { button, click, text } = render(base);
    expect(text()).not.toContain('Londrina Outline');
    click(button('Ver pesos'));
    expect(text()).toContain('Londrina Outline');
    click(button('Ocultar pesos'));
    expect(text()).not.toContain('Londrina Outline');
  });

  it('RF-12 · cambia la licencia de un ítem y, si falla, vuelve a la anterior', () => {
    const { el, fixture, service, text } = render(base);
    const select = el.querySelector('select')!;
    const choose = () => { select.value = '1'; select.dispatchEvent(new Event('change')); fixture.detectChanges(); };
    choose();
    expect(service.changeLicense).toHaveBeenCalledWith(7, 1);
    service.changeLicense.mockReturnValue(throwError(() => ({ status: 400, error: { mensaje: 'La licencia elegida no está disponible' } })) as never);
    choose();
    expect(select.value).toBe('2');
    expect(text()).toContain('La licencia elegida no está disponible');
  });

  it('quita un producto y muestra el carrito vacío', () => {
    const { el, service, click, text } = render(base);
    click(el.querySelector<HTMLElement>('[aria-label="Quitar la familia Londrina del carrito"]')!);
    expect(service.remove).toHaveBeenCalledWith(7);
    expect(text()).toContain('Tu carrito está vacío.');
  });

  describe('RN-14 · deshacer al quitar', () => {
    afterEach(() => vi.useRealTimers());
    const removeFirst = (r: ReturnType<typeof render>) => r.click(r.el.querySelector<HTMLElement>('[aria-label^="Quitar "]')!);

    it('devuelve la familia con su licencia', () => {
      const r = render(base);
      removeFirst(r);
      expect(r.text()).toContain('Quitaste Londrina del carrito.');
      r.click(r.button('Deshacer'));
      expect(r.service.add).toHaveBeenCalledWith({ tipografiaId: 1, licenciaId: 2, familia: true });
      expect(r.text()).toContain('Londrina volvió a tu carrito.');
      expect(r.button('Deshacer')).toBeUndefined();
    });

    it('devuelve un peso suelto y, si falla, permite reintentar', () => {
      const r = render({ ...base, items: [single] });
      removeFirst(r);
      r.service.add.mockReturnValueOnce(throwError(() => ({ status: 500, error: {} })) as never);
      r.click(r.button('Deshacer'));
      expect(r.service.add).toHaveBeenCalledWith({ tipografiaId: 1, licenciaId: 2, varianteIds: [11] });
      expect(r.el.querySelector('[role=alert]')).not.toBeNull();
      expect(r.button('Deshacer')).toBeDefined();
    });

    it('se oculta a los 8 segundos, salvo con el puntero encima', () => {
      vi.useFakeTimers();
      const r = render(base);
      removeFirst(r);
      const box = r.button('Deshacer').parentElement!;
      const wait = (ms: number) => { vi.advanceTimersByTime(ms); r.fixture.detectChanges(); };
      box.dispatchEvent(new Event('mouseenter'));
      wait(20000);
      expect(r.button('Deshacer')).toBeDefined();
      box.dispatchEvent(new Event('mouseleave'));
      wait(7999);
      expect(r.button('Deshacer')).toBeDefined();
      wait(1);
      expect(r.button('Deshacer')).toBeUndefined();
      expect(r.text()).not.toContain('Quitaste');
    });

    it('no lo ofrece para un producto que ya no está a la venta', () => {
      const r = render({ ...base, items: [{ ...single, pesos: [], aviso: 'Este producto ya no está disponible.' }] });
      removeFirst(r);
      expect(r.text()).toContain('Quitaste Londrina del carrito.');
      expect(r.button('Deshacer')).toBeUndefined();
    });
  });

  it('RF-14 · sugiere la familia y la agrega con la licencia indicada', () => {
    const { service, button, click, text } = render({
      ...base, items: [single], sugerencias: [{ tipografiaId: 1, nombre: 'Londrina', pesosElegidos: 2, pesosFamilia: 3, licenciaId: 2, totalPesos: 78, totalFamilia: 65, ahorro: 13 }],
    });
    expect(text()).toContain('Llévate la familia completa de Londrina y ahorra $13');
    click(button('Cambiar a familia'));
    expect(service.add).toHaveBeenCalledWith({ tipografiaId: 1, licenciaId: 2, familia: true });
    expect(text()).not.toContain('Cambiar a familia');
    expect(text()).toContain('Ahora llevas la familia completa de Londrina.');
  });

  it('RN-9 · un producto no disponible avisa e impide pagar', () => {
    const { button, text } = render({ ...base, items: [{ ...single, pesos: [], formatos: [], aviso: 'Este producto ya no está disponible.' }] });
    expect(text()).toContain('Este producto ya no está disponible.');
    expect(button('Ir a pagar').disabled).toBe(true);
  });

  it('RF-16 CA-1 · pagar crea la compra y lleva a la pasarela una sola vez', () => {
    const { fixture, service, button, click, purchases, text } = render(base);
    expect(text()).toContain('No guardamos los datos de tu tarjeta.');
    click(button('Ir a pagar'));
    expect(purchases.start).toHaveBeenCalledExactlyOnceWith(65);
    expect(purchases.goToCheckout).toHaveBeenCalledWith('https://checkout.wompi.co/p/?x');
    expect(button('Ir a pagar').disabled).toBe(true);
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
    fixture.detectChanges();
    expect(button('Ir a pagar').disabled).toBe(false);
    expect(service.load).toHaveBeenCalledTimes(2);
  });

  it('RF-16 RN-2 · si el total cambió, avisa y actualiza el carrito', () => {
    const { service, button, click, purchases, text } = render(base);
    purchases.start.mockReturnValue(throwError(() => ({ status: 409, error: { mensaje: 'El total cambió.' } })) as never);
    click(button('Ir a pagar'));
    expect(text()).toContain('El total cambió.');
    expect(service.load).toHaveBeenCalledTimes(2);
    expect(purchases.goToCheckout).not.toHaveBeenCalled();
  });

  it('RF-16 RN-12 · lo gratuito va directo al resultado', () => {
    const { button, click, purchases } = render({ ...base, resumen: { ...base.resumen, total: 0 } });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    purchases.start.mockReturnValue(of({ id: 5, urlPago: null }));
    click(button('Obtener gratis'));
    expect(navigate).toHaveBeenCalledWith(['/carrito/resultado'], { queryParams: { compra: 5 } });
    expect(purchases.goToCheckout).not.toHaveBeenCalled();
  });
});
