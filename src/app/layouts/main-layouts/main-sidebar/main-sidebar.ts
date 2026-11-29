import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-main-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './main-sidebar.html',
})
export class MainSidebar {
  readonly links = [
    { label: 'Fuentes', path: '/fuentes' },
    { label: 'Artistas', path: '/artistas' },
  ];
}