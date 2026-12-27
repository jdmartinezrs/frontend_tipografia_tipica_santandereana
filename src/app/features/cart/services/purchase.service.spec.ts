import { DOCUMENT } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { PurchaseService } from './purchase.service';

describe('PurchaseService (RF-16)', () => {
  it('envía solo el total mostrado y el id de la transacción', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(PurchaseService);
    const http = TestBed.inject(HttpTestingController);
    service.start(65).subscribe();
    expect(http.expectOne(`${environment.apiUrl}/compras`).request.body).toEqual({ total: 65 });
    service.confirm('1-2').subscribe();
    expect(http.expectOne(`${environment.apiUrl}/compras/confirmar`).request.body).toEqual({ transaccionId: '1-2' });
  });

  it('CA-1 · solo redirige a la pasarela', () => {
    const assign = vi.fn();
    TestBed.configureTestingModule({ providers: [{ provide: DOCUMENT, useValue: { location: { assign } } }, { provide: PurchaseService, useFactory: () => new PurchaseService() }, provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(PurchaseService);
    for (const url of ['https://otro.example/p/', 'https://checkout.wompi.co.otro.example/', 'javascript:alert(1)']) expect(service.goToCheckout(url)).toBe(false);
    expect(assign).not.toHaveBeenCalled();
    expect(service.goToCheckout('https://checkout.wompi.co/p/?reference=x')).toBe(true);
    expect(assign).toHaveBeenCalledWith('https://checkout.wompi.co/p/?reference=x');
  });
});
