import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FontItem, Variante } from '../../models/font-item';
import { FontLoader } from '../../services/font-loader.service';

@Component({ selector: 'app-font-card', templateUrl: './font-card.html' })
export class FontCard implements OnInit {
  private readonly fontLoader = inject(FontLoader);
  readonly font = input.required<FontItem>();
  readonly text = input<string>('ADSO');
  readonly selected = signal<Variante | null>(null);
  readonly loaded = signal(false);
  readonly loading = signal(false);
  readonly failed = signal(false);
  readonly familyName = signal('');

  ngOnInit(): void {
    const item = this.font();
    const variants = item.variantes ?? [];
    const initial = variants.find((v) => v.previewUrl === item.previewUrl) ?? variants[0] ?? null;
    this.selected.set(initial);
    this.loadVariant(initial);
  }

  preview(): string { return this.text() || 'ADSO'; }
  priceLabel(): string { return this.font().precioDesde.toLocaleString('es-CO'); }
  variants(): Variante[] { return this.font().variantes ?? []; }
  variantLabel(variant: Variante): string { return `${variant.peso}${variant.estilo === 'ITALICA' ? ' Cursiva' : ''}`; }
  onVariantChange(event: Event): void {
    const index = Number((event.target as HTMLSelectElement).value);
    const variant = this.variants()[index];
    if (variant) { this.selected.set(variant); this.loadVariant(variant); }
  }
  fontStyle(): string { return this.selected()?.estilo === 'ITALICA' ? 'italic' : 'normal'; }
  fontWeight(): number { return this.selected()?.grosor ?? 400; }
  fontFamily(): string { return this.loaded() ? `"${this.familyName()}", sans-serif` : 'sans-serif'; }

  private loadVariant(variant: Variante | null): void {
    const url = variant?.previewUrl ?? null;
    if (!variant || !url) { this.loaded.set(false); this.failed.set(true); return; }
    const item = this.font();
    const weight = variant.grosor;
    const styleKey = variant.estilo.toLowerCase();
    const style = variant.estilo === 'ITALICA' ? 'italic' : 'normal';
    const family = `tt-${this.safeSlug(item.slug)}-${weight}-${styleKey}`;
    this.loading.set(true); this.failed.set(false);
    this.fontLoader.load(family, url, weight, style).then(() => {
      this.familyName.set(family); this.loaded.set(true); this.loading.set(false);
    }, () => { this.failed.set(true); this.loading.set(false); });
  }
  private safeSlug(slug: string): string { return slug.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'font'; }
}
