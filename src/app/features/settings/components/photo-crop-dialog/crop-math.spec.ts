import { centrado, conZoom, limitar, recorte, ZOOM_MAX } from './crop-math';

/** RF-05 · Encuadre de la foto. Imagen de 1000×500 en un visor de 200 px. */
describe('crop-math', () => {
  const W = 1000, H = 500, V = 200;

  it('al inicio la imagen cubre el visor y queda centrada', () => {
    const e = centrado(W, H, V);
    expect(e.escala).toBeCloseTo(0.4);          // el lado corto (500) llena 200 px
    expect(recorte(e, V)).toEqual({ sx: 250, sy: 0, lado: 500 });
  });

  it('no deja mover la imagen dejando huecos', () => {
    const e = limitar({ ...centrado(W, H, V), x: 50, y: -999 }, W, H, V);
    expect(e.x).toBe(0);
    expect(e.y).toBe(0);                          // alto justo: no se mueve en vertical
    expect(limitar({ ...e, x: -999 }, W, H, V).x).toBe(V - W * e.escala);
  });

  it('el zoom mantiene el centro y recorta una zona más pequeña', () => {
    const e = conZoom(centrado(W, H, V), 2, W, H, V);
    expect(recorte(e, V)).toEqual({ sx: 375, sy: 125, lado: 250 });
  });

  it('el zoom queda entre 1 y el máximo', () => {
    const base = centrado(W, H, V);
    expect(conZoom(base, 0.2, W, H, V).escala).toBeCloseTo(base.escala);
    expect(conZoom(base, 99, W, H, V).escala).toBeCloseTo(base.escala * ZOOM_MAX);
  });
});
