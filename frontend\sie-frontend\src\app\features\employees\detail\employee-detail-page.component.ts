import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { OnboardingApiService } from '../../../core/api/onboarding-api.service';
import { TeamApiService } from '../../../core/api/team-api.service';
import { UsersApiService } from '../../../core/api/users-api.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { UserDetails } from '../../../core/models';
import { ApiErrorService } from '../../../core/services/api-error.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { ProgressRingComponent } from '../../../shared/components/progress-ring/progress-ring.component';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { LocalizedDatePipe } from '../../../shared/pipes/localized-date.pipe';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,100}$/;

@Component({
  selector: 'app-employee-detail-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AvatarComponent,
    BadgeComponent,
    EmptyStateComponent,
    IconComponent,
    ModalComponent,
    ProgressRingComponent,
    SpinnerComponent,
    StatCardComponent,
    LocalizedDatePipe,
    TranslatePipe
  ],
  template: `
    <section class="page">
      <header class="page-header">
        <div class="page-header__text">
          <p class="page-kicker">{{ 'employees.detailTitle' | translate }}</p>
          <h1 class="page-title">{{ details()?.profile?.fullName || ('common.loading' | translate) }}</h1>
          <p class="page-subtitle">{{ 'employees.detailSubtitle' | translate }}</p>
        </div>
        <div class="page-actions">
          <a
            class="btn btn--ghost"
            [routerLink]="auth.isAdmin() ? '/app/employees' : '/app/team'"
          >
            <app-icon name="arrow-left" [size]="16" />
            {{ (auth.isAdmin() ? 'employees.backToList' : 'employees.backToTeam') | translate }}
          </a>
          @if (auth.isAdmin() && details(); as loaded) {
            <a class="btn btn--secondary" [routerLink]="['/app/employees', loaded.profile.id, 'edit']">
              <app-icon name="edit" [size]="16" />
              {{ 'common.edit' | translate }}
            </a>
          }
          @if (details(); as loaded) {
            <a
              class="btn btn--primary"
              [routerLink]="['/app/onboarding/employees', loaded.profile.id]"
            >
              <app-icon name="onboarding" [size]="16" />
              {{ 'team.manageOnboarding' | translate }}
            </a>
          }
        </div>
      </header>

      @if (loading()) {
        <div class="card">
          <div class="loading-block">
            <app-spinner [size]="22" />
            <span>{{ 'common.loadingPage' | translate }}</span>
          </div>
        </div>
      } @else if (error()) {
        <div class="card">
          <app-empty-state icon="alert" [title]="'errors.genericTitle' | translate" [message]="error()">
            <a class="btn btn--secondary" routerLink="/app/dashboard">
              {{ 'errors.backToDashboard' | translate }}
            </a>
          </app-empty-state>
        </div>
      } @else {
        @if (details(); as loaded) {
        <div class="profile-hero card">
          <div class="profile-hero__identity">
            <app-avatar [name]="loaded.profile.fullName" [size]="72" />
            <div>
              <div class="profile-hero__name-row">
                <h2 class="profile-hero__name">{{ loaded.profile.fullName }}</h2>
                <app-badge type="role" [value]="loaded.profile.role" />
                <app-badge
                  type="custom"
                  [value]="loaded.profile.isActive ? ('common.active' | translate) : ('common.inactive' | translate)"
                  [tone]="loaded.profile.isActive ? 'success' : 'neutral'"
                  [dot]="true"
                />
              </div>
              <p class="profile-hero__email">{{ loaded.profile.email }}</p>
              <div class="profile-hero__meta">
                <span>
                  <app-icon name="building" [size]="15" />
                  {{ loaded.profile.departmentName || ('common.notProvided' | translate) }}
                </span>
                <span>
                  <app-icon name="user" [size]="15" />
                  {{ loaded.profile.managerName || ('common.notProvided' | translate) }}
                </span>
                <span>
                  <app-icon name="phone" [size]="15" />
                  {{ loaded.profile.phone || ('common.notProvided' | translate) }}
                </span>
              </div>
            </div>
          </div>
          <div class="profile-hero__progress">
            <app-progress-ring [value]="loaded.onboarding.percentage" [size]="92" />
            <div>
              <span class="profile-hero__progress-label">{{ 'employees.integration' | translate }}</span>
              <strong>{{ loaded.onboarding.percentage }}%</strong>
              <span class="text-muted">
                {{ 'onboarding.stepsCompleted' | translate: {
                  completed: loaded.onboarding.completed,
                  total: loaded.onboarding.total
                } }}
              </span>
            </div>
          </div>
        </div>

        <div class="grid grid--stats">
          <app-stat-card
            [label]="'employees.assignments' | translate"
            [value]="loaded.totalAssignments"
            icon="tasks"
            tone="primary"
            [hint]="('common.assignedTo' | translate) + ' ' + loaded.profile.fullName"
          />
          <app-stat-card
            [label]="'status.Completed' | translate"
            [value]="loaded.completedAssignments"
            icon="check-circle"
            tone="success"
          />
          <app-stat-card
            [label]="'status.InProgress' | translate"
            [value]="loaded.inProgressAssignments"
            icon="trending-up"
            tone="teal"
          />
          <app-stat-card
            [label]="'employees.overdueAssignments' | translate"
            [value]="loaded.overdueAssignments"
            icon="alert"
            tone="danger"
            [alert]="loaded.overdueAssignments > 0"
          />
        </div>

        <div class="grid grid--sidebar">
          <section class="card">
            <div class="card__header card__header--bordered">
              <div>
                <h2 class="card__title">{{ 'profile.accountInfo' | translate }}</h2>
                <p class="card__subtitle">{{ 'profile.infoSubtitle' | translate }}</p>
              </div>
              <app-icon name="shield" [size]="19" />
            </div>
            <div class="card__body">
              <dl class="detail-list">
                <div>
                  <dt>{{ 'common.email' | translate }}</dt>
                  <dd>{{ loaded.profile.email }}</dd>
                </div>
                <div>
                  <dt>{{ 'common.phone' | translate }}</dt>
                  <dd>{{ loaded.profile.phone || ('common.notProvided' | translate) }}</dd>
                </div>
                <div>
                  <dt>{{ 'common.department' | translate }}</dt>
                  <dd>{{ loaded.profile.departmentName || ('common.notProvided' | translate) }}</dd>
                </div>
                <div>
                  <dt>{{ 'common.manager' | translate }}</dt>
                  <dd>{{ loaded.profile.managerName || ('common.notProvided' | translate) }}</dd>
                </div>
                <div>
                  <dt>{{ 'employees.directReports' | translate }}</dt>
                  <dd>{{ loaded.directReportsCount }}</dd>
                </div>
                <div>
                  <dt>{{ 'profile.memberSince' | translate }}</dt>
                  <dd>{{ loaded.profile.createdAt | localizedDate: 'short' }}</dd>
                </div>
                <div>
                  <dt>{{ 'common.lastLogin' | translate }}</dt>
                  <dd>
                    {{
                      loaded.profile.lastLoginAt
                        ? (loaded.profile.lastLoginAt | localizedDate: 'datetime')
                        : ('common.never' | translate)
                    }}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          <section class="card">
            <div class="card__header card__header--bordered">
              <div>
                <h2 class="card__title">{{ 'onboarding.summary' | translate }}</h2>
                <p class="card__subtitle">{{ 'dashboard.myOnboarding.subtitle' | translate }}</p>
              </div>
              <app-icon name="onboarding" [size]="19" />
            </div>
            <div class="card__body">
              <div class="onboarding-summary">
                <app-progress-ring [value]="loaded.onboarding.percentage" [size]="104" />
                <div class="onboarding-summary__stats">
                  <div>
                    <span>{{ 'status.Completed' | translate }}</span>
                    <strong>{{ loaded.onboarding.completed }}</strong>
                  </div>
                  <div>
                    <span>{{ 'status.InProgress' | translate }}</span>
                    <strong>{{ loaded.onboarding.inProgress }}</strong>
                  </div>
                  <div>
                    <span>{{ 'status.Pending' | translate }}</span>
                    <strong>{{ loaded.onboarding.pending }}</strong>
                  </div>
                  <div>
                    <span>{{ 'onboarding.templates' | translate }}</span>
                    <strong>{{ loaded.onboarding.total }}</strong>
                  </div>
                </div>
              </div>
              <div class="divider"></div>
              <div class="cluster cluster--between">
                <app-badge type="integration" [value]="loaded.onboarding.state" />
                <a
                  class="btn btn--secondary btn--sm"
                  [routerLink]="['/app/onboarding/employees', loaded.profile.id]"
                >
                  {{ 'common.open' | translate }}
                  <app-icon name="chevron-right" [size]="15" />
                </a>
              </div>
            </div>
          </section>
        </div>

        @if (auth.isAdmin()) {
          <section class="card">
            <div class="card__header card__header--bordered">
              <div>
                <h2 class="card__title">{{ 'common.actions' | translate }}</h2>
                <p class="card__subtitle">{{ 'employees.roleHint' | translate }}</p>
              </div>
            </div>
            <div class="card__body">
              <div class="danger-zone">
                <div class="danger-zone__item">
                  <div>
                    <strong>{{ 'employees.resetPassword' | translate }}</strong>
                    <p class="text-muted">{{ 'employees.resetPasswordText' | translate: { name: loaded.profile.fullName } }}</p>
                  </div>
                  <button type="button" class="btn btn--secondary btn--sm" (click)="openResetPassword()">
                    <app-icon name="lock" [size]="15" />
                    {{ 'employees.resetPassword' | translate }}
                  </button>
                </div>
                <div class="danger-zone__item">
                  <div>
                    <strong>{{ 'employees.statusToggle' | translate }}</strong>
                    <p class="text-muted">
                      {{ loaded.profile.isActive ? ('common.deactivate' | translate) : ('common.activate' | translate) }}
                    </p>
                  </div>
                  <button
                    type="button"
                    class="btn btn--sm"
                    [class.btn--secondary]="!loaded.profile.isActive"
                    [class.btn--danger-soft]="loaded.profile.isActive"
                    [disabled]="busy() || loaded.profile.id === auth.user()?.id"
                    (click)="toggleStatus(loaded)"
                  >
                    <app-icon [name]="loaded.profile.isActive ? 'x-circle' : 'check-circle'" [size]="15" />
                    {{ (loaded.profile.isActive ? 'common.deactivate' : 'common.activate') | translate }}
                  </button>
                </div>
                <div class="danger-zone__item">
                  <div>
                    <strong>{{ 'employees.deleteTitle' | translate }}</strong>
                    <p class="text-muted">{{ 'employees.deleteText' | translate: { name: loaded.profile.fullName } }}</p>
                  </div>
                  <button
                    type="button"
                    class="btn btn--danger-soft btn--sm"
                    [disabled]="busy() || loaded.profile.id === auth.user()?.id"
                    (click)="deleteUser(loaded)"
                  >
                    <app-icon name="trash" [size]="15" />
                    {{ 'common.delete' | translate }}
                  </button>
                </div>
              </div>
            </div>
          </section>
        }
      }
      }
    </section>

    <app-modal
      [open]="resetOpen()"
      [title]="'employees.resetPasswordTitle' | translate"
      [subtitle]="'employees.resetPasswordText' | translate: { name: details()?.profile?.fullName || '' }"
      [size]="'sm'"
      [hasFooter]="true"
      (closed)="closeResetPassword()"
    >
      <form [formGroup]="resetForm" class="stack stack--sm" (ngSubmit)="resetPassword()">
        @if (resetError()) {
          <div class="alert alert--danger">
            <app-icon name="alert" [size]="17" />
            <span>{{ resetError() }}</span>
          </div>
        }
        <div class="field">
          <label class="label" for="resetPassword">{{ 'profile.newPassword' | translate }}</label>
          <input
            id="resetPassword"
            type="password"
            class="input"
            formControlName="newPassword"
            autocomplete="new-password"
            [class.input--invalid]="resetInvalid()"
          />
          @if (resetInvalid()) {
            <p class="field-error">{{ 'form.passwordPolicy' | translate }}</p>
          } @else {
            <p class="hint">{{ 'employees.passwordHint' | translate }}</p>
          }
        </div>
      </form>

      <div modalFooter>
        <button type="button" class="btn btn--secondary" (click)="closeResetPassword()">
          {{ 'common.cancel' | translate }}
        </button>
        <button
          type="button"
          class="btn btn--primary"
          [disabled]="resetting()"
          (click)="resetPassword()"
        >
          @if (resetting()) {
            <app-spinner [size]="15" />
          }
          {{ 'employees.resetPassword' | translate }}
        </button>
      </div>
    </app-modal>
  `,
  styles: [
    `
      .profile-hero {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1.5rem;
        flex-wrap: wrap;
        padding: 1.35rem 1.4rem;
      }

      .profile-hero__identity {
        display: flex;
        align-items: center;
        gap: 1.1rem;
        min-width: 0;
      }

      .profile-hero__name-row {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        flex-wrap: wrap;
      }

      .profile-hero__name {
        margin: 0;
        font-size: 1.25rem;
        font-weight: 720;
        letter-spacing: -0.02em;
      }

      .profile-hero__email {
        margin: 0.25rem 0 0;
        color: var(--color-text-muted);
        font-size: 0.82rem;
      }

      .profile-hero__meta {
        display: flex;
        align-items: center;
        gap: 0.9rem;
        flex-wrap: wrap;
        margin-top: 0.55rem;
        color: var(--color-text-soft);
        font-size: 0.76rem;
      }

      .profile-hero__meta span {
        display: inline-flex;
        align-items: center;
        gap: 0.32rem;
      }

      .profile-hero__progress {
        display: flex;
        align-items: center;
        gap: 0.9rem;
        padding-inline-start: 1.3rem;
        border-inline-start: 1px solid var(--color-border);
      }

      .profile-hero__progress div {
        display: flex;
        flex-direction: column;
        gap: 0.1rem;
        font-size: 0.78rem;
      }

      .profile-hero__progress strong {
        font-size: 1.35rem;
        letter-spacing: -0.03em;
      }

      .profile-hero__progress-label {
        color: var(--color-text-muted);
        font-size: 0.68rem;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
      }

      .detail-list {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
        gap: 0.9rem 1.2rem;
        margin: 0;
      }

      .detail-list dt {
        color: var(--color-text-muted);
        font-size: 0.66rem;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
      }

      .detail-list dd {
        margin: 0.22rem 0 0;
        font-size: 0.82rem;
        font-weight: 550;
      }

      .onboarding-summary {
        display: flex;
        align-items: center;
        gap: 1.2rem;
        flex-wrap: wrap;
      }

      .onboarding-summary__stats {
        display: grid;
        grid-template-columns: repeat(2, minmax(5rem, 1fr));
        gap: 0.6rem;
        flex: 1;
      }

      .onboarding-summary__stats div {
        display: flex;
        flex-direction: column;
        gap: 0.08rem;
      }

      .onboarding-summary__stats span {
        color: var(--color-text-muted);
        font-size: 0.66rem;
      }

      .onboarding-summary__stats strong {
        font-size: 1.05rem;
      }

      .danger-zone {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }

      .danger-zone__item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        flex-wrap: wrap;
        padding-bottom: 1rem;
        border-bottom: 1px solid var(--color-border);
      }

      .danger-zone__item:last-child {
        padding-bottom: 0;
        border-bottom: 0;
      }

      .danger-zone__item strong {
        font-size: 0.83rem;
      }

      .danger-zone__item p {
        margin: 0.2rem 0 0;
        font-size: 0.75rem;
        max-width: 40rem;
      }

      @media (max-width: 760px) {
        .profile-hero__progress {
          padding-inline-start: 0;
          border-inline-start: 0;
        }
      }
    `
  ]
})
export class EmployeeDetailPageComponent implements OnInit {
  private readonly usersApi = inject(UsersApiService);
  private readonly teamApi = inject(TeamApiService);
  private readonly onboardingApi = inject(OnboardingApiService);
  private readonly apiError = inject(ApiErrorService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  readonly auth = inject(AuthService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly details = signal<UserDetails | null>(null);
  readonly busy = signal(false);
  readonly resetOpen = signal(false);
  readonly resetting = signal(false);
  readonly resetError = signal('');

  readonly resetForm = this.formBuilder.group({
    newPassword: ['', [Validators.required, Validators.pattern(PASSWORD_PATTERN)]]
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isFinite(id) || id <= 0) {
      this.error.set(this.i18n.t('errors.notFound'));
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set('');

    try {
      const request = this.auth.isAdmin()
        ? this.usersApi.getUser(id)
        : this.teamApi.getMember(id);
      this.details.set(await firstValueFrom(request));
    } catch (error) {
      this.error.set(this.apiError.message(error));
    } finally {
      this.loading.set(false);
    }
  }

  resetInvalid(): boolean {
    const control = this.resetForm.controls.newPassword;
    return control.invalid && (control.touched || control.dirty);
  }

  openResetPassword(): void {
    this.resetForm.reset({ newPassword: '' });
    this.resetError.set('');
    this.resetOpen.set(true);
  }

  closeResetPassword(): void {
    this.resetOpen.set(false);
  }

  async resetPassword(): Promise<void> {
    const id = this.details()?.profile.id;
    if (!id) {
      return;
    }

    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }

    this.resetting.set(true);
    this.resetError.set('');

    try {
      await firstValueFrom(
        this.usersApi.resetPassword(id, {
          newPassword: this.resetForm.controls.newPassword.value ?? ''
        })
      );
      this.toast.success(this.i18n.t('employees.passwordReset'));
      this.resetOpen.set(false);
    } catch (error) {
      this.resetError.set(this.apiError.message(error));
    } finally {
      this.resetting.set(false);
    }
  }

  async toggleStatus(details: UserDetails): Promise<void> {
    const profile = details.profile;
    if (profile.id === this.auth.user()?.id) {
      return;
    }

    if (profile.isActive) {
      const confirmed = await this.confirm.confirm({
        title: this.i18n.t('common.deactivate'),
        message: this.i18n.t('employees.statusToggle') + '\n' + profile.fullName,
        confirmLabel: this.i18n.t('common.deactivate'),
        tone: 'danger'
      });
      if (!confirmed) {
        return;
      }
    }

    this.busy.set(true);
    try {
      await firstValueFrom(this.usersApi.updateStatus(profile.id, { isActive: !profile.isActive }));
      this.toast.success(
        this.i18n.t(profile.isActive ? 'employees.deactivated' : 'employees.activated')
      );
      await this.load();
    } catch (error) {
      this.toast.error(this.apiError.message(error));
    } finally {
      this.busy.set(false);
    }
  }

  async deleteUser(details: UserDetails): Promise<void> {
    const profile = details.profile;
    if (profile.id === this.auth.user()?.id) {
      this.toast.error(this.i18n.t('employees.selfDeleteBlocked'));
      return;
    }

    const confirmed = await this.confirm.confirm({
      title: this.i18n.t('employees.deleteTitle'),
      message: this.i18n.t('employees.deleteText', { name: profile.fullName }),
      confirmLabel: this.i18n.t('common.delete'),
      tone: 'danger'
    });

    if (!confirmed) {
      return;
    }

    this.busy.set(true);
    try {
      await firstValueFrom(this.usersApi.deleteUser(profile.id));
      this.toast.success(this.i18n.t('employees.deleted'));
      await this.router.navigate(['/app/employees']);
    } catch (error) {
      this.toast.error(this.apiError.message(error));
    } finally {
      this.busy.set(false);
    }
  }
}