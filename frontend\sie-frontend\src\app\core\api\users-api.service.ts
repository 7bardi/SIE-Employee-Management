import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateUserRequest,
  ManagerOption,
  PagedResult,
  ResetUserPasswordRequest,
  UpdateUserRequest,
  UpdateUserStatusRequest,
  UserDetails,
  UserListItem,
  UserOption,
  UserQuery
} from '../models';
import { toHttpParams } from '../utils/http.util';

@Injectable({ providedIn: 'root' })
export class UsersApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/users`;

  getUsers(query: UserQuery): Observable<PagedResult<UserListItem>> {
    return this.http.get<PagedResult<UserListItem>>(this.baseUrl, {
      params: toHttpParams({ ...query })
    });
  }

  getManagers(): Observable<ManagerOption[]> {
    return this.http.get<ManagerOption[]>(`${this.baseUrl}/managers`);
  }

  getEmployeeOptions(departmentId?: number | null): Observable<UserOption[]> {
    return this.http.get<UserOption[]>(`${this.baseUrl}/options`, {
      params: toHttpParams({ departmentId })
    });
  }

  getUser(id: number): Observable<UserDetails> {
    return this.http.get<UserDetails>(`${this.baseUrl}/${id}`);
  }

  createUser(request: CreateUserRequest): Observable<UserDetails> {
    return this.http.post<UserDetails>(this.baseUrl, request);
  }

  updateUser(id: number, request: UpdateUserRequest): Observable<UserDetails> {
    return this.http.put<UserDetails>(`${this.baseUrl}/${id}`, request);
  }

  updateStatus(id: number, request: UpdateUserStatusRequest): Observable<void> {
    return this.http.patch<void>(`${this.baseUrl}/${id}/status`, request);
  }

  resetPassword(id: number, request: ResetUserPasswordRequest): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${id}/reset-password`, request);
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}