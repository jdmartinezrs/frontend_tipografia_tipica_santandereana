import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../features/auth/services/auth.service';

@Component({
  selector: 'app-main-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './main-sidebar.html',
})
export class MainSidebar {
  private readonly auth = inject(AuthService);
  readonly isCliente = computed(() => this.auth.currentUser()?.rol === 'CLIENTE');
  readonly links = computed(() => {
    const rol = this.auth.currentUser()?.rol;
    if (rol === 'CLIENTE') return [
      { label: 'Fuentes', path: '/fuentes' },
      { label: 'Mis fuentes', path: '/mis-fuentes' },
    ];
    if (rol === 'ADMIN') return [
      { label: 'Dashboard', path: '/admin/dashboard' },
      { label: 'Fuentes', path: '/admin/fuentes' },
      { label: 'Artistas', path: '/admin/artistas' },
      { label: 'Cupones', path: '/admin/cupones' },
    ];
    return [];
  });
}
