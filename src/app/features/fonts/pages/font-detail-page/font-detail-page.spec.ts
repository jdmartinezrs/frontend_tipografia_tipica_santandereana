import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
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

  async function render(response: Observable<FontDetail>) {
    getBySlug = vi.fn().mockReturnValue(response);
    const params = convertToParamMap({ slug: 'londrina' });
    TestBed.configureTestingModule({
      imports: [FontDetailPage],
      providers: [
        provideRouter([]),
        { provide: CatalogService, useValue: { getBySlug } },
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

  beforeEach(() => { load = vi.fn().mockResolvedValue(undefined); });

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
    expect(text()).toContain('La familia completa te cuesta $5 menos');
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

  it('RN-9 · avisa que el carrito aún no está disponible', async () => {
    const { fixture, el, text } = await render(of(single));
    el.querySelector<HTMLButtonElement>('[aria-label="Añadir al carrito Jaro"]')!.click();
    fixture.detectChanges();
    expect(text()).toContain('El carrito de compras estará disponible próximamente.');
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
