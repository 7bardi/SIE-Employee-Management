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
  TaskAssignmentInput,
  TaskDetails,
  TaskPriority,
  UserOption
} from '../../../core/models';
import { ApiErrorService } from '../../../core/services/api-error.service';
import { ToastService } from '../../../core/services/toast.service';
import { addDaysIso, isDateBeforeToday, todayIso } from '../../../core/utils/date.util';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-task-form-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconComponent, SpinnerComponent, TranslatePipe],
  template: `
    <section class="page">
      <header class="page-header">
        <div class="page-header__text">
          <p class="page-kicker">{{ 'nav.workspace' | translate }}</p>
          <h1 class="page-title">
            {{ (isEdit() ? 'tasks.editTitle' : 'tasks.createTitle') | translate }}
          </h1>
          <p class="page-subtitle">
            {{ (isEdit() ? 'tasks.editSubtitle' : 'tasks.createSubtitle') | translate }}
          </p>
        </div>
        <div class="page-actions">
          <a class="btn btn--ghost" [routerLink]="isEdit() && taskId() ? ['/app/tasks', taskId()] : ['/app/tasks']">
            <app-icon name="arrow-left" [size]="16" />
            {{ 'tasks.backToList' | translate }}
          </a>
        </div>
      </header>

      @if (loading()) {
        <div class="card">
          <div class="loading-block">
            <app-spinner [size]="22" />
            <span>{{ 'common.loadingPage' | translate }}</span>
          </div>
        </div>
      } @else if (loadError()) {
        <div class="card">
          <div class="card__body">
            <div class="alert alert--danger">
              <app-icon name="alert" [size]="18" />
              <span>{{ loadError() }}</span>
            </div>
            <div class="form-actions">
              <a class="btn btn--secondary" routerLink="/app/tasks">{{ 'tasks.backToList' | translate }}</a>
              <button type="button" class="btn btn--primary" (click)="initialize()">
                {{ 'common.retry' | translate }}
              </button>
            </div>
          </div>
        </div>
      } @else {
        <form class="form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
          @if (submitError()) {
            <div class="alert alert--danger">
              <app-icon name="alert" [size]="18" />
              <span>{{ submitError() }}</span>
            </div>
          }

          <section class="card">
            <div class="card__header card__header--bordered">
              <div>
                <h2 class="card__title">{{ 'tasks.sectionDetails' | translate }}</h2>
                <p class="card__subtitle">{{ 'tasks.subtitle' | translate }}</p>
              </div>
              <span class="form-section__icon"><app-icon name="clipboard" [size]="19" /></span>
            </div>
            <div class="card__body">
              <div class="form-grid">
                <div class="field field--full">
                  <label class="label" for="title">
                    {{ 'common.title' | translate }}
                    <span class="label__optional">*</span>
                  </label>
                  <input
                    id="title"
                    type="text"
                    class="input"
                    formControlName="title"
                    [placeholder]="'tasks.titlePlaceholder' | translate"
                    [class.input--invalid]="invalid('title')"
                  />
                  @if (invalid('title')) {
                    <p class="field-error">
                      {{
                        form.controls.title.hasError('minlength')
                          ? ('form.titleMin' | translate)
                          : ('form.required' | translate)
                      }}
                    </p>
                  }
                </div>

                <div class="field field--full">
                  <label class="label" for="description">
                    {{ 'common.description' | translate }}
                    <span class="label__optional">*</span>
                  </label>
                  <textarea
                    id="description"
                    class="textarea"
                    rows="5"
                    formControlName="description"
                    [placeholder]="'tasks.descriptionPlaceholder' | translate"
                    [class.textarea--invalid]="invalid('description')"
                  ></textarea>
                  @if (invalid('description')) {
                    <p class="field-error">
                      {{
                        form.controls.description.hasError('minlength')
                          ? ('form.descriptionMin' | translate)
                          : ('form.required' | translate)
                      }}
                    </p>
                  }
                </div>

                <div class="field">
                  <label class="label" for="priority">
                    {{ 'common.priority' | translate }}
                    <span class="label__optional">*</span>
                  </label>
                  <select id="priority" class="select" formControlName="priority">
                    <option value="Low">{{ 'priority.Low' | translate }}</option>
                    <option value="Medium">{{ 'priority.Medium' | translate }}</option>
                    <option value="High">{{ 'priority.High' | translate }}</option>
                    <option value="Urgent">{{ 'priority.Urgent' | translate }}</option>
                  </select>
                </div>
              </div>
            </div>
          </section>

          @if (!isEdit()) {
            <section class="card">
              <div class="card__header card__header--bordered">
                <div>
                  <h2 class="card__title">{{ 'tasks.sectionAssignments' | translate }}</h2>
                  <p class="card__subtitle">{{ 'tasks.assignmentHint' | translate }}</p>
                </div>
                <button type="button" class="btn btn--secondary btn--sm" (click)="addAssignment()">
                  <app-icon name="plus" [size]="15" />
                  {{ 'tasks.addEmployee' | translate }}
                </button>
              </div>
              <div class="card__body">
                @if (assignmentError()) {
                  <div class="alert alert--danger assignment-alert">
                    <app-icon name="alert" [size]="17" />
                    <span>{{ assignmentError() }}</span>
                  </div>
                }

                @if (employees().length === 0) {
                  <div class="alert alert--info">
                    <app-icon name="info" [size]="17" />
                    <span>{{ 'tasks.noEmployeeOptions' | translate }}</span>
                  </div>
                }

                <div class="assignment-list" formArrayName="assignments">
                  @for (assignment of assignments.controls; track $index) {
                    <div class="assignment-row" [formGroupName]="$index">
                      <span class="assignment-row__index">{{ $index + 1 }}</span>
                      <div class="field">
                        <label class="label" [for]="'employee-' + $index">
                          {{ 'tasks.selectEmployee' | translate }}
                        </label>
                        <select
                          [id]="'employee-' + $index"
                          class="select"
                          formControlName="employeeId"
                          [class.select--invalid]="assignmentInvalid($index, 'employeeId')"
                        >
                          <option [ngValue]="null">{{ 'tasks.selectEmployee' | translate }}</option>
                          @for (employee of availableEmployees($index); track employee.id) {
                            <option [ngValue]="employee.id">
                              {{ employee.fullName }}
                              @if (employee.departmentName) {
                                — {{ employee.departmentName }}
                              }
                            </option>
                          }
                        </select>
                        @if (assignmentInvalid($index, 'employeeId')) {
                          <p class="field-error">{{ 'tasks.employeeRequired' | translate }}</p>
                        }
                      </div>
                      <div class="field">
                        <label class="label" [for]="'dueDate-' + $index">
                          {{ 'common.dueDate' | translate }}
                        </label>
                        <input
                          [id]="'dueDate-' + $index"
                          type="date"
                          class="input"
                          formControlName="dueDate"
                          [min]="today"
                          [class.input--invalid]="assignmentInvalid($index, 'dueDate')"
                        />
                        @if (assignmentInvalid($index, 'dueDate')) {
                          <p class="field-error">{{ 'tasks.dueDateRequired' | translate }}</p>
                        }
                      </div>
                      <button
                        type="button"
                        class="btn btn--ghost btn--icon assignment-row__remove"
                        [disabled]="assignments.length <= 1"
                        [attr.title]="'common.remove' | translate"
                        (click)="removeAssignment($index)"
                      >
                        <app-icon name="trash" [size]="16" />
                      </button>
                    </div>
                  }
                </div>

                @if (availableEmployees(0).length === 0 && assignments.length >= employees().length) {
                  <p class="hint">{{ 'tasks.noAvailableEmployees' | translate }}</p>
                }
              </div>
            </section>
          } @else {
            <section class="card">
              <div class="card__body assignment-note">
                <span class="form-section__icon"><app-icon name="users" [size]="20" /></span>
                <div>
                  <strong>{{ 'tasks.sectionAssignments' | translate }}</strong>
                  <p class="text-muted">{{ 'tasks.editSubtitle' | translate }}</p>
                </div>
                <a
                  class="btn btn--secondary btn--sm"
                  [routerLink]="taskId() ? ['/app/tasks', taskId()] : ['/app/tasks']"
                >
                  {{ 'tasks.manage' | translate }}
                  <app-icon name="chevron-right" [size]="15" />
                </a>
              </div>
            </section>
          }

          <div class="form-actions">
            <a class="btn btn--secondary" [routerLink]="isEdit() && taskId() ? ['/app/tasks', taskId()] : ['/app/tasks']">
              {{ 'common.cancel' | translate }}
            </a>
            <button type="submit" class="btn btn--primary" [disabled]="saving()">
              @if (saving()) {
                <app-spinner [size]="16" />
                {{ 'common.saving' | translate }}
              } @else {
                <app-icon name="check" [size]="16" />
                {{ (isEdit() ? 'common.save' : 'common.create') | translate }}
              }
            </button>
          </div>
        </form>
      }
    </section>
  `,
  styles: [
    `
      .form {
        max-width: 62rem;
      }

      .assignment-alert {
        margin-bottom: 0.8rem;
      }

      .assignment-list {
        display: flex;
        flex-direction: column;
        gap: 0.7rem;
      }

      .assignment-row {
        display: grid;
        grid-template-columns: 1.6rem minmax(12rem, 1fr) minmax(9rem, 0.6fr) auto;
        align-items: start;
        gap: 0.7rem;
        padding: 0.75rem;
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        background: var(--color-surface-muted);
      }

      .assignment-row__index {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 1.6rem;
        height: 1.6rem;
        margin-top: 1.45rem;
        border-radius: 50%;
        color: var(--color-primary);
        background: var(--color-primary-soft);
        font-size: 0.7rem;
        font-weight: 700;
      }

      .assignment-row__remove {
        margin-top: 1.4rem;
      }

      .assignment-note {
        display: flex;
        align-items: center;
        gap: 0.8rem;
        flex-wrap: wrap;
      }

      .assignment-note div {
        flex: 1;
        min-width: 12rem;
      }

      .assignment-note strong {
        font-size: 0.85rem;
      }

      .assignment-note p {
        margin: 0.2rem 0 0;
        font-size: 0.76rem;
      }

      @media (max-width: 700px) {
        .assignment-row {
          grid-template-columns: 1fr;
        }

        .assignment-row__index,
        .assignment-row__remove {
          display: none;
        }
      }
    `
  ]
})
export class TaskFormPageComponent implements OnInit {
  private readonly tasksApi = inject(TasksApiService);
  private readonly usersApi = inject(UsersApiService);
  private readonly teamApi = inject(TeamApiService);
  private readonly apiError = inject(ApiErrorService);
  private readonly toast = inject(ToastService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);
  readonly auth = inject(AuthService);

  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly saving = signal(false);
  readonly submitError = signal('');
  readonly assignmentError = signal('');
  readonly isEdit = signal(false);
  readonly taskId = signal<number | null>(null);
  readonly employees = signal<UserOption[]>([]);
  readonly today = todayIso();

