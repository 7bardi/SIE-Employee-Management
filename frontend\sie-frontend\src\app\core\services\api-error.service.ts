import { Injectable, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiProblem } from '../models';
import { I18nService } from '../i18n/i18n.service';

@Injectable({ providedIn: 'root' })
export class ApiErrorService {
  private readonly i18n = inject(I18nService);

  problem(error: unknown): ApiProblem | null {
    if (error instanceof HttpErrorResponse) {
      const body = error.error;
      if (body && typeof body === 'object') {
        return body as ApiProblem;
      }

      return { status: error.status, title: error.statusText };
    }

    return null;
  }

  message(error: unknown, fallbackKey = 'errors.genericText'): string {
    if (!(error instanceof HttpErrorResponse)) {
      return this.i18n.t(fallbackKey);
    }

    if (error.status === 0) {
      return this.i18n.t('errors.network');
    }

    const problem = this.problem(error);
    const validationMessage = this.firstValidationMessage(problem);
    if (validationMessage) {
      return validationMessage;
    }

    switch (problem?.code) {
      case 'INVALID_CREDENTIALS':
        return this.i18n.t('auth.invalidCredentials');
      case 'ACCOUNT_INACTIVE':
        return this.i18n.t('errors.accountInactive');
      case 'INVALID_PASSWORD':
        return this.i18n.t('errors.invalidPassword');
      case 'UNAUTHORIZED':
        return this.i18n.t('errors.unauthorized');
      case 'FORBIDDEN':
      case 'OUT_OF_SCOPE':
        return this.i18n.t('errors.accessDenied');
      case 'NOT_FOUND':
        return this.i18n.t('errors.notFound');
      case 'DUPLICATE_EMAIL':
      case 'EMAIL_ALREADY_EXISTS':
        return this.i18n.t('errors.emailExists');
      case 'DEPARTMENT_EXISTS':
      case 'DEPARTMENT_NAME_EXISTS':
        return this.i18n.t('errors.departmentExists');
      case 'DEPARTMENT_NOT_EMPTY':
        return this.i18n.t('errors.departmentNotEmpty');
      case 'DEPARTMENT_REQUIRED':
        return this.i18n.t('errors.departmentRequired');
      case 'MANAGER_REQUIRED':
      case 'INVALID_MANAGER':
        return this.i18n.t('errors.invalidManager');
      case 'INVALID_ROLE_CONFIGURATION':
        return this.i18n.t('errors.roleConfiguration');
      case 'LAST_ADMIN':
      case 'LAST_ACTIVE_ADMIN':
        return this.i18n.t('errors.lastAdmin');
      case 'CANNOT_DELETE_SELF':
        return this.i18n.t('errors.cannotDeleteSelf');
      case 'CANNOT_DEACTIVATE_SELF':
        return this.i18n.t('errors.cannotDeactivateSelf');
      case 'MANAGER_HAS_ACTIVE_REPORTS':
        return this.i18n.t('errors.managerActiveReports');
      case 'USER_REFERENCED':
      case 'EMPLOYEE_HAS_REFERENCES':
        return this.i18n.t('errors.userReferenced');
      case 'ONBOARDING_STEP_EXISTS':
      case 'DUPLICATE_RECORD':
      case 'DUPLICATE_ASSIGNMENT':
        return this.i18n.t('errors.duplicate');
      case 'ONBOARDING_STEP_IN_USE':
        return this.i18n.t('errors.onboardingStepInUse');
      case 'TASK_ARCHIVED':
        return this.i18n.t('errors.taskArchived');
      case 'ASSIGNMENT_COMPLETED':
        return this.i18n.t('errors.assignmentCompleted');
      case 'INVALID_DUE_DATE':
        return this.i18n.t('errors.invalidDueDate');
      case 'INVALID_STATUS_TRANSITION':
        return this.i18n.t('errors.invalidStatusTransition');
      case 'VALIDATION_FAILED':
        return this.i18n.t('errors.validation');
      case 'RATE_LIMITED':
        return this.i18n.t('errors.rateLimit');
      case 'INTERNAL_ERROR':
        return this.i18n.t('errors.server');
      default:
        break;
    }

    switch (error.status) {
      case 400:
        return this.i18n.t('errors.validation');
      case 401:
        return this.i18n.t('errors.unauthorized');
      case 403:
        return this.i18n.t('errors.accessDenied');
      case 404:
        return this.i18n.t('errors.notFound');
      case 409:
        return this.i18n.t('errors.conflict');
      case 429:
        return this.i18n.t('errors.rateLimit');
      case 500:
      case 502:
      case 503:
        return this.i18n.t('errors.server');
      default:
        return problem?.detail || this.i18n.t(fallbackKey);
    }
  }

  fieldErrors(error: unknown): Record<string, string> {
    const problem = this.problem(error);
    const errors = problem?.errors;
    if (!errors) {
      return {};
    }

    return Object.entries(errors).reduce<Record<string, string>>((result, [key, messages]) => {
      const field = key.charAt(0).toLowerCase() + key.slice(1);
      result[field] = messages?.[0] ?? this.i18n.t('errors.validation');
      return result;
    }, {});
  }

  private firstValidationMessage(problem: ApiProblem | null): string | null {
    if (!problem?.errors) {
      return null;
    }

    for (const messages of Object.values(problem.errors)) {
      if (messages && messages.length > 0) {
        return messages[0];
      }
    }

    return null;
  }
}