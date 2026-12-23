import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateOnboardingStepRequest,
  EmployeeOnboarding,
  OnboardingStep,
  ProgressStatus,
  UpdateOnboardingStepRequest
} from '../models';
import { toHttpParams } from '../utils/http.util';

@Injectable({ providedIn: 'root' })
export class OnboardingApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/onboarding`;

  getSteps(includeInactive = false): Observable<OnboardingStep[]> {
    return this.http.get<OnboardingStep[]>(`${this.baseUrl}/steps`, {
      params: toHttpParams({ includeInactive })
    });
  }

  createStep(request: CreateOnboardingStepRequest): Observable<OnboardingStep> {
    return this.http.post<OnboardingStep>(`${this.baseUrl}/steps`, request);
  }

  updateStep(id: number, request: UpdateOnboardingStepRequest): Observable<OnboardingStep> {
    return this.http.put<OnboardingStep>(`${this.baseUrl}/steps/${id}`, request);
  }

  deleteStep(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/steps/${id}`);
  }

  getEmployeeOnboarding(employeeId: number): Observable<EmployeeOnboarding> {
    return this.http.get<EmployeeOnboarding>(`${this.baseUrl}/employees/${employeeId}`);
  }

  updateRecordStatus(recordId: number, status: ProgressStatus): Observable<EmployeeOnboarding> {
    return this.http.patch<EmployeeOnboarding>(`${this.baseUrl}/records/${recordId}`, { status });
  }

  syncEmployee(employeeId: number): Observable<EmployeeOnboarding> {
    return this.http.post<EmployeeOnboarding>(`${this.baseUrl}/employees/${employeeId}/sync`, {});
  }

  getMyOnboarding(): Observable<EmployeeOnboarding> {
    return this.http.get<EmployeeOnboarding>(`${environment.apiBaseUrl}/me/onboarding`);
  }
}

[executed on device: DESKTOP-TD8JMQT (865db633-f4e4-46e9-802f-9f8111e52dd4)]