import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { TasksApiService } from '../../../core/api/tasks-api.service';
import { TeamApiService } from '../../../core/api/team-api.service';
import { UsersApiService } from '../../../core/api/users-api.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import {
  ProgressStatus,
  TaskAssignment,
  TaskAssignmentInput,
  TaskDetails,
  UserOption
} from '../../../core/models';
import { ApiErrorService } from '../../../core/services/api-error.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { addDaysIso, isDateBeforeToday, todayIso } from '../../../core/utils/date.util';
import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { LocalizedDatePipe } from '../../../shared/pipes/localized-date.pipe';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-task-detail-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AvatarComponent,
    BadgeComponent,
    EmptyStateComponent,
    IconComponent,
    ModalComponent,
    SpinnerComponent,
    LocalizedDatePipe,
    TranslatePipe
  ],
  template: `
    <section class="page">
      <header class="page-header">
        <div class="page-header__text">
          <p class="page-kicker">{{ 'tasks.detailsTitle' | translate }}</p>
          <h1 class="page-title">{{ task()?.title || ('common.loading' | translate) }}</h1>
          @if (task(); as loaded) {
            <p class="page-subtitle">
              {{ 'tasks.createdBy' | translate: { name: loaded.createdByName } }} ·
              {{ loaded.createdAt | localizedDate: 'datetime' }}
            </p>
          }
        </div>
        <div class="page-actions">
          <a class="btn btn--ghost" routerLink="/app/tasks">
            <app-icon name="arrow-left" [size]="16" />
            {{ 'tasks.backToList' | translate }}
          </a>
          @if (task(); as loaded) {
            @if (loaded.canEdit && !loaded.isArchived) {
              <a class="btn btn--secondary" [routerLink]="['/app/tasks', loaded.id, 'edit']">
                <app-icon name="edit" [size]="16" />
                {{ 'common.edit' | translate }}
              </a>
              <button type="button" class="btn btn--danger-soft" [disabled]="busy()" (click)="archive(loaded)">
                <app-icon name="archive" [size]="16" />
                {{ 'common.archive' | translate }}
              </button>
            }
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
            <a class="btn btn--secondary" routerLink="/app/tasks">{{ 'tasks.backToList' | translate }}</a>
          </app-empty-state>
        </div>
      } @else {
        @if (task(); as loaded) {
        <div class="task-summary card">
          <div class="task-summary__chips">
            <app-badge type="priority" [value]="loaded.priority" />
            @if (loaded.isArchived) {
              <app-badge type="custom" [value]="'tasks.archivedBadge' | translate" tone="neutral" [dot]="true" />
            } @else {
              <app-badge
                type="custom"
                [value]="'tasks.assignmentCount' | translate: { count: loaded.assignmentCount }"
                tone="info"
              />
            }
            @if (loaded.overdueCount > 0) {
              <app-badge
                type="custom"
                [value]="'tasks.overdueCount' | translate: { count: loaded.overdueCount }"
                tone="danger"
                [dot]="true"
              />
            }
          </div>
          <div class="task-summary__metric">
            <span>{{ 'common.progress' | translate }}</span>
            <strong>{{ completedPercentage(loaded) }}%</strong>
            <div class="progress-bar" [class.progress-bar--success]="completedPercentage(loaded) >= 100">
              <span class="progress-bar__fill" [style.width.%]="completedPercentage(loaded)"></span>
            </div>
          </div>
          <div class="task-summary__counts">
            <div>
              <span>{{ 'status.Pending' | translate }}</span>
              <strong>{{ loaded.pendingCount }}</strong>
            </div>
            <div>
              <span>{{ 'status.InProgress' | translate }}</span>
              <strong>{{ loaded.inProgressCount }}</strong>
            </div>
            <div>
              <span>{{ 'status.Completed' | translate }}</span>
              <strong>{{ loaded.completedCount }}</strong>
            </div>
          </div>
        </div>

        <section class="card">
          <div class="card__header card__header--bordered">
            <div>
              <h2 class="card__title">{{ 'common.description' | translate }}</h2>
              <p class="card__subtitle">{{ 'tasks.sectionDetails' | translate }}</p>
            </div>
            <app-icon name="clipboard" [size]="19" />
          </div>
          <div class="card__body">
            <p class="task-description">{{ loaded.description }}</p>
            <div class="task-metadata">
              <span>
                <app-icon name="user" [size]="15" />
                {{ 'tasks.createdBy' | translate: { name: loaded.createdByName } }}
              </span>
              <span>
                <app-icon name="calendar" [size]="15" />
                {{ loaded.createdAt | localizedDate: 'datetime' }}
              </span>
              @if (loaded.updatedAt) {
                <span>
                  <app-icon name="refresh" [size]="15" />
                  {{ 'common.updatedAt' | translate }} {{ loaded.updatedAt | localizedDate: 'datetime' }}
                </span>
              }
            </div>
          </div>
        </section>

        <section class="table-card">
          <div class="card__header card__header--bordered">
            <div>
              <h2 class="card__title">{{ 'tasks.assignmentsTitle' | translate }}</h2>
              <p class="card__subtitle">{{ 'tasks.assignmentsSubtitle' | translate }}</p>
            </div>
            @if (loaded.canAssign && !loaded.isArchived) {
              <button type="button" class="btn btn--primary btn--sm" (click)="openAssign(loaded)">
                <app-icon name="plus" [size]="15" />
                {{ 'tasks.assignTitle' | translate }}
              </button>
            }
          </div>

          @if (loaded.assignments.length === 0) {
            <app-empty-state icon="users" [title]="'tasks.noAssignments' | translate" />
          } @else {
            <div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>{{ 'common.assignedTo' | translate }}</th>
                    <th>{{ 'common.status' | translate }}</th>
                    <th>{{ 'common.dueDate' | translate }}</th>
                    <th>{{ 'common.assignedBy' | translate }}</th>
                    <th>{{ 'common.completedAt' | translate }}</th>
                    <th>{{ 'common.actions' | translate }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (assignment of loaded.assignments; track assignment.id) {
                    <tr>
                      <td>
                        <div class="cell-person">
                          <app-avatar [name]="assignment.employeeName" [size]="34" />
                          <span>
                            <span class="cell-main">{{ assignment.employeeName }}</span>
                            <span class="cell-sub">{{ assignment.employeeEmail }}</span>
                          </span>
                        </div>
                      </td>
                      <td>
                        <div class="status-stack">
                          <app-badge type="status" [value]="assignment.status" />
                          @if (assignment.isOverdue) {
                            <app-badge type="custom" [value]="'common.overdue' | translate" tone="danger" />
                          }
                        </div>
                      </td>
                      <td>
                        <span [class.text-danger]="assignment.isOverdue">
                          {{ assignment.dueDate | localizedDate: 'short' }}
                        </span>
                      </td>
                      <td>{{ assignment.assignedByName }}</td>
                      <td>
                        {{
                          assignment.completedAt
                            ? (assignment.completedAt | localizedDate: 'datetime')
                            : ('common.notAvailable' | translate)
                        }}
                      </td>
                      <td>
                        <div class="cell-actions">
                          @if (loaded.canEdit && !loaded.isArchived) {
                            <button
                              type="button"
                              class="btn btn--ghost btn--sm btn--icon"
                              [attr.title]="'tasks.manage' | translate"
                              (click)="openEditAssignment(assignment)"
                            >
                              <app-icon name="sliders" [size]="16" />
                            </button>
                            <button
                              type="button"
                              class="btn btn--ghost btn--sm btn--icon text-danger"
                              [disabled]="assignment.status === 'Completed' || deletingId() === assignment.id"
                              [attr.title]="
                                assignment.status === 'Completed'
                                  ? ('tasks.completedLocked' | translate)
                                  : ('tasks.removeAssignment' | translate)
                              "
                              (click)="removeAssignment(assignment)"
                            >
                              @if (deletingId() === assignment.id) {
                                <app-spinner [size]="14" />
                              } @else {
                                <app-icon name="trash" [size]="16" />
                              }
                            </button>
                          } @else {
                            <span class="text-muted">—</span>
                          }
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      }
      }
    </section>

    <app-modal
      [open]="assignOpen()"
      [title]="'tasks.assignTitle' | translate"
      [subtitle]="'tasks.assignSubtitle' | translate"
      [size]="'lg'"
      [hasFooter]="true"
      (closed)="closeAssign()"
    >
      <form [formGroup]="assignForm" class="stack stack--sm" (ngSubmit)="assignEmployees()">
        @if (assignError()) {
          <div class="alert alert--danger">
            <app-icon name="alert" [size]="17" />
            <span>{{ assignError() }}</span>
          </div>
        }
        @if (assignableEmployees().length === 0) {
          <div class="alert alert--info">
            <app-icon name="info" [size]="17" />
            <span>{{ 'tasks.noAvailableEmployees' | translate }}</span>
          </div>
        } @else {
          <div class="assignment-list" formArrayName="assignments">
            @for (row of assignRows.controls; track $index) {
              <div class="assignment-row" [formGroupName]="$index">
                <div class="field">
                  <label class="label" [for]="'assign-employee-' + $index">
                    {{ 'tasks.selectEmployee' | translate }}
                  </label>
                  <select
                    [id]="'assign-employee-' + $index"
                    class="select"
                    formControlName="employeeId"
                    [class.select--invalid]="assignRowInvalid($index, 'employeeId')"
                  >
                    <option [ngValue]="null">{{ 'tasks.selectEmployee' | translate }}</option>
                    @for (employee of availableForRow($index); track employee.id) {
                      <option [ngValue]="employee.id">{{ employee.fullName }}</option>
                    }
                  </select>
                  @if (assignRowInvalid($index, 'employeeId')) {
                    <p class="field-error">{{ 'tasks.employeeRequired' | translate }}</p>
                  }
                </div>
                <div class="field">
                  <label class="label" [for]="'assign-due-' + $index">
                    {{ 'common.dueDate' | translate }}
                  </label>
                  <input
                    [id]="'assign-due-' + $index"
                    type="date"
                    class="input"
                    formControlName="dueDate"
                    [min]="today"
                    [class.input--invalid]="assignRowInvalid($index, 'dueDate')"
                  />
                  @if (assignRowInvalid($index, 'dueDate')) {
                    <p class="field-error">{{ 'tasks.dueDateRequired' | translate }}</p>
                  }
                </div>
                <button
                  type="button"
                  class="btn btn--ghost btn--icon"
                  [disabled]="assignRows.length <= 1"
                  [attr.title]="'common.remove' | translate"
                  (click)="removeAssignRow($index)"
                >
                  <app-icon name="trash" [size]="16" />
                </button>
              </div>
            }
          </div>
        }
      </form>

      <div modalFooter>
        <button type="button" class="btn btn--secondary" (click)="closeAssign()">
          {{ 'common.cancel' | translate }}
        </button>
        @if (assignableEmployees().length > 0) {
          <button type="button" class="btn btn--ghost" (click)="addAssignRow()">
            <app-icon name="plus" [size]="15" />
            {{ 'tasks.addEmployee' | translate }}
          </button>
          <button
            type="button"
            class="btn btn--primary"
            [disabled]="assigning()"
            (click)="assignEmployees()"
          >
            @if (assigning()) {
              <app-spinner [size]="15" />
            }
            {{ 'tasks.assignTitle' | translate }}
          </button>
        }
      </div>
    </app-modal>

    <app-modal
      [open]="!!editingAssignment()"
      [title]="'tasks.updateAssignmentTitle' | translate"
      [subtitle]="'tasks.updateAssignmentText' | translate: { name: editingAssignment()?.employeeName || '' }"
      [size]="'sm'"
      [hasFooter]="true"
      (closed)="closeEditAssignment()"
    >
      <form [formGroup]="assignmentForm" class="stack stack--sm" (ngSubmit)="saveAssignment()">
        @if (assignmentError()) {
          <div class="alert alert--danger">
            <app-icon name="alert" [size]="17" />
            <span>{{ assignmentError() }}</span>
          </div>
        }
        <div class="field">
          <label class="label" for="assignmentDueDate">{{ 'common.dueDate' | translate }}</label>
          <input
            id="assignmentDueDate"
            type="date"
            class="input"
            formControlName="dueDate"
            [class.input--invalid]="dueDateInvalid()"
          />
          @if (dueDateInvalid()) {
            <p class="field-error">{{ 'form.futureDate' | translate }}</p>
          }
        </div>
        <div class="field">
          <label class="label" for="assignmentStatus">{{ 'tasks.assignmentStatus' | translate }}</label>
          <select id="assignmentStatus" class="select" formControlName="status">
            <option value="Pending">{{ 'status.Pending' | translate }}</option>
            <option value="InProgress">{{ 'status.InProgress' | translate }}</option>
            <option value="Completed">{{ 'status.Completed' | translate }}</option>
          </select>
        </div>
      </form>

      <div modalFooter>
        <button type="button" class="btn btn--secondary" (click)="closeEditAssignment()">
          {{ 'common.cancel' | translate }}
        </button>
        <button type="button" class="btn btn--primary" [disabled]="savingAssignment()" (click)="saveAssignment()">
          @if (savingAssignment()) {
            <app-spinner [size]="15" />
          }
          {{ 'common.save' | translate }}
        </button>
      </div>
    </app-modal>
  `,
  styles: [
    `
      .task-summary {
        display: flex;
        align-items: center;
        gap: 1.5rem;
        flex-wrap: wrap;
        padding: 1.1rem 1.25rem;
      }

      .task-summary__chips {
        display: flex;
        align-items: center;
        gap: 0.4rem;
        flex-wrap: wrap;
      }

      .task-summary__metric {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
        flex: 1;
        min-width: 10rem;
      }

      .task-summary__metric span {
        color: var(--color-text-muted);
        font-size: 0.68rem;
        font-weight: 650;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }

      .task-summary__metric strong {
        font-size: 1.2rem;
        letter-spacing: -0.02em;
      }

      .task-summary__counts {
        display: flex;
        align-items: center;
        gap: 1.4rem;
      }

      .task-summary__counts div {
        display: flex;
        flex-direction: column;
        gap: 0.08rem;
      }

      .task-summary__counts span {
        color: var(--color-text-muted);
        font-size: 0.65rem;
      }

      .task-summary__counts strong {
        font-size: 1rem;
      }

      .task-description {
        margin: 0;
        color: var(--color-text-soft);
        font-size: 0.84rem;
        line-height: 1.7;
        white-space: pre-line;
      }

      .task-metadata {
        display: flex;
        align-items: center;
        gap: 1rem;
        flex-wrap: wrap;
        margin-top: 1rem;
        padding-top: 0.9rem;
        border-top: 1px solid var(--color-border);
        color: var(--color-text-muted);
        font-size: 0.72rem;
      }

      .task-metadata span {
        display: inline-flex;
        align-items: center;
        gap: 0.3rem;
      }

      .status-stack {
        display: flex;
        align-items: center;
        gap: 0.3rem;
        flex-wrap: wrap;
      }

      .assignment-list {
        display: flex;
        flex-direction: column;
        gap: 0.7rem;
      }

      .assignment-row {
        display: grid;
        grid-template-columns: minmax(11rem, 1fr) minmax(9rem, 0.7fr) auto;
        align-items: start;
        gap: 0.7rem;
        padding: 0.7rem;
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        background: var(--color-surface-muted);
      }
    `
  ]
})
export class TaskDetailPageComponent implements OnInit {
  private readonly tasksApi = inject(TasksApiService);
  private readonly usersApi = inject(UsersApiService);
  private readonly teamApi = inject(TeamApiService);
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
  readonly busy = signal(false);
  readonly deletingId = signal<number | null>(null);
  readonly task = signal<TaskDetails | null>(null);
  readonly employees = signal<UserOption[]>([]);

