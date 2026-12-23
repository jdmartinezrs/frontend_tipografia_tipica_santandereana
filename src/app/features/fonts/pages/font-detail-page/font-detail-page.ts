import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, merge, of, Subject, switchMap, tap } from 'rxjs';
import { CatalogService } from '../../catalog.service';
import { FontDetail, LicenseOption, WeightOption } from '../../models/font-item';
import { FontLoader, previewFamily } from '../../services/font-loader.service';

const SAMPLE = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';
const PENDING_CART = 'El carrito de compras estará disponible próximamente.';

/** RF-09 · Ficha de una fuente: pesos, oferta de familia, licencias, artista y descripción. */
@Component({
  selector: 'app-font-detail-page',
  imports: [NgTemplateOutlet, RouterLink],
  templateUrl: './font-detail-page.html',
})
export class FontDetailPage {
  private readonly catalog = inject(CatalogService);
  private readonly fontLoader = inject(FontLoader);
  private readonly route = inject(ActivatedRoute);
  private readonly retry = new Subject<void>();

  readonly font = signal<FontDetail | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly error = signal('');
  readonly text = signal('');
  readonly notice = signal('');
  readonly selectedIds = signal<ReadonlySet<number>>(new Set());
  readonly licenseId = signal<number | null>(null);
  /** Familia CSS ya cargada de cada peso; null si su muestra no se pudo cargar. */
  readonly families = signal<Record<number, string | null>>({});

  readonly sample = computed(() => this.text().trim() || SAMPLE);
  readonly weights = computed(() => this.font()?.variantes ?? []);
  readonly single = computed(() => (this.weights().length === 1 ? this.weights()[0] : null));
  readonly license = computed(() => this.font()?.licencias.find((l) => l.id === this.licenseId()) ?? null);
  private readonly extra = computed(() => this.license()?.precioExtra ?? 0);
  readonly formats = computed(() => [...new Set(this.weights().flatMap((w) => w.formatos))].join(', '));

  /** RN-7 · La licencia se suma una vez por cada peso y una sola vez por la familia. */
  readonly familyTotal = computed(() => (this.font()?.familia?.precio ?? 0) + this.extra());
  readonly selectedTotal = computed(() =>
    this.weights().filter((w) => this.selectedIds().has(w.id)).reduce((sum, w) => sum + w.precio + this.extra(), 0));
  /** Cuánto se ahorra llevando la familia en vez de los pesos elegidos (0 si no conviene). */
  readonly familyIsCheaperBy = computed(() => (this.font()?.familia ? Math.max(0, this.selectedTotal() - this.familyTotal()) : 0));

  constructor() {
    const slug$ = this.route.paramMap.pipe(map((params) => params.get('slug') ?? ''));
    merge(slug$, this.retry.pipe(map(() => this.route.snapshot.paramMap.get('slug') ?? ''))).pipe(
      tap(() => { this.loading.set(true); this.notFound.set(false); this.error.set(''); this.notice.set(''); this.font.set(null); }),
      switchMap((slug) => this.catalog.getBySlug(slug).pipe(
        catchError((error: { status?: number }) => {
          if (error?.status === 404) this.notFound.set(true);
          else this.error.set('No se pudo cargar la fuente. Inténtalo de nuevo.');
          return of(null);
        }),
      )),
      takeUntilDestroyed(inject(DestroyRef)),
    ).subscribe((font) => { if (font) this.show(font); this.loading.set(false); });
  }

  reload(): void { this.retry.next(); }
  onText(event: Event): void { this.text.set((event.target as HTMLInputElement).value); }
  price(value: number): string { return `$${value.toLocaleString('es-CO')}`; }
  weightName(w: WeightOption): string { return `${w.peso}${w.estilo === 'ITALICA' ? ' Cursiva' : ''}`; }
  licenseName(l: LicenseOption): string { return l.tipo.charAt(0) + l.tipo.slice(1).toLowerCase(); }
  sampleFamily(w: WeightOption): string { const f = this.families()[w.id]; return f ? `"${f}", sans-serif` : 'sans-serif'; }
  sampleFailed(w: WeightOption): boolean { return this.families()[w.id] === null; }

  toggle(id: number): void {
    const next = new Set(this.selectedIds());
    if (!next.delete(id)) next.add(id);
    this.selectedIds.set(next);
    this.notice.set('');
  }

  chooseLicense(id: number): void { this.licenseId.set(id); this.notice.set(''); }

  /** RN-9 · El carrito y el pago son otro requisito. */
  buy(): void { this.notice.set(PENDING_CART); }

  private show(font: FontDetail): void {
    this.families.set({});
    this.selectedIds.set(new Set(font.variantes.slice(0, 1).map((w) => w.id)));
    this.licenseId.set(font.licencias[0]?.id ?? null);
    this.font.set(font);
    for (const w of font.variantes) {
      const done = (family: string | null) => this.families.update((all) => ({ ...all, [w.id]: family }));
      if (!w.previewUrl) { done(null); continue; }
      const family = previewFamily(font.slug, w.grosor, w.estilo);
      this.fontLoader.load(family, w.previewUrl, w.grosor, w.estilo === 'ITALICA' ? 'italic' : 'normal')
        .then(() => done(family), () => done(null));
    }
  }
}
