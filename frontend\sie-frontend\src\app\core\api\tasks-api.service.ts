import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AssignTaskRequest,
  CreateTaskRequest,
  MyTask,
  MyTaskQuery,
  PagedResult,
  ProgressStatus,
  TaskAssignment,
  TaskDetails,
  TaskListItem,
  TaskQuery,
  UpdateAssignmentRequest,
  UpdateTaskRequest
} from '../models';
import { toHttpParams } from '../utils/http.util';

@Injectable({ providedIn: 'root' })
export class TasksApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}`;

  getTasks(query: TaskQuery): Observable<PagedResult<TaskListItem>> {
    return this.http.get<PagedResult<TaskListItem>>(`${this.baseUrl}/tasks`, {
      params: toHttpParams({ ...query })
    });
  }

  getTask(id: number): Observable<TaskDetails> {
    return this.http.get<TaskDetails>(`${this.baseUrl}/tasks/${id}`);
  }

  createTask(request: CreateTaskRequest): Observable<TaskDetails> {
    return this.http.post<TaskDetails>(`${this.baseUrl}/tasks`, request);
  }

  updateTask(id: number, request: UpdateTaskRequest): Observable<TaskDetails> {
    return this.http.put<TaskDetails>(`${this.baseUrl}/tasks/${id}`, request);
  }

  archiveTask(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/tasks/${id}`);
  }

  assignEmployees(id: number, request: AssignTaskRequest): Observable<TaskDetails> {
    return this.http.post<TaskDetails>(`${this.baseUrl}/tasks/${id}/assignments`, request);
  }

  updateAssignment(id: number, request: UpdateAssignmentRequest): Observable<TaskAssignment> {
    return this.http.patch<TaskAssignment>(`${this.baseUrl}/assignments/${id}`, request);
  }

  deleteAssignment(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/assignments/${id}`);
  }

  getMyTasks(query: MyTaskQuery): Observable<PagedResult<MyTask>> {
    return this.http.get<PagedResult<MyTask>>(`${this.baseUrl}/me/tasks`, {
      params: toHttpParams({ ...query })
    });
  }

  getMyTask(assignmentId: number): Observable<MyTask> {
    return this.http.get<MyTask>(`${this.baseUrl}/me/tasks/${assignmentId}`);
  }

  updateMyTaskStatus(assignmentId: number, status: ProgressStatus): Observable<MyTask> {
    return this.http.patch<MyTask>(`${this.baseUrl}/me/tasks/${assignmentId}/status`, { status });
  }
}