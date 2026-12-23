import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateDepartmentRequest,
  Department,
  DepartmentDetails,
  DepartmentOption,
  DepartmentQuery,
  PagedResult,
  UpdateDepartmentRequest
} from '../models';
import { toHttpParams } from '../utils/http.util';

@Injectable({ providedIn: 'root' })
export class DepartmentsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/departments`;

  getDepartments(query: DepartmentQuery): Observable<PagedResult<Department>> {
    return this.http.get<PagedResult<Department>>(this.baseUrl, {
      params: toHttpParams({ ...query })
    });
  }

  getLookup(): Observable<DepartmentOption[]> {
    return this.http.get<DepartmentOption[]>(`${this.baseUrl}/lookup`);
  }

  getDepartment(id: number): Observable<DepartmentDetails> {
    return this.http.get<DepartmentDetails>(`${this.baseUrl}/${id}`);
  }

  createDepartment(request: CreateDepartmentRequest): Observable<Department> {
    return this.http.post<Department>(this.baseUrl, request);
  }

  updateDepartment(id: number, request: UpdateDepartmentRequest): Observable<Department> {
    return this.http.put<Department>(`${this.baseUrl}/${id}`, request);
  }

  deleteDepartment(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}