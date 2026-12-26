import { Dialog } from '@angular/cdk/dialog';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { CartService } from '../../../cart/services/cart.service';
import { CatalogService } from '../../catalog.service';
import { FontDetail, WeightOption } from '../../models/font-item';
import { FontLoader } from '../../services/font-loader.service';
import { FontDetailPage } from './font-detail-page';

const weight = (id: number, peso: string, precio: number): WeightOption =>
  ({ id, peso, grosor: 400, estilo: 'NORMAL', precio, previewUrl: `https://storage.example/${id}.woff2`, formatos: ['WOFF2', 'TTF'] });

const family: FontDetail = {
  id: 1, nombre: 'Londrina', slug: 'londrina', descripcion: 'Descripción editorial.', artista: 'Roda Bole', categoria: 'Display',
  artistaInfo: { id: 5, nombre: 'Roda Bole', pais: 'Colombia', biografia: 'Diseña letras.', fotoUrl: null },
  precioFamilia: 50, variantes: [weight(10, 'Outline', 30), weight(11, 'Shadow', 25), weight(12, 'Sketch', 20)],
  familia: { precio: 50, sumaPesos: 75, ahorro: 25, porcentajeAhorro: 33 },
  licencias: [{ id: 1, tipo: 'PERSONAL', descripcion: 'Uso personal', precioExtra: 0 }, { id: 2, tipo: 'COMERCIAL', descripcion: 'Uso comercial', precioExtra: 15 }],
};
const single: FontDetail = { ...family, nombre: 'Jaro', variantes: [weight(20, 'Regular', 18)], familia: null };

