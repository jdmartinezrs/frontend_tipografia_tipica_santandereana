import { Routes } from '@angular/router';

export const FONTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/fonts-page/fonts-page').then((m) => m.FontsPage),
  },
];