  readonly assignOpen = signal(false);
  readonly assigning = signal(false);
  readonly assignError = signal('');
  readonly today = todayIso();

  readonly editingAssignment = signal<TaskAssignment | null>(null);
  readonly savingAssignment = signal(false);
  readonly assignmentError = signal('');

  readonly assignForm = this.formBuilder.group({
    assignments: this.formBuilder.array([this.createAssignRow()])
  });

  readonly assignmentForm = this.formBuilder.nonNullable.group({
    dueDate: [todayIso(), [Validators.required]],
    status: ['Pending' as ProgressStatus, [Validators.required]]
  });

  get assignRows() {
    return this.assignForm.controls.assignments;
  }

  async ngOnInit(): Promise<void> {
    await this.load();
    await this.loadEmployees();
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
      this.task.set(await firstValueFrom(this.tasksApi.getTask(id)));
    } catch (error) {
      this.error.set(this.apiError.message(error));
    } finally {
      this.loading.set(false);
    }
  }

  completedPercentage(task: TaskDetails): number {
    return task.assignmentCount === 0
      ? 0
      : Math.round((task.completedCount / task.assignmentCount) * 100);
  }

  assignableEmployees(): UserOption[] {
    const assigned = new Set(this.task()?.assignments.map((assignment) => assignment.employeeId) ?? []);
    return this.employees().filter((employee) => !assigned.has(employee.id));
  }

  availableForRow(index: number): UserOption[] {
    const currentValue = this.assignRows.at(index)?.controls.employeeId.value ?? null;
    const selectedElsewhere = new Set(
      this.assignRows.controls
        .map((group, position) => (position === index ? null : group.controls.employeeId.value))
        .filter((value): value is number => typeof value === 'number')
    );

    return this.assignableEmployees().filter(
      (employee) => employee.id === currentValue || !selectedElsewhere.has(employee.id)
    );
  }

  openAssign(task: TaskDetails): void {
    this.assignError.set('');
    this.assignRows.clear();
    this.assignRows.push(this.createAssignRow());
    this.assignOpen.set(true);
    if (this.employees().length === 0) {
      void this.loadEmployees();
    }
    void task;
  }

  closeAssign(): void {
    this.assignOpen.set(false);
  }

  addAssignRow(): void {
    this.assignRows.push(this.createAssignRow());
  }

  removeAssignRow(index: number): void {
    if (this.assignRows.length > 1) {
      this.assignRows.removeAt(index);
    }
  }

  assignRowInvalid(index: number, control: 'employeeId' | 'dueDate'): boolean {
    const group = this.assignRows.at(index);
    if (!group) {
      return false;
    }
    const formControl = group.controls[control];
    return formControl.invalid && (formControl.touched || formControl.dirty);
  }

  async assignEmployees(): Promise<void> {
    const task = this.task();
    if (!task) {
      return;
    }

    this.assignRows.markAllAsTouched();
    const rows = this.assignRows.getRawValue();
    const invalidRow = rows.find((row) => !row.employeeId || !row.dueDate || isDateBeforeToday(row.dueDate));
    if (invalidRow) {
      this.assignError.set(this.i18n.t('tasks.dueDateRequired'));
      return;
    }

    const ids = rows.map((row) => row.employeeId as number);
    if (new Set(ids).size !== ids.length) {
      this.assignError.set(this.i18n.t('form.duplicateEmployee'));
      return;
    }

    const payload: TaskAssignmentInput[] = rows.map((row) => ({
      employeeId: row.employeeId as number,
      dueDate: row.dueDate as string
    }));

    this.assigning.set(true);
    this.assignError.set('');

    try {
      await firstValueFrom(this.tasksApi.assignEmployees(task.id, { assignments: payload }));
      this.toast.success(this.i18n.t('tasks.assigned'));
      this.assignOpen.set(false);
      await this.load();
    } catch (error) {
      this.assignError.set(this.apiError.message(error));
    } finally {
      this.assigning.set(false);
    }
  }

  openEditAssignment(assignment: TaskAssignment): void {
    this.assignmentError.set('');
    this.assignmentForm.reset({
      dueDate: assignment.dueDate,
      status: assignment.status
    });
    this.editingAssignment.set(assignment);
  }

  closeEditAssignment(): void {
    this.editingAssignment.set(null);
  }

  dueDateInvalid(): boolean {
    const control = this.assignmentForm.controls.dueDate;
    if (!control.invalid) {
      return false;
    }
    return control.touched || control.dirty;
  }

  async saveAssignment(): Promise<void> {
    const assignment = this.editingAssignment();
    if (!assignment) {
      return;
    }

    this.assignmentForm.markAllAsTouched();
    const value = this.assignmentForm.getRawValue();
    if (!value.dueDate || isDateBeforeToday(value.dueDate)) {
      this.assignmentError.set(this.i18n.t('form.futureDate'));
      return;
    }

    this.savingAssignment.set(true);
    this.assignmentError.set('');

    try {
      await firstValueFrom(
        this.tasksApi.updateAssignment(assignment.id, {
          dueDate: value.dueDate,
          status: value.status
        })
      );
      this.toast.success(this.i18n.t('tasks.assignmentUpdated'));
      this.editingAssignment.set(null);
      await this.load();
    } catch (error) {
      this.assignmentError.set(this.apiError.message(error));
    } finally {
      this.savingAssignment.set(false);
    }
  }

  async removeAssignment(assignment: TaskAssignment): Promise<void> {
    if (assignment.status === 'Completed') {
      this.toast.error(this.i18n.t('tasks.completedLocked'));
      return;
    }

    const confirmed = await this.confirm.confirm({
      title: this.i18n.t('tasks.deleteAssignmentTitle'),
      message: this.i18n.t('tasks.deleteAssignmentText', { name: assignment.employeeName }),
      confirmLabel: this.i18n.t('common.remove'),
      tone: 'danger'
    });
    if (!confirmed) {
      return;
    }

    this.deletingId.set(assignment.id);
    try {
      await firstValueFrom(this.tasksApi.deleteAssignment(assignment.id));
      this.toast.success(this.i18n.t('tasks.assignmentDeleted'));
      await this.load();
    } catch (error) {
      this.toast.error(this.apiError.message(error));
    } finally {
      this.deletingId.set(null);
    }
  }

  async archive(task: TaskDetails): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: this.i18n.t('tasks.archiveTitle'),
      message: this.i18n.t('tasks.archiveText', { title: task.title }),
      confirmLabel: this.i18n.t('common.archive'),
      tone: 'danger'
    });
    if (!confirmed) {
      return;
    }

    this.busy.set(true);
    try {
      await firstValueFrom(this.tasksApi.archiveTask(task.id));
      this.toast.success(this.i18n.t('tasks.archived'));
      await this.router.navigate(['/app/tasks']);
    } catch (error) {
      this.toast.error(this.apiError.message(error));
    } finally {
      this.busy.set(false);
    }
  }

  private async loadEmployees(): Promise<void> {
    try {
      const request = this.auth.isAdmin()
        ? this.usersApi.getEmployeeOptions()
        : this.teamApi.getOptions();
      this.employees.set(await firstValueFrom(request));
    } catch {
      // Assignment creation stays available only when employees can be loaded.
    }
  }

  private createAssignRow() {
    return this.formBuilder.group({
      employeeId: [null as number | null, [Validators.required]],
      dueDate: [addDaysIso(7), [Validators.required]]
    });
  }
}