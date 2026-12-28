import { DatePipe, DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatPrice } from '../../shared/utils/price';
import { apiErrorMessage } from '../auth/services/password-recovery.service';
import { FontLoader, previewFamily } from '../fonts/services/font-loader.service';
import { LibraryFont, LibraryPurchase, LibraryService, LibraryWeight } from './library.service';

const METHODS = { TARJETA: 'Tarjeta', PSE: 'PSE', NEQUI: 'Nequi' };

/** RF-23 y RF-24 · Fuentes compradas, sus descargas e historial. */
@Component({
  selector: 'app-my-fonts-page',
  imports: [RouterLink, DatePipe],
  templateUrl: './my-fonts-page.html',
})
export class MyFontsPage {
  private readonly service = inject(LibraryService);
  private readonly fontLoader = inject(FontLoader);
  private readonly document = inject(DOCUMENT);
  private readonly loadedFonts = signal<ReadonlySet<string>>(new Set());

  readonly purchases = signal<LibraryPurchase[] | null>(null);
  readonly fonts = computed(() => (this.purchases() ?? []).flatMap((p) => p.fuentes.map((font) => ({ font, date: p.fecha }))));
  readonly loadError = signal('');
  readonly expanded = signal<ReadonlySet<number>>(new Set());
  /** Nombre del archivo que se está preparando. */
  readonly downloading = signal('');
  readonly notice = signal('');
  readonly error = signal<{ font: number; text: string } | null>(null);
  readonly price = formatPrice;

  constructor() { this.load(); }

  load(): void {
    this.loadError.set('');
    this.service.list().subscribe({
      next: (list) => { this.purchases.set(list); this.fonts().forEach(({ font }) => this.preview(font, font.pesos.slice(0, 1))); },
      error: (e: HttpErrorResponse) => this.loadError.set(apiErrorMessage(e, 'No pudimos cargar tus fuentes.')),
    });
  }

  download(font: LibraryFont, file?: { id: number; nombre: string }): void {
    if (this.downloading()) return;
    const name = file?.nombre ?? `${font.slug}.zip`;
    this.downloading.set(name);
    this.error.set(null);
    this.notice.set('');
    this.service.download(font.id, file?.id).subscribe({
      next: (blob) => { this.save(blob, name); this.downloading.set(''); this.notice.set(`Descargaste ${name}.`); },
      error: (e: HttpErrorResponse) => { this.downloading.set(''); this.error.set({ font: font.id, text: apiErrorMessage(e, 'No pudimos preparar tu descarga. Inténtalo de nuevo.') }); },
    });
  }

  toggle(font: LibraryFont): void {
    this.expanded.update((all) => { const next = new Set(all); if (!next.delete(font.id)) next.add(font.id); return next; });
    this.preview(font, font.pesos);
  }

  hasFiles(font: LibraryFont): boolean { return font.pesos.some((w) => w.archivos.length > 0); }
  /** Con un solo archivo basta su botón. */
  hasZip(font: LibraryFont): boolean { return font.pesos.reduce((n, w) => n + w.archivos.length, 0) > 1; }
  title(font: LibraryFont): string { return font.familia ? 'Familia completa' : `Peso ${font.pesos.map((w) => this.weightName(w)).join('')}`.trim(); }
  weightName(w: LibraryWeight): string { return w.peso + (w.estilo === 'ITALICA' ? ' Cursiva' : ''); }
  licenseName(tipo: string): string { return tipo.charAt(0) + tipo.slice(1).toLowerCase(); }
  methodName(p: LibraryPurchase): string { return p.metodoPago ? METHODS[p.metodoPago] : p.total > 0 ? '—' : 'Sin costo'; }
  products(p: LibraryPurchase): string { return p.fuentes.map((f) => `${f.nombre} (${this.title(f)})`).join(', '); }
  fontFamily(font: LibraryFont, w: LibraryWeight | undefined): string {
    const family = w ? previewFamily(font.slug, w.grosor, w.estilo) : '';
    return this.loadedFonts().has(family) ? `"${family}", sans-serif` : 'sans-serif';
  }

  private save(blob: Blob, name: string): void {
    const url = URL.createObjectURL(blob);
    const link = this.document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private preview(font: LibraryFont, weights: LibraryWeight[]): void {
    for (const w of weights) {
      const family = previewFamily(font.slug, w.grosor, w.estilo);
      if (!w.previewUrl || this.loadedFonts().has(family)) continue;
      this.fontLoader.load(family, w.previewUrl, w.grosor, w.estilo === 'ITALICA' ? 'italic' : 'normal')
        .then(() => this.loadedFonts.update((all) => new Set(all).add(family)), () => undefined);
    }
  }
}
