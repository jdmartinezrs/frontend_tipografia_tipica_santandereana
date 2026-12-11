import { Rol } from '../../features/auth/services/auth.service';

export function defaultRouteFor(rol: Rol): string {
  return rol === 'ADMIN' ? '/admin/dashboard' : '/fuentes';
}
