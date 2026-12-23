import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { OnboardingApiService } from '../../core/api/onboarding-api.service';
import { TeamApiService } from '../../core/api/team-api.service';
import { UsersApiService } from '../../core/api/users-api.service';
import { I18nService } from '../../core/i18n/i18n.service';
import {
  IntegrationState,
  OnboardingStep,
  TeamMember,
  UserListItem
} from '../../core/models';
import { ApiErrorService } from '../../core/services/api-error.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { ProgressRingComponent } from '../../shared/components/progress-ring/progress-ring.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

interface OnboardingProgressRow {
  id: number;
  fullName: string;
  email: string;
  departmentName: string | null;
  percentage: number;
  completed: number;
  total: number;
  inProgress: number;
  state: IntegrationState;
}

type Tab = 'progress' | 'steps';

@Component({
  selector: 'app-onboarding-page',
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
    TranslatePipe
  ],
  template: `
    <section class="page">
      <header class="page-header">
        <div class="page-header__text">
          <p class="page-kicker">{{ 'nav.workspace' | translate }}</p>
          <h1 class="page-title">{{ 'onboarding.title' | translate }}</h1>
          <p class="page-subtitle">{{ 'onboarding.subtitle' | translate }}</p>
        </div>
        <div class="page-actions">
          @if (tab() === 'steps' && auth.isAdmin()) {
            <button type="button" class="btn btn--primary" (click)="openCreateStep()">
              <app-icon name="plus" [size]="16" />
              {{ 'onboarding.newStep' | translate }}
            </button>
          }
          <button type="button" class="btn btn--ghost" (click)="refresh()">
            <app-icon name="refresh" [size]="16" />
            {{ 'common.refresh' | translate }}
          </button>
        </div>
      </header>

      <div class="tabs">
        <button
          type="button"
          class="tab"
          [class.tab--active]="tab() === 'progress'"
          (click)="tab.set('progress')"
        >
          <app-icon name="trending-up" [size]="15" />
          {{ 'onboarding.progress' | translate }}
        </button>
        <button
          type="button"
          class="tab"
          [class.tab--active]="tab() === 'steps'"
          (click)="tab.set('steps')"
        >
          <app-icon name="list" [size]="15" />
          {{ 'onboarding.templates' | translate }}
        </button>
      </div>

      @if (tab() === 'progress') {
        <div class="grid grid--stats">
          <app-stat-card
            [label]="'onboarding.employeeCount' | translate"
            [value]="rows().length"
            icon="users"
            tone="primary"
          />
          <app-stat-card
            [label]="'onboarding.completedCount' | translate"
            [value]="completedRows()"
            icon="check-circle"
            tone="success"
          />
          <app-stat-card
            [label]="'onboarding.averageCount' | translate"
            [value]="averagePercentage() + '%'"
            icon="onboarding"
            tone="teal"
          />
          <app-stat-card
            [label]="'onboarding.notStartedCount' | translate"
            [value]="notStartedRows()"
            icon="clock"
            tone="warning"
          />
        </div>

        <div class="table-card">
          <div class="table-toolbar">
            <div class="toolbar-search">
              <span class="toolbar-search__icon"><app-icon name="search" [size]="17" /></span>
              <input
                type="search"
                class="input"
                [value]="search()"
                (input)="search.set($any($event.target).value)"
                [placeholder]="'onboarding.searchPlaceholder' | translate"
                [attr.aria-label]="'onboarding.searchPlaceholder' | translate"
              />
            </div>
            <span class="text-muted result-count">
              {{ filteredRows().length }} / {{ rows().length }}
            </span>
          </div>

          @if (progressLoading()) {
            <div class="loading-block">
              <app-spinner [size]="22" />
              <span>{{ 'common.loadingPage' | translate }}</span>
            </div>
          } @else if (progressError()) {
            <app-empty-state icon="alert" [title]="'errors.genericTitle' | translate" [message]="progressError()">
              <button type="button" class="btn btn--secondary" (click)="refresh()">
                {{ 'common.retry' | translate }}
              </button>
            </app-empty-state>
          } @else if (filteredRows().length === 0) {
            <app-empty-state icon="onboarding" [title]="'onboarding.progressEmpty' | translate" />
          } @else {
            <div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>{{ 'common.fullName' | translate }}</th>
                    <th>{{ 'common.department' | translate }}</th>
                    <th>{{ 'onboarding.progress' | translate }}</th>
                    <th>{{ 'common.status' | translate }}</th>
                    <th>{{ 'common.actions' | translate }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of filteredRows(); track row.id) {
                    <tr>
                      <td>
                        <div class="cell-person">
                          <app-avatar [name]="row.fullName" [size]="36" />
                          <span>
                            <span class="cell-main">{{ row.fullName }}</span>
                            <span class="cell-sub">{{ row.email }}</span>
                          </span>
                        </div>
                      </td>
                      <td>{{ row.departmentName || ('common.notProvided' | translate) }}</td>
                      <td>
                        <div class="progress-cell">
                          <div class="progress-cell__head">
                            <span>{{ 'onboarding.stepsCompleted' | translate: { completed: row.completed, total: row.total } }}</span>
                            <span class="text-muted">{{ row.percentage }}%</span>
                          </div>
                          <div class="progress-bar" [class.progress-bar--success]="row.percentage >= 100">
                            <span class="progress-bar__fill" [style.width.%]="row.percentage"></span>
                          </div>
                        </div>
                      </td>
                      <td><app-badge type="integration" [value]="row.state" /></td>
                      <td>
                        <div class="cell-actions">
                          <a
                            class="btn btn--secondary btn--sm"
                            [routerLink]="['/app/onboarding/employees', row.id]"
                          >
                            <app-icon name="sliders" [size]="15" />
                            {{ 'tasks.manage' | translate }}
                          </a>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      } @else {
        <div class="grid grid--sidebar grid--sidebar-reverse">
          <section class="card">
            <div class="card__header card__header--bordered">
              <div>
                <h2 class="card__title">{{ 'onboarding.templateTitle' | translate }}</h2>
                <p class="card__subtitle">{{ 'onboarding.templatesSubtitle' | translate }}</p>
              </div>
              @if (auth.isAdmin() && steps().length > 0) {
                <button type="button" class="btn btn--secondary btn--sm" (click)="openCreateStep()">
                  <app-icon name="plus" [size]="15" />
                  {{ 'onboarding.newStep' | translate }}
                </button>
              }
            </div>
            <div class="card__body">
              @if (stepsLoading()) {
                <div class="loading-block">
                  <app-spinner [size]="22" />
                  <span>{{ 'common.loading' | translate }}</span>
                </div>
              } @else if (stepsError()) {
                <div class="alert alert--danger">
                  <app-icon name="alert" [size]="17" />
                  <span>{{ stepsError() }}</span>
                </div>
              } @else if (steps().length === 0) {
                <app-empty-state icon="list" [title]="'onboarding.emptySteps' | translate">
                  @if (auth.isAdmin()) {
                    <button type="button" class="btn btn--secondary" (click)="openCreateStep()">
                      <app-icon name="plus" [size]="16" />
                      {{ 'onboarding.newStep' | translate }}
                    </button>
                  }
                </app-empty-state>
              } @else {
                <div class="timeline">
                  @for (step of steps(); track step.id) {
                    <div class="timeline__item" [class.timeline__item--completed]="step.isActive">
                      <span class="timeline__marker">{{ step.sortOrder }}</span>
                      <div class="timeline__body">
                        <div class="step-head">
                          <strong class="timeline__title">{{ step.title }}</strong>
                          <app-badge
                            type="custom"
                            [value]="step.isActive ? ('onboarding.active' | translate) : ('onboarding.inactive' | translate)"
                            [tone]="step.isActive ? 'success' : 'neutral'"
                            [dot]="true"
                          />
                        </div>
                        <p class="timeline__description">{{ step.description }}</p>
                        <div class="step-actions">
                          <span class="timeline__meta">
                            {{ 'onboarding.sortOrderShort' | translate: { order: step.sortOrder } }}
                          </span>
                          @if (auth.isAdmin()) {
                            <button
                              type="button"
                              class="btn btn--ghost btn--sm btn--icon"
                              [attr.title]="'common.edit' | translate"
                              (click)="openEditStep(step)"
                            >
                              <app-icon name="edit" [size]="15" />
                            </button>
                            <button
                              type="button"
                              class="btn btn--ghost btn--sm btn--icon text-danger"
                              [attr.title]="'common.delete' | translate"
                              [disabled]="deletingStepId() === step.id"
                              (click)="deleteStep(step)"
                            >
                              @if (deletingStepId() === step.id) {
                                <app-spinner [size]="13" />
                              } @else {
                                <app-icon name="trash" [size]="15" />
                              }
                            </button>
                          }
                        </div>
                      </div>
                    </div>
                  }
                </div>
                <div class="divider"></div>
                <p class="hint">{{ 'onboarding.usedByHint' | translate }}</p>
              }
            </div>
          </section>

          <aside class="card card--flat info-panel">
            <div class="card__body">
              <span class="form-section__icon"><app-icon name="info" [size]="20" /></span>
              <h3>{{ 'onboarding.templates' | translate }}</h3>
              <p>{{ 'onboarding.templatesSubtitle' | translate }}</p>
              <div class="info-panel__stats">
                <div>
                  <span>{{ 'onboarding.active' | translate }}</span>
                  <strong>{{ activeSteps() }}</strong>
                </div>
                <div>
                  <span>{{ 'onboarding.inactive' | translate }}</span>
                  <strong>{{ steps().length - activeSteps() }}</strong>
                </div>
              </div>
            </div>
          </aside>
        </div>
      }
    </section>

    <app-modal
      [open]="stepOpen()"
      [title]="(stepId() ? 'onboarding.editStepTitle' : 'onboarding.newStepTitle') | translate"
      [subtitle]="'onboarding.templatesSubtitle' | translate"
      [size]="'sm'"
      [hasFooter]="true"
      (closed)="closeStep()"
    >
      <form [formGroup]="stepForm" class="stack stack--sm" (ngSubmit)="saveStep()">
        @if (stepError()) {
          <div class="alert alert--danger">
            <app-icon name="alert" [size]="17" />
            <span>{{ stepError() }}</span>
          </div>
        }
        <div class="field">
          <label class="label" for="stepTitle">
            {{ 'common.title' | translate }}
            <span class="label__optional">*</span>
          </label>
          <input
            id="stepTitle"
            type="text"
            class="input"
            formControlName="title"
            [placeholder]="'onboarding.stepTitlePlaceholder' | translate"
            [class.input--invalid]="stepInvalid('title')"
          />
          @if (stepInvalid('title')) {
            <p class="field-error">{{ 'form.required' | translate }}</p>
          }
        </div>
        <div class="field">
          <label class="label" for="stepDescription">
            {{ 'common.description' | translate }}
            <span class="label__optional">*</span>
          </label>
          <textarea
            id="stepDescription"
            class="textarea"
            rows="3"
            formControlName="description"
            [placeholder]="'onboarding.stepDescriptionPlaceholder' | translate"
            [class.textarea--invalid]="stepInvalid('description')"
          ></textarea>
          @if (stepInvalid('description')) {
            <p class="field-error">{{ 'form.descriptionMin' | translate }}</p>
          }
        </div>
        <div class="form-grid">
          <div class="field">
            <label class="label" for="stepSortOrder">{{ 'common.sortOrder' | translate }}</label>
            <input
              id="stepSortOrder"
              type="number"
              class="input"
              formControlName="sortOrder"
              min="0"
              max="9999"
            />
          </div>
          <div class="field checkbox-field">
            <label class="checkbox">
              <input type="checkbox" formControlName="isActive" />
              <span>{{ 'onboarding.active' | translate }}</span>
            </label>
          </div>
        </div>
      </form>

      <div modalFooter>
        <button type="button" class="btn btn--secondary" (click)="closeStep()">
          {{ 'common.cancel' | translate }}
        </button>
        <button type="button" class="btn btn--primary" [disabled]="stepSaving()" (click)="saveStep()">
          @if (stepSaving()) {
            <app-spinner [size]="15" />
          }
          {{ 'common.save' | translate }}
        </button>
      </div>
    </app-modal>
  `,
  styles: [
    `
      .result-count {
        font-size: 0.72rem;
      }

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

      .step-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        flex-wrap: wrap;
      }

      .step-actions {
        display: flex;
        align-items: center;
        gap: 0.2rem;
        margin-top: 0.35rem;
      }

      .step-actions .timeline__meta {
        margin-inline-end: auto;
      }

      .info-panel h3 {
        margin: 0.6rem 0 0.3rem;
        font-size: 0.92rem;
      }

      .info-panel p {
        margin: 0;
        color: var(--color-text-muted);
        font-size: 0.78rem;
        line-height: 1.55;
      }

      .info-panel__stats {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 0.6rem;
        margin-top: 0.9rem;
      }

      .info-panel__stats div {
        display: flex;
        flex-direction: column;
        gap: 0.05rem;
      }

      .info-panel__stats span {
        color: var(--color-text-muted);
        font-size: 0.65rem;
      }

      .info-panel__stats strong {
        font-size: 1.1rem;
      }

      .checkbox-field {
        justify-content: flex-end;
      }

      @media (max-width: 900px) {
        .grid--sidebar-reverse {
          grid-template-columns: 1fr;
        }
      }
    `
  ]
})
export class OnboardingPageComponent implements OnInit {
  private readonly onboardingApi = inject(OnboardingApiService);
  private readonly usersApi = inject(UsersApiService);
  private readonly teamApi = inject(TeamApiService);
  private readonly apiError = inject(ApiErrorService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly i18n = inject(I18nService);
  readonly auth = inject(AuthService);

  readonly tab = signal<Tab>('progress');
  readonly search = signal('');

  readonly steps = signal<OnboardingStep[]>([]);
  readonly stepsLoading = signal(true);
  readonly stepsError = signal('');

  readonly rows = signal<OnboardingProgressRow[]>([]);
  readonly progressLoading = signal(true);
  readonly progressError = signal('');

  readonly stepOpen = signal(false);
  readonly stepId = signal<number | null>(null);
  readonly stepSaving = signal(false);
  readonly stepError = signal('');
  readonly deletingStepId = signal<number | null>(null);

  readonly stepForm = this.formBuilder.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    description: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(1000)]],
    sortOrder: [0, [Validators.required, Validators.min(0), Validators.max(9999)]],
    isActive: true
  });

  readonly filteredRows = computed(() => {
    const term = this.search().trim().toLowerCase();
    if (!term) {
      return this.rows();
    }
    return this.rows().filter(
      (row) =>
        row.fullName.toLowerCase().includes(term) ||
        row.email.toLowerCase().includes(term) ||
        (row.departmentName ?? '').toLowerCase().includes(term)
    );
  });

  readonly completedRows = () => this.rows().filter((row) => row.state === 'Completed').length;
  readonly notStartedRows = () => this.rows().filter((row) => row.state === 'NotStarted').length;
  readonly activeSteps = () => this.steps().filter((step) => step.isActive).length;
  readonly averagePercentage = () => {
    const list = this.rows();
    if (!list.length) {
      return 0;
    }
    return Math.round(list.reduce((total, row) => total + row.percentage, 0) / list.length);
  };

  ngOnInit(): void {
    void this.refresh();
  }

  async refresh(): Promise<void> {
    await Promise.all([this.loadSteps(), this.loadProgress()]);
  }

  async loadSteps(): Promise<void> {
    this.stepsLoading.set(true);
    this.stepsError.set('');

    try {
      this.steps.set(await firstValueFrom(this.onboardingApi.getSteps(true)));
    } catch (error) {
      this.stepsError.set(this.apiError.message(error));
    } finally {
      this.stepsLoading.set(false);
    }
  }

  async loadProgress(): Promise<void> {
    this.progressLoading.set(true);
    this.progressError.set('');

    try {
      if (this.auth.isAdmin()) {
        const result = await firstValueFrom(
          this.usersApi.getUsers({ page: 1, pageSize: 100, role: 'Employee' })
        );
        this.rows.set(result.items.map((user) => this.fromUser(user)));
      } else {
        const result = await firstValueFrom(this.teamApi.getTeam({ page: 1, pageSize: 100 }));
        this.rows.set(result.items.map((member) => this.fromMember(member)));
      }
    } catch (error) {
      this.progressError.set(this.apiError.message(error));
    } finally {
      this.progressLoading.set(false);
    }
  }

  openCreateStep(): void {
    this.stepId.set(null);
    this.stepForm.reset({ title: '', description: '', sortOrder: this.steps().length + 1, isActive: true });
    this.stepError.set('');
    this.stepOpen.set(true);
  }

  openEditStep(step: OnboardingStep): void {
    this.stepId.set(step.id);
    this.stepForm.reset({
      title: step.title,
      description: step.description,
      sortOrder: step.sortOrder,
      isActive: step.isActive
    });
    this.stepError.set('');
    this.stepOpen.set(true);
  }

  closeStep(): void {
    this.stepOpen.set(false);
  }

  stepInvalid(controlName: 'title' | 'description' | 'sortOrder'): boolean {
    const control = this.stepForm.controls[controlName];
    return control.invalid && (control.touched || control.dirty);
  }

  async saveStep(): Promise<void> {
    if (this.stepForm.invalid) {
      this.stepForm.markAllAsTouched();
      return;
    }

    this.stepSaving.set(true);
    this.stepError.set('');
    const value = this.stepForm.getRawValue();
    const request = {
      title: value.title.trim(),
      description: value.description.trim(),
      sortOrder: Number(value.sortOrder),
      isActive: value.isActive
    };

    try {
      if (this.stepId()) {
        await firstValueFrom(this.onboardingApi.updateStep(this.stepId()!, request));
        this.toast.success(this.i18n.t('onboarding.stepUpdated'));
      } else {
        await firstValueFrom(this.onboardingApi.createStep(request));
        this.toast.success(this.i18n.t('onboarding.stepCreated'));
      }
      this.stepOpen.set(false);
      await Promise.all([this.loadSteps(), this.loadProgress()]);
    } catch (error) {
      this.stepError.set(this.apiError.message(error));
    } finally {
      this.stepSaving.set(false);
    }
  }

  async deleteStep(step: OnboardingStep): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: this.i18n.t('onboarding.deleteStepTitle'),
      message: this.i18n.t('onboarding.deleteStepText', { title: step.title }),
      confirmLabel: this.i18n.t('common.delete'),
      tone: 'danger'
    });
    if (!confirmed) {
      return;
    }

    this.deletingStepId.set(step.id);
    try {
      await firstValueFrom(this.onboardingApi.deleteStep(step.id));
      this.toast.success(this.i18n.t('onboarding.stepDeleted'));
      await Promise.all([this.loadSteps(), this.loadProgress()]);
    } catch (error) {
      this.toast.error(this.apiError.message(error));
    } finally {
      this.deletingStepId.set(null);
    }
  }

  private fromUser(user: UserListItem): OnboardingProgressRow {
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      departmentName: user.departmentName,
      percentage: user.integrationPercentage,
      completed: user.integrationCompleted,
      total: user.integrationTotal,
      inProgress: user.integrationInProgress,
      state: user.integrationState as IntegrationState
    };
  }

  private fromMember(member: TeamMember): OnboardingProgressRow {
    return {
      id: member.id,
      fullName: member.fullName,
      email: member.email,
      departmentName: member.departmentName,
      percentage: member.integrationPercentage,
      completed: member.integrationCompleted,
      total: member.integrationTotal,
      inProgress: member.integrationInProgress,
      state: member.integrationState
    };
  }
}