import { UserRole } from './common.models';

export interface Department {
  id: number;
  name: string;
  description: string | null;
  createdAt: string;
  employeeCount: number;
  managerCount: number;
}

export interface DepartmentEmployee {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
}

export interface DepartmentDetails {
  department: Department;
  employees: DepartmentEmployee[];
}

export interface CreateDepartmentRequest {
  name: string;
  description: string | null;
}

export type UpdateDepartmentRequest = CreateDepartmentRequest;

export interface DepartmentQuery {
  page: number;
  pageSize: number;
  search?: string;
}

[executed on device: DESKTOP-TD8JMQT (865db633-f4e4-46e9-802f-9f8111e52dd4)]