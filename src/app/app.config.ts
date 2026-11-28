import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideAppInitializer,
  inject
} from '@angular/core';

import { provideRouter } from '@angular/router';
import {
  provideHttpClient,
  withInterceptors
} from '@angular/common/http';

import {
  provideAuth,
  OidcSecurityService
} from 'angular-auth-oidc-client';

import { firstValueFrom } from 'rxjs';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { environment } from '../environments/environment';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),

    provideRouter(routes),

    provideHttpClient(
      withInterceptors([authInterceptor])
    ),

    provideAuth({
      config: {
        authority: 'https://localhost:7248',
        redirectUrl: 'http://localhost:4200/auth/callback',
        postLogoutRedirectUri: 'http://localhost:4200/',
        clientId: 'workflowx-angular',
        scope: 'openid profile offline_access users.read',
        responseType: 'code',
        silentRenew: true,
        useRefreshToken: true,
        useRefreshTokenLock: true,
        autoUserInfo: false,
        secureRoutes: [`${environment.workFlowApiUrl}`]
      }
    }),

    provideAppInitializer(() => {
      const oidc = inject(OidcSecurityService);

      return firstValueFrom(oidc.checkAuth());
    })
  ]
};
