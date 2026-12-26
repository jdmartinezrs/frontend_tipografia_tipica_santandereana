import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Dialog } from '@angular/cdk/dialog';
import { NgTemplateOutlet } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, map, merge, of, Subject, switchMap, tap } from 'rxjs';
import { formatPrice, priceOrFree } from '../../../../shared/utils/price';
import { apiErrorMessage } from '../../../auth/services/password-recovery.service';
import { AlreadyInCartData, AlreadyInCartDialog } from '../../../cart/components/already-in-cart-dialog';
import { CartService } from '../../../cart/services/cart.service';
import { CatalogService } from '../../catalog.service';
import { FontDetail, LicenseOption, Variante, WeightOption } from '../../models/font-item';
import { FontLoader, previewFamily } from '../../services/font-loader.service';

const SAMPLE = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';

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
  private readonly router = inject(Router);
  private readonly cart = inject(CartService);
  private readonly dialog = inject(Dialog);
  private readonly retry = new Subject<void>();

  readonly font = signal<FontDetail | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly error = signal('');
  readonly text = signal('');
  readonly notice = signal('');
  readonly adding = signal(false);
  readonly cartError = signal('');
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
  /** RF-12 RN-12 · Todos los pesos cuentan como familia, salvo que esta cueste más que por separado. */
  readonly completesFamily = computed(() => {
    const family = this.font()?.familia;
    return !!family && family.precio <= family.sumaPesos && this.weights().every((w) => this.selectedIds().has(w.id));
  });
  private readonly selected = computed(() => this.weights().filter((w) => this.selectedIds().has(w.id)));
  /** Lo que costarían los pesos elegidos comprados por separado. */
  readonly separateTotal = computed(() => this.selected().reduce((sum, w) => sum + w.precio + this.extra(), 0));
  readonly selectedTotal = computed(() => (this.completesFamily() ? this.familyTotal() : this.separateTotal()));
  /** Cuánto se ahorra llevando la familia en vez de los pesos elegidos (0 si no conviene). */
  readonly familyIsCheaperBy = computed(() => (this.font()?.familia ? Math.max(0, this.selectedTotal() - this.familyTotal()) : 0));
  /** RF-14 · Los pesos elegidos ya cuestan igual o más que la familia. */
  readonly suggestsFamily = computed(() => {
    const family = this.font()?.familia;
    return !!family && !this.completesFamily()
      && (this.familyIsCheaperBy() > 0 || this.selected().reduce((sum, w) => sum + w.precio, 0) >= family.precio);
  });

  constructor() {
    const slug$ = this.route.paramMap.pipe(map((params) => params.get('slug') ?? ''));
    merge(slug$, this.retry.pipe(map(() => this.route.snapshot.paramMap.get('slug') ?? ''))).pipe(
      tap(() => { this.loading.set(true); this.notFound.set(false); this.error.set(''); this.clearNotice(); this.font.set(null); }),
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
  readonly price = formatPrice;
  readonly priceOrFree = priceOrFree;
  weightName(w: Variante): string { return `${w.peso}${w.estilo === 'ITALICA' ? ' Cursiva' : ''}`; }
  licenseName(l: LicenseOption): string { return l.tipo.charAt(0) + l.tipo.slice(1).toLowerCase(); }
  sampleFamily(w: WeightOption): string { const f = this.families()[w.id]; return f ? `"${f}", sans-serif` : 'sans-serif'; }
  sampleFailed(w: WeightOption): boolean { return this.families()[w.id] === null; }

  toggle(id: number): void {
    const next = new Set(this.selectedIds());
    if (!next.delete(id)) next.add(id);
    this.selectedIds.set(next);
    this.clearNotice();
  }

  chooseLicense(id: number): void { this.licenseId.set(id); this.clearNotice(); }

  /** RF-12 y RF-13 · Envía solo identificadores; el servidor pone los precios. "Comprar ahora" abre el carrito. */
  addToCart(wholeFamily: boolean, buyNow: boolean): void {
    const family = wholeFamily || this.completesFamily();
    const font = this.font();
    const licenciaId = this.licenseId();
    if (!font || licenciaId === null || this.adding()) return;
    this.clearNotice();
    if (!this.warnIfInCart(font, family, buyNow)) this.sendToCart(font, family, licenciaId, buyNow);
  }

  /** RN-13 · Si todo lo elegido ya está en el carrito, lo avisa en vez de volver a añadirlo. Devuelve si se encargó. */
  private warnIfInCart(font: FontDetail, family: boolean, buyNow: boolean): boolean {
    const items = this.cart.cart()?.items.filter((i) => i.tipografiaId === font.id) ?? [];
    const familyItem = items.find((i) => i.tipo === 'FAMILIA');
    const selected = this.selectedIds();
    const weightItems = items.filter((i) => i.tipo === 'PESO' && i.pesos.some((w) => selected.has(w.id)));
    if (!familyItem && (family || !selected.size || weightItems.length < selected.size)) return false;

    const includedInFamily = !!familyItem && !family;
    if (buyNow && !includedInFamily) { void this.router.navigateByUrl('/carrito'); return true; }

    const mensaje = includedInFamily ? `Tienes la familia completa de ${font.nombre}, que ya incluye todos sus pesos.`
      : familyItem ? `Ya agregaste la familia completa de ${font.nombre}.`
      : weightItems.length > 1 ? `Ya agregaste estos pesos de ${font.nombre}.`
      : `Ya agregaste ${font.nombre} ${this.weightName(weightItems[0].pesos[0])}.`;
    this.dialog.open<boolean, AlreadyInCartData, AlreadyInCartDialog>(AlreadyInCartDialog, {
      data: { mensaje }, ariaModal: true, ariaLabelledBy: 'already-in-cart-title', ariaDescribedBy: 'already-in-cart-description',
      panelClass: 'logout-dialog-panel', backdropClass: 'logout-dialog-backdrop',
      width: 'min(28rem, calc(100vw - 2rem))', maxWidth: 'calc(100vw - 2rem)', autoFocus: 'first-tabbable', restoreFocus: true,
    }).closed.subscribe((openCart) => { if (openCart) void this.router.navigateByUrl('/carrito'); });
    return true;
  }

  private sendToCart(font: FontDetail, family: boolean, licenciaId: number, buyNow: boolean): void {
    const replaces = family && !!this.cart.cart()?.items.some((i) => i.tipografiaId === font.id && i.tipo === 'PESO');
    this.adding.set(true);
    this.cart.add({ tipografiaId: font.id, licenciaId, ...(family ? { familia: true as const } : { varianteIds: [...this.selectedIds()] }) }).subscribe({
      next: (cart) => {
        this.adding.set(false);
        const completed = !family && cart.items.some((i) => i.tipografiaId === font.id && i.tipo === 'FAMILIA');
        if (buyNow) void this.router.navigateByUrl('/carrito');
        else if (completed) this.notice.set('Con estos pesos completaste la familia: ahora la llevas a precio de familia.');
        else this.notice.set(replaces ? 'La familia completa reemplazó los pesos sueltos que tenías en el carrito.' : 'Añadido al carrito.');
      },
      error: (e: HttpErrorResponse) => { this.adding.set(false); this.cartError.set(apiErrorMessage(e, 'No se pudo añadir al carrito. Inténtalo de nuevo.')); },
    });
  }

  private clearNotice(): void { this.notice.set(''); this.cartError.set(''); }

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
