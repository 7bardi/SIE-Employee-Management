import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { DepartmentsApiService } from '../../../core/api/departments-api.service';
import { UsersApiService } from '../../../core/api/users-api.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import {
  DepartmentOption,
  ManagerOption,
  UserProfile,
  UserRole
} from '../../../core/models';
import { ApiErrorService } from '../../../core/services/api-error.service';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { SpinnerComponent } from '../../../shared/components/spinner/spinner.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,100}$/;
const PHONE_PATTERN = /^[0-9+().\s-]{6,30}$/;

@Component({
  selector: 'app-employee-form-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconComponent, SpinnerComponent, TranslatePipe],
  template: `
    <section class="page">
      <header class="page-header">
        <div class="page-header__text">
          <p class="page-kicker">{{ 'nav.administration' | translate }}</p>
          <h1 class="page-title">
            {{ (isEdit() ? 'employees.editTitle' : 'employees.newTitle') | translate }}
          </h1>
          <p class="page-subtitle">{{ 'employees.formSubtitle' | translate }}</p>
        </div>
        <div class="page-actions">
          <a class="btn btn--ghost" routerLink="/app/employees">
            <app-icon name="arrow-left" [size]="16" />
            {{ 'employees.backToList' | translate }}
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
              <a class="btn btn--secondary" routerLink="/app/employees">
                {{ 'common.back' | translate }}
              </a>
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
                <h2 class="card__title">{{ 'employees.sectionIdentity' | translate }}</h2>
                <p class="card__subtitle">{{ 'employees.formSubtitle' | translate }}</p>
              </div>
              <span class="form-section__icon"><app-icon name="user" [size]="19" /></span>
            </div>
            <div class="card__body">
              <div class="form-grid">
                <div class="field">
                  <label class="label" for="firstName">
                    {{ 'common.firstName' | translate }}
                    <span class="label__optional">*</span>
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    class="input"
                    formControlName="firstName"
                    autocomplete="given-name"
                    [class.input--invalid]="invalid('firstName')"
                  />
                  @if (invalid('firstName')) {
                    <p class="field-error">{{ errorFor('firstName') }}</p>
                  }
                </div>

                <div class="field">
                  <label class="label" for="lastName">
                    {{ 'common.lastName' | translate }}
                    <span class="label__optional">*</span>
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    class="input"
                    formControlName="lastName"
                    autocomplete="family-name"
                    [class.input--invalid]="invalid('lastName')"
                  />
                  @if (invalid('lastName')) {
                    <p class="field-error">{{ errorFor('lastName') }}</p>
                  }
                </div>

                <div class="field">
                  <label class="label" for="email">
                    {{ 'common.email' | translate }}
                    <span class="label__optional">*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    class="input"
                    formControlName="email"
                    autocomplete="email"
                    [class.input--invalid]="invalid('email')"
                  />
                  @if (invalid('email')) {
                    <p class="field-error">{{ errorFor('email') }}</p>
                  }
                </div>

                <div class="field">
                  <label class="label" for="phone">
                    {{ 'common.phone' | translate }}
                    <span class="label__optional">{{ 'common.optional' | translate }}</span>
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    class="input"
                    formControlName="phone"
                    autocomplete="tel"
                    placeholder="+216 00 000 000"
                    [class.input--invalid]="invalid('phone')"
                  />
                  @if (invalid('phone')) {
                    <p class="field-error">{{ errorFor('phone') }}</p>
                  }
                </div>

                @if (!isEdit()) {
                  <div class="field field--full">
                    <label class="label" for="password">
                      {{ 'common.password' | translate }}
                      <span class="label__optional">*</span>
                    </label>
                    <div class="input-wrap">
                      <input
                        id="password"
                        [type]="passwordVisible() ? 'text' : 'password'"
                        class="input"
                        formControlName="password"
                        autocomplete="new-password"
                        [class.input--invalid]="invalid('password')"
                      />
                      <button
                        type="button"
                        class="input-wrap__action"
                        (click)="passwordVisible.set(!passwordVisible())"
                        [attr.aria-label]="
                          (passwordVisible() ? 'auth.hidePassword' : 'auth.showPassword') | translate
                        "
                      >
                        <app-icon [name]="passwordVisible() ? 'eye-off' : 'eye'" [size]="17" />
                      </button>
                    </div>
                    @if (invalid('password')) {
                      <p class="field-error">{{ errorFor('password') }}</p>
                    } @else {
                      <p class="hint">{{ 'employees.passwordHint' | translate }}</p>
                    }
                  </div>
                }
              </div>
            </div>
          </section>

          <section class="card">
            <div class="card__header card__header--bordered">
              <div>
                <h2 class="card__title">{{ 'employees.sectionAccess' | translate }}</h2>
                <p class="card__subtitle">{{ 'employees.roleHint' | translate }}</p>
              </div>
              <span class="form-section__icon"><app-icon name="shield" [size]="19" /></span>
            </div>
            <div class="card__body">
              <div class="form-grid">
                <div class="field">
                  <label class="label" for="role">
                    {{ 'common.role' | translate }}
                    <span class="label__optional">*</span>
                  </label>
                  <select
                    id="role"
                    class="select"
                    formControlName="role"
                    [class.select--invalid]="invalid('role')"
                  >
                    <option value="Employee">{{ 'roles.Employee' | translate }}</option>
                    <option value="Manager">{{ 'roles.Manager' | translate }}</option>
                    <option value="Admin">{{ 'roles.Admin' | translate }}</option>
                  </select>
                  @if (invalid('role')) {
                    <p class="field-error">{{ errorFor('role') }}</p>
                  } @else {
                    <p class="hint">{{ roleHint() }}</p>
                  }
                </div>

                <div class="field">
                  <label class="label" for="departmentId">
                    {{ 'common.department' | translate }}
                    @if (form.controls.role.value !== 'Admin') {
                      <span class="label__optional">*</span>
                    }
                  </label>
                  <select
                    id="departmentId"
                    class="select"
                    formControlName="departmentId"
                    [class.select--invalid]="invalid('departmentId')"
                  >
                    <option [ngValue]="null">{{ 'form.selectDepartment' | translate }}</option>
                    @for (department of departments(); track department.id) {
                      <option [ngValue]="department.id">{{ department.name }}</option>
                    }
                  </select>
                  @if (invalid('departmentId')) {
                    <p class="field-error">{{ errorFor('departmentId') }}</p>
                  } @else {
                    <p class="hint">{{ 'employees.departmentHint' | translate }}</p>
                  }
                </div>

                <div class="field field--full">
                  <label class="label" for="managerId">
                    {{ 'common.manager' | translate }}
                    @if (form.controls.role.value === 'Employee') {
                      <span class="label__optional">*</span>
                    }
                  </label>
                  <select
                    id="managerId"
                    class="select"
                    formControlName="managerId"
                    [class.select--invalid]="invalid('managerId')"
                  >
                    <option [ngValue]="null">{{ 'form.selectManager' | translate }}</option>
                    @for (manager of managers(); track manager.id) {
                      <option [ngValue]="manager.id">
                        {{ manager.fullName }}
                        @if (manager.departmentName) {
                          — {{ manager.departmentName }}
                        }
                      </option>
                    }
                  </select>
                  @if (invalid('managerId')) {
                    <p class="field-error">{{ errorFor('managerId') }}</p>
                  } @else {
                    <p class="hint">{{ 'employees.managerHint' | translate }}</p>
                  }
                </div>
              </div>
            </div>
          </section>

          <div class="form-actions">
            <a class="btn btn--secondary" routerLink="/app/employees">
              {{ 'common.cancel' | translate }}
            </a>
            <button type="submit" class="btn btn--primary" [disabled]="saving()">
              @if (saving()) {
                <app-spinner [size]="16" />
                {{ 'common.saving' | translate }}
              } @else {
                <app-icon name="check" [size]="16" />
                {{ (isEdit() ? 'employees.saveChanges' : 'employees.createAccount') | translate }}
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
        max-width: 60rem;
      }
    `
  ]
})
export class EmployeeFormPageComponent implements OnInit {
  private readonly usersApi = inject(UsersApiService);
  private readonly departmentsApi = inject(DepartmentsApiService);
  private readonly apiError = inject(ApiErrorService);
  private readonly toast = inject(ToastService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly i18n = inject(I18nService);

  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly saving = signal(false);
  readonly submitError = signal('');
  readonly passwordVisible = signal(false);
  readonly departments = signal<DepartmentOption[]>([]);
  readonly managers = signal<ManagerOption[]>([]);
  readonly userId = signal<number | null>(null);
  readonly isEdit = signal(false);

  readonly form = this.formBuilder.group({
    firstName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    lastName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(190)]],
    phone: ['', [Validators.maxLength(30), Validators.pattern(PHONE_PATTERN)]],
    password: ['', [Validators.required, Validators.pattern(PASSWORD_PATTERN)]],
    role: ['Employee' as UserRole, [Validators.required]],
    departmentId: [null as number | null],
    managerId: [null as number | null]
  });

  async ngOnInit(): Promise<void> {
    this.form.controls.role.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((role) => this.applyRoleValidators(role as UserRole));

    await this.initialize();
  }

  async initialize(): Promise<void> {
    this.loading.set(true);
    this.loadError.set('');
    this.submitError.set('');

    const idParam = this.route.snapshot.paramMap.get('id');
    const id = idParam ? Number(idParam) : null;
    this.userId.set(Number.isFinite(id) ? id : null);
    this.isEdit.set(!!this.userId());

    try {
      const [departments, managers] = await Promise.all([
        firstValueFrom(this.departmentsApi.getLookup()),
        firstValueFrom(this.usersApi.getManagers())
      ]);
      this.departments.set(departments);
      this.managers.set(managers);

      if (this.userId()) {
        const details = await firstValueFrom(this.usersApi.getUser(this.userId()!));
        this.patchProfile(details.profile);
        this.form.controls.password.clearValidators();
        this.form.controls.password.updateValueAndValidity();
      } else {
        this.applyRoleValidators('Employee');
      }
    } catch (error) {
      this.loadError.set(this.apiError.message(error));
    } finally {
      this.loading.set(false);
    }
  }

  roleHint(): string {
    switch (this.form.controls.role.value) {
      case 'Admin':
        return this.i18n.t('employees.roleAdminHelp');
      case 'Manager':
        return this.i18n.t('employees.roleManagerHelp');
      default:
        return this.i18n.t('employees.roleEmployeeHelp');
    }
  }

  invalid(controlName: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.touched || control.dirty);
  }

  errorFor(controlName: keyof typeof this.form.controls): string {
    const control = this.form.controls[controlName];
    if (control.hasError('required')) {
      return this.i18n.t('form.required');
    }
    if (control.hasError('email')) {
      return this.i18n.t('form.email');
    }
    if (control.hasError('minlength')) {
      return this.i18n.t('form.minLength', { min: control.getError('minlength').requiredLength });
    }
    if (control.hasError('maxlength')) {
      return this.i18n.t('form.maxLength', { max: control.getError('maxlength').requiredLength });
    }
    if (control.hasError('pattern')) {
      if (controlName === 'phone') {
        return this.i18n.t('form.phone');
      }
      return this.i18n.t('form.passwordPolicy');
    }
    return this.i18n.t('form.required');
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.submitError.set('');

    const value = this.form.getRawValue();
    const role = (value.role ?? 'Employee') as UserRole;
    const departmentId = role === 'Admin' ? null : value.departmentId;
    const managerId = role === 'Admin' ? null : value.managerId;
    const phone = value.phone?.trim() ? value.phone.trim() : null;

    try {
      if (this.isEdit() && this.userId()) {
        await firstValueFrom(
          this.usersApi.updateUser(this.userId()!, {
            firstName: (value.firstName ?? '').trim(),
            lastName: (value.lastName ?? '').trim(),
            email: (value.email ?? '').trim(),
            phone,
            role,
            departmentId,
            managerId
          })
        );
        this.toast.success(this.i18n.t('employees.updated'));
        await this.router.navigate(['/app/people', this.userId()]);
      } else {
        const created = await firstValueFrom(
          this.usersApi.createUser({
            firstName: (value.firstName ?? '').trim(),
            lastName: (value.lastName ?? '').trim(),
            email: (value.email ?? '').trim(),
            password: value.password ?? '',
            phone,
            role,
            departmentId,
            managerId
          })
        );
        this.toast.success(this.i18n.t('employees.created'));
        await this.router.navigate(['/app/people', created.profile.id]);
      }
    } catch (error) {
      this.submitError.set(this.apiError.message(error));
      this.saving.set(false);
    }
  }

  private patchProfile(profile: UserProfile): void {
    this.form.patchValue({
      firstName: profile.firstName,
      lastName: profile.lastName,
      email: profile.email,
      phone: profile.phone ?? '',
      role: profile.role,
      departmentId: profile.departmentId,
      managerId: profile.managerId
    });
    this.applyRoleValidators(profile.role);
  }

  private applyRoleValidators(role: UserRole): void {
    const department = this.form.controls.departmentId;
    const manager = this.form.controls.managerId;

    if (role === 'Admin') {
      department.disable({ emitEvent: false });
      manager.disable({ emitEvent: false });
      department.clearValidators();
      manager.clearValidators();
    } else {
      department.enable({ emitEvent: false });
      manager.enable({ emitEvent: false });
      department.setValidators([Validators.required]);
      manager.setValidators(role === 'Employee' ? [Validators.required] : []);
    }

    department.updateValueAndValidity({ emitEvent: false });
    manager.updateValueAndValidity({ emitEvent: false });
  }
}

[executed on device: DESKTOP-TD8JMQT (865db633-f4e4-46e9-802f-9f8111e52dd4)]