import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { LibraryPurchase } from './library.service';
import { MyFontsPage } from './my-fonts-page';

const URL_BASE = `${environment.apiUrl}/mis-fuentes`;
const bold = { id: 2, peso: 'Bold', grosor: 700, estilo: 'ITALICA', previewUrl: null, archivos: [{ id: 20, formato: 'TTF', nombre: 'slab-Bold-Italica.ttf' }] };
const light = { id: 1, peso: 'Light', grosor: 300, estilo: 'NORMAL', previewUrl: null, archivos: [{ id: 10, formato: 'TTF', nombre: 'slab-Light.ttf' }] };
const base = { nombre: 'Slab', slug: 'slab', artista: 'Ana', enCatalogo: true, licencia: 'WEB', subtotal: 100, pesosNuevos: 0 };
const compra: LibraryPurchase = {
  id: 1, referencia: 'TTS-1', fecha: '2026-12-27T12:00:00-05:00', metodoPago: 'PSE', total: 180, cupon: 'PROMO', descuento: 20,
  fuentes: [{ ...base, id: 7, familia: true, pesosNuevos: 2, pesos: [light, bold] }, { ...base, id: 8, familia: false, pesos: [bold] }],
};

describe('MyFontsPage (RF-23 y RF-24)', () => {
  let fixture: ComponentFixture<MyFontsPage>;
  let http: HttpTestingController;
  let el: HTMLElement;
  let link: { click: ReturnType<typeof vi.fn<() => void>>; download: string };

  function open(list: LibraryPurchase[] = [compra]) {
    http.expectOne(URL_BASE).flush(list);
    fixture.detectChanges();
  }
  const button = (text: string) => [...el.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent!).includes(text))!;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [MyFontsPage], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(MyFontsPage);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    link = { click: vi.fn<() => void>(), download: '' };
  });
  afterEach(() => { vi.restoreAllMocks(); http.verify(); });

  it('RF-23 CA-1 · muestra fuentes, licencias, fechas e historial', () => {
    open();
    expect(el.querySelectorAll('[aria-label="Fuentes compradas"] > li').length).toBe(2);
    for (const text of ['Familia completa', '2 pesos', 'Peso Bold Cursiva', 'Licencia Web', '27/12/2026', 'Referencia: TTS-1', '$180', 'Cupón PROMO: -$20', 'PSE'])
      expect(el.textContent!.replace(/\s+/g, ' ')).toContain(text);
  });

  it('RF-24 CA-2 · avisa de los pesos nuevos que no incluye la compra', () => {
    open();
    expect(el.textContent).toContain('Se agregaron 2 pesos a esta familia después de tu compra, que no están incluidos.');
    button('Ver pesos').click();
    fixture.detectChanges();
    expect(el.querySelectorAll('#pesos-7 li').length).toBe(2);
  });

  it('descarga un archivo o todo en ZIP, de una en una', () => {
    open();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { link.download = this.download; link.click(); });
    button('Descargar todo Slab').click();
    fixture.detectChanges();
    expect(button('Descargar slab-Bold-Italica.ttf').disabled).toBe(true);
    http.expectOne(`${URL_BASE}/7/descarga`).flush(new Blob(['zip']));
    fixture.detectChanges();
    expect(link.download).toBe('slab.zip');
    expect(el.textContent).toContain('Descargaste slab.zip.');
    button('Descargar slab-Bold-Italica.ttf').click();
    http.expectOne(`${URL_BASE}/8/descarga?archivo=20`).flush(new Blob(['ttf']));
    expect(link.download).toBe('slab-Bold-Italica.ttf');
    expect(link.click).toHaveBeenCalledTimes(2);
  });

  it('RF-24 CA-1 · muestra el motivo del servidor si la descarga se bloquea', async () => {
    open();
    button('Descargar todo Slab').click();
    http.expectOne(`${URL_BASE}/7/descarga`).flush(new Blob([JSON.stringify({ status: 403, mensaje: 'Solo puedes descargar fuentes de una compra pagada' })]), { status: 403, statusText: 'Forbidden' });
    await vi.waitFor(() => { fixture.detectChanges(); expect(el.querySelector('[role=alert]')?.textContent).toContain('Solo puedes descargar fuentes de una compra pagada'); });
    expect(link.click).not.toHaveBeenCalled();
    expect(fixture.componentInstance.downloading()).toBe('');
  });

  it('sin compras invita a explorar, y permite reintentar si falla', () => {
    http.expectOne(URL_BASE).flush(null, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    button('Reintentar').click();
    open([]);
    expect(el.textContent).toContain('Aún no tienes fuentes.');
  });
});
