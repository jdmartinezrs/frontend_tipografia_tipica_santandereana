import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../features/auth/services/auth.service';
import { defaultRouteFor } from './role-routing';

export const defaultRouteGuard: CanActivateFn = () => {
  const user = inject(AuthService).currentUser();
  return inject(Router).parseUrl(user ? defaultRouteFor(user.rol) : '/auth/login');
};
