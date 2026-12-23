import { IntegrationState } from './common.models';

export interface TeamMember {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  departmentId: number | null;
  departmentName: string | null;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
  integrationTotal: number;
  integrationCompleted: number;
  integrationInProgress: number;
  integrationPercentage: number;
  integrationState: IntegrationState;
}

export interface TeamQuery {
  page: number;
  pageSize: number;
  search?: string;
  isActive?: boolean | '';
}