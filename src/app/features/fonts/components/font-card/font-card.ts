import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FontItem } from '../../models/font-item';
import { FontLoader } from '../../services/font-loader.service';

@Component({
  selector: 'app-font-card',
  templateUrl: './font-card.html',
})
export class FontCard implements OnInit {
  private readonly fontLoader = inject(FontLoader);
  readonly font = input.required<FontItem>();
  readonly text = input<string>('ADSO');
  readonly loaded = signal(false);
  readonly failed = signal(false);
  familyName = '';

  ngOnInit(): void {
    const item = this.font();
    this.familyName = `tt-${this.safeSlug(item.slug)}`;
    this.fontLoader.load(this.familyName, item.previewUrl ?? '').then(
      () => this.loaded.set(true),
      () => this.failed.set(true),
    );
  }

  preview(): string { return this.text() || 'ADSO'; }
  fontFamily(): string { return this.loaded() ? `"${this.familyName}", sans-serif` : 'sans-serif'; }
  priceLabel(): string { return this.font().precioDesde.toLocaleString('es-CO'); }

  private safeSlug(slug: string): string {
    return slug.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'font';
  }
}
