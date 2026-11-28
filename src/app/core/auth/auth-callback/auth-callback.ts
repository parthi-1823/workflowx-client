
import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { take } from 'rxjs';

@Component({
  selector: 'app-auth-callback',
  standalone: true,
  template: `
    <h3>{{ message }}</h3>
  `
})
export class AuthCallback implements OnInit {

  private readonly oidc = inject(OidcSecurityService);
  private readonly router = inject(Router);

  message = 'Completing sign-in...';

  ngOnInit(): void {
    this.oidc.isAuthenticated$.pipe(
      take(1)
    ).subscribe(result => {

      if (result.isAuthenticated) {
        this.message = 'Sign-in successful';

        this.router.navigate(['/dashboard']);
      } else {
        this.message = 'Authentication failed';

        this.router.navigate(['/login']);
      }
    });
  }
}
