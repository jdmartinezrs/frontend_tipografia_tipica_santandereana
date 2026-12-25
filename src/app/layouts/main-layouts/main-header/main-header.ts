import { Component, effect, inject, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { UserAvatar } from '../../../shared/components/user-avatar/user-avatar';
import { Dialog } from '@angular/cdk/dialog';
import { AuthService } from '../../../features/auth/services/auth.service';
import { CartService } from '../../../features/cart/services/cart.service';
import { LogoutConfirmDialog } from '../../../features/auth/components/logout-confirm-dialog/logout-confirm-dialog';

@Component({
  selector: 'app-main-header',
  imports: [RouterLink, UserAvatar],
  templateUrl: './main-header.html',
})
export class MainHeader {
  private auth = inject(AuthService);
  private router = inject(Router);
  private dialog = inject(Dialog);

  readonly currentUser = this.auth.currentUser;
  readonly isCliente = this.auth.isCliente;
  private readonly cart = inject(CartService);
  readonly fontCount = this.cart.fontCount;

  constructor() {
    // RF-12 · Cada cliente ve su propio carrito; al cambiar o cerrar la sesión se olvida el anterior.
    let userId: number | null = null;
    effect(() => {
      const id = this.isCliente() ? (this.currentUser()?.usuarioId ?? null) : null;
      if (id === userId) return;
      userId = id;
      untracked(() => { this.cart.clear(); if (id !== null) this.cart.load().subscribe({ error: () => undefined }); });
    });
  }

  confirmLogout(): void {
    const dialogRef = this.dialog.open<boolean>(LogoutConfirmDialog, {
      role: 'alertdialog',
      ariaModal: true,
      ariaLabelledBy: 'logout-dialog-title',
      ariaDescribedBy: 'logout-dialog-description',
      panelClass: 'logout-dialog-panel',
      backdropClass: 'logout-dialog-backdrop',
      width: 'min(28rem, calc(100vw - 2rem))',
      maxWidth: 'calc(100vw - 2rem)',
      autoFocus: 'first-tabbable',
      restoreFocus: true,
    });

    dialogRef.closed.subscribe((confirmed) => {
      if (!confirmed) return;

      this.auth.logout().subscribe(() => {
        void this.router.navigateByUrl('/auth/login');
      });
    });
  }
}
