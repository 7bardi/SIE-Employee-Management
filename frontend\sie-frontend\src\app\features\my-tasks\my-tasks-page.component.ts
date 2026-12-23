import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, firstValueFrom } from 'rxjs';
import { TasksApiService } from '../../core/api/tasks-api.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { MyTask, PagedResult, ProgressStatus } from '../../core/models';
import { ApiErrorService } from '../../core/services/api-error.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { daysUntil } from '../../core/utils/date.util';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card.component';
import { LocalizedDatePipe } from '../../shared/pipes/localized-date.pipe';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-my-tasks-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    BadgeComponent,
    EmptyStateComponent,
    IconComponent,
    ModalComponent,
    PaginationComponent,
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
          <h1 class="page-title">{{ 'myTasks.title' | translate }}</h1>
          <p class="page-subtitle">{{ 'myTasks.subtitle' | translate }}</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn--ghost" (click)="load()">
            <app-icon name="refresh" [size]="16" />
            {{ 'common.refresh' | translate }}
          </button>
        </div>
      </header>

      <div class="grid grid--stats">
        <app-stat-card
          [label]="'myTasks.openCount' | translate"
          [value]="openCount()"
          icon="tasks"
          tone="primary"
        />
        <app-stat-card
          [label]="'myTasks.inProgressCount' | translate"
          [value]="inProgressCount()"
          icon="trending-up"
          tone="teal"
        />
        <app-stat-card
          [label]="'myTasks.completedCount' | translate"
          [value]="completedCount()"
          icon="check-circle"
          tone="success"
        />
        <app-stat-card
          [label]="'myTasks.overdueCount' | translate"
          [value]="overdueCount()"
          icon="alert"
          tone="danger"
          [alert]="overdueCount() > 0"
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
              [placeholder]="'myTasks.searchPlaceholder' | translate"
              [attr.aria-label]="'myTasks.searchPlaceholder' | translate"
            />
          </div>
          <div class="table-toolbar__right">
            <select class="select status-filter" [formControl]="filters.controls.status">
              <option value="">{{ 'myTasks.filterStatus' | translate }}</option>
              <option value="Pending">{{ 'status.Pending' | translate }}</option>
              <option value="InProgress">{{ 'status.InProgress' | translate }}</option>
              <option value="Completed">{{ 'status.Completed' | translate }}</option>
            </select>
            <select class="select status-filter" [formControl]="filters.controls.overdue">
              <option value="">{{ 'myTasks.filterOverdue' | translate }}</option>
              <option value="true">{{ 'common.overdue' | translate }}</option>
              <option value="false">{{ 'common.today' | translate }} +</option>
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
        } @else if (tasks().length === 0) {
          <app-empty-state icon="tasks" [title]="'myTasks.empty' | translate" />
        } @else {
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>{{ 'common.title' | translate }}</th>
                  <th>{{ 'common.priority' | translate }}</th>
                  <th>{{ 'common.status' | translate }}</th>
                  <th>{{ 'common.dueDate' | translate }}</th>
                  <th>{{ 'common.assignedBy' | translate }}</th>
                  <th>{{ 'common.actions' | translate }}</th>
                </tr>
              </thead>
              <tbody>
                @for (task of tasks(); track task.assignmentId) {
                  <tr [class.row-overdue]="task.isOverdue">
                    <td>
                      <button type="button" class="link-button" (click)="openTask(task)">
                        {{ task.title }}
                      </button>
                      @if (dueSoon(task)) {
                        <span class="cell-sub text-warning">{{ 'myTasks.dueSoon' | translate }}</span>
                      }
                    </td>
                    <td><app-badge type="priority" [value]="task.priority" /></td>
                    <td>
                      <div class="status-stack">
                        <app-badge type="status" [value]="task.status" />
                        @if (task.isOverdue) {
                          <app-badge type="custom" [value]="'common.overdue' | translate" tone="danger" />
                        }
                      </div>
                    </td>
                    <td>
                      <span [class.text-danger]="task.isOverdue">
                        {{ task.dueDate | localizedDate: 'short' }}
                      </span>
                    </td>
                    <td>{{ task.assignedByName }}</td>
                    <td>
                      <div class="cell-actions">
                        <button
                          type="button"
                          class="btn btn--ghost btn--sm btn--icon"
                          [attr.title]="'common.open' | translate"
                          (click)="openTask(task)"
                        >
                          <app-icon name="eye" [size]="16" />
                        </button>
                        @if (task.status === 'Pending') {
                          <button
                            type="button"
                            class="btn btn--secondary btn--sm"
                            [disabled]="busyId() === task.assignmentId"
                            (click)="changeStatus(task, 'InProgress')"
                          >
                            {{ 'myTasks.start' | translate }}
                          </button>
                        } @else if (task.status === 'Completed') {
                          <button
                            type="button"
                            class="btn btn--ghost btn--sm"
                            [disabled]="busyId() === task.assignmentId"
                            (click)="reopen(task)"
                          >
                            {{ 'myTasks.reopen' | translate }}
                          </button>
                        } @else {
                          <button
                            type="button"
                            class="btn btn--secondary btn--sm"
                            [disabled]="busyId() === task.assignmentId"
                            (click)="complete(task)"
                          >
                            <app-icon name="check" [size]="15" />
                            {{ 'myTasks.complete' | translate }}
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

    <app-modal
      [open]="!!selected()"
      [title]="selected()?.title || ('myTasks.detailTitle' | translate)"
      [subtitle]="selected() ? ('myTasks.assignedBy' | translate: { name: selected()!.assignedByName }) : ''"
      [size]="'lg'"
      [hasFooter]="true"
      (closed)="closeTask()"
    >
      @if (selected(); as task) {
        <div class="task-detail">
          <div class="cluster">
            <app-badge type="priority" [value]="task.priority" />
            <app-badge type="status" [value]="task.status" />
            @if (task.isOverdue) {
              <app-badge type="custom" [value]="'common.overdue' | translate" tone="danger" [dot]="true" />
            }
            @if (dueSoon(task)) {
              <app-badge type="custom" [value]="'myTasks.dueSoon' | translate" tone="warning" />
            }
          </div>

          <div class="detail-grid">
            <div>
              <span>{{ 'common.dueDate' | translate }}</span>
              <strong [class.text-danger]="task.isOverdue">
                {{ task.dueDate | localizedDate: 'long' }}
              </strong>
            </div>
            <div>
              <span>{{ 'common.assignedAt' | translate }}</span>
              <strong>{{ task.assignedAt | localizedDate: 'datetime' }}</strong>
            </div>
            @if (task.completedAt) {
              <div>
                <span>{{ 'common.completedAt' | translate }}</span>
                <strong>{{ task.completedAt | localizedDate: 'datetime' }}</strong>
              </div>
            }
          </div>

          @if (task.isOverdue) {
            <div class="alert alert--danger">
              <app-icon name="alert" [size]="17" />
              <span>{{ 'myTasks.overdueNotice' | translate }}</span>
            </div>
          }

          <div>
            <h3 class="detail-heading">{{ 'myTasks.description' | translate }}</h3>
            <p class="task-description">{{ task.description }}</p>
          </div>
        </div>
      }

      <div modalFooter>
        <button type="button" class="btn btn--secondary" (click)="closeTask()">
          {{ 'common.close' | translate }}
        </button>
        @if (selected(); as task) {
          @if (task.status === 'Pending') {
            <button
              type="button"
              class="btn"
              [disabled]="busyId() === task.assignmentId"
              (click)="changeStatus(task, 'InProgress')"
            >
              {{ 'myTasks.start' | translate }}
            </button>
          }
          @if (task.status !== 'Completed') {
            <button
              type="button"
              class="btn btn--primary"
              [disabled]="busyId() === task.assignmentId"
              (click)="complete(task)"
            >
              <app-icon name="check" [size]="15" />
              {{ 'myTasks.complete' | translate }}
            </button>
          } @else {
            <button
              type="button"
              class="btn btn--secondary"
              [disabled]="busyId() === task.assignmentId"
              (click)="reopen(task)"
            >
              {{ 'myTasks.reopen' | translate }}
            </button>
          }
        }
      </div>
    </app-modal>
  `,
  styles: [
    `
      .status-filter {
        min-height: 2.35rem;
        min-width: 9.5rem;
        font-size: 0.76rem;
      }

      .link-button {
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--color-text);
        font-size: 0.79rem;
        font-weight: 620;
        text-align: start;
      }

      .link-button:hover {
        color: var(--color-primary);
        text-decoration: underline;
      }

      .row-overdue td {
        background: #fffafa;
      }

      .status-stack {
        display: flex;
        align-items: center;
        gap: 0.3rem;
        flex-wrap: wrap;
      }

      .task-detail {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }

      .detail-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
        gap: 0.8rem;
        padding: 0.8rem;
        background: var(--color-surface-muted);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
      }

      .detail-grid div {
        display: flex;
        flex-direction: column;
        gap: 0.2rem;
      }

      .detail-grid span {
        color: var(--color-text-muted);
        font-size: 0.65rem;
        font-weight: 650;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }

      .detail-grid strong {
        font-size: 0.8rem;
      }

      .detail-heading {
        margin: 0 0 0.35rem;
        font-size: 0.78rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--color-text-muted);
      }

      .task-description {
        margin: 0;
        color: var(--color-text-soft);
        font-size: 0.84rem;
        line-height: 1.7;
        white-space: pre-line;
      }
    `
  ]
})
export class MyTasksPageComponent implements OnInit {
  private readonly tasksApi = inject(TasksApiService);
  private readonly apiError = inject(ApiErrorService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly i18n = inject(I18nService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly result = signal<PagedResult<MyTask> | null>(null);
  readonly selected = signal<MyTask | null>(null);
  readonly busyId = signal<number | null>(null);
  readonly pageSize = 10;

  readonly filters = this.formBuilder.nonNullable.group({
    search: '',
    status: '',
    overdue: ''
  });

  readonly tasks = () => this.result()?.items ?? [];
  readonly openCount = () => this.tasks().filter((task) => task.status !== 'Completed').length;
  readonly inProgressCount = () => this.tasks().filter((task) => task.status === 'InProgress').length;
  readonly completedCount = () => this.tasks().filter((task) => task.status === 'Completed').length;
  readonly overdueCount = () => this.tasks().filter((task) => task.isOverdue).length;

  ngOnInit(): void {
    void this.load();

    this.filters.valueChanges
      .pipe(debounceTime(280), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => void this.load(1));
  }

  dueSoon(task: MyTask): boolean {
    return task.status !== 'Completed' && !task.isOverdue && daysUntil(task.dueDate) <= 3;
  }

  async load(page = this.result()?.page ?? 1): Promise<void> {
    this.loading.set(true);
    this.error.set('');

    try {
      const values = this.filters.getRawValue();
      this.result.set(
        await firstValueFrom(
          this.tasksApi.getMyTasks({
            page,
            pageSize: this.pageSize,
            search: values.search.trim() || undefined,
            status: (values.status || '') as ProgressStatus | '',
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

  openTask(task: MyTask): void {
    this.selected.set(task);
  }

  closeTask(): void {
    this.selected.set(null);
  }

  async changeStatus(task: MyTask, status: ProgressStatus): Promise<void> {
    this.busyId.set(task.assignmentId);
    try {
      const updated = await firstValueFrom(
        this.tasksApi.updateMyTaskStatus(task.assignmentId, status)
      );
      this.selected.set(updated);
      this.toast.success(this.i18n.t('myTasks.statusUpdated'));
      await this.load();
    } catch (error) {
      this.toast.error(this.apiError.message(error));
    } finally {
      this.busyId.set(null);
    }
  }

  async complete(task: MyTask): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: this.i18n.t('myTasks.confirmCompleteTitle'),
      message: this.i18n.t('myTasks.confirmCompleteText', { title: task.title }),
      confirmLabel: this.i18n.t('myTasks.complete')
    });
    if (!confirmed) {
      return;
    }
    await this.changeStatus(task, 'Completed');
  }

  async reopen(task: MyTask): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: this.i18n.t('myTasks.confirmReopenTitle'),
      message: this.i18n.t('myTasks.confirmReopenText', { title: task.title }),
      confirmLabel: this.i18n.t('myTasks.reopen')
    });
    if (!confirmed) {
      return;
    }
    await this.changeStatus(task, 'InProgress');
  }
}