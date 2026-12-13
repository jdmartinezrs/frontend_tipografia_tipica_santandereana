import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, map, of, startWith, Subject, switchMap, tap } from 'rxjs';
import { FontCard } from '../../components/font-card/font-card';
import { CatalogService } from '../../catalog.service';
import { FontItem } from '../../models/font-item';

@Component({
  selector: 'app-fonts-page', imports: [ReactiveFormsModule, FontCard],
  template: `
    <div class="flex h-full min-h-0 flex-col">
      <div class="sticky top-0 z-10 shrink-0 bg-gradient-to-b from-brand-purple to-brand-purple/95 pb-4 pt-1">
        <div class="mx-auto w-full max-w-7xl">
          <p class="mb-2 text-xs font-semibold text-brand-yellow">Visualiza lo que escribas en las diferentes fuentes tipográficas</p>
          <input type="text" [value]="previewText()" placeholder="Escribe algo" aria-label="Texto de vista previa" class="w-full rounded-sm bg-white/20 px-4 py-3 text-xl text-brand-yellow outline-none placeholder:text-brand-yellow/80" (input)="onPreviewInput($event)" />
          <div class="mt-4 max-w-lg">
            <label for="font-search" class="sr-only">Buscar fuente por nombre</label>
            <input id="font-search" type="search" [formControl]="searchControl" placeholder="Buscar fuente por nombre" class="w-full rounded-full bg-white px-4 py-2.5 text-sm text-[#2b1b3d] shadow-md outline-none focus:ring-2 focus:ring-brand-yellow" />
          </div>
        </div>
      </div>

      <div class="min-h-0 flex-1">
        @if (error()) {
          <div class="mx-auto mt-6 max-w-7xl rounded-xl bg-white/10 p-6 text-center text-white"><p role="alert">{{ error() }}</p><button type="button" class="mt-4 rounded-full bg-brand-yellow px-5 py-2 font-semibold text-[#2b1b3d]" (click)="load()">Reintentar</button></div>
        } @else if (!loading() && items().length === 0) {
          <p class="mx-auto mt-6 max-w-7xl text-center text-white" role="status">No hay fuentes disponibles</p>
        } @else {
          <section aria-label="Fuentes disponibles" [class.opacity-50]="loading()" class="mx-auto mt-12 grid w-full max-w-7xl grid-cols-1 content-start gap-5 transition-opacity md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
  readonly q = signal('');
  readonly previewText = signal('ADSO');
  readonly page = signal(0);
  readonly items = signal<FontItem[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly totalPages = signal(1);
  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly pageSize = 12;

  constructor() {
    this.searchControl.valueChanges.pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.q.set(value.trim()); this.page.set(0); this.load();
    });
    this.queryChanges.pipe(
      startWith(void 0), tap(() => { this.loading.set(true); this.error.set(''); }),
      map(() => ({ q: this.q(), page: this.page() })),
      switchMap(({ q, page }) => this.catalog.list(q, page, this.pageSize).pipe(
        catchError((error: unknown) => { this.error.set(this.serverMessage(error)); return of(null); }),
      )), takeUntilDestroyed(this.destroyRef),
    ).subscribe((response) => {
      if (response) { this.items.set(response.content); this.totalPages.set(Math.max(1, response.totalPages)); }
      this.loading.set(false);
    });
  }

  onPreviewInput(event: Event): void { this.previewText.set((event.target as HTMLInputElement).value); }
  load(): void { this.queryChanges.next(); }
  changePage(page: number): void { this.page.set(Math.max(0, page)); this.load(); }
  private serverMessage(error: unknown): string {
    return (error as { error?: { message?: string }; message?: string })?.error?.message ?? (error as { message?: string })?.message ?? 'No se pudieron cargar las fuentes. Inténtalo de nuevo.';
  }
}
