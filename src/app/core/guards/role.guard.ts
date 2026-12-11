import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { AuthService, Rol } from '../../features/auth/services/auth.service';
import { defaultRouteFor } from './role-routing';

function checkRole(roles: unknown) {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = auth.currentUser();
  if (!user) return router.createUrlTree(['/auth/login']);
  if (Array.isArray(roles) && roles.includes(user.rol)) return true;
  return router.parseUrl(defaultRouteFor(user.rol));
}

// Este guard controla la experiencia de navegación; la autorización real sigue en el backend.
export const roleGuard: CanActivateFn = (route) => checkRole(route.data['roles'] as Rol[] | undefined);
export const roleChildGuard: CanActivateChildFn = (child) => checkRole(child.data['roles'] as Rol[] | undefined);
