import { ProgressStatus, TaskPriority } from './common.models';

export interface TaskListItem {
  id: number;
  title: string;
  priority: TaskPriority;
  createdById: number;
  createdByName: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string | null;
  assignmentCount: number;
  completedCount: number;
  inProgressCount: number;
  pendingCount: number;
  overdueCount: number;
}

export interface TaskAssignment {
  id: number;
  taskId: number;
  employeeId: number;
  employeeName: string;
  employeeEmail: string;
  assignedById: number;
  assignedByName: string;
  status: ProgressStatus;
  dueDate: string;
  assignedAt: string;
  completedAt: string | null;
  isOverdue: boolean;
}

export interface TaskDetails {
  id: number;
  title: string;
  description: string;
  priority: TaskPriority;
  createdById: number;
  createdByName: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string | null;
  canEdit: boolean;
  canAssign: boolean;
  assignmentCount: number;
  completedCount: number;
  inProgressCount: number;
  pendingCount: number;
  overdueCount: number;
  assignments: TaskAssignment[];
}

export interface TaskAssignmentInput {
  employeeId: number;
  dueDate: string;
}

export interface CreateTaskRequest {
  title: string;
  description: string;
  priority: TaskPriority;
  assignments: TaskAssignmentInput[];
}

export interface UpdateTaskRequest {
  title: string;
  description: string;
  priority: TaskPriority;
}

export interface AssignTaskRequest {
  assignments: TaskAssignmentInput[];
}

export interface UpdateAssignmentRequest {
  dueDate?: string;
  status?: ProgressStatus;
}

export interface TaskQuery {
  page: number;
  pageSize: number;
  search?: string;
  priority?: TaskPriority | '';
  status?: ProgressStatus | '';
  employeeId?: number | null;
  includeArchived?: boolean;
  overdue?: boolean | '';
}

export interface MyTask {
  assignmentId: number;
  taskId: number;
  title: string;
  description: string;
  priority: TaskPriority;
  status: ProgressStatus;
  dueDate: string;
  assignedAt: string;
  completedAt: string | null;
  updatedAt: string | null;
  assignedByName: string;
  isOverdue: boolean;
}

export interface MyTaskQuery {
  page: number;
  pageSize: number;
  search?: string;
  status?: ProgressStatus | '';
  overdue?: boolean | '';
}