  readonly form = this.formBuilder.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(200)]],
    description: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(2000)]],
    priority: ['Medium' as TaskPriority, [Validators.required]],
    assignments: this.formBuilder.array([this.createAssignmentGroup()])
  });

  get assignments() {
    return this.form.controls.assignments;
  }

  async ngOnInit(): Promise<void> {
    await this.initialize();
  }

  async initialize(): Promise<void> {
    this.loading.set(true);
    this.loadError.set('');

    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.isEdit.set(Number.isFinite(id) && id > 0);
    this.taskId.set(this.isEdit() ? id : null);

    try {
      await this.loadEmployees();

      if (this.isEdit() && this.taskId()) {
        const task = await firstValueFrom(this.tasksApi.getTask(this.taskId()!));
        if (!task.canEdit) {
          this.loadError.set(this.i18n.t('errors.accessDenied'));
          return;
        }
        this.form.patchValue({
          title: task.title,
          description: task.description,
          priority: task.priority
        });
        this.assignments.clear();
      }
    } catch (error) {
      this.loadError.set(this.apiError.message(error));
    } finally {
      this.loading.set(false);
    }
  }

  availableEmployees(index: number): UserOption[] {
    const currentValue = this.assignments.at(index)?.controls.employeeId.value ?? null;
    const selectedElsewhere = new Set(
      this.assignments.controls
        .map((group, position) => (position === index ? null : group.controls.employeeId.value))
        .filter((value): value is number => typeof value === 'number')
    );

    return this.employees().filter(
      (employee) => employee.id === currentValue || !selectedElsewhere.has(employee.id)
    );
  }

  addAssignment(): void {
    this.assignmentError.set('');
    this.assignments.push(this.createAssignmentGroup());
  }

  removeAssignment(index: number): void {
    if (this.assignments.length <= 1) {
      return;
    }
    this.assignments.removeAt(index);
  }

  assignmentInvalid(index: number, control: 'employeeId' | 'dueDate'): boolean {
    const group = this.assignments.at(index);
    if (!group) {
      return false;
    }
    const formControl = group.controls[control];
    return formControl.invalid && (formControl.touched || formControl.dirty);
  }

  invalid(controlName: 'title' | 'description' | 'priority'): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.touched || control.dirty);
  }

  async submit(): Promise<void> {
    this.submitError.set('');
    this.assignmentError.set('');

    if (this.form.controls.title.invalid || this.form.controls.description.invalid || this.form.controls.priority.invalid) {
      this.form.controls.title.markAsTouched();
      this.form.controls.description.markAsTouched();
      this.form.controls.priority.markAsTouched();
      return;
    }

    let assignmentInputs: TaskAssignmentInput[] = [];

    if (!this.isEdit()) {
      this.assignments.markAllAsTouched();
      const rows = this.assignments.getRawValue();
      if (rows.length === 0) {
        this.assignmentError.set(this.i18n.t('form.atLeastOneEmployee'));
        return;
      }

      const invalidRow = rows.find((row) => !row.employeeId || !row.dueDate || isDateBeforeToday(row.dueDate));
      if (invalidRow) {
        this.assignmentError.set(this.i18n.t('tasks.dueDateRequired'));
        return;
      }

      const ids = rows.map((row) => row.employeeId as number);
      if (new Set(ids).size !== ids.length) {
        this.assignmentError.set(this.i18n.t('form.duplicateEmployee'));
        return;
      }

      assignmentInputs = rows.map((row) => ({
        employeeId: row.employeeId as number,
        dueDate: row.dueDate as string
      }));
    }

    this.saving.set(true);

    try {
      if (this.isEdit() && this.taskId()) {
        const value = this.form.getRawValue();
        await firstValueFrom(
          this.tasksApi.updateTask(this.taskId()!, {
            title: value.title.trim(),
            description: value.description.trim(),
            priority: value.priority
          })
        );
        this.toast.success(this.i18n.t('tasks.updated'));
        await this.router.navigate(['/app/tasks', this.taskId()]);
      } else {
        const value = this.form.getRawValue();
        const created = await firstValueFrom(
          this.tasksApi.createTask({
            title: value.title.trim(),
            description: value.description.trim(),
            priority: value.priority,
            assignments: assignmentInputs
          })
        );
        this.toast.success(this.i18n.t('tasks.created'));
        await this.router.navigate(['/app/tasks', created.id]);
      }
    } catch (error) {
      this.submitError.set(this.apiError.message(error));
    } finally {
      this.saving.set(false);
    }
  }

  private async loadEmployees(): Promise<void> {
    const request = this.auth.isAdmin()
      ? this.usersApi.getEmployeeOptions()
      : this.teamApi.getOptions();
    this.employees.set(await firstValueFrom(request));
  }

  private createAssignmentGroup() {
    return this.formBuilder.group({
      employeeId: [null as number | null, [Validators.required]],
      dueDate: [addDaysIso(7), [Validators.required]]
    });
  }
}