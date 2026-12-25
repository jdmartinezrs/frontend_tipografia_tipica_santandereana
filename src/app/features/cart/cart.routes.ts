import { Routes } from '@angular/router';

export const CART_ROUTES: Routes = [
  {
    path: '',
    title: 'Mi carrito | Tipografía Típica',
    loadComponent: () => import('./pages/cart-page/cart-page').then((m) => m.CartPage),
  },
];
