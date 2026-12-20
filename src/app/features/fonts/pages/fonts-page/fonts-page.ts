import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, map, of, startWith, Subject, switchMap, tap } from 'rxjs';
import { FontCard } from '../../components/font-card/font-card';
import { CatalogService } from '../../catalog.service';
import { CatalogFilterOptions, CatalogFilters, FontItem } from '../../models/font-item';

const FIELD = 'rounded-full bg-white px-4 py-2.5 text-sm text-[#2b1b3d] shadow-md outline-none focus:ring-2 focus:ring-brand-yellow';

/** RF-07 · Catálogo: 12 fuentes por página, búsqueda por nombre y filtros combinables. */
@Component({
  selector: 'app-fonts-page', imports: [ReactiveFormsModule, FontCard, DecimalPipe],
  template: `
    <div class="flex h-full min-h-0 flex-col">
      <div class="sticky top-0 z-10 shrink-0 bg-gradient-to-b from-brand-purple to-brand-purple/95 pb-4 pt-1">
        <div class="mx-auto w-full max-w-7xl">
          <p class="mb-2 text-xs font-semibold text-brand-yellow">Visualiza lo que escribas en las diferentes fuentes tipográficas</p>
          <input type="text" [value]="previewText()" placeholder="Escribe algo" aria-label="Texto de vista previa" class="w-full rounded-sm bg-white/20 px-4 py-3 text-xl text-brand-yellow outline-none placeholder:text-brand-yellow/80" (input)="onPreviewInput($event)" />

          <form [formGroup]="filters" role="search" aria-label="Buscar y filtrar fuentes" class="mt-4 flex flex-wrap items-end gap-3" (ngSubmit)="$event.preventDefault()">
            <div class="min-w-56 flex-1 basis-64">
              <label for="font-search" class="sr-only">Buscar fuente por nombre</label>
              <input id="font-search" type="search" formControlName="q" placeholder="Buscar fuente por nombre" maxlength="100" class="w-full {{ field }}" />
            </div>
            <div>
              <label for="filtro-categoria" class="mb-1 block text-xs font-semibold text-brand-yellow">Categoría</label>
              <select id="filtro-categoria" formControlName="categoriaId" class="min-w-40 {{ field }}">
                <option [ngValue]="null">Todas</option>
                @for (c of options().categorias; track c.id) { <option [ngValue]="c.id">{{ c.nombre }}</option> }
              </select>
            </div>
            <div>
              <label for="filtro-artista" class="mb-1 block text-xs font-semibold text-brand-yellow">Artista</label>
              <select id="filtro-artista" formControlName="artistaId" class="min-w-40 {{ field }}">
                <option [ngValue]="null">Todos</option>
                @for (a of options().artistas; track a.id) { <option [ngValue]="a.id">{{ a.nombre }}</option> }
              </select>
            </div>
            <fieldset class="flex items-end gap-2">
              <legend class="mb-1 text-xs font-semibold text-brand-yellow">Precio (COP)</legend>
              <label for="filtro-precio-min" class="sr-only">Precio desde</label>
              <input id="filtro-precio-min" type="number" min="0" step="1000" formControlName="precioMin"
                [placeholder]="options().precioMin != null ? 'Desde ' + (options().precioMin | number: '1.0-0') : 'Desde'"
                [attr.aria-invalid]="rangeError() ? true : null" aria-describedby="filtro-precio-error" class="w-32 {{ field }}" />
              <label for="filtro-precio-max" class="sr-only">Precio hasta</label>
              <input id="filtro-precio-max" type="number" min="0" step="1000" formControlName="precioMax"
                [placeholder]="options().precioMax != null ? 'Hasta ' + (options().precioMax | number: '1.0-0') : 'Hasta'"
                [attr.aria-invalid]="rangeError() ? true : null" aria-describedby="filtro-precio-error" class="w-32 {{ field }}" />
            </fieldset>
            @if (hasFilters()) {
              <button type="button" class="rounded-full border border-brand-yellow px-4 py-2.5 text-sm font-semibold text-brand-yellow hover:bg-brand-yellow/10" (click)="clearFilters()">Limpiar filtros</button>
            }
          </form>
          <div class="mt-2 min-h-5 text-xs" aria-live="polite">
            @if (rangeError()) {
              <p id="filtro-precio-error" class="font-semibold text-[#ffb4a8]">{{ rangeError() }}</p>
            } @else if (!loading() && !error()) {
              <p class="text-white/80">{{ total() === 1 ? '1 fuente' : (total() | number) + ' fuentes' }}</p>
            }
          </div>
        </div>
      </div>

      <div class="min-h-0 flex-1">
        @if (error()) {
          <div class="mx-auto mt-16 max-w-7xl rounded-xl bg-white/10 p-6 text-center text-white"><p role="alert">{{ error() }}</p><button type="button" class="mt-4 rounded-full bg-brand-yellow px-5 py-2 font-semibold text-[#2b1b3d]" (click)="load()">Reintentar</button></div>
        } @else if (!loading() && items().length === 0) {
          <div class="mx-auto mt-16 max-w-xl rounded-2xl bg-white/10 p-8 text-center text-white" role="status">
            @if (hasFilters()) {
              <p class="text-lg font-semibold">No encontramos fuentes con esos criterios.</p>
              <p class="mt-1 text-sm text-white/80">Prueba con otro nombre o quita algunos filtros.</p>
              <button type="button" class="mt-5 rounded-full bg-brand-yellow px-5 py-2 text-sm font-semibold text-[#2b1b3d]" (click)="clearFilters()">Limpiar filtros</button>
            } @else {
              <p class="text-lg font-semibold">Aún no hay fuentes publicadas.</p>
            }
          </div>
        } @else {
          <section aria-label="Fuentes disponibles" [class.opacity-50]="loading()" class="mx-auto mt-6 grid w-full max-w-7xl grid-cols-1 content-start gap-5 transition-opacity md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            @for (font of items(); track font.id) { <app-font-card [font]="font" [text]="previewText()" /> }
          </section>
        }
      </div>

      <nav aria-label="Paginación de fuentes" class="mt-auto flex shrink-0 items-center justify-center gap-4 py-3 text-sm text-white">
        <button type="button" class="rounded-full border border-white/50 px-4 py-2 disabled:opacity-40" [disabled]="page() <= 0 || loading() || totalPages() <= 1" (click)="changePage(page() - 1)">Anterior</button>
        <span>Página {{ page() + 1 }} de {{ totalPages() }}</span>
        <button type="button" class="rounded-full border border-white/50 px-4 py-2 disabled:opacity-40" [disabled]="page() + 1 >= totalPages() || loading()" (click)="changePage(page() + 1)">Siguiente</button>
      </nav>
    </div>
  `,
})
export class FontsPage {
  private readonly catalog = inject(CatalogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly queryChanges = new Subject<void>();
  readonly field = FIELD;
  readonly q = signal('');
  readonly applied = signal<CatalogFilters>({});
  readonly previewText = signal('ADSO');
  readonly page = signal(0);
  readonly items = signal<FontItem[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly totalPages = signal(1);
  readonly total = signal(0);
  readonly rangeError = signal('');
  readonly options = signal<CatalogFilterOptions>({ categorias: [], artistas: [], precioMin: null, precioMax: null });
  readonly pageSize = 12;
  readonly hasFilters = computed(() => this.q() !== '' || Object.values(this.applied()).some((v) => v != null) || this.rangeError() !== '');

  readonly filters = new FormGroup({
    q: new FormControl('', { nonNullable: true }),
    categoriaId: new FormControl<number | null>(null),
    artistaId: new FormControl<number | null>(null),
    precioMin: new FormControl<number | null>(null),
    precioMax: new FormControl<number | null>(null),
  });
  /** Se mantiene para quien solo use la búsqueda por nombre. */
  readonly searchControl = this.filters.controls.q;

  constructor() {
    this.catalog.filterOptions().pipe(catchError(() => of(null)), takeUntilDestroyed(this.destroyRef))
      .subscribe((options) => { if (options) this.options.set(options); });

    // RN-8 · Cualquier cambio de búsqueda o filtro vuelve a la página 1.
    this.filters.valueChanges.pipe(debounceTime(300), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.applyFilters());

    this.queryChanges.pipe(
      startWith(void 0), tap(() => { this.loading.set(true); this.error.set(''); }),
      map(() => ({ q: this.q(), page: this.page(), filters: this.applied() })),
      switchMap(({ q, page, filters }) => this.catalog.list(q, page, this.pageSize, filters).pipe(
        catchError((error: unknown) => { this.error.set(this.serverMessage(error)); return of(null); }),
      )), takeUntilDestroyed(this.destroyRef),
    ).subscribe((response) => {
      if (response) {
        this.items.set(response.content);
        this.totalPages.set(Math.max(1, response.totalPages));
        this.total.set(response.totalElements ?? response.content.length);
      }
      this.loading.set(false);
    });
  }

  onPreviewInput(event: Event): void { this.previewText.set((event.target as HTMLInputElement).value); }
  load(): void { this.queryChanges.next(); }
  changePage(page: number): void { this.page.set(Math.max(0, page)); this.load(); }

  clearFilters(): void {
    this.filters.reset({ q: '', categoriaId: null, artistaId: null, precioMin: null, precioMax: null }, { emitEvent: false });
    this.applyFilters();
  }

  private applyFilters(): void {
    const v = this.filters.getRawValue();
    const precioMin = this.price(v.precioMin);
    const precioMax = this.price(v.precioMax);
    if ((precioMin ?? 0) < 0 || (precioMax ?? 0) < 0) { this.rangeError.set('El precio no puede ser negativo.'); return; }
    if (precioMin != null && precioMax != null && precioMin > precioMax) {
      this.rangeError.set('El precio "desde" no puede ser mayor que el precio "hasta".');
      return;
    }
    this.rangeError.set('');
    const next: CatalogFilters = { categoriaId: v.categoriaId, artistaId: v.artistaId, precioMin, precioMax };
    const q = v.q.trim();
    if (q === this.q() && JSON.stringify(next) === JSON.stringify(this.applied())) return;
    this.q.set(q);
    this.applied.set(next);
    this.page.set(0);
    this.load();
  }

  private price(value: number | null): number | null {
    return value === null || value === undefined || (value as unknown) === '' || Number.isNaN(Number(value)) ? null : Number(value);
  }

  private serverMessage(error: unknown): string {
    const body = (error as { error?: { mensaje?: string; message?: string } })?.error;
    return body?.mensaje ?? body?.message ?? (error as { message?: string })?.message ?? 'No se pudieron cargar las fuentes. Inténtalo de nuevo.';
  }
}
