import { Component, signal } from '@angular/core';
import { FontCard } from '../../components/font-card/font-card';
import { FontItem } from '../../models/font-item';

@Component({
  selector: 'app-fonts-page',
  imports: [FontCard],
  template: `
    <p class="mb-2 text-xs font-semibold text-brand-yellow">
      Visualizar lo que escribas en las diferentes fuentes tipográficas
    </p>

    <input
      type="text"
      placeholder="Escriba algo Mano"
      class="w-full rounded-sm bg-white/20 px-4 py-3 text-xl text-brand-yellow outline-none placeholder:text-brand-yellow/80"
      (input)="previewText.set($any($event.target).value)"
    />

    <section class="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
      @for (font of fonts(); track font.id) {
        <app-font-card
          [font]="font"
          [text]="previewText()"
          (styleChange)="onStyleChange($event)"
        />
      }
    </section>
  `,
})
export class FontsPage {
  readonly previewText = signal('ADSO');

  readonly fonts = signal<FontItem[]>([
    { id: 'jaro', name: 'Jaro', style: 'Sans' },
    { id: 'jacquard-12', name: 'Jacquard 12', style: 'Sans' },
    { id: 'almendra', name: 'Almendra', style: 'Sans' },
    { id: 'agbalumo', name: 'Agbalumo', style: 'Sans' },
    { id: 'akronim', name: 'Akronim', style: 'Sans' },
    { id: 'amarante', name: 'Amarante', style: 'Sans' },
    { id: 'cara', name: 'Cara', style: 'Sans' },
    { id: 'lemon', name: 'Lemon', style: 'Sans' },
    { id: 'londrina-shadow', name: 'Londrina Shadow', style: 'Sans' },
  ]);

  onStyleChange(e: { id: string; style: string }): void {
    this.fonts.update((list) =>
      list.map((f) => (f.id === e.id ? { ...f, style: e.style } : f)),
    );
  }
}