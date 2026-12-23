import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, firstValueFrom } from 'rxjs';
import { DepartmentsApiService } from '../../core/api/departments-api.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { Department, DepartmentDetails, PagedResult } from '../../core/models';
import { ApiErrorService } from '../../core/services/api-error.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';
import { LocalizedDatePipe } from '../../shared/pipes/localized-date.pipe';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-departments-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    AvatarComponent,
    BadgeComponent,
    EmptyStateComponent,
    IconComponent,
    ModalComponent,
    PaginationComponent,
    SpinnerComponent,
    LocalizedDatePipe,
    TranslatePipe
  ],
  template: `
    <section class="page">
      <header class="page-header">
        <div class="page-header__text">
          <p class="page-kicker">{{ 'nav.administration' | translate }}</p>
          <h1 class="page-title">{{ 'departments.title' | translate }}</h1>
          <p class="page-subtitle">{{ 'departments.subtitle' | translate }}</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn--primary" (click)="openCreate()">
            <app-icon name="plus" [size]="16" />
            {{ 'departments.new' | translate }}
          </button>
        </div>
      </header>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="toolbar-search">
            <span class="toolbar-search__icon"><app-icon name="search" [size]="17" /></span>
            <input
              type="search"
              class="input"
              [formControl]="search"
              [placeholder]="'common.searchPlaceholder' | translate"
              [attr.aria-label]="'common.search' | translate"
            />
          </div>
          <div class="table-toolbar__right">
            <span class="result-count">{{ result()?.totalCount ?? 0 }}</span>
            <button type="button" class="btn btn--ghost btn--sm" (click)="load()">
              <app-icon name="refresh" [size]="15" />
              {{ 'common.refresh' | translate }}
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
        } @else if (departments().length === 0) {
          <app-empty-state icon="building" [title]="'departments.empty' | translate">
            <button type="button" class="btn btn--secondary" (click)="openCreate()">
              <app-icon name="plus" [size]="16" />
              {{ 'departments.new' | translate }}
            </button>
          </app-empty-state>
        } @else {
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>{{ 'common.department' | translate }}</th>
                  <th>{{ 'common.description' | translate }}</th>
                  <th>{{ 'departments.employees' | translate }}</th>
                  <th>{{ 'departments.managers' | translate }}</th>
                  <th>{{ 'common.createdAt' | translate }}</th>
                  <th>{{ 'common.actions' | translate }}</th>
                </tr>
              </thead>
              <tbody>
                @for (department of departments(); track department.id) {
                  <tr>
                    <td>
                      <div class="cell-person">
                        <span class="department-mark">
                          <app-icon name="building" [size]="18" />
                        </span>
                        <span class="cell-main">{{ department.name }}</span>
                      </div>
                    </td>
                    <td class="description-cell">
                      {{ department.description || ('common.notProvided' | translate) }}
                    </td>
                    <td>{{ department.employeeCount }}</td>
                    <td>{{ department.managerCount }}</td>
                    <td>{{ department.createdAt | localizedDate: 'short' }}</td>
                    <td>
                      <div class="cell-actions">
                        <button
                          type="button"
                          class="btn btn--ghost btn--sm btn--icon"
                          [attr.title]="'departments.viewMembers' | translate"
                          (click)="openDetails(department)"
                        >
                          <app-icon name="eye" [size]="16" />
                        </button>
                        <button
                          type="button"
                          class="btn btn--ghost btn--sm btn--icon"
                          [attr.title]="'common.edit' | translate"
                          (click)="openEdit(department)"
                        >
                          <app-icon name="edit" [size]="16" />
                        </button>
                        <button
                          type="button"
                          class="btn btn--ghost btn--sm btn--icon text-danger"
                          [attr.title]="'common.delete' | translate"
                          [disabled]="deletingId() === department.id"
                          (click)="remove(department)"
                        >
                          @if (deletingId() === department.id) {
                            <app-spinner [size]="14" />
                          } @else {
                            <app-icon name="trash" [size]="16" />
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
            (pageChange)="load($event)"
          />
        }
      </div>
    </section>

    <app-modal
      [open]="formOpen()"
      [title]="(formId() ? 'departments.editTitle' : 'departments.newTitle') | translate"
      [subtitle]="'departments.subtitle' | translate"
      [size]="'sm'"
      [hasFooter]="true"
      (closed)="closeForm()"
    >
      <form [formGroup]="form" class="stack stack--sm" (ngSubmit)="save()">
        @if (formError()) {
          <div class="alert alert--danger">
            <app-icon name="alert" [size]="17" />
            <span>{{ formError() }}</span>
          </div>
        }
        <div class="field">
          <label class="label" for="departmentName">
            {{ 'common.title' | translate }}
            <span class="label__optional">*</span>
          </label>
          <input
            id="departmentName"
            type="text"
            class="input"
            formControlName="name"
            [placeholder]="'departments.namePlaceholder' | translate"
            [class.input--invalid]="nameInvalid()"
          />
          @if (nameInvalid()) {
            <p class="field-error">
              {{
                form.controls.name.hasError('minlength')
                  ? ('form.minLength' | translate: { min: 2 })
                  : ('form.required' | translate)
              }}
            </p>
          }
        </div>
        <div class="field">
          <label class="label" for="departmentDescription">
            {{ 'common.description' | translate }}
            <span class="label__optional">{{ 'common.optional' | translate }}</span>
          </label>
          <textarea
            id="departmentDescription"
            class="textarea"
            rows="3"
            formControlName="description"
            [placeholder]="'departments.descriptionPlaceholder' | translate"
          ></textarea>
        </div>
      </form>

      <div modalFooter>
        <button type="button" class="btn btn--secondary" (click)="closeForm()">
          {{ 'common.cancel' | translate }}
        </button>
        <button type="button" class="btn btn--primary" [disabled]="saving()" (click)="save()">
          @if (saving()) {
            <app-spinner [size]="15" />
          }
          {{ 'common.save' | translate }}
        </button>
      </div>
    </app-modal>

    <app-modal
      [open]="detailsOpen()"
      [title]="details()?.department?.name || ('departments.detailsTitle' | translate)"
      [subtitle]="'departments.membersTitle' | translate"
      [size]="'lg'"
      (closed)="closeDetails()"
    >
      @if (detailsLoading()) {
        <div class="loading-block">
          <app-spinner [size]="22" />
          <span>{{ 'common.loading' | translate }}</span>
        </div>
      } @else {
        @if (details(); as loaded) {
        <div class="department-details">
          <div class="department-details__meta">
            <p>{{ loaded.department.description || ('common.notProvided' | translate) }}</p>
            <div class="cluster">
              <app-badge
                type="custom"
                [value]="'departments.employeeCount' | translate: { count: loaded.department.employeeCount }"
                tone="info"
              />
              <app-badge
                type="custom"
                [value]="'departments.managerCount' | translate: { count: loaded.department.managerCount }"
                tone="teal"
              />
            </div>
          </div>

          @if (loaded.employees.length === 0) {
            <app-empty-state icon="users" [title]="'departments.noMembers' | translate" />
          } @else {
            <div class="member-list">
              @for (member of loaded.employees; track member.id) {
                <div class="member-row">
                  <app-avatar [name]="member.fullName" [size]="34" />
                  <div class="member-row__main">
                    <strong>{{ member.fullName }}</strong>
                    <span>{{ member.email }}</span>
                  </div>
                  <app-badge type="role" [value]="member.role" />
                  <app-badge
                    type="custom"
                    [value]="member.isActive ? ('common.active' | translate) : ('common.inactive' | translate)"
                    [tone]="member.isActive ? 'success' : 'neutral'"
                  />
                </div>
              }
            </div>
          }
        </div>
      }
      }
    </app-modal>
  `,
  styles: [
    `
      .result-count {
        color: var(--color-text-muted);
        font-size: 0.72rem;
        font-weight: 600;
      }

      .department-mark {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 2rem;
        height: 2rem;
        border-radius: 0.6rem;
        color: var(--color-primary);
        background: var(--color-primary-soft);
      }

      .description-cell {
        max-width: 20rem;
        color: var(--color-text-muted);
        font-size: 0.75rem;
      }

      .department-details {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }

      .department-details__meta {
        display: flex;
        flex-direction: column;
        gap: 0.6rem;
      }

      .department-details__meta p {
        margin: 0;
        color: var(--color-text-muted);
        font-size: 0.8rem;
        line-height: 1.55;
      }

      .member-list {
        display: flex;
        flex-direction: column;
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        overflow: hidden;
      }

      .member-row {
        display: flex;
        align-items: center;
        gap: 0.65rem;
        padding: 0.65rem 0.8rem;
        border-bottom: 1px solid var(--color-border);
      }

      .member-row:last-child {
        border-bottom: 0;
      }

      .member-row__main {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-width: 0;
      }

      .member-row__main strong {
        font-size: 0.79rem;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .member-row__main span {
        color: var(--color-text-muted);
        font-size: 0.7rem;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    `
  ]
})
export class DepartmentsPageComponent implements OnInit {
  private readonly departmentsApi = inject(DepartmentsApiService);
  private readonly apiError = inject(ApiErrorService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly i18n = inject(I18nService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly result = signal<PagedResult<Department> | null>(null);
  readonly deletingId = signal<number | null>(null);
  readonly formOpen = signal(false);
  readonly formId = signal<number | null>(null);
  readonly formError = signal('');
  readonly saving = signal(false);
  readonly detailsOpen = signal(false);
  readonly detailsLoading = signal(false);
  readonly details = signal<DepartmentDetails | null>(null);
  readonly pageSize = 10;

  readonly search = this.formBuilder.nonNullable.control('');
  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    description: ['', [Validators.maxLength(500)]]
  });

