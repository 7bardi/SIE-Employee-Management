import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { OnboardingApiService } from '../../core/api/onboarding-api.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { EmployeeOnboarding, EmployeeOnboardingItem, ProgressStatus } from '../../core/models';
import { ApiErrorService } from '../../core/services/api-error.service';
import { ToastService } from '../../core/services/toast.service';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ProgressRingComponent } from '../../shared/components/progress-ring/progress-ring.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';
import { LocalizedDatePipe } from '../../shared/pipes/localized-date.pipe';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-onboarding-manage-page',
  standalone: true,
  imports: [
    RouterLink,
    AvatarComponent,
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
          <h1 class="page-title">{{ 'onboarding.manageTitle' | translate }}</h1>
          <p class="page-subtitle">
            {{ 'onboarding.manageSubtitle' | translate: { name: data()?.employeeName || '…' } }}
          </p>
        </div>
        <div class="page-actions">
          <a class="btn btn--ghost" routerLink="/app/onboarding">
            <app-icon name="arrow-left" [size]="16" />
            {{ 'onboarding.back' | translate }}
          </a>
          @if (data()) {
            <button type="button" class="btn btn--secondary" [disabled]="syncing()" (click)="sync()">
              @if (syncing()) {
                <app-spinner [size]="15" />
              } @else {
                <app-icon name="refresh" [size]="16" />
              }
              {{ 'onboarding.sync' | translate }}
            </button>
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
            <a class="btn btn--secondary" routerLink="/app/onboarding">
              {{ 'onboarding.back' | translate }}
            </a>
          </app-empty-state>
        </div>
      } @else {
        @if (data(); as loaded) {
        <div class="onboarding-hero card">
          <div class="onboarding-hero__identity">
            <app-avatar [name]="loaded.employeeName" [size]="58" />
            <div>
              <h2>{{ loaded.employeeName }}</h2>
              <p class="text-muted">{{ 'onboarding.summary' | translate }}</p>
            </div>
          </div>
          <div class="onboarding-hero__progress">
            <app-progress-ring [value]="loaded.summary.percentage" [size]="86" />
            <div class="onboarding-hero__counts">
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
              <div>
                <span>{{ 'onboarding.stepsTitle' | translate }}</span>
                <strong>{{ loaded.summary.total }}</strong>
              </div>
            </div>
            <app-badge type="integration" [value]="loaded.summary.state" />
          </div>
        </div>

        <section class="card">
          <div class="card__header card__header--bordered">
            <div>
              <h2 class="card__title">{{ 'onboarding.timeline' | translate }}</h2>
              <p class="card__subtitle">{{ 'onboarding.syncHint' | translate }}</p>
            </div>
            <app-icon name="onboarding" [size]="19" />
          </div>
          <div class="card__body">
            @if (loaded.items.length === 0) {
              <app-empty-state icon="list" [title]="'onboarding.noItems' | translate">
                <button type="button" class="btn btn--secondary" (click)="sync()">
                  {{ 'onboarding.sync' | translate }}
                </button>
              </app-empty-state>
            } @else {
              <div class="record-list">
                @for (item of loaded.items; track item.id) {
                  <article class="record" [class.record--completed]="item.status === 'Completed'">
                    <span class="record__marker">
                      @if (item.status === 'Completed') {
                        <app-icon name="check" [size]="15" />
                      } @else {
                        {{ item.sortOrder }}
                      }
                    </span>
                    <div class="record__body">
                      <div class="record__head">
                        <strong>{{ item.title }}</strong>
                        <app-badge type="status" [value]="item.status" />
                      </div>
                      <p>{{ item.description }}</p>
                      <div class="record__meta">
                        <span>
                          <app-icon name="calendar" [size]="14" />
                          {{ 'onboarding.assignedOn' | translate: { date: '' } }}
                          {{ item.assignedAt | localizedDate: 'short' }}
                        </span>
                        @if (item.completedAt) {
                          <span class="text-success">
                            <app-icon name="check-circle" [size]="14" />
                            {{ 'onboarding.completedOn' | translate: { date: '' } }}
                            {{ item.completedAt | localizedDate: 'short' }}
                          </span>
                        }
                        @if (item.assignedByName) {
                          <span>
                            <app-icon name="user" [size]="14" />
                            {{ item.assignedByName }}
                          </span>
                        }
                      </div>
                    </div>
                    <div class="record__action">
                      <label class="label" [for]="'record-status-' + item.id">
                        {{ 'onboarding.itemStatus' | translate }}
                      </label>
                      <select
                        [id]="'record-status-' + item.id"
                        class="select"
                        [value]="item.status"
                        [disabled]="busyId() === item.id"
                        (change)="changeStatus(item, $any($event.target).value)"
                      >
                        <option value="Pending">{{ 'status.Pending' | translate }}</option>
                        <option value="InProgress">{{ 'status.InProgress' | translate }}</option>
                        <option value="Completed">{{ 'status.Completed' | translate }}</option>
                      </select>
                      @if (busyId() === item.id) {
                        <span class="inline-loading">
                          <app-spinner [size]="13" />
                          {{ 'common.saving' | translate }}
                        </span>
                      }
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
      .onboarding-hero {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1.5rem;
        flex-wrap: wrap;
        padding: 1.25rem 1.4rem;
      }

      .onboarding-hero__identity {
        display: flex;
        align-items: center;
        gap: 0.9rem;
      }

      .onboarding-hero__identity h2 {
        margin: 0;
        font-size: 1.2rem;
        font-weight: 700;
        letter-spacing: -0.02em;
      }

      .onboarding-hero__identity p {
        margin: 0.2rem 0 0;
        font-size: 0.76rem;
      }

      .onboarding-hero__progress {
        display: flex;
        align-items: center;
        gap: 1.2rem;
        flex-wrap: wrap;
      }

      .onboarding-hero__counts {
        display: grid;
        grid-template-columns: repeat(2, minmax(4rem, auto));
        gap: 0.5rem 1.2rem;
      }

      .onboarding-hero__counts div {
        display: flex;
        flex-direction: column;
        gap: 0.08rem;
      }

      .onboarding-hero__counts span {
        color: var(--color-text-muted);
        font-size: 0.64rem;
      }

      .onboarding-hero__counts strong {
        font-size: 1rem;
      }

      .record-list {
        display: flex;
        flex-direction: column;
        gap: 0.7rem;
      }

      .record {
        display: grid;
        grid-template-columns: 2rem minmax(0, 1fr) 11rem;
        gap: 0.9rem;
        align-items: start;
        padding: 0.85rem;
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        background: var(--color-surface);
      }

      .record--completed {
        background: #fbfefc;
        border-color: #d4efdf;
      }

      .record__marker {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 2rem;
        height: 2rem;
        border-radius: 50%;
        background: var(--color-surface-alt);
        color: var(--color-text-muted);
        font-size: 0.72rem;
        font-weight: 700;
      }

      .record--completed .record__marker {
        background: var(--color-success-soft);
        color: var(--color-success);
      }

      .record__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.6rem;
        flex-wrap: wrap;
      }

      .record__head strong {
        font-size: 0.84rem;
      }

      .record__body p {
        margin: 0.3rem 0 0;
        color: var(--color-text-muted);
        font-size: 0.78rem;
        line-height: 1.55;
      }

      .record__meta {
        display: flex;
        align-items: center;
        gap: 0.8rem;
        flex-wrap: wrap;
        margin-top: 0.5rem;
        color: var(--color-text-muted);
        font-size: 0.68rem;
      }

      .record__meta span {
        display: inline-flex;
        align-items: center;
        gap: 0.28rem;
      }

      .record__action {
        display: flex;
        flex-direction: column;
        gap: 0.3rem;
      }

      .record__action .label {
        font-size: 0.64rem;
      }

      .record__action .select {
        min-height: 2.2rem;
        font-size: 0.74rem;
      }

      @media (max-width: 760px) {
        .record {
          grid-template-columns: 2rem minmax(0, 1fr);
        }

        .record__action {
          grid-column: 2;
        }
      }
    `
  ]
})
export class OnboardingManagePageComponent implements OnInit {
  private readonly onboardingApi = inject(OnboardingApiService);
  private readonly apiError = inject(ApiErrorService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly data = signal<EmployeeOnboarding | null>(null);
  readonly syncing = signal(false);
  readonly busyId = signal<number | null>(null);

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    const employeeId = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isFinite(employeeId) || employeeId <= 0) {
      this.error.set(this.i18n.t('errors.notFound'));
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set('');

    try {
      this.data.set(await firstValueFrom(this.onboardingApi.getEmployeeOnboarding(employeeId)));
    } catch (error) {
      this.error.set(this.apiError.message(error));
    } finally {
      this.loading.set(false);
    }
  }

  async sync(): Promise<void> {
    const loaded = this.data();
    if (!loaded) {
      return;
    }

    this.syncing.set(true);
    try {
      this.data.set(await firstValueFrom(this.onboardingApi.syncEmployee(loaded.employeeId)));
      this.toast.success(this.i18n.t('onboarding.synced'));
    } catch (error) {
      this.toast.error(this.apiError.message(error));
    } finally {
      this.syncing.set(false);
    }
  }

  async changeStatus(item: EmployeeOnboardingItem, value: string): Promise<void> {
    this.busyId.set(item.id);
    try {
      this.data.set(
        await firstValueFrom(
          this.onboardingApi.updateRecordStatus(item.id, value as ProgressStatus)
        )
      );
      this.toast.success(this.i18n.t('onboarding.recordUpdated'));
    } catch (error) {
      this.toast.error(this.apiError.message(error));
      await this.load();
    } finally {
      this.busyId.set(null);
    }
  }
}