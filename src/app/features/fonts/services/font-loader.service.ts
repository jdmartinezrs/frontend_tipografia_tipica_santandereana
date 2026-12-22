import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';

/** Nombre CSS único de la vista previa de un peso; la tarjeta y la ficha comparten la misma carga. */
export function previewFamily(slug: string, weight: number, style: string): string {
  const safe = slug.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'font';
  return `tt-${safe}-${weight}-${style.toLowerCase()}`;
}

@Injectable({ providedIn: 'root' })
export class FontLoader {
  private readonly document = inject(DOCUMENT);
  private readonly cache = new Map<string, Promise<void>>();

  load(family: string, url: string, weight = 400, style = 'normal'): Promise<void> {
    const cacheKey = `${family}\u0000${weight}\u0000${style}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    const promise = this.loadValidated(family, url, weight, style);
    this.cache.set(cacheKey, promise);
    return promise;
  }

  private async loadValidated(family: string, url: string, weight: number, style: string): Promise<void> {
    try {
      const allowedOrigin = environment.previewsOrigin;
      if (!allowedOrigin) throw new Error('Preview origin is not configured.');
      const previewUrl = new URL(url);
      const configuredOrigin = new URL(allowedOrigin).origin;
      if (previewUrl.origin !== configuredOrigin || !['https:', 'http:'].includes(previewUrl.protocol)) {
        throw new Error('Preview URL is outside the configured origin.');
      }

      const face = new FontFace(family, `url("${previewUrl.href}")`, { weight: String(weight), style });
      await face.load();
      this.document.fonts.add(face);
    } catch {
      console.error('No se pudo cargar la vista previa tipográfica.');
      throw new Error('No se pudo cargar la vista previa tipográfica.');
    }
  }
}