  readonly departments = () => this.result()?.items ?? [];

  ngOnInit(): void {
    void this.load();

    this.search.valueChanges
      .pipe(debounceTime(280), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => void this.load(1));
  }

  async load(page = this.result()?.page ?? 1): Promise<void> {
    this.loading.set(true);
    this.error.set('');

    try {
      this.result.set(
        await firstValueFrom(
          this.departmentsApi.getDepartments({
            page,
            pageSize: this.pageSize,
            search: this.search.value.trim() || undefined
          })
        )
      );
    } catch (error) {
      this.error.set(this.apiError.message(error));
    } finally {
      this.loading.set(false);
    }
  }

  nameInvalid(): boolean {
    const control = this.form.controls.name;
    return control.invalid && (control.touched || control.dirty);
  }

  openCreate(): void {
    this.formId.set(null);
    this.form.reset({ name: '', description: '' });
    this.formError.set('');
    this.formOpen.set(true);
  }

  openEdit(department: Department): void {
    this.formId.set(department.id);
    this.form.reset({
      name: department.name,
      description: department.description ?? ''
    });
    this.formError.set('');
    this.formOpen.set(true);
  }

  closeForm(): void {
    this.formOpen.set(false);
  }

  async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.formError.set('');
    const value = this.form.getRawValue();
    const request = {
      name: value.name.trim(),
      description: value.description.trim() || null
    };

