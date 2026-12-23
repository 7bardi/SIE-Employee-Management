import { LowerCasePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime } from 'rxjs';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { DepartmentsApiService } from '../../../core/api/departments-api.service';
import { UsersApiService } from '../../../core/api/users-api.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import {
  DepartmentOption,
  PagedResult,
  UserListItem,
  UserRole
} from '../../../core/models';
import { ApiErrorService } from '../../../core/services/api-error.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { LocalizedDatePipe } from '../../../shared/pipes/localized-date.pipe';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-employee-list-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AvatarComponent,
    BadgeComponent,
    EmptyStateComponent,
    IconComponent,
    PaginationComponent,
    SpinnerComponent,
    LocalizedDatePipe,
    LowerCasePipe,
    TranslatePipe
  ],
  template: `
    <section class="page">
      <header class="page-header">
        <div class="page-header__text">
          <p class="page-kicker">{{ 'nav.administration' | translate }}</p>
          <h1 class="page-title">{{ 'employees.title' | translate }}</h1>
          <p class="page-subtitle">{{ 'employees.subtitle' | translate }}</p>
        </div>
        <div class="page-actions">
          <a class="btn btn--primary" routerLink="/app/employees/new">
            <app-icon name="plus" [size]="16" />
            {{ 'employees.new' | translate }}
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
              [placeholder]="'employees.searchPlaceholder' | translate"
              [attr.aria-label]="'employees.searchPlaceholder' | translate"
            />
          </div>
          <div class="table-toolbar__right">
            <span class="result-count">
              {{ result()?.totalCount ?? 0 }} {{ 'employees.title' | translate | lowercase }}
            </span>
            <button type="button" class="btn btn--ghost btn--sm" (click)="load()">
              <app-icon name="refresh" [size]="15" />
              {{ 'common.refresh' | translate }}
            </button>
          </div>
        </div>

        <div class="filter-row" [formGroup]="filters">
          <div class="field">
            <span class="visually-hidden">{{ 'employees.filterRole' | translate }}</span>
            <select class="select" formControlName="role" [attr.aria-label]="'employees.filterRole' | translate">
              <option value="">{{ 'employees.filterRole' | translate }}</option>
              <option value="Admin">{{ 'roles.Admin' | translate }}</option>
              <option value="Manager">{{ 'roles.Manager' | translate }}</option>
              <option value="Employee">{{ 'roles.Employee' | translate }}</option>
            </select>
          </div>
          <div class="field">
            <span class="visually-hidden">{{ 'employees.filterDepartment' | translate }}</span>
            <select
              class="select"
              formControlName="departmentId"
              [attr.aria-label]="'employees.filterDepartment' | translate"
            >
              <option value="">{{ 'employees.filterDepartment' | translate }}</option>
              @for (department of departments(); track department.id) {
                <option [value]="department.id">{{ department.name }}</option>
              }
            </select>
          </div>
          <div class="field">
            <span class="visually-hidden">{{ 'employees.filterStatus' | translate }}</span>
            <select class="select" formControlName="isActive" [attr.aria-label]="'employees.filterStatus' | translate">
              <option value="">{{ 'employees.filterStatus' | translate }}</option>
              <option value="active">{{ 'common.active' | translate }}</option>
              <option value="inactive">{{ 'common.inactive' | translate }}</option>
            </select>
          </div>
          <div class="filter-row__actions">
            <button type="button" class="btn btn--ghost btn--sm" (click)="clearFilters()">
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
              <app-icon name="refresh" [size]="16" />
              {{ 'common.retry' | translate }}
            </button>
          </app-empty-state>
        } @else if (employees().length === 0) {
          <app-empty-state icon="users" [title]="'employees.empty' | translate">
            <button type="button" class="btn btn--secondary" (click)="clearFilters()">
              {{ 'common.reset' | translate }}
            </button>
          </app-empty-state>
        } @else {
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>{{ 'common.fullName' | translate }}</th>
                  <th>{{ 'common.role' | translate }}</th>
                  <th>{{ 'common.department' | translate }}</th>
                  <th>{{ 'common.manager' | translate }}</th>
                  <th>{{ 'common.status' | translate }}</th>
                  <th>{{ 'employees.integration' | translate }}</th>
                  <th>{{ 'common.actions' | translate }}</th>
                </tr>
              </thead>
              <tbody>
                @for (employee of employees(); track employee.id) {
                  <tr>
                    <td>
                      <div class="cell-person">
                        <app-avatar [name]="employee.fullName" [size]="36" />
                        <span>
                          <a class="cell-main" [routerLink]="['/app/people', employee.id]">
                            {{ employee.fullName }}
                          </a>
                          <span class="cell-sub">{{ employee.email }}</span>
                        </span>
                      </div>
                    </td>
                    <td><app-badge type="role" [value]="employee.role" /></td>
                    <td>{{ employee.departmentName || ('common.notProvided' | translate) }}</td>
                    <td>{{ employee.managerName || ('common.notProvided' | translate) }}</td>
                    <td>
                      <app-badge
                        type="custom"
                        [value]="employee.isActive ? ('common.active' | translate) : ('common.inactive' | translate)"
                        [tone]="employee.isActive ? 'success' : 'neutral'"
                        [dot]="true"
                      />
                    </td>
                    <td>
                      <div class="integration-cell">
                        <div class="integration-cell__head">
                          <span>{{ employee.integrationPercentage }}%</span>
                          <span class="text-muted">
                            {{ employee.integrationCompleted }}/{{ employee.integrationTotal }}
                          </span>
                        </div>
                        <div class="progress-bar">
                          <span
                            class="progress-bar__fill"
                            [class.progress-bar--success]="employee.integrationPercentage >= 100"
                            [style.width.%]="employee.integrationPercentage"
                          ></span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div class="cell-actions">
                        <a
                          class="btn btn--ghost btn--sm btn--icon"
                          [routerLink]="['/app/people', employee.id]"
                          [attr.title]="'common.open' | translate"
                        >
                          <app-icon name="eye" [size]="16" />
                        </a>
                        <a
                          class="btn btn--ghost btn--sm btn--icon"
                          [routerLink]="['/app/employees', employee.id, 'edit']"
                          [attr.title]="'common.edit' | translate"
                        >
                          <app-icon name="edit" [size]="16" />
                        </a>
                        <button
                          type="button"
                          class="btn btn--ghost btn--sm btn--icon"
                          [class.text-danger]="employee.isActive"
                          [class.text-success]="!employee.isActive"
                          [disabled]="busyId() === employee.id || employee.id === currentUserId()"
                          [attr.title]="employee.isActive ? ('common.deactivate' | translate) : ('common.activate' | translate)"
                          (click)="toggleStatus(employee)"
                        >
                          @if (busyId() === employee.id) {
                            <app-spinner [size]="14" />
                          } @else {
                            <app-icon [name]="employee.isActive ? 'x-circle' : 'check-circle'" [size]="16" />
                          }
                        </button>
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
            (pageChange)="changePage($event)"
          />
        }
      </div>
    </section>
  `,
  styles: [
    `
      .result-count {
        color: var(--color-text-muted);
        font-size: 0.72rem;
        font-weight: 600;
      }

      .integration-cell {
        display: flex;
        flex-direction: column;
        gap: 0.28rem;
        min-width: 6.5rem;
      }

      .integration-cell__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.4rem;
        font-size: 0.68rem;
        font-variant-numeric: tabular-nums;
      }
    `
  ]
})
export class EmployeeListPageComponent implements OnInit {
  private readonly usersApi = inject(UsersApiService);
  private readonly departmentsApi = inject(DepartmentsApiService);
  private readonly apiError = inject(ApiErrorService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  readonly i18n = inject(I18nService);
  readonly auth = inject(AuthService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly result = signal<PagedResult<UserListItem> | null>(null);
  readonly departments = signal<DepartmentOption[]>([]);
  readonly busyId = signal<number | null>(null);
  readonly pageSize = 10;

  readonly currentUserId = () => this.auth.user()?.id ?? 0;

  readonly filters = this.formBuilder.nonNullable.group({
    search: '',
    role: '',
    departmentId: '',
    isActive: ''
  });

  readonly employees = () => this.result()?.items ?? [];

  ngOnInit(): void {
    void this.loadDepartments();
    void this.load();

    this.filters.valueChanges
      .pipe(debounceTime(280), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.result.update((current) => (current ? { ...current, page: 1 } : current));
        void this.load(1);
      });
  }

  async load(page = this.result()?.page ?? 1): Promise<void> {
    this.loading.set(true);
    this.error.set('');

    try {
      const values = this.filters.getRawValue();
      const result = await firstValueFrom(
        this.usersApi.getUsers({
          page,
          pageSize: this.pageSize,
          search: values.search.trim() || undefined,
          role: (values.role || '') as UserRole | '',
          departmentId: values.departmentId ? Number(values.departmentId) : null,
          isActive: values.isActive === '' ? '' : values.isActive === 'active'
        })
      );
      this.result.set(result);
    } catch (error) {
      this.error.set(this.apiError.message(error));
    } finally {
      this.loading.set(false);
    }
  }

  changePage(page: number): void {
    void this.load(page);
  }

  clearFilters(): void {
    this.filters.reset({ search: '', role: '', departmentId: '', isActive: '' });
  }

  async toggleStatus(employee: UserListItem): Promise<void> {
    if (employee.id === this.currentUserId()) {
      return;
    }

    if (employee.isActive) {
      const confirmed = await this.confirm.confirm({
        title: this.i18n.t('common.deactivate'),
        message: this.i18n.t('employees.deactivated') + '\n' + employee.fullName,
        confirmLabel: this.i18n.t('common.deactivate'),
        tone: 'danger'
      });

      if (!confirmed) {
        return;
      }
    }

    this.busyId.set(employee.id);
    try {
      await firstValueFrom(this.usersApi.updateStatus(employee.id, { isActive: !employee.isActive }));
      this.toast.success(
        this.i18n.t(employee.isActive ? 'employees.deactivated' : 'employees.activated')
      );
      await this.load();
    } catch (error) {
      this.toast.error(this.apiError.message(error));
    } finally {
      this.busyId.set(null);
    }
  }

  private async loadDepartments(): Promise<void> {
    try {
      this.departments.set(await firstValueFrom(this.departmentsApi.getLookup()));
    } catch {
      // The department filter is optional; the main table still renders.
    }
  }
}