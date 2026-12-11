import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../../features/auth/services/auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const loginTree = () => router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } });

  if (!auth.accessToken()) return loginTree();
  if (auth.currentUser()) return true;

  return auth.loadCurrentUser().pipe(
    map(() => true),
    catchError(() => of(loginTree())),
  );
};
