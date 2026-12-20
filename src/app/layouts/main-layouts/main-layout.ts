import { Component, DestroyRef, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { IdleService } from '../../core/services/idle.service';
import { MainSidebar } from '../main-layouts/main-sidebar/main-sidebar';
import { MainHeader } from './main-header/main-header';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, MainSidebar, MainHeader],
  templateUrl: './main-layout.html',
})
export class MainLayout {
  constructor() {
    // RF-06 · El temporizador de inactividad corre mientras se está dentro de la app autenticada.
    const idle = inject(IdleService);
    idle.start();
    inject(DestroyRef).onDestroy(() => idle.stop());
  }
}
