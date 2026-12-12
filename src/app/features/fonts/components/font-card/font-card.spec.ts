import { TestBed } from '@angular/core/testing';
import { FontLoader } from '../../services/font-loader.service';
import { FontItem } from '../../models/font-item';
import { FontCard } from './font-card';

describe('FontCard', () => {
  const item: FontItem = { id: 1, nombre: 'Fuente', slug: 'fuente-demo', artista: 'Artista', categoria: 'Display', precioDesde: 1000, previewUrl: 'https://storage.example/font.woff2', totalVariantes: 2 };
  let load: ReturnType<typeof vi.fn>;

  it('aplica la familia cuando la vista previa termina de cargar', async () => {
    load = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({ imports: [FontCard], providers: [{ provide: FontLoader, useValue: { load } }] });
    const fixture = TestBed.createComponent(FontCard);
    fixture.componentRef.setInput('font', item);
    fixture.componentRef.setInput('text', 'Mi texto');
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
    expect(load).toHaveBeenCalledWith('tt-fuente-demo-400-normal', item.previewUrl, 400, 'normal');
    expect(fixture.nativeElement.querySelector('span').style.fontFamily).toContain('tt-fuente-demo-400-normal');
    expect(fixture.nativeElement.textContent).toContain('Mi texto');
  });

  it('usa respaldo y muestra aviso accesible cuando falla la carga', async () => {
    load = vi.fn().mockRejectedValue(new Error('failed'));
    TestBed.configureTestingModule({ imports: [FontCard], providers: [{ provide: FontLoader, useValue: { load } }] });
    const fixture = TestBed.createComponent(FontCard);
    fixture.componentRef.setInput('font', item);
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain('Sin vista previa');
    expect(fixture.nativeElement.querySelector('span').style.fontFamily).toBe('sans-serif');
  });
});
