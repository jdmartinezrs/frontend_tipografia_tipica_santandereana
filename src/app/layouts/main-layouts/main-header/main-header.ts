import { Component } from '@angular/core';

@Component({
  selector: 'app-main-header',
  templateUrl: './main-header.html',
})
export class MainHeader {
  logout(): void {
    // TODO: conectar con AuthService.logout() y navegar a /auth/login
  }
}