import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FontLoader } from '../../services/font-loader.service';
import { FontItem } from '../../models/font-item';
import { FontCard } from './font-card';

describe('FontCard', () => {
  const item: FontItem = { id: 1, nombre: 'Fuente', slug: 'fuente-demo', artista: 'Artista', categoria: 'Display', precioDesde: 1000, previewUrl: 'https://storage.example/font.woff2', totalVariantes: 1, variantes: [{ id: 1, peso: 'Regular', grosor: 400, estilo: 'NORMAL', previewUrl: 'https://storage.example/font.woff2' }] };
  let load: ReturnType<typeof vi.fn>;

  it('aplica la familia cuando la vista previa termina de cargar', async () => {
    load = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({ imports: [FontCard], providers: [provideRouter([]), { provide: FontLoader, useValue: { load } }] });
    const fixture = TestBed.createComponent(FontCard);
    fixture.componentRef.setInput('font', item);
    fixture.componentRef.setInput('text', 'Mi texto');
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
    expect(load).toHaveBeenCalledWith('tt-fuente-demo-400-normal', item.previewUrl, 400, 'normal');
    expect(fixture.nativeElement.querySelector('span').style.fontFamily).toContain('tt-fuente-demo-400-normal');
    expect(fixture.nativeElement.textContent).toContain('Mi texto');
    expect(fixture.nativeElement.querySelector('a').getAttribute('href')).toBe('/fuentes/fuente-demo'); // RF-09 RN-1
  });

  it('sin texto de prueba muestra el nombre de la fuente', () => {
    load = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({ imports: [FontCard], providers: [provideRouter([]), { provide: FontLoader, useValue: { load } }] });
    const fixture = TestBed.createComponent(FontCard);
    fixture.componentRef.setInput('font', item);
    const sample = () => { fixture.detectChanges(); return fixture.nativeElement.querySelector('span').textContent; };
    expect(sample()).toBe('Fuente');
    fixture.componentRef.setInput('text', 'Hola');
    expect(sample()).toBe('Hola');
    fixture.componentRef.setInput('text', '   ');
    expect(sample()).toBe('Fuente');
  });

  it('RF-10 RN-3 · el artista enlaza a su perfil y se puede ocultar', () => {
    load = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({ imports: [FontCard], providers: [provideRouter([]), { provide: FontLoader, useValue: { load } }] });
    const fixture = TestBed.createComponent(FontCard);
    fixture.componentRef.setInput('font', { ...item, artistaId: 7 });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('a[href="/artistas/7"]').textContent).toBe('Artista');
    fixture.componentRef.setInput('showArtist', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('a[href="/artistas/7"]')).toBeNull();
  });

  it('usa respaldo y muestra aviso accesible cuando falla la carga', async () => {
    load = vi.fn().mockRejectedValue(new Error('failed'));
    TestBed.configureTestingModule({ imports: [FontCard], providers: [provideRouter([]), { provide: FontLoader, useValue: { load } }] });
    const fixture = TestBed.createComponent(FontCard);
    fixture.componentRef.setInput('font', item);
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain('Sin vista previa');
    expect(fixture.nativeElement.querySelector('span').style.fontFamily).toBe('sans-serif');
  });

  it('mantiene altura fija con y sin selector de variante', () => {
    load = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({ imports: [FontCard], providers: [provideRouter([]), { provide: FontLoader, useValue: { load } }] });
    const withoutSelector = TestBed.createComponent(FontCard);
    withoutSelector.componentRef.setInput('font', item);
    withoutSelector.detectChanges();
    const cardClass = withoutSelector.nativeElement.querySelector('article').className;

    const withSelector = TestBed.createComponent(FontCard);
    withSelector.componentRef.setInput('font', {
      ...item,
      variantes: [
        { id: 1, peso: 'Regular', grosor: 400, estilo: 'NORMAL', previewUrl: item.previewUrl },
        { id: 2, peso: 'Bold', grosor: 700, estilo: 'NORMAL', previewUrl: item.previewUrl },
      ],
    });
    withSelector.detectChanges();
    expect(withSelector.nativeElement.querySelector('select')).not.toBeNull();
    expect(withSelector.nativeElement.querySelector('article').className).toBe(cardClass);
  });
});
