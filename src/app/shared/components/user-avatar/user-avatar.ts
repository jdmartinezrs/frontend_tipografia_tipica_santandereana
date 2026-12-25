import { Component, computed, input, linkedSignal } from '@angular/core';

/** RF-05 · Foto de perfil redonda; sin foto (o si no carga) muestra las iniciales. */
@Component({
  selector: 'app-user-avatar',
  template: `
    @if (fotoUrl() && !failed()) {
      <img [src]="fotoUrl()" [alt]="alt()" (error)="failed.set(true)"
        class="block h-full w-full object-cover" />
    } @else {
      <span role="img" [attr.aria-label]="alt()"
        class="flex h-full w-full items-center justify-center bg-[#2b1b3d] font-bold text-brand-yellow"
        [style.font-size.px]="size() * 0.38">{{ initials() }}</span>
    }
  `,
  // Bloque cuadrado y recortado en círculo: el anillo (ring) se dibuja parejo alrededor, sin deformarse.
  host: { class: 'block shrink-0 overflow-hidden rounded-full', '[style.width.px]': 'size()', '[style.height.px]': 'size()' },
})
export class UserAvatar {
  readonly fotoUrl = input<string | null | undefined>(null);
  readonly nombre = input('');
  readonly apellidos = input<string | null | undefined>(null);
  readonly size = input(40);
  /** Se reinicia con cada foto: si una falló, la siguiente se vuelve a intentar. */
  readonly failed = linkedSignal({ source: this.fotoUrl, computation: () => false });

  readonly initials = computed(() => {
    const partes = [this.nombre(), this.apellidos() ?? ''].map((p) => p.trim()).filter(Boolean);
    const letras = partes.length > 1 ? partes[0][0] + partes[1][0] : (partes[0] ?? '?').slice(0, 2);
    return letras.toUpperCase();
  });
  readonly alt = computed(() => `Foto de perfil de ${[this.nombre(), this.apellidos()].filter(Boolean).join(' ')}`.trim());
}
