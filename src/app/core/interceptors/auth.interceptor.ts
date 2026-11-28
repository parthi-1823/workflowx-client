import {
  HttpContextToken,
  HttpErrorResponse,
  HttpEvent,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest
} from '@angular/common/http';

import { inject } from '@angular/core';

import {
  BehaviorSubject,
  catchError,
  filter,
  finalize,
  Observable,
  switchMap,
  take,
  throwError
} from 'rxjs';

import { Auth } from '../auth/auth';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { environment } from '../../../environments/environment';

export const RETRIED_AFTER_REFRESH =
  new HttpContextToken<boolean>(() => false);

let isRefreshing = false;

const refreshTokenSubject =
  new BehaviorSubject<string | null>(null);

const IDENTITY_SERVER_URL = 'https://localhost:7248';
const WORKFLOWX_API_URL = `${environment.workFlowApiUrl}`;

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const authService = inject(Auth);
  const oidcService = inject(OidcSecurityService);

  // 1. Do not intercept IdentityServer requests.
  if (
    req.url === IDENTITY_SERVER_URL ||
    req.url.startsWith(`${IDENTITY_SERVER_URL}/`)
  ) {
    return next(req);
  }

  // 2. Do not intercept legacy login and refresh requests.
  if (
    req.url.includes('/Authentication/login') ||
    req.url.includes('/Authentication/refresh')
  ) {
    return next(req);
  }

  // 3. WorkFlowX.API supports both authentication methods.
  if (
    req.url === WORKFLOWX_API_URL ||
    req.url.startsWith(`${WORKFLOWX_API_URL}/`)
  ) {

    const legacyToken = authService.getToken();

    // Legacy JWT login takes priority when a legacy token exists.
    if (legacyToken) {
      return handleLegacyRequest(req, next, authService);
    }

    // Otherwise, use the OIDC access token.
    return oidcService.getAccessToken().pipe(
      switchMap(accessToken => {

        if (!accessToken) {
          console.warn('No OIDC or legacy access token available.');

          return throwError(() =>
            new Error('Authentication is required.')
          );
        }

        const oidcRequest = req.clone({
          setHeaders: {
            Authorization: `Bearer ${accessToken}`
          }
        });

        // OIDC renewal is managed by angular-auth-oidc-client.
        return next(oidcRequest);
      })
    );
  }

  // 4. Other services use legacy JWT authentication.
  return handleLegacyRequest(req, next, authService);
};


// Handle legacy JWT requests and 401 responses.
function handleLegacyRequest(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
  auth: Auth
): Observable<HttpEvent<unknown>> {

  const accessToken = auth.getToken();

  const authRequest = accessToken
    ? addToken(req, accessToken)
    : req;

  return next(authRequest).pipe(
    catchError((error: HttpErrorResponse) => {

      if (error.status !== 401) {
        return throwError(() => error);
      }

      if (req.context.get(RETRIED_AFTER_REFRESH)) {
        auth.logout();
        return throwError(() => error);
      }

      return handle401Error(req, next, auth);
    })
  );
}


// Attach legacy JWT.
function addToken(
  request: HttpRequest<unknown>,
  token: string
): HttpRequest<unknown> {

  return request.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });
}


// Refresh legacy JWT when the access token expires.
function handle401Error(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
  auth: Auth
): Observable<HttpEvent<unknown>> {

  // Do not attempt refresh if there is no refresh token.
  if (!auth.getRefreshToken()) {
    auth.logout();
    return throwError(() =>
      new Error('Legacy refresh token is unavailable.')
    );
  }

  if (!isRefreshing) {

    isRefreshing = true;
    refreshTokenSubject.next(null);

    return auth.refreshToken().pipe(

      switchMap(response => {

        refreshTokenSubject.next(response.accessToken);

        const retryRequest = addToken(
          req.clone({
            context: req.context.set(RETRIED_AFTER_REFRESH, true)
          }),
          response.accessToken
        );

        return next(retryRequest);
      }),

      catchError(error => {

        // Release requests waiting for the refresh operation.
        refreshTokenSubject.next('');

        // Only clear the legacy session.
        auth.logout();

        return throwError(() => error);
      }),

      finalize(() => {
        isRefreshing = false;
      })
    );
  }

  // Wait for the ongoing refresh request.
  return refreshTokenSubject.pipe(
    filter((token): token is string => token !== null),
    take(1),

    switchMap(token => {

      if (!token) {
        return throwError(() =>
          new Error('Legacy token refresh failed.')
        );
      }

      const retryRequest = addToken(
        req.clone({
          context: req.context.set(RETRIED_AFTER_REFRESH, true)
        }),
        token
      );

      return next(retryRequest).pipe(
        catchError(error => {

          if (
            error instanceof HttpErrorResponse &&
            error.status === 401
          ) {
            auth.logout();
          }

          return throwError(() => error);
        })
      );
    })
  );
}