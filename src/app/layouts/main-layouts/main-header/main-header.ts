import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../features/auth/services/auth.service';

@Component({
  selector: 'app-main-header',
  templateUrl: './main-header.html',
})
export class MainHeader {
  private auth = inject(AuthService);
  private router = inject(Router);

  logout(): void {
    this.auth.logout().subscribe(() => {
      void this.router.navigateByUrl('/auth/login');
    });
  }
}
