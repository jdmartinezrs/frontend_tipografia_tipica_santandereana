import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Dialog } from '@angular/cdk/dialog';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, finalize, map, of, startWith, Subject, switchMap, tap } from 'rxjs';
import { AppButton } from '../../../shared/components/app-button/app-button';
import { FormField } from '../../../shared/components/form-field/form-field';
import { apiErrorMessage } from '../../auth/services/password-recovery.service';
import { AdminArtistRow, AdminArtistsService } from '../admin-artists.service';
import { AdminArtistDialog } from '../components/admin-artist-dialog';

/** RF-10 RN-5 · Diez artistas por página, en filas compactas para desplazarse lo menos posible. */
export const ARTISTS_PAGE_SIZE = 10;

@Component({
  selector: 'app-admin-artists-page',
  imports: [ReactiveFormsModule, FormField, AppButton],
  template: `
    <div class="mx-auto w-full max-w-5xl space-y-5">
      <header class="flex flex-wrap items-center justify-between gap-4">
        <h1 class="text-3xl font-bold text-brand-yellow">Artistas</h1>
        <app-button (click)="openDialog(null)">+ Agregar artista</app-button>
      </header>
      <app-form-field class="block" id="admin-artist-search" label="" placeholder="Buscar por nombre del artista" [control]="searchControl" />
      @if (notice(); as n) {
        <p [attr.role]="n.error ? 'alert' : 'status'" class="rounded-xl px-4 py-3 text-sm"
          [class]="n.error ? 'bg-red-50 text-red-900' : 'bg-white/15 text-white'">{{ n.text }}</p>
      }
      <section aria-label="Listado de artistas" class="rounded-3xl bg-gradient-to-b from-brand-yellow to-brand-gold px-4 pt-2 pb-4 text-[#2b1b3d] shadow-xl sm:px-6">
        @if (error()) {
          <div class="py-10 text-center"><p role="alert" class="mb-4 font-semibold text-red-900">{{ error() }}</p><app-button (click)="load()">Reintentar</app-button></div>
        } @else if (loading() && artists().length === 0) {
          <p class="py-12 text-center" role="status">Cargando artistas…</p>
        } @else if (artists().length === 0) {
          <p class="py-12 text-center" role="status">{{ q() ? 'No encontramos artistas con ese nombre.' : 'Aún no hay artistas.' }}</p>
        } @else {
          <div class="overflow-x-auto transition-opacity" [class.opacity-60]="loading()">
            <table class="w-full min-w-[640px] border-separate border-spacing-y-1.5 text-left">
              <thead><tr class="text-base">
                <th scope="col" class="px-5 font-medium">Nombre</th><th scope="col" class="px-3 font-medium">Cant. fuentes</th>
                <th scope="col" class="px-3 font-medium">Estado</th><th scope="col" class="px-3 font-medium">Acciones</th>
              </tr></thead>
              <tbody>
                @for (a of artists(); track a.id) {
                  <tr class="[&>td]:bg-brand-yellow-soft [&>td]:py-1.5">
                    <td class="max-w-64 truncate rounded-l-xl px-5 text-lg" [title]="a.nombre">{{ a.nombre }}</td>
                    <td class="px-3 text-sm">{{ a.totalFuentes }} {{ a.totalFuentes === 1 ? 'fuente' : 'fuentes' }}</td>
                    <td class="px-3"><span class="inline-block w-20 rounded-full py-1 text-center text-xs font-semibold"
                      [class]="a.estado === 'ACTIVO' ? 'bg-emerald-700 text-white' : 'bg-gray-300 text-gray-800'">{{ a.estado === 'ACTIVO' ? 'Activo' : 'Inactivo' }}</span></td>
                    <td class="rounded-r-xl px-3">
                      <div class="flex items-center gap-3 text-sm">
                        <button type="button" class="cursor-pointer rounded-lg bg-brand-yellow px-4 py-1 shadow-sm hover:brightness-95"
                          [attr.aria-label]="'Editar ' + a.nombre" (click)="openDialog(a.id)">Editar</button>
                        <button type="button" class="cursor-pointer px-1 py-1 font-medium underline-offset-2 hover:underline disabled:opacity-50"
                          [class]="a.estado === 'ACTIVO' ? 'text-red-700' : 'text-emerald-800'" [disabled]="changingId() === a.id"
                          [attr.aria-label]="(a.estado === 'ACTIVO' ? 'Desactivar ' : 'Activar ') + a.nombre"
                          (click)="toggleStatus(a)">{{ changingId() === a.id ? 'Guardando…' : a.estado === 'ACTIVO' ? 'Desactivar' : 'Activar' }}</button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <nav aria-label="Paginación de artistas" class="mt-2 flex flex-wrap items-center justify-center gap-4 text-sm font-medium">
            <button type="button" class="cursor-pointer rounded-full border border-[#2b1b3d]/40 px-4 py-1.5 disabled:cursor-default disabled:opacity-40" [disabled]="page() <= 0 || loading()" (click)="changePage(page() - 1)">Anterior</button>
            <span>Página {{ page() + 1 }} de {{ totalPages() }}</span>
            <button type="button" class="cursor-pointer rounded-full border border-[#2b1b3d]/40 px-4 py-1.5 disabled:cursor-default disabled:opacity-40" [disabled]="page() + 1 >= totalPages() || loading()" (click)="changePage(page() + 1)">Siguiente</button>
          </nav>
        }
      </section>
    </div>
  `,
})
export class AdminArtistsPage {
  private readonly service = inject(AdminArtistsService);
  private readonly dialog = inject(Dialog);
  private readonly destroyRef = inject(DestroyRef);
  private readonly queries = new Subject<void>();
  readonly q = signal('');
  readonly page = signal(0);
  readonly artists = signal<AdminArtistRow[]>([]);
  readonly totalPages = signal(1);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly notice = signal<{ text: string; error: boolean } | null>(null);
  readonly changingId = signal<number | null>(null);
  readonly searchControl = new FormControl('', { nonNullable: true });

