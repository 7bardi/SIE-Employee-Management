import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, firstValueFrom } from 'rxjs';
import { TeamApiService } from '../../core/api/team-api.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { PagedResult, TeamMember } from '../../core/models';
import { ApiErrorService } from '../../core/services/api-error.service';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { ProgressRingComponent } from '../../shared/components/progress-ring/progress-ring.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card.component';
import { LocalizedDatePipe } from '../../shared/pipes/localized-date.pipe';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-team-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AvatarComponent,
    BadgeComponent,
    EmptyStateComponent,
    IconComponent,
    PaginationComponent,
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
          <p class="page-kicker">{{ 'nav.workspace' | translate }}</p>
          <h1 class="page-title">{{ 'team.title' | translate }}</h1>
          <p class="page-subtitle">{{ 'team.subtitle' | translate }}</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn--ghost" (click)="load()">
            <app-icon name="refresh" [size]="16" />
            {{ 'common.refresh' | translate }}
          </button>
          <a class="btn btn--primary" routerLink="/app/tasks/new">
            <app-icon name="plus" [size]="16" />
            {{ 'tasks.new' | translate }}
          </a>
        </div>
      </header>

      <div class="grid grid--stats">
        <app-stat-card
          [label]="'team.activeMembers' | translate"
          [value]="activeCount()"
          icon="team"
          tone="primary"
        />
        <app-stat-card
          [label]="'team.avgIntegration' | translate"
          [value]="averageIntegration() + '%'"
          icon="onboarding"
          tone="teal"
        />
        <app-stat-card
          [label]="'team.openTasks' | translate"
          [value]="openTasks()"
          icon="tasks"
          tone="warning"
        />
        <app-stat-card
          [label]="'team.overdueTasks' | translate"
          [value]="overdueTasks()"
          icon="alert"
          tone="danger"
          [alert]="overdueTasks() > 0"
        />
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="toolbar-search">
            <span class="toolbar-search__icon"><app-icon name="search" [size]="17" /></span>
            <input
              type="search"
              class="input"
              [formControl]="filters.controls.search"
              [placeholder]="'team.searchPlaceholder' | translate"
              [attr.aria-label]="'team.searchPlaceholder' | translate"
            />
          </div>
          <div class="table-toolbar__right">
            <select class="select status-filter" [formControl]="filters.controls.isActive">
              <option value="">{{ 'team.filterStatus' | translate }}</option>
              <option value="active">{{ 'common.active' | translate }}</option>
              <option value="inactive">{{ 'common.inactive' | translate }}</option>
            </select>
          </div>
        </div>

        @if (loading()) {
          <div class="loading-block">
            <app-spinner [size]="22" />
            <span>{{ 'common.loadingPage' | translate }}</span>
          </div>
        } @else if (error()) {
          <app-empty-state icon="alert" [title]="'errors.genericTitle' | translate" [message]="error()">
            <button type="button" class="btn btn--secondary" (click)="load()">
              {{ 'common.retry' | translate }}
            </button>
          </app-empty-state>
        } @else if (members().length === 0) {
          <app-empty-state icon="team" [title]="'team.empty' | translate" />
        } @else {
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>{{ 'common.fullName' | translate }}</th>
                  <th>{{ 'common.department' | translate }}</th>
                  <th>{{ 'team.workload' | translate }}</th>
                  <th>{{ 'team.integration' | translate }}</th>
                  <th>{{ 'common.lastLogin' | translate }}</th>
                  <th>{{ 'common.actions' | translate }}</th>
                </tr>
              </thead>
              <tbody>
                @for (member of members(); track member.id) {
                  <tr>
                    <td>
                      <div class="cell-person">
                        <app-avatar [name]="member.fullName" [size]="38" />
                        <span>
                          <a class="cell-main" [routerLink]="['/app/people', member.id]">
                            {{ member.fullName }}
                          </a>
                          <span class="cell-sub">{{ member.email }}</span>
                        </span>
                      </div>
                    </td>
                    <td>
                      {{ member.departmentName || ('common.notProvided' | translate) }}
                      <span class="cell-sub">
                        {{ member.isActive ? ('common.active' | translate) : ('common.inactive' | translate) }}
                      </span>
                    </td>
                    <td>
                      <div class="workload">
                        <span>{{ 'team.tasksSummary' | translate: {
                          completed: member.completedTasks,
                          pending: member.pendingTasks
                        } }}</span>
                        @if (member.overdueTasks > 0) {
                          <span class="text-danger">
                            {{ 'team.overdue' | translate: { count: member.overdueTasks } }}
                          </span>
                        } @else {
                          <span class="text-success">{{ 'team.noOverdue' | translate }}</span>
                        }
                        <div class="workload__chips">
                          <span class="mini-chip">{{ 'status.Pending' | translate }} {{ member.pendingTasks }}</span>
                          <span class="mini-chip mini-chip--info">{{ 'status.InProgress' | translate }} {{ member.inProgressTasks }}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div class="integration-cell">
                        <app-progress-ring [value]="member.integrationPercentage" [size]="44" />
                        <div>
                          <strong>{{ member.integrationPercentage }}%</strong>
                          <app-badge type="integration" [value]="member.integrationState" />
                        </div>
                      </div>
                    </td>
                    <td>
                      {{
                        member.lastLoginAt
                          ? (member.lastLoginAt | localizedDate: 'datetime')
                          : ('common.never' | translate)
                      }}
                    </td>
                    <td>
                      <div class="cell-actions">
                        <a
                          class="btn btn--ghost btn--sm btn--icon"
                          [routerLink]="['/app/people', member.id]"
                          [attr.title]="'team.viewMember' | translate"
                        >
                          <app-icon name="eye" [size]="16" />
                        </a>
                        <a
                          class="btn btn--ghost btn--sm btn--icon"
                          [routerLink]="['/app/onboarding/employees', member.id]"
                          [attr.title]="'team.manageOnboarding' | translate"
                        >
                          <app-icon name="onboarding" [size]="16" />
                        </a>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-pagination
            [page]="result()?.page ?? 1"
            [pageSize]="result()?.pageSize ?? pageSize"
            [totalCount]="result()?.totalCount ?? 0"
            [totalPages]="result()?.totalPages ?? 0"
            (pageChange)="load($event)"
          />
        }
      </div>
    </section>
  `,
  styles: [
    `
      .status-filter {
        min-height: 2.35rem;
        min-width: 10rem;
        font-size: 0.76rem;
      }

      .workload {
        display: flex;
        flex-direction: column;
        gap: 0.15rem;
        font-size: 0.72rem;
        min-width: 12rem;
      }

      .workload__chips {
        display: flex;
        gap: 0.25rem;
        margin-top: 0.15rem;
      }

      .mini-chip {
        padding: 0.1rem 0.4rem;
        border-radius: 999px;
        background: var(--color-surface-alt);
        color: var(--color-text-muted);
        font-size: 0.62rem;
        font-weight: 650;
        white-space: nowrap;
      }

      .mini-chip--info {
        color: #095f9e;
        background: #e9f5ff;
      }

      .integration-cell {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        min-width: 9rem;
      }

      .integration-cell div:last-child {
        display: flex;
        flex-direction: column;
        gap: 0.2rem;
      }

      .integration-cell strong {
        font-size: 0.88rem;
        font-variant-numeric: tabular-nums;
      }
    `
  ]
})
export class TeamPageComponent implements OnInit {
  private readonly teamApi = inject(TeamApiService);
  private readonly apiError = inject(ApiErrorService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly result = signal<PagedResult<TeamMember> | null>(null);
  readonly pageSize = 10;

  readonly filters = this.formBuilder.nonNullable.group({
    search: '',
    isActive: ''
  });

  readonly members = () => this.result()?.items ?? [];
  readonly activeCount = () => this.members().filter((member) => member.isActive).length;
  readonly openTasks = () =>
    this.members().reduce((total, member) => total + member.pendingTasks + member.inProgressTasks, 0);
  readonly overdueTasks = () =>
    this.members().reduce((total, member) => total + member.overdueTasks, 0);
  readonly averageIntegration = () => {
    const list = this.members();
    if (!list.length) {
      return 0;
    }
    return Math.round(list.reduce((total, member) => total + member.integrationPercentage, 0) / list.length);
  };

  ngOnInit(): void {
    void this.load();

    this.filters.valueChanges
      .pipe(debounceTime(280), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => void this.load(1));
  }

  async load(page = this.result()?.page ?? 1): Promise<void> {
    this.loading.set(true);
    this.error.set('');

    try {
      const values = this.filters.getRawValue();
      this.result.set(
        await firstValueFrom(
          this.teamApi.getTeam({
            page,
            pageSize: this.pageSize,
            search: values.search.trim() || undefined,
            isActive: values.isActive === '' ? '' : values.isActive === 'active'
          })
        )
      );
    } catch (error) {
      this.error.set(this.apiError.message(error));
    } finally {
      this.loading.set(false);
    }
  }
}