import { HttpErrorResponse } from '@angular/common/http';
import { Location } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, map, merge, of, Subject, switchMap, tap } from 'rxjs';
import { UserAvatar } from '../../../../shared/components/user-avatar/user-avatar';
import { CatalogService } from '../../../fonts/catalog.service';
import { FontCard } from '../../../fonts/components/font-card/font-card';
import { FontItem } from '../../../fonts/models/font-item';
import { ArtistProfile, ArtistService } from '../../services/artist.service';

const PAGE_SIZE = 12;

/** RF-10 · Perfil del artista: foto, biografía y sus fuentes publicadas. */
@Component({
  selector: 'app-artist-page',
  imports: [ReactiveFormsModule, FontCard, UserAvatar],
  templateUrl: './artist-page.html',
})
export class ArtistPage {
  private readonly artists = inject(ArtistService);
  private readonly catalog = inject(CatalogService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly retry = new Subject<void>();
  private readonly fontQueries = new Subject<void>();

  readonly artist = signal<ArtistProfile | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly error = signal('');

  readonly fonts = signal<FontItem[]>([]);
  readonly fontsLoading = signal(false);
  readonly fontsError = signal(false);
  readonly q = signal('');
  readonly page = signal(0);
  readonly totalPages = signal(1);
  readonly total = signal(0);
  readonly previewText = signal('ADSO');
  readonly searchControl = new FormControl('', { nonNullable: true });

  constructor() {
    const destroyRef = inject(DestroyRef);
    const id = () => this.route.snapshot.paramMap.get('id') ?? '';

    this.fontQueries.pipe(
      tap(() => { this.fontsLoading.set(true); this.fontsError.set(false); }),
      switchMap(() => this.catalog.list(this.q(), this.page(), PAGE_SIZE, { artistaId: this.artist()!.id }).pipe(
        catchError(() => { this.fontsError.set(true); return of(null); }))),
      takeUntilDestroyed(destroyRef),
    ).subscribe((response) => {
      if (response) {
        this.fonts.set(response.content);
        this.totalPages.set(Math.max(1, response.totalPages));
        this.total.set(response.totalElements ?? response.content.length);
      }
      this.fontsLoading.set(false);
    });

    merge(this.route.paramMap.pipe(map((p) => p.get('id') ?? '')), this.retry.pipe(map(id))).pipe(
      tap(() => { this.loading.set(true); this.notFound.set(false); this.error.set(''); this.artist.set(null); }),
      switchMap((value) => {
        if (!/^\d+$/.test(value)) { this.notFound.set(true); return of(null); }
        return this.artists.getProfile(value).pipe(catchError((e: HttpErrorResponse) => {
          if (e.status === 404) this.notFound.set(true);
          else this.error.set('No se pudo cargar el perfil. Inténtalo de nuevo.');
          return of(null);
        }));
      }),
      takeUntilDestroyed(destroyRef),
    ).subscribe((artist) => {
      this.loading.set(false);
      if (!artist) return;
      this.artist.set(artist);
      this.fonts.set([]);
      this.searchControl.setValue('', { emitEvent: false });
      this.q.set('');
      this.changePage(0);
    });

    this.searchControl.valueChanges.pipe(debounceTime(300), map((v) => v.trim()), distinctUntilChanged(), takeUntilDestroyed(destroyRef))
      .subscribe((value) => { if (this.artist()) { this.q.set(value); this.changePage(0); } });
  }

  reload(): void { this.retry.next(); }
  loadFonts(): void { this.fontQueries.next(); }
  changePage(page: number): void { this.page.set(Math.max(0, page)); this.loadFonts(); }
  onPreview(event: Event): void { this.previewText.set((event.target as HTMLInputElement).value); }

  /** Vuelve a la ficha o al catálogo de donde vino; si el perfil se abrió directamente, va al catálogo. */
  back(): void {
    const state = this.location.getState() as { navigationId?: number } | null;
    if ((state?.navigationId ?? 1) > 1) this.location.back();
    else void this.router.navigateByUrl('/fuentes');
  }
}