  constructor() {
    this.searchControl.valueChanges.pipe(debounceTime(300), map((v) => v.trim()), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => { this.q.set(value); this.changePage(0); });
    this.queries.pipe(
      startWith(void 0),
      tap(() => { this.loading.set(true); this.error.set(''); }),
      switchMap(() => this.service.list(this.q(), this.page(), ARTISTS_PAGE_SIZE).pipe(
        catchError((e: HttpErrorResponse) => { this.error.set(apiErrorMessage(e, 'No se pudieron cargar los artistas.')); return of(null); }))),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((response) => {
      if (response) { this.artists.set(response.items); this.totalPages.set(Math.max(1, response.totalPages)); }
      this.loading.set(false);
    });
  }

  load(): void { this.queries.next(); }
  changePage(page: number): void { this.page.set(Math.max(0, page)); this.load(); }

  /** Lo recién agregado sale primero: vuelve al inicio y sin búsqueda para que se vea. */
  private showNewest(): void { this.q.set(''); this.searchControl.setValue(''); this.changePage(0); }

  openDialog(artistId: number | null): void {
    const ref = this.dialog.open<string>(AdminArtistDialog, {
      data: { artistId }, role: 'dialog', ariaModal: true, ariaLabelledBy: 'admin-artist-dialog-title',
      autoFocus: 'first-tabbable', restoreFocus: true, maxWidth: 'calc(100vw - 2rem)',
      panelClass: 'logout-dialog-panel', backdropClass: 'logout-dialog-backdrop',
    });
    ref.closed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((message) => {
      if (message) { this.notice.set({ text: message, error: false }); if (artistId === null) this.showNewest(); else this.load(); }
    });
  }

  /** RN-10 · Al desactivar se avisa qué deja de verse en el catálogo. */
  toggleStatus(artist: AdminArtistRow): void {
    const next = artist.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    this.notice.set(null);
    this.changingId.set(artist.id);
    this.service.setStatus(artist.id, next).pipe(finalize(() => this.changingId.set(null)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.notice.set({ error: false, text: next === 'INACTIVO'
          ? `${artist.nombre} quedó inactivo. Su perfil y sus fuentes ya no se ven en el catálogo.`
          : `${artist.nombre} quedó activo. Su perfil y sus fuentes publicadas vuelven a verse en el catálogo.` });
        this.load();
      },
      error: (e: HttpErrorResponse) => this.notice.set({ error: true, text: apiErrorMessage(e, 'No se pudo cambiar el estado del artista.') }),
    });
  }
}
