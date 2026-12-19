import { Injectable } from '@angular/core';
import { Recorte } from '../components/photo-crop-dialog/crop-math';

/** Tamaño del archivo elegido por el usuario antes de reducirlo en el navegador. */
export const MAX_FOTO_ORIGINAL_MB = 15;
const LADO = 512;

/**
 * RF-05 · Prepara la foto en el navegador: recorta la zona elegida, reduce a 512 px y convierte a JPEG
 * (o PNG si tiene transparencia). Así sirve cualquier formato que el navegador abra (WebP, etc.)
 * y el archivo que viaja al backend es pequeño. El backend vuelve a validar y procesar.
 */
@Injectable({ providedIn: 'root' })
export class PhotoPreparer {
  validar(file: File): string | null {
    if (!file.type.startsWith('image/')) return 'Selecciona una imagen (JPG, PNG o WebP).';
    if (file.size > MAX_FOTO_ORIGINAL_MB * 1024 * 1024) return `La imagen no puede superar ${MAX_FOTO_ORIGINAL_MB} MB.`;
    return null;
  }

  /**
   * Decodifica la imagen una sola vez. El editor y el recorte final dibujan este mismo bitmap,
   * con la misma orientación y tamaño en píxeles: lo que se ve en el círculo es lo que se guarda.
   */
  decodificar(file: File): Promise<ImageBitmap> {
    return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
      throw new Error('No pudimos leer esa imagen. Prueba con un JPG o PNG.');
    });
  }

  /** Recorta la zona elegida en el editor (o el centro, si no hay) y la reduce. No cierra el bitmap. */
  async preparar(bitmap: ImageBitmap, tipoOriginal: string, zona?: Recorte): Promise<Blob> {
    const lado = zona ? zona.lado : Math.min(bitmap.width, bitmap.height);
    const sx = zona ? zona.sx : (bitmap.width - lado) / 2;
    const sy = zona ? zona.sy : (bitmap.height - lado) / 2;
    const destino = Math.max(1, Math.min(LADO, Math.round(lado)));
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = destino;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, sx, sy, lado, lado, 0, 0, destino, destino);
    const tipo = tipoOriginal !== 'image/jpeg' && this.tieneTransparencia(ctx, destino) ? 'image/png' : 'image/jpeg';
    return new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No pudimos procesar la imagen.'))), tipo, 0.9));
  }

  private tieneTransparencia(ctx: CanvasRenderingContext2D, lado: number): boolean {
    const datos = ctx.getImageData(0, 0, lado, lado).data;
    for (let i = 3; i < datos.length; i += 4) if (datos[i] < 255) return true;
    return false;
  }
}
