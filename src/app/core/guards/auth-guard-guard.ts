import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth';
import { inject } from '@angular/core';

export const authGuardGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const { data } = await authService.supabase.auth.getSession();
  if (data.session) {
    return true;
  }

  return router.createUrlTree(['/login']);
};