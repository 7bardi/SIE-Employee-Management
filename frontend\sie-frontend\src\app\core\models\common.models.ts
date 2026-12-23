export type UserRole = 'Admin' | 'Manager' | 'Employee';
export type ProgressStatus = 'Pending' | 'InProgress' | 'Completed';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type IntegrationState = 'NotStarted' | 'InProgress' | 'Completed';

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface ApiProblem {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  code?: string;
  traceId?: string;
  errors?: Record<string, string[]>;
}

export interface DepartmentOption {
  id: number;
  name: string;
}

export interface UserOption {
  id: number;
  fullName: string;
  email: string;
  departmentId: number | null;
  departmentName: string | null;
}

export interface ManagerOption {
  id: number;
  fullName: string;
  departmentId: number | null;
  departmentName: string | null;
}

export interface OnboardingSummary {
  total: number;
  completed: number;
  inProgress: number;
  pending: number;
  percentage: number;
  state: IntegrationState;
}