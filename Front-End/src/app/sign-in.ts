import { Component, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-sign-in',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="auth-page">
      <section class="auth-card">
        <a routerLink="/" class="brand">Thomas Cook</a>

        <h1>{{ isRegister ? 'Create your account' : 'Welcome back' }}</h1>

        <p class="subtitle">
          {{
            isRegister
              ? 'Register to manage your hotel bookings.'
              : 'Sign in to view and manage your bookings.'
          }}
        </p>

        <div class="tabs">
          <button
            type="button"
            [class.active]="!isRegister"
            (click)="setMode(false)">
            Sign in
          </button>

          <button
            type="button"
            [class.active]="isRegister"
            (click)="setMode(true)">
            Register
          </button>
        </div>

        <form (ngSubmit)="submit()" #authForm="ngForm">
          <label *ngIf="isRegister" for="fullName">Full name</label>

          <input
            *ngIf="isRegister"
            id="fullName"
            name="fullName"
            [(ngModel)]="fullName"
            placeholder="Enter your full name"
            maxlength="100"
            required />

          <label for="email">Email address</label>

          <input
            id="email"
            name="email"
            type="email"
            [(ngModel)]="email"
            placeholder="you@example.com"
            maxlength="150"
            autocomplete="email"
            required />

          <label for="password">Password</label>

          <input
            id="password"
            name="password"
            type="password"
            [(ngModel)]="password"
            placeholder="At least 8 characters"
            [attr.minlength]="isRegister ? 8 : null"
            maxlength="72"
            [autocomplete]="isRegister ? 'new-password' : 'current-password'"
            required />

          <p class="feedback success" *ngIf="successMessage">
            {{ successMessage }}
          </p>

          <p class="feedback error" *ngIf="errorMessage">
            {{ errorMessage }}
          </p>

          <button
            class="submit-button"
            type="submit"
            [disabled]="submitting || !authForm.valid">
            {{
              submitting
                ? 'Please wait...'
                : (isRegister ? 'Create account' : 'Sign in')
            }}
          </button>
        </form>

        <p class="switch-mode">
          {{ isRegister ? 'Already have an account?' : 'New to Thomas Cook?' }}

          <button type="button" (click)="setMode(!isRegister)">
            {{ isRegister ? 'Sign in' : 'Create an account' }}
          </button>
        </p>

        <a routerLink="/" class="back-link">Back to hotels</a>
      </section>
    </main>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 100%;
      color: #172033;
      font-family: Arial, sans-serif;
    }

    .auth-page {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 32px 16px;
      background: #f3f6fb;
    }

    .auth-card {
      width: 100%;
      max-width: 440px;
      box-sizing: border-box;
      padding: 36px;
      border: 1px solid #e3e8f0;
      border-radius: 18px;
      background: #fff;
      box-shadow: 0 16px 45px rgba(25, 42, 70, 0.08);
    }

    .brand {
      color: #176b87;
      font-size: 20px;
      font-weight: 700;
      text-decoration: none;
    }

    h1 {
      margin: 26px 0 8px;
      font-size: 28px;
    }

    .subtitle {
      margin: 0 0 24px;
      color: #64748b;
      line-height: 1.5;
    }

    .tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      padding: 5px;
      margin-bottom: 24px;
      border-radius: 10px;
      background: #f1f5f9;
    }

    .tabs button {
      padding: 11px;
      border: 0;
      border-radius: 7px;
      background: transparent;
      color: #64748b;
      font-weight: 600;
      cursor: pointer;
    }

    .tabs button.active {
      background: #fff;
      color: #176b87;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
    }

    form {
      display: flex;
      flex-direction: column;
    }

    label {
      margin: 0 0 8px;
      font-size: 14px;
      font-weight: 600;
    }

    input {
      box-sizing: border-box;
      width: 100%;
      margin-bottom: 18px;
      padding: 13px 14px;
      border: 1px solid #cbd5e1;
      border-radius: 9px;
      font: inherit;
    }

    input:focus {
      outline: 2px solid #b9e2ed;
      border-color: #176b87;
    }

    .submit-button {
      margin-top: 4px;
      padding: 14px;
      border: 0;
      border-radius: 9px;
      background: #176b87;
      color: #fff;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
    }

    .submit-button:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .feedback {
      margin: 0 0 16px;
      font-size: 14px;
      line-height: 1.5;
    }

    .success {
      color: #15803d;
    }

    .error {
      color: #b42318;
    }

    .switch-mode {
      margin: 22px 0 0;
      color: #64748b;
      text-align: center;
      font-size: 14px;
    }

    .switch-mode button {
      padding: 0;
      border: 0;
      background: none;
      color: #176b87;
      font: inherit;
      font-weight: 700;
      cursor: pointer;
    }

    .back-link {
      display: block;
      margin-top: 22px;
      color: #64748b;
      text-align: center;
      font-size: 14px;
      text-decoration: none;
    }

    @media (max-width: 480px) {
      .auth-card {
        padding: 26px 22px;
      }
    }
  `]
})
export class SignIn {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);

  isRegister = false;
  fullName = '';
  email = '';
  password = '';
  errorMessage = '';
  successMessage = '';
  submitting = false;

  setMode(register: boolean): void {
    this.isRegister = register;
    this.errorMessage = '';
    this.successMessage = '';
  }

  submit(): void {
    this.errorMessage = '';
    this.successMessage = '';

    const registering = this.isRegister;
    const normalizedEmail = this.email.trim().toLowerCase();

    if (registering && !this.fullName.trim()) {
      this.errorMessage = 'Please enter your full name.';
      return;
    }

    if (!normalizedEmail || !this.password) {
      this.errorMessage = 'Please enter your email and password.';
      return;
    }

    if (registering && this.password.length < 8) {
      this.errorMessage = 'Password must be at least 8 characters.';
      return;
    }

    this.submitting = true;

    const request = registering
      ? this.authService.register({
          fullName: this.fullName.trim(),
          email: normalizedEmail,
          password: this.password
        })
      : this.authService.login({
          email: normalizedEmail,
          password: this.password
        });

    request.subscribe({
      next: (response) => {
        this.submitting = false;

        if (registering) {
          // Registration succeeds; user must sign in separately.
          this.isRegister = false;
          this.password = '';
          this.successMessage =
            response?.message ||
            'Registration successful. Please sign in.';
          this.errorMessage = '';
          this.cdr.markForCheck();
          return;
        }

        this.cdr.markForCheck();

        // Return to the requested page after successful sign-in.
        // Only allow internal app paths, not external URLs.
        const returnUrl =
          this.route.snapshot.queryParamMap.get('returnUrl');

        const destination =
          returnUrl?.startsWith('/') && !returnUrl.startsWith('//')
            ? returnUrl
            : '/my-bookings';

        this.router.navigateByUrl(destination);
      },

      error: (error) => {
        this.errorMessage =
          error?.error?.message ||
          (registering
            ? 'Could not create your account. Please try again.'
            : 'Sign in failed. Check your email and password.');

        this.submitting = false;
        this.cdr.markForCheck();
      }
    });
  }
}