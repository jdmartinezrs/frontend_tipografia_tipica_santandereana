import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-fonts-page',
  imports: [FormsModule],
  template: `
    <p class="text-brand-yellow text-xs">Visualizar lo que escribas en las diferentes fuentes tipográficas</p>
    <input
      type="text"
      class="mt-2 w-full rounded bg-white/20 px-4 py-3 text-2xl text-brand-yellow-soft placeholder:text-brand-yellow-soft/70"
      placeholder="Escriba algo Mano"
      [(ngModel)]="sampleText"
    />
  `,
})
export class FontsPage {
  sampleText = '';
}