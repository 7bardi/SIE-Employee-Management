import { IntegrationState, OnboardingSummary, ProgressStatus, TaskPriority } from './common.models';

export interface DashboardTaskCounts {
  total: number;
  completed: number;
  inProgress: number;
  pending: number;
  overdue: number;
}

export interface DashboardOnboardingStats {
  totalEmployees: number;
  completed: number;
  inProgress: number;
  notStarted: number;
  averagePercentage: number;
}

export interface DepartmentStat {
  id: number;
  name: string;
  employeeCount: number;
  managerCount: number;
}

export interface DashboardDeadline {
  assignmentId: number;
  taskId: number;
  title: string;
  employeeName: string;
  priority: TaskPriority;
  status: ProgressStatus;
  dueDate: string;
  isOverdue: boolean;
}

export interface RecentEmployee {
  id: number;
  fullName: string;
  email: string;
  departmentName: string | null;
  createdAt: string;
}

export interface AdminDashboard {
  totalEmployees: number;
  totalManagers: number;
  totalDepartments: number;
  totalTasks: number;
  totalAssignments: number;
  taskCounts: DashboardTaskCounts;
  onboarding: DashboardOnboardingStats;
  departments: DepartmentStat[];
  upcomingDeadlines: DashboardDeadline[];
  recentEmployees: RecentEmployee[];
}

export interface TeamProgressItem {
  id: number;
  fullName: string;
  integrationPercentage: number;
  integrationState: IntegrationState;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
}

export interface ManagerDashboard {
  teamCount: number;
  taskCounts: DashboardTaskCounts;
  onboarding: DashboardOnboardingStats;
  teamProgress: TeamProgressItem[];
  upcomingDeadlines: DashboardDeadline[];
}

export interface MyDashboardTask {
  assignmentId: number;
  taskId: number;
  title: string;
  priority: TaskPriority;
  status: ProgressStatus;
  dueDate: string;
  isOverdue: boolean;
}

export interface EmployeeDashboard {
  taskCounts: DashboardTaskCounts;
  onboarding: OnboardingSummary;
  upcomingTasks: MyDashboardTask[];
  recentCompleted: MyDashboardTask[];
}