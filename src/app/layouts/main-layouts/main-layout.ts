import { Component, DestroyRef, inject } from '@angular/core';
import { Dialog } from '@angular/cdk/dialog';
import { Router, RouterOutlet } from '@angular/router';
import { ConsentDialog, ConsentDialogData, ConsentDialogResult } from '../../core/components/consent-dialog';
import { IdleService } from '../../core/services/idle.service';
import { PrivacyService } from '../../core/services/privacy.service';
import { AuthService } from '../../features/auth/services/auth.service';
import { MainSidebar } from '../main-layouts/main-sidebar/main-sidebar';
import { MainHeader } from './main-header/main-header';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, MainSidebar, MainHeader],
  templateUrl: './main-layout.html',
})
export class MainLayout {
  private dialog = inject(Dialog);
  private auth = inject(AuthService);
  private router = inject(Router);

  constructor() {
    // RF-06 · El temporizador de inactividad corre mientras se está dentro de la app autenticada.
    const idle = inject(IdleService);
    idle.start();
    inject(DestroyRef).onDestroy(() => idle.stop());

    // RNF-01 RN-4 · Si no aceptó la versión vigente de la política, debe hacerlo antes de seguir.
    inject(PrivacyService).estado().subscribe({
      next: (estado) => { if (estado.requiereAceptar) this.pedirAutorizacion(estado.versionVigente, estado.versionAceptada); },
      error: () => undefined,
    });
  }

  private pedirAutorizacion(version: string, anterior: string | null) {
    const ref = this.dialog.open<ConsentDialogResult, ConsentDialogData, ConsentDialog>(ConsentDialog, {
      data: { version, anterior },
      role: 'alertdialog', ariaModal: true, disableClose: true,
      ariaLabelledBy: 'consent-dialog-title', ariaDescribedBy: 'consent-dialog-description',
      panelClass: 'logout-dialog-panel', backdropClass: 'logout-dialog-backdrop',
      width: 'min(30rem, calc(100vw - 2rem))', maxWidth: 'calc(100vw - 2rem)',
      autoFocus: 'first-tabbable', restoreFocus: true,
    });
    ref.closed.subscribe((resultado) => {
      if (resultado === 'salir') this.auth.logout().subscribe(() => void this.router.navigateByUrl('/auth/login'));
    });
  }
}