describe('FontDetailPage', () => {
  let getBySlug: ReturnType<typeof vi.fn>;
  let load: ReturnType<typeof vi.fn>;
  let add: ReturnType<typeof vi.fn>;
  let open: ReturnType<typeof vi.fn>;
  const cart = signal<unknown>(null);

  async function render(response: Observable<FontDetail>) {
    getBySlug = vi.fn().mockReturnValue(response);
    const params = convertToParamMap({ slug: 'londrina' });
    TestBed.configureTestingModule({
      imports: [FontDetailPage],
      providers: [
        provideRouter([]),
        { provide: CatalogService, useValue: { getBySlug } },
        { provide: CartService, useValue: { cart, add } },
        { provide: Dialog, useValue: { open } },
        { provide: FontLoader, useValue: { load } },
        { provide: ActivatedRoute, useValue: { paramMap: new BehaviorSubject(params), snapshot: { paramMap: params } } },
      ],
    });
    const fixture = TestBed.createComponent(FontDetailPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, page: fixture.componentInstance, text: () => el.textContent!.replace(/\s+/g, ' ') };
  }

  beforeEach(() => { load = vi.fn().mockResolvedValue(undefined); add = vi.fn().mockReturnValue(of({ items: [] })); cart.set(null); open = vi.fn(() => ({ closed: of(undefined) })); });

  it('CA-1 · muestra descripción, artista, categoría y formatos', async () => {
    const { text } = await render(of(family));
    expect(getBySlug).toHaveBeenCalledWith('londrina');
    for (const expected of ['Londrina', 'Descripción editorial.', 'Roda Bole', 'Colombia', 'Diseña letras.', 'Display', 'WOFF2, TTF']) {
      expect(text()).toContain(expected);
    }
  });

  it('RF-10 RN-3 · el nombre del artista enlaza a su perfil', async () => {
    const { el } = await render(of(family));
    const links = [...el.querySelectorAll('a[href="/artistas/5"]')];
    expect(links.map((a) => a.textContent)).toEqual(['Roda Bole', 'Roda Bole']);
  });

  it('CA-2 · lista los pesos con su precio, la oferta de familia y las licencias', async () => {
    const { el, text } = await render(of(family));
    expect(el.querySelectorAll('input[type=checkbox]').length).toBe(3);
    for (const expected of ['Londrina Outline', '$30', '$25', '$20', 'Familia completa - 3 pesos', '$50', '$75', 'Ahorras $25', '(33%)']) {
      expect(text()).toContain(expected);
    }
    expect(el.querySelectorAll('input[type=radio]').length).toBe(2);
    expect(text()).toContain('1 seleccionado $30');
  });

  it('RN-3 · con un solo peso no muestra casillas ni familia', async () => {
    const { el, text } = await render(of(single));
    expect(el.querySelector('input[type=checkbox]')).toBeNull();
    expect(text()).toContain('Peso único: Regular WOFF2, TTF');
    expect(text()).not.toContain('Familia completa');
    expect(text()).toMatch(/Precio ?\$18/);
  });

  it('RN-4 · suma los pesos elegidos y desactiva la compra si no hay ninguno', async () => {
    const { fixture, el, page, text } = await render(of(family));
    page.toggle(11);
    fixture.detectChanges();
    expect(text()).toContain('2 seleccionados $55');
    expect(text()).toContain('Te conviene la familia completa. Te cuesta $5 menos que estos pesos.');
    page.toggle(10);
    page.toggle(11);
    fixture.detectChanges();
    expect(text()).toContain('0 seleccionados $0');
    const button = el.querySelector<HTMLButtonElement>('[aria-label="Comprar ahora los pesos seleccionados"]')!;
    expect(button.disabled).toBe(true);
  });

  it('RN-6 · sin ahorro no muestra precio tachado', async () => {
    const { el, text } = await render(of({ ...family, familia: { precio: 80, sumaPesos: 75, ahorro: 0, porcentajeAhorro: 0 } }));
    expect(el.querySelector('s')).toBeNull();
    expect(text()).not.toContain('Ahorras');
  });

  it('RN-7 · la licencia se suma por cada peso y una vez por familia', async () => {
    const { page } = await render(of(family));
    page.toggle(11);
    page.chooseLicense(2);
    expect(page.selectedTotal()).toBe(30 + 25 + 15 * 2);
    expect(page.familyTotal()).toBe(65);
  });

  it('RN-8 · aplica el texto a todas las muestras y avisa si una no carga', async () => {
    load.mockImplementation((_f: string, url: string) => (url.includes('/11.') ? Promise.reject(new Error('x')) : Promise.resolve()));
    const { fixture, el, page, text } = await render(of(family));
    page.text.set('Mano');
    fixture.detectChanges();
    const samples = [...el.querySelectorAll<HTMLElement>('[data-muestra]')];
    expect(samples.map((s) => s.textContent)).toEqual(['Mano', 'Mano', 'Mano']);
    expect(samples[0].style.fontFamily).toContain('tt-londrina-400-normal');
    expect(samples[1].style.fontFamily).toBe('sans-serif');
    expect(text()).toContain('Vista previa no disponible.');
  });

  it('RF-12 · añade los pesos elegidos con su licencia, sin enviar precios', async () => {
    const { fixture, el, page, text } = await render(of(family));
    page.toggle(11);
    page.chooseLicense(2);
    fixture.detectChanges();
    el.querySelector<HTMLButtonElement>('[aria-label="Añadir al carrito los pesos seleccionados"]')!.click();
    fixture.detectChanges();
    expect(add).toHaveBeenCalledWith({ tipografiaId: 1, licenciaId: 2, varianteIds: [10, 11] });
    expect(text()).toContain('Añadido al carrito.');
    expect(el.querySelector('a[href="/carrito"]')).not.toBeNull();
  });

  it('RN-12 · elegir todos los pesos cobra y añade la familia completa', async () => {
    const { fixture, el, page, text } = await render(of(family));
    page.chooseLicense(2);
    page.toggle(11);
    page.toggle(12);
    fixture.detectChanges();
    expect(text()).toContain('3 seleccionados $65');
    expect(text()).toContain('Elegiste todos los pesos. Pagas $65, el precio de la familia completa, en vez de $120.');
    el.querySelector<HTMLButtonElement>('[aria-label="Añadir al carrito los pesos seleccionados"]')!.click();
    expect(add).toHaveBeenCalledWith({ tipografiaId: 1, licenciaId: 2, familia: true });
  });

  it('RN-12 · no convierte si la familia cuesta más que los pesos', async () => {
    const { page } = await render(of({ ...family, familia: { precio: 80, sumaPesos: 75, ahorro: 0, porcentajeAhorro: 0 } }));
    page.toggle(11);
    page.toggle(12);
    expect(page.selectedTotal()).toBe(75);
  });

  it('RN-12 · avisa si el peso añadido completa la familia del carrito', async () => {
    add.mockReturnValue(of({ items: [{ tipografiaId: 1, tipo: 'FAMILIA' }] }));
    const { fixture, el, text } = await render(of(family));
    el.querySelector<HTMLButtonElement>('[aria-label="Añadir al carrito los pesos seleccionados"]')!.click();
    fixture.detectChanges();
    expect(text()).toContain('completaste la familia');
  });

  it('RF-14 · sugiere la familia junto a los pesos, también si cuesta lo mismo', async () => {
    const { fixture, el, page, text } = await render(of({ ...family, familia: { ...family.familia!, precio: 55 } }));
    expect(el.querySelector('[data-aviso-familia]')).toBeNull();
    page.toggle(11);
    fixture.detectChanges();
    expect(text()).toContain('Llevas todos los pesos por el mismo precio.');
    [...el.querySelectorAll('button')].find((b) => b.textContent!.includes('Llevar la familia'))!.click();
    expect(add).toHaveBeenCalledWith({ tipografiaId: 1, licenciaId: 1, familia: true });
  });

  it('RF-13 · avisa cuando la familia reemplaza los pesos del carrito', async () => {
    cart.set({ items: [{ tipografiaId: 1, tipo: 'PESO', licenciaId: 1, pesos: [{ id: 10 }] }] });
    const { fixture, el, text } = await render(of(family));
    el.querySelector<HTMLButtonElement>('[aria-label="Añadir al carrito la familia completa"]')!.click();
    fixture.detectChanges();
    expect(add).toHaveBeenCalledWith({ tipografiaId: 1, licenciaId: 1, familia: true });
    expect(text()).toContain('reemplazó los pesos sueltos');
  });

  it('Fuentes gratuitas RN-3 y RN-8 · muestra "Gratis" y solo cobra la licencia que no es personal', async () => {
    const free: FontDetail = {
      ...family, precioFamilia: 0, familia: { precio: 0, sumaPesos: 0, ahorro: 0, porcentajeAhorro: 0 },
      variantes: family.variantes.map((w) => ({ ...w, precio: 0 })),
    };
    const { page, fixture, text } = await render(of(free));
    expect(text().match(/Gratis/g)).toHaveLength(4);
    expect(page.selectedTotal()).toBe(0);
    page.toggle(11);
    page.chooseLicense(2);
    fixture.detectChanges();
    expect(page.selectedTotal()).toBe(30);
    expect(page.familyTotal()).toBe(15);
    expect(text()).toContain('Te cuesta $15 menos que estos pesos.');
  });

  describe('RN-13 · ya está en el carrito', () => {
    const inCart = (tipo: string, licenciaId: number, ...ids: number[]) => ({ tipografiaId: 1, tipo, licenciaId, pesos: ids.map((id) => ({ id, peso: 'Outline', estilo: 'NORMAL' })) });
    const data = () => open.mock.lastCall![1].data;

    it('avisa sin volver a añadir y puede abrir el carrito', async () => {
      cart.set({ items: [inCart('PESO', 1, 10)] });
      const { page } = await render(of(family));
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      page.addToCart(false, false);
      expect(data()).toEqual({ mensaje: 'Ya agregaste Londrina Outline.' });
      expect(add).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
      open.mockReturnValue({ closed: of(true) });
      page.addToCart(false, false);
      expect(navigate).toHaveBeenCalledWith('/carrito');
    });

    it('con otra licencia elegida solo avisa: no la cambia ni la menciona', async () => {
      cart.set({ items: [inCart('FAMILIA', 1, 10, 11, 12)] });
      const { page } = await render(of(family));
      page.chooseLicense(2);
      page.addToCart(true, false);
      expect(data()).toEqual({ mensaje: 'Ya agregaste la familia completa de Londrina.' });
      expect(add).not.toHaveBeenCalled();
    });

    it('un peso suelto ya incluido en la familia del carrito también avisa', async () => {
      cart.set({ items: [inCart('FAMILIA', 2, 10, 11, 12)] });
      const { page } = await render(of(family));
      page.addToCart(false, true);
      expect(data()).toEqual({ mensaje: 'Tienes la familia completa de Londrina, que ya incluye todos sus pesos.' });
      expect(add).not.toHaveBeenCalled();
    });

    it('si falta alguno de los pesos elegidos, lo añade sin avisar', async () => {
      cart.set({ items: [inCart('PESO', 1, 10)] });
      const { page } = await render(of(family));
      page.toggle(11);
      page.addToCart(false, false);
      expect(open).not.toHaveBeenCalled();
      expect(add).toHaveBeenCalledWith({ tipografiaId: 1, licenciaId: 1, varianteIds: [10, 11] });
    });

    it('"Comprar ahora" lo que ya está abre el carrito directamente', async () => {
      cart.set({ items: [inCart('PESO', 1, 10)] });
      const { page } = await render(of(family));
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      page.addToCart(false, true);
      expect(navigate).toHaveBeenCalledWith('/carrito');
      expect(open).not.toHaveBeenCalled();
    });
  });

  it('"Comprar ahora" abre el carrito y un rechazo muestra el motivo', async () => {
    const { fixture, el, text } = await render(of(single));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const buy = () => { el.querySelector<HTMLButtonElement>('[aria-label="Comprar ahora Jaro"]')!.click(); fixture.detectChanges(); };
    buy();
    expect(navigate).toHaveBeenCalledWith('/carrito');
    add.mockReturnValue(throwError(() => ({ status: 409, error: { mensaje: 'Ya tienes la familia completa' } })));
    buy();
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(text()).toContain('Ya tienes la familia completa');
  });

  it('RN-1 · una fuente que no existe muestra su aviso', async () => {
    const { text } = await render(throwError(() => ({ status: 404 })));
    expect(text()).toContain('No encontramos esta fuente.');
  });

  it('ante otro error permite reintentar', async () => {
    const { fixture, el, text } = await render(throwError(() => ({ status: 0 })));
    expect(text()).toContain('No se pudo cargar la fuente.');
    getBySlug.mockReturnValue(of(family));
    el.querySelector<HTMLButtonElement>('button')!.click();
    fixture.detectChanges();
    expect(text()).toContain('Londrina');
  });
});
