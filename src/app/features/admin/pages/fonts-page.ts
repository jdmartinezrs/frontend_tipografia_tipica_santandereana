import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Dialog } from '@angular/cdk/dialog';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, finalize, map, of, startWith, Subject, switchMap, tap } from 'rxjs';
import { FormField } from '../../../shared/components/form-field/form-field';
import { AppButton } from '../../../shared/components/app-button/app-button';
import { apiErrorMessage } from '../../auth/services/password-recovery.service';
import { AdminFontsService } from '../admin-fonts.service';
import { AdminFont, FontStatus, PageResponse } from '../admin-fonts.models';
import { AdminFontDialog } from '../components/admin-font-dialog';

/** Diez fuentes por página, igual que en Artistas. */
export const FONTS_PAGE_SIZE = 10;

@Component({
  standalone: true,
  selector: 'app-admin-fonts-page',
  imports: [ReactiveFormsModule, FormField, AppButton],
  template: `
    <div class="mx-auto w-full max-w-5xl space-y-5">
      <header class="flex flex-wrap items-center justify-between gap-4">
        <h1 class="text-3xl font-bold text-brand-yellow">Fuentes</h1>
        <app-button (click)="openCreate()">+ Agregar fuente</app-button>
      </header>
      <app-form-field class="block" id="admin-font-search" label="" placeholder="Buscar por nombre de la fuente" [control]="searchControl" />
      @if (notice()) { <p role="alert" class="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-900">{{ notice() }}</p> }
      <section aria-label="Listado de fuentes" class="rounded-3xl bg-gradient-to-b from-brand-yellow to-brand-gold px-4 pt-2 pb-4 text-[#2b1b3d] shadow-xl sm:px-6">
        @if (error()) {
          <div class="py-10 text-center"><p role="alert" class="mb-4 font-semibold text-red-900">{{ error() }}</p><app-button (click)="load()">Reintentar</app-button></div>
        } @else if (loading() && fonts().length === 0) {
          <p class="py-12 text-center" role="status">Cargando fuentes…</p>
        } @else if (fonts().length === 0) {
          <p class="py-12 text-center" role="status">{{ q() ? 'No encontramos fuentes con ese nombre.' : 'Aún no hay fuentes.' }}</p>
        } @else {
          <div class="overflow-x-auto transition-opacity" [class.opacity-60]="loading()">
            <table class="w-full min-w-[640px] border-separate border-spacing-y-1.5 text-left">
              <thead><tr class="text-base">
                <th scope="col" class="px-5 font-medium">Nombre</th><th scope="col" class="px-3 font-medium">Artista</th>
                <th scope="col" class="px-3 font-medium">Estado</th><th scope="col" class="px-3 font-medium">Acciones</th>
              </tr></thead>
              <tbody>
                @for (font of fonts(); track font.id) {
                  <tr class="[&>td]:bg-brand-yellow-soft [&>td]:py-1.5">
                    <td class="max-w-64 truncate rounded-l-xl px-5 text-lg" [title]="font.nombre">{{ font.nombre }}</td>
                    <td class="max-w-48 truncate px-3 text-sm" [title]="artistName(font)">{{ artistName(font) }}</td>
                    <td class="px-3"><span class="inline-block w-20 rounded-full py-1 text-center text-xs font-semibold"
                      [class]="font.estado === 'PUBLICADA' ? 'bg-emerald-700 text-white' : 'bg-gray-300 text-gray-800'">{{ font.estado === 'PUBLICADA' ? 'Publicada' : 'Oculta' }}</span></td>
                    <td class="rounded-r-xl px-3">
                      <div class="flex items-center gap-3 text-sm">
                        <button type="button" class="cursor-pointer rounded-lg bg-brand-yellow px-4 py-1 shadow-sm hover:brightness-95"
                          [attr.aria-label]="'Editar ' + font.nombre" (click)="openEdit(font)">Editar</button>
                        <button type="button" class="cursor-pointer px-1 py-1 font-medium underline-offset-2 hover:underline disabled:opacity-50"
                          [class]="font.estado === 'PUBLICADA' ? 'text-red-700' : 'text-emerald-800'" [disabled]="changingId() === font.id"
                          [attr.aria-label]="(font.estado === 'PUBLICADA' ? 'Ocultar ' : 'Publicar ') + font.nombre"
                          (click)="toggleStatus(font)">{{ changingId() === font.id ? 'Guardando…' : font.estado === 'PUBLICADA' ? 'Ocultar' : 'Publicar' }}</button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <nav aria-label="Paginación de fuentes" class="mt-2 flex flex-wrap items-center justify-center gap-4 text-sm font-medium">
            <button type="button" class="cursor-pointer rounded-full border border-[#2b1b3d]/40 px-4 py-1.5 disabled:cursor-default disabled:opacity-40" [disabled]="page() <= 0 || loading()" (click)="changePage(page() - 1)">Anterior</button>
            <span>Página {{ page() + 1 }} de {{ totalPages() }}</span>
            <button type="button" class="cursor-pointer rounded-full border border-[#2b1b3d]/40 px-4 py-1.5 disabled:cursor-default disabled:opacity-40" [disabled]="page() + 1 >= totalPages() || loading()" (click)="changePage(page() + 1)">Siguiente</button>
          </nav>
        }
      </section>
    </div>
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
      switchMap(({ q, page }) => this.service.list(q, page, FONTS_PAGE_SIZE).pipe(catchError((e: HttpErrorResponse) => { this.error.set(apiErrorMessage(e, 'No se pudieron cargar las fuentes.')); return of(null); }))),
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
    const ref = this.dialog.open<boolean>(AdminFontDialog, { data, ariaLabelledBy: 'admin-font-dialog-title', autoFocus: 'first-tabbable', restoreFocus: true, hasBackdrop: true, panelClass: 'admin-font-dialog-panel', backdropClass: 'logout-dialog-backdrop' });
    ref.closed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((changed) => { if (changed) { if (data.fontId === undefined) this.showNewest(); else this.load(); } });
  }

  /** Lo recién agregado sale primero: vuelve al inicio y sin búsqueda para que se vea. */
  private showNewest(): void { this.q.set(''); this.searchControl.setValue(''); this.changePage(0); }

  toggleStatus(font: AdminFont): void {
    this.notice.set(''); this.changingId.set(font.id);
    const nextStatus: FontStatus = font.estado === 'PUBLICADA' ? 'OCULTA' : 'PUBLICADA';
    this.service.setStatus(font.id, nextStatus).pipe(finalize(() => this.changingId.set(null)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.load(),
      error: (e: HttpErrorResponse) => this.notice.set(apiErrorMessage(e, 'No se pudo cambiar el estado de la fuente.')),
    });
  }

  private applyPage(response: PageResponse<AdminFont>): void {
    this.fonts.set(response.content ?? []);
    this.totalPages.set(Math.max(1, response.totalPages ?? 1));
  }
}
