import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { Language } from '../../../core/i18n/translations';
import { ApiErrorService } from '../../../core/services/api-error.service';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

interface DemoAccount {
  labelKey: string;
  roleKey: string;
  email: string;
  password: string;
}

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, IconComponent, SpinnerComponent, TranslatePipe],
  template: `
    <div class="login">
      <aside class="login__brand">
        <div class="brand-top">
          <span class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32">
              <path d="M7 9.5 16 4l9 5.5v7L16 22l-9-5.5Z" fill="none" stroke="currentColor" stroke-width="2" />
              <path d="M10.5 13.2 16 16.5l5.5-3.3M16 16.5V25" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
          </span>
          <div>
            <strong class="brand-top__name">SIE</strong>
            <span class="brand-top__org">SITEX</span>
          </div>
        </div>

        <div class="brand-copy">
          <p class="brand-copy__eyebrow">{{ 'auth.eyebrow' | translate }}</p>
          <h1>{{ 'auth.title' | translate }}</h1>
          <p>{{ 'auth.subtitle' | translate }}</p>

          <div class="brand-stat">
            <span class="brand-stat__icon"><app-icon name="sparkles" [size]="22" /></span>
            <p>{{ 'auth.brandStat' | translate: { count: 7 } }}</p>
          </div>

          <ul class="brand-features">
            <li>
              <span><app-icon name="shield" [size]="18" /></span>
              <div>
                <strong>{{ 'auth.secureAccess' | translate }}</strong>
                <p>{{ 'auth.secureAccessText' | translate }}</p>
              </div>
            </li>
            <li>
              <span><app-icon name="tasks" [size]="18" /></span>
              <div>
                <strong>{{ 'auth.featureTasks' | translate }}</strong>
                <p>{{ 'auth.featureTasksText' | translate }}</p>
              </div>
            </li>
            <li>
              <span><app-icon name="onboarding" [size]="18" /></span>
              <div>
                <strong>{{ 'auth.featureOnboarding' | translate }}</strong>
                <p>{{ 'auth.featureOnboardingText' | translate }}</p>
              </div>
            </li>
          </ul>
        </div>

        <p class="brand-footer">{{ 'auth.copyright' | translate: { year: year } }}</p>
      </aside>

      <main class="login__main">
        <div class="login__topbar">
          <span class="login__org">{{ 'app.organization' | translate }}</span>
          <div class="language-switch" role="group" [attr.aria-label]="'common.language' | translate">
            @for (language of i18n.languages; track language.code) {
              <button
                type="button"
                [class.language-switch__button--active]="language.code === i18n.language()"
                (click)="setLanguage(language.code)"
              >
                {{ language.shortLabel }}
              </button>
            }
          </div>
        </div>

        <section class="login-card">
          <header class="login-card__header">
            <span class="login-card__mark" aria-hidden="true">
              <app-icon name="shield" [size]="22" />
            </span>
            <div>
              <h2>{{ 'auth.signIn' | translate }}</h2>
              <p>{{ 'auth.subtitle' | translate }}</p>
            </div>
          </header>

          @if (error()) {
            <div class="alert alert--danger login-card__alert" role="alert">
              <app-icon name="alert" [size]="17" />
              <span>{{ error() }}</span>
            </div>
          }

          <form class="login-form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="field">
              <label class="label" for="email">{{ 'auth.email' | translate }}</label>
              <div class="input-wrap">
                <span class="input-wrap__icon"><app-icon name="mail" [size]="17" /></span>
                <input
                  id="email"
                  type="email"
                  class="input"
                  formControlName="email"
                  autocomplete="username"
                  inputmode="email"
                  [placeholder]="'auth.emailPlaceholder' | translate"
                  [class.input--invalid]="showError('email')"
                  [attr.aria-invalid]="showError('email')"
                  [attr.aria-describedby]="showError('email') ? 'email-error' : null"
                />
              </div>
              @if (showError('email')) {
                <p class="field-error" id="email-error">
                  @if (form.controls.email.hasError('required')) {
                    {{ 'login.emailRequired' | translate }}
                  } @else {
                    {{ 'login.emailInvalid' | translate }}
                  }
                </p>
              }
            </div>

            <div class="field">
              <label class="label" for="password">{{ 'auth.password' | translate }}</label>
              <div class="input-wrap">
                <span class="input-wrap__icon"><app-icon name="lock" [size]="17" /></span>
                <input
                  id="password"
                  [type]="showPassword() ? 'text' : 'password'"
                  class="input input--password"
                  formControlName="password"
                  autocomplete="current-password"
                  [placeholder]="'auth.passwordPlaceholder' | translate"
                  [class.input--invalid]="showError('password')"
                  [attr.aria-invalid]="showError('password')"
                  [attr.aria-describedby]="showError('password') ? 'password-error' : null"
                />
                <button
                  type="button"
                  class="input-wrap__action"
                  (click)="togglePassword()"
                  [attr.aria-label]="(showPassword() ? 'auth.hidePassword' : 'auth.showPassword') | translate"
                >
                  <app-icon [name]="showPassword() ? 'eye-off' : 'eye'" [size]="17" />
                </button>
              </div>
              @if (showError('password')) {
                <p class="field-error" id="password-error">{{ 'login.passwordRequired' | translate }}</p>
              }
            </div>

            <button type="submit" class="btn btn--primary btn--block login-submit" [disabled]="submitting()">
              @if (submitting()) {
                <app-spinner [size]="16" />
                {{ 'auth.signingIn' | translate }}
              } @else {
                <app-icon name="lock" [size]="16" />
                {{ 'auth.signIn' | translate }}
              }
            </button>
          </form>

          <section class="demo" aria-labelledby="demo-title">
            <div class="demo__heading">
              <h3 id="demo-title">{{ 'auth.demoTitle' | translate }}</h3>
              <p>{{ 'auth.demoHint' | translate }}</p>
            </div>
            <div class="demo__accounts">
              @for (account of demoAccounts; track account.email) {
                <button type="button" class="demo-account" (click)="useDemo(account)">
                  <span class="demo-account__role">{{ account.roleKey | translate }}</span>
                  <span class="demo-account__label">{{ account.labelKey | translate }}</span>
                  <span class="demo-account__email">{{ account.email }}</span>
                  <app-icon name="arrow-right" [size]="15" />
                </button>
              }
            </div>
          </section>
        </section>

        <footer class="login__footer">
          <app-icon name="shield" [size]="14" />
          <span>{{ 'app.footer' | translate }}</span>
        </footer>
      </main>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .login {
        display: grid;
        grid-template-columns: minmax(0, 1.05fr) minmax(28rem, 0.95fr);
        min-height: 100vh;
        background: var(--color-bg);
      }

      .login__brand {
        position: relative;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 2rem;
        padding: clamp(1.6rem, 4vw, 3.2rem);
        overflow: hidden;
        color: #e8f0fc;
        background:
          radial-gradient(circle at 16% 8%, rgba(62, 130, 255, 0.35), transparent 34%),
          radial-gradient(circle at 84% 88%, rgba(13, 143, 140, 0.24), transparent 38%),
          linear-gradient(155deg, #0b1c35 0%, #0a172b 58%, #081222 100%);
      }

      .login__brand::after {
        content: '';
        position: absolute;
        inset: 0;
        background-image: linear-gradient(rgba(255, 255, 255, 0.035) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255, 255, 255, 0.035) 1px, transparent 1px);
        background-size: 3.5rem 3.5rem;
        mask-image: radial-gradient(circle at 70% 30%, black, transparent 74%);
        pointer-events: none;
      }

      .brand-top,
      .brand-copy,
      .brand-footer {
        position: relative;
        z-index: 1;
      }

      .brand-top {
        display: flex;
        align-items: center;
        gap: 0.75rem;
      }

      .brand-mark {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 2.8rem;
        height: 2.8rem;
        border-radius: 0.9rem;
        color: #fff;
        background: linear-gradient(145deg, #3d7bfa, #1d4ed8);
        box-shadow: 0 12px 28px rgba(37, 99, 235, 0.4);
      }

      .brand-mark svg {
        width: 1.9rem;
        height: 1.9rem;
      }

      .brand-top strong {
        display: block;
        color: #fff;
        font-size: 1.2rem;
        font-weight: 750;
        letter-spacing: 0.04em;
        line-height: 1;
      }

      .brand-top__org {
        display: block;
        margin-top: 0.3rem;
        color: #8fa7c8;
        font-size: 0.63rem;
        font-weight: 650;
        letter-spacing: 0.2em;
      }

      .brand-copy {
        max-width: 34rem;
        margin-block: auto;
      }

      .brand-copy__eyebrow {
        margin: 0 0 0.8rem !important;
        color: #8bb6ff !important;
        font-size: 0.7rem !important;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
      }

      .brand-copy h1 {
        margin: 0;
        color: #fff;
        font-size: clamp(1.9rem, 1.4rem + 1.6vw, 2.75rem);
        font-weight: 740;
        line-height: 1.12;
        letter-spacing: -0.045em;
      }

      .brand-copy > p {
        max-width: 31rem;
        margin: 0.9rem 0 0;
        color: #a9bdd8;
        font-size: 0.9rem;
        line-height: 1.7;
      }

      .brand-stat {
        display: flex;
        align-items: center;
        gap: 0.7rem;
        width: fit-content;
        margin-top: 1.6rem;
        padding: 0.6rem 0.9rem;
        border: 1px solid rgba(139, 182, 255, 0.24);
        border-radius: 0.8rem;
        background: rgba(48, 106, 210, 0.16);
      }

      .brand-stat__icon {
        color: #9bc3ff;
      }

      .brand-stat p {
        margin: 0;
        color: #cfe0f8;
        font-size: 0.75rem;
        font-weight: 580;
      }

      .brand-features {
        display: grid;
        gap: 0.85rem;
        margin: 2rem 0 0;
        padding: 0;
        list-style: none;
      }

      .brand-features li {
        display: flex;
        align-items: flex-start;
        gap: 0.65rem;
      }

      .brand-features li > span {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 2.1rem;
        height: 2.1rem;
        flex: 0 0 auto;
        border: 1px solid rgba(255, 255, 255, 0.09);
        border-radius: 0.65rem;
        color: #8fb8ff;
        background: rgba(255, 255, 255, 0.05);
      }

      .brand-features strong {
        display: block;
        color: #dce9fb;
        font-size: 0.78rem;
        font-weight: 640;
      }

      .brand-features p {
        margin: 0.14rem 0 0;
        color: #8299b8;
        font-size: 0.72rem;
        line-height: 1.5;
      }

      .brand-footer {
        margin: 0;
        color: #6f87a7;
        font-size: 0.68rem;
      }

      .login__main {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 1.3rem;
        padding: clamp(1.2rem, 3vw, 2.6rem);
      }

      .login__topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        width: min(100%, 27rem);
        margin-inline: auto;
      }

      .login__org {
        color: var(--color-text-muted);
        font-size: 0.68rem;
        font-weight: 650;
        letter-spacing: 0.11em;
        text-transform: uppercase;
      }

      .language-switch {
        display: inline-flex;
        align-items: center;
        gap: 0.12rem;
        padding: 0.18rem;
        background: var(--color-surface-alt);
        border-radius: 0.55rem;
      }

      .language-switch button {
        min-width: 2.1rem;
        min-height: 1.75rem;
        padding: 0 0.4rem;
        border: 0;
        border-radius: 0.42rem;
        color: var(--color-text-muted);
        background: transparent;
        font-size: 0.64rem;
        font-weight: 700;
        letter-spacing: 0.05em;
      }

      .language-switch button:hover {
        color: var(--color-text);
      }

      .language-switch__button--active {
        color: var(--color-primary) !important;
        background: var(--color-surface) !important;
        box-shadow: var(--shadow-xs);
      }

      .login-card {
        width: min(100%, 27rem);
        margin-inline: auto;
        padding: clamp(1.3rem, 3vw, 1.8rem);
        background: var(--color-surface);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-xl);
        box-shadow: 0 24px 70px rgba(12, 29, 56, 0.11);
      }

      .login-card__header {
        display: flex;
        align-items: flex-start;
        gap: 0.75rem;
        margin-bottom: 1.2rem;
      }

      .login-card__mark {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 2.5rem;
        height: 2.5rem;
        flex: 0 0 auto;
        border-radius: 0.75rem;
        color: var(--color-primary);
        background: var(--color-primary-soft);
      }

      .login-card__header h2 {
        margin: 0;
        font-size: 1.28rem;
        font-weight: 720;
        letter-spacing: -0.03em;
      }

      .login-card__header p {
        margin: 0.28rem 0 0;
        color: var(--color-text-muted);
        font-size: 0.76rem;
        line-height: 1.5;
      }

      .login-card__alert {
        margin-bottom: 1rem;
      }

      .login-form {
        display: flex;
        flex-direction: column;
        gap: 0.95rem;
      }

      .input--password {
        padding-inline-end: 2.5rem;
      }

      .login-submit {
        min-height: 2.7rem;
        margin-top: 0.15rem;
      }

      .demo {
        margin-top: 1.4rem;
        padding-top: 1.1rem;
        border-top: 1px solid var(--color-border);
      }

      .demo__heading h3 {
        margin: 0;
        font-size: 0.77rem;
        font-weight: 680;
      }

      .demo__heading p {
        margin: 0.15rem 0 0.7rem;
        color: var(--color-text-muted);
        font-size: 0.68rem;
      }

      .demo__accounts {
        display: grid;
        gap: 0.35rem;
      }

      .demo-account {
        display: grid;
        grid-template-columns: auto 1fr auto;
        align-items: center;
        gap: 0.15rem 0.6rem;
        width: 100%;
        padding: 0.5rem 0.6rem;
        border: 1px solid var(--color-border);
        border-radius: 0.55rem;
        color: var(--color-text-soft);
        background: var(--color-surface-muted);
        text-align: start;
        transition:
          border-color 0.15s ease,
          background 0.15s ease;
      }

      .demo-account:hover {
        background: var(--color-primary-soft);
        border-color: color-mix(in srgb, var(--color-primary) 24%, var(--color-border));
      }

      .demo-account__role {
        grid-row: 1 / span 2;
        padding: 0.18rem 0.42rem;
        border-radius: 0.35rem;
        color: var(--color-primary);
        background: var(--color-primary-soft);
        font-size: 0.6rem;
        font-weight: 700;
      }

      .demo-account__label {
        font-size: 0.72rem;
        font-weight: 620;
      }

      .demo-account__email {
        grid-column: 2;
        color: var(--color-text-muted);
        font-size: 0.62rem;
      }

      .demo-account app-icon {
        grid-column: 3;
        grid-row: 1 / span 2;
        color: var(--color-text-muted);
      }

      .login__footer {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.4rem;
        color: var(--color-text-muted);
        font-size: 0.65rem;
        text-align: center;
      }

      @media (max-width: 960px) {
        .login {
          grid-template-columns: 1fr;
        }

        .login__brand {
          display: none;
        }

        .login__main {
          min-height: 100vh;
          padding-block: 2rem;
        }
      }

      @media (max-width: 480px) {
        .login__main {
          padding-inline: 0.9rem;
        }

        .login-card {
          padding: 1.1rem;
        }

        .demo-account {
          grid-template-columns: auto 1fr;
        }

        .demo-account app-icon {
          display: none;
        }
      }
    `
  ]
})
export class LoginPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly apiError = inject(ApiErrorService);
  private readonly toast = inject(ToastService);
  readonly i18n = inject(I18nService);
  private readonly formBuilder = inject(FormBuilder);

  readonly year = new Date().getFullYear();
  readonly showPassword = signal(false);
  readonly submitting = signal(false);
  readonly submitted = signal(false);
  readonly error = signal('');

  readonly demoAccounts: DemoAccount[] = [
    {
      labelKey: 'auth.demoAdmin',
      roleKey: 'roles.Admin',
      email: 'admin@sitex.tn',
      password: 'Admin@123!'
    },
    {
      labelKey: 'auth.demoManager',
      roleKey: 'roles.Manager',
      email: 'manager@sitex.tn',
      password: 'Manager@123!'
    },
    {
      labelKey: 'auth.demoEmployee',
      roleKey: 'roles.Employee',
      email: 'employee@sitex.tn',
      password: 'Employee@123!'
    }
  ];

  readonly form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  async submit(): Promise<void> {
    this.submitted.set(true);
    this.error.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    try {
      const credentials = this.form.getRawValue();
      const response = await firstValueFrom(this.auth.login(credentials));
      this.toast.success(
        this.i18n.t('auth.welcomeBack', {
          name: response.user.firstName
        })
      );
      await this.router.navigateByUrl(this.returnUrl());
    } catch (error) {
      this.error.set(this.apiError.message(error, 'auth.invalidCredentials'));
    } finally {
      this.submitting.set(false);
    }
  }

  useDemo(account: DemoAccount): void {
    this.form.setValue({ email: account.email, password: account.password });
    this.error.set('');
    this.form.markAllAsTouched();
  }

  togglePassword(): void {
    this.showPassword.update((value) => !value);
  }

  setLanguage(language: Language): void {
    this.i18n.setLanguage(language);
  }

  showError(controlName: 'email' | 'password'): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.touched || this.submitted());
  }

  private returnUrl(): string {
    const requested = this.route.snapshot.queryParamMap.get('returnUrl');
    if (requested && requested.startsWith('/') && !requested.startsWith('//')) {
      return requested;
    }

    return this.auth.homeUrl();
  }
}