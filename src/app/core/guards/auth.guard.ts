import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../features/auth/services/auth.service';
import { inactividadVencida, limiteInactividadMs } from '../services/session-keys';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const loginTree = () => router.createUrlTree(['/auth/login'], { queryParams: { returnUrl: state.url } });

  if (!auth.accessToken()) return loginTree();
  // RF-06 RN-10 · Al volver con una sesión guardada (pestaña nueva, navegador reabierto) tras el límite.
  if (inactividadVencida(limiteInactividadMs(environment.idleMinutes))) {
    auth.endSession('inactividad');
    return router.createUrlTree(['/auth/login'], { queryParams: { motivo: 'inactividad' } });
  }
  if (auth.currentUser()) return true;

  return auth.loadCurrentUser().pipe(
    map(() => true),
    catchError(() => of(loginTree())),
  );
};
