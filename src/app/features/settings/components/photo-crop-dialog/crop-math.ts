/** RF-05 · Geometría del encuadre: la imagen siempre cubre el visor cuadrado (sin huecos). */
export interface Encuadre { x: number; y: number; escala: number; }
export interface Recorte { sx: number; sy: number; lado: number; }

export const ZOOM_MAX = 4;

/** Escala mínima para que el lado corto de la imagen llene el visor. */
export function escalaBase(ancho: number, alto: number, visor: number): number {
  return visor / Math.min(ancho, alto);
}

/** Mantiene la imagen cubriendo el visor: no se puede arrastrar dejando bordes vacíos. */
export function limitar(e: Encuadre, ancho: number, alto: number, visor: number): Encuadre {
  const minX = visor - ancho * e.escala, minY = visor - alto * e.escala;
  return { escala: e.escala, x: Math.min(0, Math.max(minX, e.x)), y: Math.min(0, Math.max(minY, e.y)) };
}

export function centrado(ancho: number, alto: number, visor: number): Encuadre {
  const escala = escalaBase(ancho, alto, visor);
  return { escala, x: (visor - ancho * escala) / 2, y: (visor - alto * escala) / 2 };
}

/** Cambia el zoom dejando fijo el centro del visor. */
export function conZoom(e: Encuadre, zoom: number, ancho: number, alto: number, visor: number): Encuadre {
  const z = Math.min(ZOOM_MAX, Math.max(1, zoom));
  const escala = escalaBase(ancho, alto, visor) * z;
  const cx = (visor / 2 - e.x) / e.escala, cy = (visor / 2 - e.y) / e.escala;
  return limitar({ escala, x: visor / 2 - cx * escala, y: visor / 2 - cy * escala }, ancho, alto, visor);
}

/** Zona de la imagen original (en píxeles) que se ve dentro del visor. */
export function recorte(e: Encuadre, visor: number): Recorte {
  return { sx: -e.x / e.escala + 0, sy: -e.y / e.escala + 0, lado: visor / e.escala };   // + 0 evita -0
}
