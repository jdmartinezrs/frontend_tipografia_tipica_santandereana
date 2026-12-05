import { Component, input, output } from '@angular/core';
import { FontItem } from '../../models/font-item';

@Component({
  selector: 'app-font-card',
  templateUrl: './font-card.html',
})
export class FontCard {
  readonly font = input.required<FontItem>();
  readonly text = input<string>('ADSO');
  readonly styleOptions = input<string[]>(['Sans', 'Serif', 'Display']);

  readonly styleChange = output<{ id: string; style: string }>();

  onStyleChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.styleChange.emit({ id: this.font().id, style: value });
  }
}