import { Routes } from '@angular/router';

export const ARTISTS_ROUTES: Routes = [
  {
    path: ':id',
    title: 'Perfil del artista | Tipografía Típica',
    loadComponent: () => import('./pages/artist-page/artist-page').then((m) => m.ArtistPage),
  },
];
