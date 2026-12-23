import { OnboardingSummary, ProgressStatus } from './common.models';

export interface OnboardingStep {
  id: number;
  title: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

export interface CreateOnboardingStepRequest {
  title: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
}

export type UpdateOnboardingStepRequest = CreateOnboardingStepRequest;

export interface EmployeeOnboardingItem {
  id: number;
  onboardingStepId: number;
  title: string;
  description: string;
  sortOrder: number;
  status: ProgressStatus;
  assignedAt: string;
  completedAt: string | null;
  assignedByName: string | null;
}

export interface EmployeeOnboarding {
  employeeId: number;
  employeeName: string;
  summary: OnboardingSummary;
  items: EmployeeOnboardingItem[];
}