    try {
      if (this.formId()) {
        await firstValueFrom(this.departmentsApi.updateDepartment(this.formId()!, request));
        this.toast.success(this.i18n.t('departments.updated'));
      } else {
        await firstValueFrom(this.departmentsApi.createDepartment(request));
        this.toast.success(this.i18n.t('departments.created'));
      }
      this.formOpen.set(false);
      await this.load();
    } catch (error) {
      this.formError.set(this.apiError.message(error));
    } finally {
      this.saving.set(false);
    }
  }

  async remove(department: Department): Promise<void> {
    const confirmed = await this.confirm.confirm({
      title: this.i18n.t('departments.deleteTitle'),
      message: this.i18n.t('departments.deleteText', { name: department.name }),
      confirmLabel: this.i18n.t('common.delete'),
      tone: 'danger'
    });
    if (!confirmed) {
      return;
    }

    this.deletingId.set(department.id);
    try {
      await firstValueFrom(this.departmentsApi.deleteDepartment(department.id));
      this.toast.success(this.i18n.t('departments.deleted'));
      await this.load();
    } catch (error) {
      this.toast.error(this.apiError.message(error));
    } finally {
      this.deletingId.set(null);
    }
  }

  async openDetails(department: Department): Promise<void> {
    this.details.set(null);
    this.detailsOpen.set(true);
    this.detailsLoading.set(true);

    try {
      this.details.set(await firstValueFrom(this.departmentsApi.getDepartment(department.id)));
    } catch (error) {
      this.detailsOpen.set(false);
      this.toast.error(this.apiError.message(error));
    } finally {
      this.detailsLoading.set(false);
    }
  }

  closeDetails(): void {
    this.detailsOpen.set(false);
  }
}