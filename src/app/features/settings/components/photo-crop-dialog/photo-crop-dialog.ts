import { AfterViewInit, Component, computed, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { centrado, conZoom, Encuadre, escalaBase, limitar, Recorte, recorte, ZOOM_MAX } from './crop-math';

export const VISOR = 280;

/**
 * RF-05 · Encuadre de la foto antes de subirla: arrastrar para mover, deslizador o rueda para acercar.
 * El círculo muestra cómo se verá el avatar. Devuelve la zona elegida en píxeles de la imagen original.
 */
@Component({
  selector: 'app-photo-crop-dialog',
  template: `
    <section class="rounded-3xl bg-gradient-to-b from-[#fff4c2] to-[#f4d982] p-7 font-sans text-[#2b1b3d] shadow-2xl">
      <h2 id="crop-dialog-title" class="text-xl font-bold">Ajusta tu foto</h2>
      <p id="crop-dialog-description" class="mt-1 text-sm text-[#352642]">Arrastra para moverla y usa el control para acercarla.</p>

      <div class="mx-auto mt-5 select-none overflow-hidden rounded-2xl bg-[#2b1b3d] touch-none"
        [style.width.px]="visor" [style.height.px]="visor"
        [class.cursor-grabbing]="dragging()" [class.cursor-grab]="!dragging()"
        tabindex="0" role="application" aria-label="Encuadre de la foto. Usa las flechas para moverla y + o - para acercarla."
        (pointerdown)="start($event)" (pointermove)="move($event)" (pointerup)="end($event)" (pointercancel)="end($event)"
        (wheel)="wheel($event)" (keydown)="key($event)">
        <div class="relative h-full w-full">
          <!-- Se dibuja con el mismo recorte que se subirá, así la vista previa coincide exactamente. -->
          <canvas #lienzo class="block h-full w-full" aria-hidden="true"></canvas>
          <!-- Fuera del círculo se oscurece: así se ve qué quedará en el avatar. -->
          <div class="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_9999px_rgba(43,27,61,0.55)] ring-2 ring-[#FFF1A8]"></div>
        </div>
      </div>

      <label class="mt-5 flex items-center gap-3 text-sm font-semibold">
        <span aria-hidden="true">−</span>
        <input type="range" min="1" [max]="zoomMax" step="0.01" [value]="zoom()" (input)="setZoom(+$any($event.target).value)"
          class="w-full accent-[#2b1b3d]" aria-label="Acercar o alejar la foto" [disabled]="!ready()" />
        <span aria-hidden="true">+</span>
      </label>

      <div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" (click)="ref.close()"
          class="rounded-full border border-[#2b1b3d]/25 bg-[#fff9e6] px-5 py-2.5 text-sm font-semibold transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b1b3d]">
          Cancelar
        </button>
        <button type="button" (click)="confirm()" [disabled]="!ready()"
          class="rounded-full bg-[#2b1b3d] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#4a3b5c] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b1b3d]">
          Usar foto
        </button>
      </div>
    </section>
  `,
})
export class PhotoCropDialog implements AfterViewInit {
  readonly ref = inject<DialogRef<Recorte>>(DialogRef);
  readonly data = inject<{ bitmap: ImageBitmap }>(DIALOG_DATA);
  private readonly lienzo = viewChild<ElementRef<HTMLCanvasElement>>('lienzo');
  readonly visor = VISOR;
  readonly zoomMax = ZOOM_MAX;

  readonly size = signal({ w: 0, h: 0 });
  readonly encuadre = signal<Encuadre>({ x: 0, y: 0, escala: 1 });
  readonly dragging = signal(false);
  readonly ready = computed(() => this.size().w > 0);
  readonly zoom = computed(() => this.ready() ? this.encuadre().escala / escalaBase(this.size().w, this.size().h, VISOR) : 1);
  private ultimo: { x: number; y: number } | null = null;

  constructor() {
    effect(() => this.dibujar(this.encuadre()));
  }

  ngAfterViewInit() {
    this.setImage(this.data.bitmap.width, this.data.bitmap.height);
  }

  private dibujar(e: Encuadre) {
    const canvas = this.lienzo()?.nativeElement;
    const ctx = canvas?.getContext?.('2d');
    if (!canvas || !ctx || !this.ready()) return;
    const dpr = window.devicePixelRatio || 1;
    const px = Math.round(VISOR * dpr);
    if (canvas.width !== px) canvas.width = canvas.height = px;
    const z = recorte(e, VISOR);
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, px, px);
    ctx.drawImage(this.data.bitmap, z.sx, z.sy, z.lado, z.lado, 0, 0, px, px);
  }

  setImage(w: number, h: number) {
    this.size.set({ w, h });
    this.encuadre.set(centrado(w, h, VISOR));
  }

  start(e: PointerEvent) {
    if (!this.ready()) return;
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    this.ultimo = { x: e.clientX, y: e.clientY };
    this.dragging.set(true);
  }

  move(e: PointerEvent) {
    if (!this.ultimo) return;
    this.pan(e.clientX - this.ultimo.x, e.clientY - this.ultimo.y);
    this.ultimo = { x: e.clientX, y: e.clientY };
  }

  end(e: PointerEvent) {
    (e.currentTarget as Element).releasePointerCapture?.(e.pointerId);
    this.ultimo = null;
    this.dragging.set(false);
  }

  wheel(e: WheelEvent) {
    if (!this.ready()) return;
    e.preventDefault();
    this.setZoom(this.zoom() * (e.deltaY < 0 ? 1.08 : 1 / 1.08));
  }

  key(e: KeyboardEvent) {
    const paso = 10;
    const acciones: Record<string, () => void> = {
      ArrowLeft: () => this.pan(paso, 0), ArrowRight: () => this.pan(-paso, 0),
      ArrowUp: () => this.pan(0, paso), ArrowDown: () => this.pan(0, -paso),
      '+': () => this.setZoom(this.zoom() + 0.1), '=': () => this.setZoom(this.zoom() + 0.1),
      '-': () => this.setZoom(this.zoom() - 0.1),
    };
    const accion = acciones[e.key];
    if (accion && this.ready()) { e.preventDefault(); accion(); }
  }

  pan(dx: number, dy: number) {
    const { w, h } = this.size();
    this.encuadre.update((en) => limitar({ ...en, x: en.x + dx, y: en.y + dy }, w, h, VISOR));
  }

  setZoom(z: number) {
    const { w, h } = this.size();
    this.encuadre.update((en) => conZoom(en, z, w, h, VISOR));
  }

  confirm() {
    if (this.ready()) this.ref.close(recorte(this.encuadre(), VISOR));
  }
}
