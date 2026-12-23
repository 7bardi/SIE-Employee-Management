import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { TasksApiService } from '../../../core/api/tasks-api.service';
import { TeamApiService } from '../../../core/api/team-api.service';
import { UsersApiService } from '../../../core/api/users-api.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import {
  PagedResult,
  ProgressStatus,
  TaskListItem,
  TaskPriority,
  UserOption
} from '../../../core/models';
import { ApiErrorService } from '../../../core/services/api-error.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { LocalizedDatePipe } from '../../../shared/pipes/localized-date.pipe';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-task-list-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    BadgeComponent,
    EmptyStateComponent,
    IconComponent,
    PaginationComponent,
    SpinnerComponent,
    LocalizedDatePipe,
    TranslatePipe
  ],
  template: `
    <section class="page">
      <header class="page-header">
        <div class="page-header__text">
          <p class="page-kicker">{{ 'nav.workspace' | translate }}</p>
          <h1 class="page-title">{{ 'tasks.title' | translate }}</h1>
          <p class="page-subtitle">{{ 'tasks.subtitle' | translate }}</p>
        </div>
        <div class="page-actions">
          <a class="btn btn--primary" routerLink="/app/tasks/new">
            <app-icon name="plus" [size]="16" />
            {{ 'tasks.new' | translate }}
          </a>
        </div>
      </header>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="toolbar-search">
            <span class="toolbar-search__icon"><app-icon name="search" [size]="17" /></span>
            <input
              type="search"
              class="input"
              [formControl]="filters.controls.search"
              [placeholder]="'tasks.searchPlaceholder' | translate"
              [attr.aria-label]="'tasks.searchPlaceholder' | translate"
            />
          </div>
          <div class="table-toolbar__right">
            <label class="checkbox">
              <input type="checkbox" [formControl]="filters.controls.includeArchived" />
              <span>{{ 'tasks.includeArchived' | translate }}</span>
            </label>
            <button type="button" class="btn btn--ghost btn--sm" (click)="load()">
              <app-icon name="refresh" [size]="15" />
              {{ 'common.refresh' | translate }}
            </button>
          </div>
        </div>

        <div class="filter-row" [formGroup]="filters">
          <select class="select" formControlName="priority" [attr.aria-label]="'tasks.filterPriority' | translate">
            <option value="">{{ 'tasks.filterPriority' | translate }}</option>
            <option value="Low">{{ 'priority.Low' | translate }}</option>
            <option value="Medium">{{ 'priority.Medium' | translate }}</option>
            <option value="High">{{ 'priority.High' | translate }}</option>
            <option value="Urgent">{{ 'priority.Urgent' | translate }}</option>
          </select>

          <select class="select" formControlName="status" [attr.aria-label]="'tasks.filterStatus' | translate">
            <option value="">{{ 'tasks.filterStatus' | translate }}</option>
            <option value="Pending">{{ 'status.Pending' | translate }}</option>
            <option value="InProgress">{{ 'status.InProgress' | translate }}</option>
            <option value="Completed">{{ 'status.Completed' | translate }}</option>
          </select>

          <select class="select" formControlName="employeeId" [attr.aria-label]="'tasks.filterEmployee' | translate">
            <option value="">{{ 'tasks.filterEmployee' | translate }}</option>
            @for (employee of employees(); track employee.id) {
              <option [value]="employee.id">{{ employee.fullName }}</option>
            }
          </select>

          <select class="select" formControlName="overdue" [attr.aria-label]="'tasks.filterOverdue' | translate">
            <option value="">{{ 'tasks.filterOverdue' | translate }}</option>
            <option value="true">{{ 'common.overdue' | translate }}</option>
            <option value="false">{{ 'common.today' | translate }} +</option>
          </select>

          <div class="filter-row__actions">
            <button type="button" class="btn btn--ghost btn--sm" (click)="resetFilters()">
              <app-icon name="x-circle" [size]="15" />
              {{ 'common.reset' | translate }}
            </button>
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
        } @else if (tasks().length === 0) {
          <app-empty-state icon="tasks" [title]="'tasks.empty' | translate">
            <a class="btn btn--secondary" routerLink="/app/tasks/new">
              <app-icon name="plus" [size]="16" />
              {{ 'tasks.new' | translate }}
            </a>
          </app-empty-state>
        } @else {
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>{{ 'common.title' | translate }}</th>
                  <th>{{ 'common.priority' | translate }}</th>
                  <th>{{ 'tasks.createdBy' | translate: { name: '' } }}</th>
                  <th>{{ 'common.progress' | translate }}</th>
                  <th>{{ 'common.overdue' | translate }}</th>
                  <th>{{ 'common.createdAt' | translate }}</th>
                  <th>{{ 'common.actions' | translate }}</th>
                </tr>
              </thead>
              <tbody>
                @for (task of tasks(); track task.id) {
                  <tr [class.row-archived]="task.isArchived">
                    <td>
                      <a class="cell-main" [routerLink]="['/app/tasks', task.id]">{{ task.title }}</a>
                      <span class="cell-sub">
                        {{ 'tasks.assignmentCount' | translate: { count: task.assignmentCount } }}
                        @if (task.isArchived) {
                          · {{ 'tasks.archivedBadge' | translate }}
                        }
                      </span>
                    </td>
                    <td><app-badge type="priority" [value]="task.priority" /></td>
                    <td>{{ task.createdByName }}</td>
                    <td>
                      <div class="progress-cell">
                        <div class="progress-cell__head">
                          <span>
                            {{ 'tasks.progress' | translate: {
                              completed: task.completedCount,
                              total: task.assignmentCount
                            } }}
                          </span>
                          <span class="text-muted">
                            {{ percentage(task) }}%
                          </span>
                        </div>
                        <div class="progress-bar" [class.progress-bar--success]="percentage(task) >= 100">
                          <span class="progress-bar__fill" [style.width.%]="percentage(task)"></span>
                        </div>
                        <span class="cell-sub">
                          {{ 'status.InProgress' | translate }} {{ task.inProgressCount }} ·
                          {{ 'status.Pending' | translate }} {{ task.pendingCount }}
                        </span>
                      </div>
                    </td>
                    <td>
                      @if (task.overdueCount > 0) {
                        <app-badge
                          type="custom"
                          [value]="'tasks.overdueCount' | translate: { count: task.overdueCount }"
                          tone="danger"
                          [dot]="true"
                        />
                      } @else {
                        <span class="text-muted">—</span>
                      }
                    </td>
                    <td>{{ task.createdAt | localizedDate: 'short' }}</td>
                    <td>
                      <div class="cell-actions">
                        <a
                          class="btn btn--ghost btn--sm btn--icon"
                          [routerLink]="['/app/tasks', task.id]"
                          [attr.title]="'common.open' | translate"
                        >
                          <app-icon name="eye" [size]="16" />
                        </a>
                        @if (canManage(task) && !task.isArchived) {
                          <a
                            class="btn btn--ghost btn--sm btn--icon"
                            [routerLink]="['/app/tasks', task.id, 'edit']"
                            [attr.title]="'common.edit' | translate"
                          >
                            <app-icon name="edit" [size]="16" />
                          </a>
                          <button
                            type="button"
                            class="btn btn--ghost btn--sm btn--icon text-warning"
                            [attr.title]="'common.archive' | translate"
                            [disabled]="archivingId() === task.id"
                            (click)="archive(task)"
                          >
                            @if (archivingId() === task.id) {
                              <app-spinner [size]="14" />
                            } @else {
                              <app-icon name="archive" [size]="16" />
                            }
                          </button>
                        }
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
      .progress-cell {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
        min-width: 11rem;
      }

      .progress-cell__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        font-size: 0.68rem;
        font-weight: 600;
      }

      .row-archived td {
        opacity: 0.62;
      }
    `
  ]
})
export class TaskListPageComponent implements OnInit {
  private readonly tasksApi = inject(TasksApiService);
  private readonly usersApi = inject(UsersApiService);
  private readonly teamApi = inject(TeamApiService);
  private readonly apiError = inject(ApiErrorService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly i18n = inject(I18nService);
  readonly auth = inject(AuthService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly result = signal<PagedResult<TaskListItem> | null>(null);
  readonly employees = signal<UserOption[]>([]);
  readonly archivingId = signal<number | null>(null);
  readonly pageSize = 10;

  readonly filters = this.formBuilder.nonNullable.group({
    search: '',
    priority: '',
    status: '',
    employeeId: '',
    overdue: '',
    includeArchived: false
  });

  readonly tasks = () => this.result()?.items ?? [];

  ngOnInit(): void {
    void this.loadEmployees();
    void this.load();

    this.filters.valueChanges
      .pipe(debounceTime(280), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => void this.load(1));
  }

  percentage(task: TaskListItem): number {
    return task.assignmentCount === 0
      ? 0
      : Math.round((task.completedCount / task.assignmentCount) * 100);
  }

  canManage(task: TaskListItem): boolean {
    return this.auth.isAdmin() || task.createdById === this.auth.user()?.id;
  }

  async load(page = this.result()?.page ?? 1): Promise<void> {
    this.loading.set(true);
    this.error.set('');

    try {
      const values = this.filters.getRawValue();
      this.result.set(
        await firstValueFrom(
          this.tasksApi.getTasks({
            page,
            pageSize: this.pageSize,
            search: values.search.trim() || undefined,
            priority: (values.priority || '') as TaskPriority | '',
            status: (values.status || '') as ProgressStatus | '',
            employeeId: values.employeeId ? Number(values.employeeId) : null,
            includeArchived: values.includeArchived,
            overdue: values.overdue === '' ? '' : values.overdue === 'true'
          })
        )
      );
    } catch (error) {
      this.error.set(this.apiError.message(error));
    } finally {
      this.loading.set(false);
    }
  }

  resetFilters(): void {
    this.filters.reset({
      search: '',
      priority: '',
      status: '',
      employeeId: '',
      overdue: '',
      includeArchived: false
    });
  }

  async archive(task: TaskListItem): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: this.i18n.t('tasks.archiveTitle'),
      message: this.i18n.t('tasks.archiveText', { title: task.title }),
      confirmLabel: this.i18n.t('common.archive'),
      tone: 'danger'
    });
    if (!confirmed) {
      return;
    }

    this.archivingId.set(task.id);
    try {
      await firstValueFrom(this.tasksApi.archiveTask(task.id));
      this.toast.success(this.i18n.t('tasks.archived'));
      await this.load();
    } catch (error) {
      this.toast.error(this.apiError.message(error));
    } finally {
      this.archivingId.set(null);
    }
  }

  private async loadEmployees(): Promise<void> {
    try {
      const request = this.auth.isAdmin()
        ? this.usersApi.getEmployeeOptions()
        : this.teamApi.getOptions();
      this.employees.set(await firstValueFrom(request));
    } catch {
      // The employee filter is optional; the task list still renders.
    }
  }
}