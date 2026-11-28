import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { OidcSecurityService } from 'angular-auth-oidc-client';

import { LoginRequest } from './models/login-request';
import { LoginResponse } from './models/login-response';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly oidcService = inject(OidcSecurityService);

  private readonly apiUrl = `${environment.workFlowApiUrl}/api/Authentication`;

  private readonly tokenKey = 'workflowx_access_token';
  private readonly refreshTokenKey = 'workflowx_refresh_token';
  private readonly expiresAtKey = 'workflowx_expires_at';

  // Legacy JWT login
  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.apiUrl}/login`, request)
      .pipe(
        tap(response => this.storeTokens(response))
      );
  }

  // Legacy JWT refresh
  refreshToken(): Observable<LoginResponse> {
    const refreshToken = this.getRefreshToken();

    return this.http
      .post<LoginResponse>(`${this.apiUrl}/refresh`, { refreshToken })
      .pipe(
        tap(response => this.storeTokens(response))
      );
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(this.refreshTokenKey);
  }

  private storeTokens(response: LoginResponse): void {
    localStorage.setItem(this.tokenKey, response.accessToken);
    localStorage.setItem(this.refreshTokenKey, response.refreshToken);
    localStorage.setItem(this.expiresAtKey, response.expiresAt);
  }

  // Legacy JWT logout
  logout(): void {
    this.clearLegacyTokens();
    this.router.navigate(['/login']);
  }

  // OIDC logout
  logoutOidc(): void {
    this.clearLegacyTokens();

    this.oidcService.logoff().subscribe({
      error: error => {
        console.error('OIDC logout failed:', error);
      }
    });
  }

  private clearLegacyTokens(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.refreshTokenKey);
    localStorage.removeItem(this.expiresAtKey);
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }
}