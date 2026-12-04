import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth/auth-service';
import { LoginModalService } from '../services/login-modal/login-modal-service';
import { RegisterModalService } from '../services/register-modal/register-modal-service';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn()) {
    return true;
  }

  return router.parseUrl('/login');
};

export const loginModalGuard: CanActivateFn = () => {
  inject(RegisterModalService).close();
  inject(LoginModalService).open();
  // 'reload' fires NavigationEnd even if we are already on /home (e.g. after sign out).
  return new RedirectCommand(inject(Router).parseUrl('/home'), { onSameUrlNavigation: 'reload' });
};

export const registerModalGuard: CanActivateFn = () => {
  inject(LoginModalService).close();
  inject(RegisterModalService).open();
  return new RedirectCommand(inject(Router).parseUrl('/home'), { onSameUrlNavigation: 'reload' });
};

export const adminGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAdmin()) {
    return true;
  }

  return router.parseUrl('/not-found');
};
