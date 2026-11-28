import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Auth } from '../../../../core/auth/auth';
import { Router } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {

  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(Auth);
  private readonly router = inject(Router);

  private readonly oidc = inject(OidcSecurityService);

  loginForm = this.fb.nonNullable.group(
    {
      email : ['', [Validators.required, Validators.email]],
      password : ['', Validators.required],
    }
  )
  
  
loginWithIdentityServer(): void {
  console.log('IdentityServer login button clicked');

  try {
    this.oidc.authorize();
    console.log('OIDC authorize() called');
  } catch (error) {
    console.error('OIDC authorization error:', error);
  }
}


  isLoading = false;
  errorMessage = '';

  onSubmit()
  {
    if(this.loginForm.invalid)
    {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.authService.login(this.loginForm.getRawValue())
    .subscribe(
      {
        next : () =>
        {
          this.isLoading = false;
          this.router.navigate(['/dashboard']);
        },
        error : error =>
        {
          this.isLoading = false,
          this.errorMessage = error?.error?.message ?? 'Invalid email or password.';
        }
      }
    )
  }
}
