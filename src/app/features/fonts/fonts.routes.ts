import { Routes } from '@angular/router';

export const FONTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/fonts-page/fonts-page').then((m) => m.FontsPage),
  },
  {
    path: ':slug',
    title: 'Detalle de fuente | Tipografía Típica',
    loadComponent: () => import('./pages/font-detail-page/font-detail-page').then((m) => m.FontDetailPage),
  },
];