import { OnboardingSummary, UserRole } from './common.models';

export interface UserProfile {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  departmentId: number | null;
  departmentName: string | null;
  managerId: number | null;
  managerName: string | null;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface UserListItem {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  departmentId: number | null;
  departmentName: string | null;
  managerId: number | null;
  managerName: string | null;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  integrationTotal: number;
  integrationCompleted: number;
  integrationInProgress: number;
  integrationPercentage: number;
  integrationState: string;
}

export interface UserDetails {
  profile: UserProfile;
  directReportsCount: number;
  totalAssignments: number;
  completedAssignments: number;
  pendingAssignments: number;
  inProgressAssignments: number;
  overdueAssignments: number;
  onboarding: OnboardingSummary;
}

export interface CreateUserRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone: string | null;
  role: UserRole;
  departmentId: number | null;
  managerId: number | null;
}

export interface UpdateUserRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  departmentId: number | null;
  managerId: number | null;
}

export interface UpdateUserStatusRequest {
  isActive: boolean;
}

export interface ResetUserPasswordRequest {
  newPassword: string;
}

export interface UserQuery {
  page: number;
  pageSize: number;
  search?: string;
  role?: UserRole | '';
  departmentId?: number | null;
  isActive?: boolean | '';
}