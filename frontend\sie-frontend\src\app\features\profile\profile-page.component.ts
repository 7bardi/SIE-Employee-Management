import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { UserProfile } from '../../core/models';
import { ApiErrorService } from '../../core/services/api-error.service';
import { ToastService } from '../../core/services/toast.service';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';
import { LocalizedDatePipe } from '../../shared/pipes/localized-date.pipe';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,100}$/;

@Component({
  selector: 'app-profile-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    AvatarComponent,
    BadgeComponent,
    IconComponent,
    SpinnerComponent,
    LocalizedDatePipe,
    TranslatePipe
  ],
  template: `
    <section class="page">
      <header class="page-header">
        <div class="page-header__text">
          <p class="page-kicker">{{ 'nav.myAccount' | translate }}</p>
          <h1 class="page-title">{{ 'profile.title' | translate }}</h1>
          <p class="page-subtitle">{{ 'profile.subtitle' | translate }}</p>
        </div>
      </header>

      @if (user(); as profile) {
        <div class="profile-banner card">
          <app-avatar [name]="profile.fullName" [size]="72" />
          <div class="profile-banner__main">
            <div class="profile-banner__name">
              <h2>{{ profile.fullName }}</h2>
              <app-badge type="role" [value]="profile.role" />
            </div>
            <p>{{ profile.email }}</p>
            <span class="text-muted">
              {{ (profile.departmentName || ('common.notProvided' | translate)) }}
              @if (profile.managerName) {
                · {{ profile.managerName }}
              }
            </span>
          </div>
          <div class="profile-banner__meta">
            <div>
              <span>{{ 'profile.memberSince' | translate }}</span>
              <strong>{{ profile.createdAt | localizedDate: 'short' }}</strong>
            </div>
            <div>
              <span>{{ 'common.lastLogin' | translate }}</span>
              <strong>
                {{
                  profile.lastLoginAt
                    ? (profile.lastLoginAt | localizedDate: 'datetime')
                    : ('common.never' | translate)
                }}
              </strong>
            </div>
          </div>
        </div>

        <div class="grid grid--sidebar">
          <section class="card">
            <div class="card__header card__header--bordered">
              <div>
                <h2 class="card__title">{{ 'profile.infoTitle' | translate }}</h2>
                <p class="card__subtitle">{{ 'profile.infoSubtitle' | translate }}</p>
              </div>
              <app-icon name="user" [size]="19" />
            </div>
            <div class="card__body">
              <dl class="profile-list">
                <div>
                  <dt>{{ 'common.firstName' | translate }}</dt>
                  <dd>{{ profile.firstName }}</dd>
                </div>
                <div>
                  <dt>{{ 'common.lastName' | translate }}</dt>
                  <dd>{{ profile.lastName }}</dd>
                </div>
                <div>
                  <dt>{{ 'common.email' | translate }}</dt>
                  <dd>{{ profile.email }}</dd>
                </div>
                <div>
                  <dt>{{ 'common.phone' | translate }}</dt>
                  <dd>{{ profile.phone || ('common.notProvided' | translate) }}</dd>
                </div>
                <div>
                  <dt>{{ 'common.role' | translate }}</dt>
                  <dd>{{ ('roles.' + profile.role) | translate }}</dd>
                </div>
                <div>
                  <dt>{{ 'common.department' | translate }}</dt>
                  <dd>{{ profile.departmentName || ('common.notProvided' | translate) }}</dd>
                </div>
                <div>
                  <dt>{{ 'common.manager' | translate }}</dt>
                  <dd>{{ profile.managerName || ('common.notProvided' | translate) }}</dd>
                </div>
                <div>
                  <dt>{{ 'common.status' | translate }}</dt>
                  <dd>
                    <app-badge
                      type="custom"
                      [value]="profile.isActive ? ('common.active' | translate) : ('common.inactive' | translate)"
                      [tone]="profile.isActive ? 'success' : 'neutral'"
                      [dot]="true"
                    />
                  </dd>
                </div>
              </dl>

              <div class="divider"></div>
              <h3 class="permissions-title">{{ 'profile.rolePermissions' | translate }}</h3>
              <ul class="permissions">
                @for (permission of permissions(); track permission) {
                  <li>
                    <app-icon name="check-circle" [size]="15" />
                    <span>{{ permission }}</span>
                  </li>
                }
              </ul>
            </div>
          </section>

          <section class="card">
            <div class="card__header card__header--bordered">
              <div>
                <h2 class="card__title">{{ 'profile.securityTitle' | translate }}</h2>
                <p class="card__subtitle">{{ 'profile.securitySubtitle' | translate }}</p>
              </div>
              <app-icon name="lock" [size]="19" />
            </div>
            <div class="card__body">
              @if (passwordError()) {
                <div class="alert alert--danger">
                  <app-icon name="alert" [size]="17" />
                  <span>{{ passwordError() }}</span>
                </div>
              }
              @if (passwordSuccess()) {
                <div class="alert alert--success">
                  <app-icon name="check-circle" [size]="17" />
                  <span>{{ 'profile.passwordChanged' | translate }}</span>
                </div>
              }

              <form class="stack stack--sm" [formGroup]="passwordForm" (ngSubmit)="changePassword()">
                <div class="field">
                  <label class="label" for="currentPassword">
                    {{ 'profile.currentPassword' | translate }}
                  </label>
                  <input
                    id="currentPassword"
                    type="password"
                    class="input"
                    formControlName="currentPassword"
                    autocomplete="current-password"
                    [class.input--invalid]="invalid('currentPassword')"
                  />
                  @if (invalid('currentPassword')) {
                    <p class="field-error">{{ 'form.currentPasswordRequired' | translate }}</p>
                  }
                </div>

                <div class="field">
                  <label class="label" for="newPassword">{{ 'profile.newPassword' | translate }}</label>
                  <input
                    id="newPassword"
                    type="password"
                    class="input"
                    formControlName="newPassword"
                    autocomplete="new-password"
                    [class.input--invalid]="invalid('newPassword')"
                  />
                  @if (invalid('newPassword')) {
                    <p class="field-error">{{ 'form.passwordPolicy' | translate }}</p>
                  } @else {
                    <p class="hint">{{ 'profile.passwordHint' | translate }}</p>
                  }
                </div>

                <div class="field">
                  <label class="label" for="confirmPassword">
                    {{ 'profile.confirmPassword' | translate }}
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    class="input"
                    formControlName="confirmPassword"
                    autocomplete="new-password"
                    [class.input--invalid]="confirmInvalid()"
                  />
                  @if (confirmInvalid()) {
                    <p class="field-error">{{ 'form.passwordsMismatch' | translate }}</p>
                  }
                </div>

                <div class="form-actions">
                  <button type="submit" class="btn btn--primary" [disabled]="saving()">
                    @if (saving()) {
                      <app-spinner [size]="15" />
                    } @else {
                      <app-icon name="lock" [size]="15" />
                    }
                    {{ 'profile.changePassword' | translate }}
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>
      }
    </section>
  `,
  styles: [
    `
      .profile-banner {
        display: flex;
        align-items: center;
        gap: 1.1rem;
        flex-wrap: wrap;
        padding: 1.3rem 1.4rem;
      }

      .profile-banner__main {
        flex: 1;
        min-width: 14rem;
      }

      .profile-banner__name {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        flex-wrap: wrap;
      }

      .profile-banner__name h2 {
        margin: 0;
        font-size: 1.22rem;
        font-weight: 720;
        letter-spacing: -0.02em;
      }

      .profile-banner__main p {
        margin: 0.22rem 0 0;
        color: var(--color-text-muted);
        font-size: 0.8rem;
      }

      .profile-banner__main > span {
        display: block;
        margin-top: 0.3rem;
        font-size: 0.75rem;
      }

      .profile-banner__meta {
        display: flex;
        gap: 1.6rem;
        flex-wrap: wrap;
        padding-inline-start: 1.2rem;
        border-inline-start: 1px solid var(--color-border);
      }

      .profile-banner__meta div {
        display: flex;
        flex-direction: column;
        gap: 0.1rem;
      }

      .profile-banner__meta span {
        color: var(--color-text-muted);
        font-size: 0.64rem;
        font-weight: 650;
        letter-spacing: 0.05em;
        text-transform: uppercase;
      }

      .profile-banner__meta strong {
        font-size: 0.77rem;
      }

      .profile-list {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
        gap: 0.9rem 1.2rem;
        margin: 0;
      }

      .profile-list dt {
        color: var(--color-text-muted);
        font-size: 0.65rem;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
      }

      .profile-list dd {
        margin: 0.22rem 0 0;
        font-size: 0.82rem;
        font-weight: 550;
      }

      .permissions-title {
        margin: 0 0 0.5rem;
        font-size: 0.8rem;
        font-weight: 700;
      }

      .permissions {
        display: flex;
        flex-direction: column;
        gap: 0.4rem;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .permissions li {
        display: flex;
        align-items: flex-start;
        gap: 0.4rem;
        color: var(--color-text-muted);
        font-size: 0.77rem;
        line-height: 1.5;
      }

      .permissions app-icon {
        color: var(--color-success);
        flex: 0 0 auto;
      }

      @media (max-width: 760px) {
        .profile-banner__meta {
          padding-inline-start: 0;
          border-inline-start: 0;
        }
      }
    `
  ]
})
export class ProfilePageComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly apiError = inject(ApiErrorService);
  private readonly toast = inject(ToastService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly i18n = inject(I18nService);

  readonly user = this.auth.user;
  readonly saving = signal(false);
  readonly passwordError = signal('');
  readonly passwordSuccess = signal(false);

  readonly passwordForm = this.formBuilder.nonNullable.group(
    {
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.pattern(PASSWORD_PATTERN)]],
      confirmPassword: ['', [Validators.required]]
    },
    {
      validators: (group) => {
        const newPassword = group.get('newPassword')?.value;
        const confirmPassword = group.get('confirmPassword')?.value;
        return newPassword === confirmPassword ? null : { passwordsMismatch: true };
      }
    }
  );

  ngOnInit(): void {
    void firstValueFrom(this.auth.refreshProfile()).catch(() => undefined);
  }

  permissions(): string[] {
    switch (this.user()?.role) {
      case 'Admin':
        return [
          this.i18n.t('employees.roleAdminHelp'),
          this.i18n.t('tasks.subtitle'),
          this.i18n.t('departments.subtitle'),
          this.i18n.t('onboarding.subtitle')
        ];
      case 'Manager':
        return [
          this.i18n.t('employees.roleManagerHelp'),
          this.i18n.t('team.subtitle'),
          this.i18n.t('tasks.subtitle'),
          this.i18n.t('onboarding.manageSubtitle', { name: '' })
        ];
      default:
        return [
          this.i18n.t('employees.roleEmployeeHelp'),
          this.i18n.t('myTasks.subtitle'),
          this.i18n.t('onboarding.employeeSubtitle'),
          this.i18n.t('profile.securitySubtitle')
        ];
    }
  }

  invalid(controlName: 'currentPassword' | 'newPassword'): boolean {
    const control = this.passwordForm.controls[controlName];
    return control.invalid && (control.touched || control.dirty);
  }

  confirmInvalid(): boolean {
    const control = this.passwordForm.controls.confirmPassword;
    return (
      (control.invalid && (control.touched || control.dirty)) ||
      (this.passwordForm.hasError('passwordsMismatch') && (control.touched || control.dirty))
    );
  }

  async changePassword(): Promise<void> {
    this.passwordError.set('');
    this.passwordSuccess.set(false);

    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const value = this.passwordForm.getRawValue();

    try {
      await firstValueFrom(
        this.auth.changePassword(value.currentPassword, value.newPassword)
      );
      this.passwordSuccess.set(true);
      this.passwordForm.reset({ currentPassword: '', newPassword: '', confirmPassword: '' });
      this.toast.success(this.i18n.t('profile.passwordChanged'));
    } catch (error) {
      this.passwordError.set(this.apiError.message(error));
    } finally {
      this.saving.set(false);
    }
  }
}

[executed on device: DESKTOP-TD8JMQT (865db633-f4e4-46e9-802f-9f8111e52dd4)]