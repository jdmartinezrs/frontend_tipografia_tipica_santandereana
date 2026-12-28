import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { defaultRouteGuard } from './core/guards/default-route.guard';
import { roleChildGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: 'auth',
    title: 'Acceso | Tipografía Típica de Santander',
    loadComponent: () => import('./layouts/auth-layout/auth-layout').then((m) => m.AuthLayout),
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    // RNF-01 RN-11 · Política de tratamiento de datos, pública.
    path: 'legal',
    loadComponent: () => import('./layouts/auth-layout/auth-layout').then((m) => m.AuthLayout),
    children: [
      {
        path: 'tratamiento-datos',
        title: 'Tratamiento de datos personales | Tipografía Típica',
        loadComponent: () => import('./features/legal/pages/privacy-policy-page').then((m) => m.PrivacyPolicyPage),
      },
    ],
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layouts/main-layouts/main-layout').then((m) => m.MainLayout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        canActivate: [defaultRouteGuard],
        loadComponent: () => import('./core/pages/route-redirect-page').then((m) => m.RouteRedirectPage),
      },
      {
        path: '',
        canActivateChild: [roleChildGuard],
        data: { roles: ['CLIENTE'] },
        children: [
          { path: 'fuentes', loadChildren: () => import('./features/fonts/fonts.routes').then((m) => m.FONTS_ROUTES) },
          { path: 'artistas', loadChildren: () => import('./features/artists/artists.routes').then((m) => m.ARTISTS_ROUTES) },
          { path: 'carrito', loadChildren: () => import('./features/cart/cart.routes').then((m) => m.CART_ROUTES) },
          { path: 'mis-fuentes', title: 'Mis fuentes | Tipografía Típica', loadComponent: () => import('./features/library/my-fonts-page').then((m) => m.MyFontsPage) },
          { path: 'settings', title: 'Configuración | Tipografía Típica', loadComponent: () => import('./features/settings/pages/settings-page/settings-page').then((m) => m.SettingsPage) },
        ],
      },
      {
        path: 'admin',
        canActivateChild: [roleChildGuard],
        data: { roles: ['ADMIN'] },
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
          { path: 'dashboard', loadComponent: () => import('./features/admin/pages/dashboard-page').then((m) => m.AdminDashboardPage) },
          { path: 'fuentes', loadComponent: () => import('./features/admin/pages/fonts-page').then((m) => m.AdminFontsPage) },
          { path: 'artistas', loadComponent: () => import('./features/admin/pages/artists-page').then((m) => m.AdminArtistsPage) },
          { path: 'cupones', loadComponent: () => import('./features/admin/pages/coupons-page').then((m) => m.AdminCouponsPage) },
        ],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
