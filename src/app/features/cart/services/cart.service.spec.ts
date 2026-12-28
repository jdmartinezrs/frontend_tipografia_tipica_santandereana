import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Cart } from '../models/cart';
import { CartService } from './cart.service';

const cart = (fuentes: number): Cart => ({ items: [], sugerencias: [], licencias: [], cupon: null, resumen: { fuentes, productos: 0, licencias: 0, ahorro: 0, descuento: 0, total: 0 } });

describe('CartService (RF-12 a RF-15)', () => {
  const url = 'http://localhost:8080/api/carrito';
  let service: CartService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(CartService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('usa las rutas del carrito y guarda la respuesta', () => {
    service.add({ tipografiaId: 1, licenciaId: 2, familia: true }).subscribe();
    const add = http.expectOne(`${url}/items`);
    expect(add.request.method).toBe('POST');
    expect(add.request.body).toEqual({ tipografiaId: 1, licenciaId: 2, familia: true });
    add.flush(cart(1));
    expect(service.fontCount()).toBe(1);
    service.changeLicense(9, 3).subscribe();
    const patch = http.expectOne(`${url}/items/9`);
    expect([patch.request.method, patch.request.body]).toEqual(['PATCH', { licenciaId: 3 }]);
    patch.flush(cart(1));
    service.remove(9).subscribe();
    http.expectOne({ method: 'DELETE', url: `${url}/items/9` }).flush(cart(0));
    expect(service.fontCount()).toBe(0);
    service.applyCoupon('PROMO').subscribe();                                       // RF-19 RN-8 · solo el código
    const coupon = http.expectOne(`${url}/cupon`);
    expect([coupon.request.method, coupon.request.body]).toEqual(['POST', { codigo: 'PROMO' }]);
    coupon.flush(cart(2));
    service.removeCoupon().subscribe();
    http.expectOne({ method: 'DELETE', url: `${url}/cupon` }).flush(cart(3));
    expect(service.fontCount()).toBe(3);
  });

  it('una respuesta atrasada no pisa a la más reciente ni revive un carrito olvidado', () => {
    service.load().subscribe();
    service.add({ tipografiaId: 1, licenciaId: 2, varianteIds: [10] }).subscribe();
    http.expectOne(`${url}/items`).flush(cart(2));
    http.expectOne(url).flush(cart(1));
    expect(service.fontCount()).toBe(2);
    service.load().subscribe();
    service.clear();
    http.expectOne(url).flush(cart(5));
    expect(service.cart()).toBeNull();
  });
});
