import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { FontLoader } from './font-loader.service';
import { environment } from '../../../../environments/environment';

describe('FontLoader', () => {
  let loader: FontLoader;
  let previousOrigin: string;
  let constructions: number;
  let addFace: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    previousOrigin = environment.previewsOrigin;
    environment.previewsOrigin = 'https://storage.example';
    constructions = 0;
    addFace = vi.fn();
    class FakeFontFace {
      constructor(_family: string, _source: string, _descriptors: FontFaceDescriptors) { constructions++; }
      load(): Promise<FontFace> { return Promise.resolve(this as unknown as FontFace); }
    }
    vi.stubGlobal('FontFace', FakeFontFace);
    TestBed.configureTestingModule({ providers: [{ provide: DOCUMENT, useValue: { fonts: { add: addFace } } }] });
    loader = TestBed.inject(FontLoader);
  });

  afterEach(() => {
    environment.previewsOrigin = previousOrigin;
    vi.unstubAllGlobals();
  });

  it('cachea la misma familia, peso y estilo', async () => {
    const first = loader.load('tt-demo', 'https://storage.example/demo.woff2');
    const second = loader.load('tt-demo', 'https://storage.example/other.woff2');
    await Promise.all([first, second]);
    expect(constructions).toBe(1);
    expect(addFace).toHaveBeenCalledTimes(1);
  });

  it('rechaza previews fuera del origen público configurado', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(loader.load('tt-demo', 'https://attacker.example/font.woff2')).rejects.toThrow('No se pudo cargar la vista previa tipográfica.');
    expect(constructions).toBe(0);
    expect(error).toHaveBeenCalledWith('No se pudo cargar la vista previa tipográfica.');
  });
});
