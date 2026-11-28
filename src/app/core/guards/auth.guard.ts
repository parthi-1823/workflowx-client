
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map, take } from 'rxjs';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { Auth } from '../auth/auth';

export const authGuard: CanActivateFn = (_route, state) => {

  const router = inject(Router);
  const oidc = inject(OidcSecurityService);
  const auth = inject(Auth);

  return oidc.isAuthenticated$.pipe(
    take(1),
    map(result => {

      // Flow 1: OIDC authentication
      if (result.isAuthenticated) {
        console.log('Authenticated using OIDC');
        return true;
      }

      // Flow 2: Legacy JWT authentication
      if (auth.isAuthenticated()) {
        console.log('Authenticated using legacy JWT');
        return true;
      }

      // Neither authentication method succeeded.
      return router.createUrlTree(['/login'], {
        queryParams: {
          returnUrl: state.url
        }
      });
    })
  );
};
