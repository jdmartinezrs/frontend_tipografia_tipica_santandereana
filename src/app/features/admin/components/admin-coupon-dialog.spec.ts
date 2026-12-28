import { HttpErrorResponse } from '@angular/common/http';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AdminCoupon, AdminCouponsService } from '../admin-coupons.service';
import { AdminFontsService } from '../admin-fonts.service';
import { AdminCouponDialog, parseDiscount, today } from './admin-coupon-dialog';

const guardado: AdminCoupon = {
  id: 7, codigo: 'PROMO', tipo: 'FIJO', valor: 5000, inicio: '2027-01-05', fin: null, limiteTotal: 10, limitePorCliente: null,
  activo: true, situacion: 'ACTIVO', usos: 0, tipografias: [{ id: 9, nombre: 'Londrina' }],
};

describe('AdminCouponDialog (RF-19)', () => {
  function create(coupon: AdminCoupon | null) {
    const service = { save: vi.fn(() => of({ codigo: 'PROMO20' })) };
    const ref = { close: vi.fn(), disableClose: false };
    TestBed.configureTestingModule({
      imports: [AdminCouponDialog],
      providers: [{ provide: AdminCouponsService, useValue: service }, { provide: DialogRef, useValue: ref }, { provide: DIALOG_DATA, useValue: { coupon } },
        { provide: AdminFontsService, useValue: { list: vi.fn(() => of({ content: [{ id: 9, nombre: 'Londrina' }, { id: 10, nombre: 'Atma' }] })) } }],
    });
    const fixture = TestBed.createComponent(AdminCouponDialog);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return { el, service, ref, dialog: fixture.componentInstance, text: () => { fixture.detectChanges(); return el.textContent!.replace(/\s+/g, ' '); } };
  }

  it('interpreta pesos con separador de miles y porcentajes con decimales', () => {
    for (const t of ['5000', '5.000', '5,000', ' 5000 ']) expect(parseDiscount(t, 'FIJO')).toBe(5000);
    for (const t of ['0', '5.00', '-5', 'abc', '50,5']) expect(parseDiscount(t, 'FIJO')).toBeNull();
    for (const t of ['12,5', '12.5']) expect(parseDiscount(t, 'PORCENTAJE')).toBe(12.5);
    for (const t of ['0', '101', '1.000', '']) expect(parseDiscount(t, 'PORCENTAJE')).toBeNull();
  });

  it('crea un cupón para todo el carrito, con un uso por cliente', () => {
    const { dialog, service, ref } = create(null);
    dialog.form.patchValue({ codigo: ' promo20 ', valor: '20' });
    dialog.save();
    expect(service.save).toHaveBeenCalledWith(null, {
      codigo: 'PROMO20', tipo: 'PORCENTAJE', valor: 20, inicio: today(), fin: null, limiteTotal: null, limitePorCliente: 1, tipografiaIds: [],
    });
    expect(ref.close).toHaveBeenCalledWith('Creaste el cupón PROMO20.');
  });

  it('no guarda datos incoherentes ni "fuentes específicas" sin fuentes', () => {
    const { dialog, service, text } = create(null);
    dialog.form.patchValue({ codigo: 'A B', valor: '120', inicio: '2027-02-01', fin: '2027-01-01', limiteTotal: '0', alcance: 'FUENTES' });
    dialog.save();
    for (const t of ['Formato no válido', 'entre 0,01 y 100', 'No puede ser anterior', 'Elige al menos una fuente']) expect(text()).toContain(t);
    expect(service.save).not.toHaveBeenCalled();
  });

  it('edita conservando sus fuentes y muestra el error del servidor', () => {
    const { el, dialog, service, ref, text } = create(guardado);
    expect(el.querySelector('#coupon-code')).toBeNull();
    expect(dialog.form.controls.valor.value).toBe('5.000');
    dialog.toggle({ id: 10, nombre: 'Atma' });
    service.save.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 400, error: { mensaje: 'Una de las fuentes elegidas ya no existe' } })));
    dialog.save();
    expect(service.save).toHaveBeenCalledWith(7, expect.objectContaining({ codigo: 'PROMO', valor: 5000, limiteTotal: 10, limitePorCliente: null, tipografiaIds: [9, 10] }));
    expect(text()).toContain('Una de las fuentes elegidas ya no existe');
    expect(ref.close).not.toHaveBeenCalled();
    expect(ref.disableClose).toBe(false);
  });
});
