import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Dialog } from '@angular/cdk/dialog';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, finalize, map, of, startWith, Subject, switchMap, tap } from 'rxjs';
import { FormField } from '../../../shared/components/form-field/form-field';
import { AppButton } from '../../../shared/components/app-button/app-button';
import { AdminFontsService } from '../admin-fonts.service';
import { AdminFont, FontStatus, PageResponse } from '../admin-fonts.models';
import { AdminFontDialog } from '../components/admin-font-dialog';

@Component({
  standalone: true,
  selector: 'app-admin-fonts-page',
  imports: [ReactiveFormsModule, FormField, AppButton],
  template: `
    <main class="space-y-6">
      <header class="flex flex-wrap items-center justify-between gap-4">
        <h1 class="text-3xl font-bold text-brand-yellow">Fuentes</h1>
        <app-button (click)="openCreate()">+ Agregar Fuente</app-button>
      </header>
      @if (notice()) { <div role="alert" class="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">{{ notice() }}</div> }
      <div class="max-w-xl">
        <app-form-field id="admin-font-search" label="" placeholder="Buscar por nombre de la Fuente" [control]="searchControl" />
      </div>
      <section aria-label="Listado de fuentes" class="overflow-hidden rounded-3xl bg-gradient-to-br from-[#fff1a8] via-[#f7d978] to-[#eabb3d] p-1 shadow-xl">
        <div class="overflow-x-auto rounded-[calc(1.5rem-4px)] bg-white/90 p-4 sm:p-6">
          @if (loading()) {
            <p class="py-12 text-center text-[#352642]" role="status">Cargando fuentes…</p>
          } @else if (error()) {
            <div class="py-10 text-center"><p role="alert" class="mb-4 text-red-800">{{ error() }}</p><app-button (click)="load()">Reintentar</app-button></div>
          } @else if (fonts().length === 0) {
            <p class="py-12 text-center text-[#352642]">No hay fuentes</p>
          } @else {
            <table class="w-full min-w-[620px] border-collapse text-left">
              <thead><tr class="border-b border-[#2b1b3d]/15 text-sm text-[#574965]"><th class="px-4 py-3 font-semibold">Nombre</th><th class="px-4 py-3 font-semibold">Artista</th><th class="px-4 py-3 font-semibold">Estado</th><th class="px-4 py-3 font-semibold">Acciones</th></tr></thead>
              <tbody>
                @for (font of fonts(); track font.id) {
                  <tr class="border-b border-[#2b1b3d]/10 last:border-0">
                    <td class="px-4 py-4 font-semibold">{{ font.nombre }}</td>
                    <td class="px-4 py-4">{{ artistName(font) }}</td>
                    <td class="px-4 py-4"><span class="rounded-full px-3 py-1 text-xs font-semibold" [class]="font.estado === 'PUBLICADA' ? 'rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800' : 'rounded-full bg-gray-200 px-3 py-1 text-xs font-semibold text-gray-700'">{{ font.estado === 'PUBLICADA' ? 'Publicada' : 'Oculta' }}</span></td>
                    <td class="px-4 py-4"><div class="flex flex-wrap gap-2"><button type="button" class="rounded-full border border-[#2b1b3d]/20 px-3 py-1.5 text-sm font-medium hover:bg-[#fff1a8]" (click)="openEdit(font)">Editar</button><button type="button" class="rounded-full bg-[#2b1b3d] px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50" [disabled]="changingId() === font.id" (click)="toggleStatus(font)">{{ changingId() === font.id ? 'Guardando…' : font.estado === 'PUBLICADA' ? 'Ocultar' : 'Publicar' }}</button></div></td>
                  </tr>
                }
              </tbody>
            </table>
            <nav aria-label="Paginación de fuentes" class="mt-5 flex flex-wrap items-center justify-center gap-4 text-sm">
              <button type="button" class="rounded-full border border-[#2b1b3d]/20 px-4 py-2 disabled:opacity-40" [disabled]="page() <= 0" (click)="changePage(page() - 1)">Anterior</button>
              <span>Página {{ page() + 1 }} de {{ totalPages() }}</span>
              <button type="button" class="rounded-full border border-[#2b1b3d]/20 px-4 py-2 disabled:opacity-40" [disabled]="page() + 1 >= totalPages()" (click)="changePage(page() + 1)">Siguiente</button>
            </nav>
          }
        </div>
      </section>
    </main>
  `,
})
export class AdminFontsPage {
  private readonly service = inject(AdminFontsService);
  private readonly dialog = inject(Dialog);
  private readonly destroyRef = inject(DestroyRef);
  private readonly queryChanges = new Subject<void>();
  readonly q = signal('');
  readonly page = signal(0);
  readonly fonts = signal<AdminFont[]>([]);
  readonly totalPages = signal(1);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly changingId = signal<number | null>(null);
  readonly searchControl = new FormControl('', { nonNullable: true });

  constructor() {
    this.searchControl.valueChanges.pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      this.q.set(value.trim()); this.page.set(0); this.load();
    });
    this.queryChanges.pipe(
      startWith(void 0),
      tap(() => { this.loading.set(true); this.error.set(''); }),
      map(() => ({ q: this.q(), page: this.page() })),
      switchMap(({ q, page }) => this.service.list(q, page, 10).pipe(catchError((e) => { this.error.set(this.serverMessage(e)); return of(null); }))),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((response) => {
      if (response) this.applyPage(response);
      this.loading.set(false);
    });
  }

  load(): void { this.queryChanges.next(); }
  changePage(page: number): void { this.page.set(Math.max(0, page)); this.load(); }
  artistName(font: AdminFont): string { return typeof font.artista === 'string' ? font.artista : font.artista?.nombre ?? font.artistaNombre ?? '—'; }

  openCreate(): void { this.openDialog({}); }
  openEdit(font: AdminFont): void { this.openDialog({ fontId: font.id }); }
  private openDialog(data: { fontId?: number }): void {
    const ref = this.dialog.open<boolean>(AdminFontDialog, { data, ariaLabelledBy: 'admin-font-dialog-title', autoFocus: 'first-tabbable', restoreFocus: true, hasBackdrop: true, panelClass: 'admin-font-dialog-panel' });
    ref.closed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((changed) => { if (changed) this.load(); });
  }

  toggleStatus(font: AdminFont): void {
    this.notice.set(''); this.changingId.set(font.id);
    const nextStatus: FontStatus = font.estado === 'PUBLICADA' ? 'OCULTA' : 'PUBLICADA';
    this.service.setStatus(font.id, nextStatus).pipe(finalize(() => this.changingId.set(null)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.load(),
      error: (e) => this.notice.set(this.serverMessage(e)),
    });
  }

  private applyPage(response: PageResponse<AdminFont>): void {
    this.fonts.set(response.content ?? []);
    this.totalPages.set(Math.max(1, response.totalPages ?? 1));
  }
  private serverMessage(error: unknown): string { return (error as { error?: { message?: string }; message?: string })?.error?.message ?? (error as { message?: string })?.message ?? 'No se pudieron cargar las fuentes.'; }
}
