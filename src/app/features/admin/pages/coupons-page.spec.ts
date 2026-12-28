import { HttpErrorResponse } from '@angular/common/http';
import { Dialog } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AdminCoupon, AdminCouponsService } from '../admin-coupons.service';
import { AdminCouponsPage } from './coupons-page';

const activo: AdminCoupon = {
  id: 1, codigo: 'PROMO20', tipo: 'PORCENTAJE', valor: 12.5, inicio: '2027-01-05', fin: '2027-02-01', limiteTotal: 100, limitePorCliente: 1,
  activo: true, situacion: 'ACTIVO', usos: 3, tipografias: [],
};
const inactivo: AdminCoupon = { ...activo, id: 2, codigo: 'FIJO', tipo: 'FIJO', valor: 5000, fin: null, limiteTotal: null, activo: false, situacion: 'INACTIVO', tipografias: [{ id: 9, nombre: 'Londrina' }] };

describe('AdminCouponsPage (RF-19)', () => {
  function create() {
    const service = { list: vi.fn(() => of({ items: [activo, inactivo], page: 0, size: 10, totalElements: 2, totalPages: 1 })), setActive: vi.fn(() => of({})) };
    const dialog = { open: vi.fn(() => ({ closed: of(undefined as string | undefined) })) };
    TestBed.configureTestingModule({ imports: [AdminCouponsPage], providers: [{ provide: AdminCouponsService, useValue: service }, { provide: Dialog, useValue: dialog }] });
    const fixture = TestBed.createComponent(AdminCouponsPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return { el, service, dialog, page: fixture.componentInstance, text: () => { fixture.detectChanges(); return el.textContent!.replace(/\s+/g, ' '); } };
  }

  it('muestra descuento, alcance, vigencia, usos y situación', () => {
    const { text } = create();
    for (const t of ['PROMO20', '12,5 %', 'Todo el carrito', '05/01/2027', 'hasta 01/02/2027', '3 de 100', '$5.000', 'Londrina', 'sin fecha final', 'Inactivo']) expect(text()).toContain(t);
  });

  it('activa, desactiva y avisa si falla', () => {
    const { page, service, text } = create();
    page.toggleActive(activo);
    expect(service.setActive).toHaveBeenCalledWith(1, false);
    expect(text()).toContain('PROMO20 quedó inactivo');
    page.toggleActive(inactivo);
    expect(service.setActive).toHaveBeenLastCalledWith(2, true);
    service.setActive.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404, error: { mensaje: 'Cupón no encontrado' } })));
    page.toggleActive(activo);
    expect(text()).toContain('Cupón no encontrado');
  });

  it('abre el modal con el cupón y recarga solo si se guardó', () => {
    const { page, service, dialog, text } = create();
    page.openDialog(null);
    expect(service.list).toHaveBeenCalledTimes(1);
    dialog.open.mockReturnValue({ closed: of('Listo.') });
    page.openDialog(activo);
    expect(dialog.open).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ data: { coupon: activo } }));
    expect(service.list).toHaveBeenCalledTimes(2);
    expect(text()).toContain('Listo.');
  });
});
