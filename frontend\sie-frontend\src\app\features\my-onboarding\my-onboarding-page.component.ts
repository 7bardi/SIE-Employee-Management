import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { OnboardingApiService } from '../../core/api/onboarding-api.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { EmployeeOnboarding } from '../../core/models';
import { ApiErrorService } from '../../core/services/api-error.service';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ProgressRingComponent } from '../../shared/components/progress-ring/progress-ring.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';
import { LocalizedDatePipe } from '../../shared/pipes/localized-date.pipe';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-my-onboarding-page',
  standalone: true,
  imports: [
    RouterLink,
    BadgeComponent,
    EmptyStateComponent,
    IconComponent,
    ProgressRingComponent,
    SpinnerComponent,
    LocalizedDatePipe,
    TranslatePipe
  ],
  template: `
    <section class="page">
      <header class="page-header">
        <div class="page-header__text">
          <p class="page-kicker">{{ 'nav.workspace' | translate }}</p>
          <h1 class="page-title">{{ 'onboarding.employeeTitle' | translate }}</h1>
          <p class="page-subtitle">{{ 'onboarding.employeeSubtitle' | translate }}</p>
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
            <button type="button" class="btn btn--secondary" (click)="load()">
              {{ 'common.retry' | translate }}
            </button>
          </app-empty-state>
        </div>
      } @else {
        @if (data(); as loaded) {
        <div class="welcome-banner">
          <div class="welcome-banner__text">
            <p class="page-kicker">{{ 'app.organization' | translate }}</p>
            <h2>{{ 'onboarding.welcomeTitle' | translate: { name: firstName } }}</h2>
            <p>{{ 'onboarding.welcomeText' | translate }}</p>
            @if (loaded.summary.state === 'Completed') {
              <div class="alert alert--success">
                <app-icon name="check-circle" [size]="18" />
                <span>{{ 'onboarding.allDone' | translate }}</span>
              </div>
            } @else if (loaded.summary.total > 0) {
              <div class="alert alert--info">
                <app-icon name="info" [size]="18" />
                <span>
                  {{
                    'onboarding.inProgressText'
                      | translate: { count: loaded.summary.total - loaded.summary.completed }
                  }}
                </span>
              </div>
            }
          </div>
          <div class="welcome-banner__progress">
            <app-progress-ring [value]="loaded.summary.percentage" [size]="120" />
            <div class="welcome-banner__counts">
              <div>
                <span>{{ 'status.Completed' | translate }}</span>
                <strong>{{ loaded.summary.completed }}</strong>
              </div>
              <div>
                <span>{{ 'status.InProgress' | translate }}</span>
                <strong>{{ loaded.summary.inProgress }}</strong>
              </div>
              <div>
                <span>{{ 'status.Pending' | translate }}</span>
                <strong>{{ loaded.summary.pending }}</strong>
              </div>
            </div>
          </div>
        </div>

        <section class="card">
          <div class="card__header card__header--bordered">
            <div>
              <h2 class="card__title">{{ 'onboarding.stepsTitle' | translate }}</h2>
              <p class="card__subtitle">{{ 'onboarding.managerNote' | translate }}</p>
            </div>
            <div class="cluster">
              <app-badge type="integration" [value]="loaded.summary.state" />
              <a class="btn btn--ghost btn--sm" routerLink="/app/my-tasks">
                {{ 'nav.myTasks' | translate }}
                <app-icon name="chevron-right" [size]="15" />
              </a>
            </div>
          </div>
          <div class="card__body">
            @if (loaded.items.length === 0) {
              <app-empty-state icon="onboarding" [title]="'onboarding.noSteps' | translate" />
            } @else {
              <div class="journey">
                @for (item of loaded.items; track item.id) {
                  <article class="journey__item" [class.journey__item--completed]="item.status === 'Completed'">
                    <span class="journey__marker">
                      @if (item.status === 'Completed') {
                        <app-icon name="check" [size]="16" />
                      } @else {
                        {{ item.sortOrder }}
                      }
                    </span>
                    <div class="journey__body">
                      <div class="journey__head">
                        <strong>{{ item.title }}</strong>
                        <app-badge type="status" [value]="item.status" />
                      </div>
                      <p>{{ item.description }}</p>
                      <div class="journey__meta">
                        @if (item.status === 'Pending') {
                          <span>
                            <app-icon name="clock" [size]="14" />
                            {{ 'onboarding.stepPending' | translate }}
                          </span>
                        } @else if (item.status === 'InProgress') {
                          <span class="text-warning">
                            <app-icon name="trending-up" [size]="14" />
                            {{ 'onboarding.stepInProgress' | translate }}
                          </span>
                        } @else {
                          <span class="text-success">
                            <app-icon name="check-circle" [size]="14" />
                            {{ 'onboarding.stepCompleted' | translate }}
                          </span>
                        }
                        @if (item.completedAt) {
                          <span>
                            {{ 'onboarding.completedOn' | translate: { date: '' } }}
                            {{ item.completedAt | localizedDate: 'short' }}
                          </span>
                        }
                      </div>
                    </div>
                  </article>
                }
              </div>
            }
          </div>
        </section>
      }
      }
    </section>
  `,
  styles: [
    `
      .welcome-banner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1.5rem;
        flex-wrap: wrap;
        padding: 1.5rem;
        border-radius: var(--radius-lg);
        background: linear-gradient(135deg, #0b1b33, #16365f 58%, #0d8f8c);
        color: #f2f7ff;
        box-shadow: var(--shadow-sm);
      }

      .welcome-banner .page-kicker {
        color: #8fd8d5;
      }

      .welcome-banner h2 {
        margin: 0;
        font-size: clamp(1.25rem, 1rem + 1vw, 1.7rem);
        letter-spacing: -0.025em;
      }

      .welcome-banner__text {
        display: flex;
        flex-direction: column;
        gap: 0.4rem;
        max-width: 34rem;
      }

      .welcome-banner__text > p {
        margin: 0;
        color: #c6d6ee;
        font-size: 0.83rem;
        line-height: 1.55;
      }

      .welcome-banner__text .alert {
        margin-top: 0.4rem;
      }

      .welcome-banner__progress {
        display: flex;
        align-items: center;
        gap: 1.1rem;
        flex-wrap: wrap;
      }

      .welcome-banner__counts {
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
      }

      .welcome-banner__counts div {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        font-size: 0.72rem;
      }

      .welcome-banner__counts span {
        color: #b7cbe8;
      }

      .welcome-banner__counts strong {
        font-size: 0.88rem;
      }

      .journey {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 0.8rem;
      }

      .journey__item {
        display: grid;
        grid-template-columns: 2.1rem minmax(0, 1fr);
        gap: 0.9rem;
        padding: 0.9rem;
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        background: var(--color-surface);
      }

      .journey__item--completed {
        background: #fbfefc;
        border-color: #d4efdf;
      }

      .journey__marker {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 2.1rem;
        height: 2.1rem;
        border-radius: 50%;
        color: var(--color-text-muted);
        background: var(--color-surface-alt);
        font-size: 0.73rem;
        font-weight: 700;
      }

      .journey__item--completed .journey__marker {
        color: var(--color-success);
        background: var(--color-success-soft);
      }

      .journey__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.6rem;
        flex-wrap: wrap;
      }

      .journey__head strong {
        font-size: 0.85rem;
      }

      .journey__body p {
        margin: 0.28rem 0 0;
        color: var(--color-text-muted);
        font-size: 0.78rem;
        line-height: 1.55;
      }

      .journey__meta {
        display: flex;
        align-items: center;
        gap: 0.9rem;
        flex-wrap: wrap;
        margin-top: 0.5rem;
        color: var(--color-text-muted);
        font-size: 0.68rem;
      }

      .journey__meta span {
        display: inline-flex;
        align-items: center;
        gap: 0.28rem;
      }
    `
  ]
})
export class MyOnboardingPageComponent implements OnInit {
  private readonly onboardingApi = inject(OnboardingApiService);
  private readonly apiError = inject(ApiErrorService);
  private readonly auth = inject(AuthService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly data = signal<EmployeeOnboarding | null>(null);

  get firstName(): string {
    return this.auth.user()?.firstName ?? this.auth.user()?.fullName ?? '';
  }

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');

    try {
      this.data.set(await firstValueFrom(this.onboardingApi.getMyOnboarding()));
    } catch (error) {
      this.error.set(this.apiError.message(error));
    } finally {
      this.loading.set(false);
    }
  }
}