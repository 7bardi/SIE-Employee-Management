import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { DashboardApiService } from '../../core/api/dashboard-api.service';
import { I18nService } from '../../core/i18n/i18n.service';
import {
  AdminDashboard,
  EmployeeDashboard,
  ManagerDashboard,
  TeamProgressItem
} from '../../core/models';
import { ApiErrorService } from '../../core/services/api-error.service';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ProgressRingComponent } from '../../shared/components/progress-ring/progress-ring.component';
import { SpinnerComponent } from '../../shared/components/spinner/spinner.component';
import { StatCardComponent } from '../../shared/components/stat-card/stat-card.component';
import { LocalizedDatePipe } from '../../shared/pipes/localized-date.pipe';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    RouterLink,
    AvatarComponent,
    BadgeComponent,
    EmptyStateComponent,
    IconComponent,
    ProgressRingComponent,
    SpinnerComponent,
    StatCardComponent,
    LocalizedDatePipe,
    TranslatePipe
  ],
  template: `
    <section class="page">
      @if (loading()) {
        <div class="loading-block">
          <app-spinner [size]="22" />
          <span>{{ 'common.loadingPage' | translate }}</span>
        </div>
      } @else if (error()) {
        <div class="card">
          <app-empty-state
            icon="alert"
            [title]="'errors.genericTitle' | translate"
            [message]="error()"
          >
            <button type="button" class="btn btn--secondary" (click)="load()">
              <app-icon name="refresh" [size]="16" />
              {{ 'common.retry' | translate }}
            </button>
          </app-empty-state>
        </div>
      } @else if (role() === 'Admin') {
        @if (admin(); as data) {
        <header class="page-header">
          <div class="page-header__text">
            <p class="page-kicker">{{ 'nav.workspace' | translate }} · {{ 'roles.Admin' | translate }}</p>
            <h1 class="page-title">{{ 'dashboard.admin.title' | translate }}</h1>
            <p class="page-subtitle">{{ 'dashboard.admin.subtitle' | translate }}</p>
          </div>
          <div class="page-actions">
            <a class="btn btn--secondary" routerLink="/app/employees/new">
              <app-icon name="plus" [size]="16" />
              {{ 'employees.new' | translate }}
            </a>
            <a class="btn btn--primary" routerLink="/app/tasks/new">
              <app-icon name="plus" [size]="16" />
              {{ 'tasks.new' | translate }}
            </a>
          </div>
        </header>

        <div class="grid grid--stats">
          <app-stat-card
            [label]="'dashboard.kpi.employees' | translate"
            [value]="data.totalEmployees"
            [icon]="'users'"
            tone="primary"
          />
          <app-stat-card
            [label]="'dashboard.kpi.managers' | translate"
            [value]="data.totalManagers"
            [icon]="'team'"
            tone="teal"
          />
          <app-stat-card
            [label]="'dashboard.kpi.departments' | translate"
            [value]="data.totalDepartments"
            [icon]="'building'"
            tone="primary"
          />
          <app-stat-card
            [label]="'dashboard.kpi.tasks' | translate"
            [value]="data.totalTasks"
            [hint]="('dashboard.kpi.assignments' | translate) + ': ' + data.totalAssignments"
            [icon]="'tasks'"
            tone="success"
          />
          <app-stat-card
            [label]="'dashboard.kpi.overdue' | translate"
            [value]="data.taskCounts.overdue"
            [icon]="'alert'"
            tone="danger"
            [alert]="data.taskCounts.overdue > 0"
          />
        </div>

        <div class="grid grid--sidebar">
          <div class="stack stack--md">
            <article class="card">
              <div class="card__header">
                <div>
                  <h2 class="card__title">{{ 'dashboard.tasks.title' | translate }}</h2>
                  <p class="card__subtitle">{{ 'dashboard.tasks.subtitle' | translate }}</p>
                </div>
                <span class="metric-chip">{{ data.taskCounts.total }} {{ 'common.assignedTo' | translate }}</span>
              </div>
              <div class="card__body stack stack--sm">
                @for (row of taskDistribution(data.taskCounts.completed, data.taskCounts.inProgress, data.taskCounts.pending, data.taskCounts.overdue); track row.key) {
                  <div class="distribution-row">
                    <div class="distribution-row__head">
                      <span class="distribution-row__label">{{ row.key | translate }}</span>
                      <strong class="tabular">{{ row.value }}</strong>
                    </div>
                    <div class="progress-bar">
                      <span
                        class="progress-bar__fill"
                        [class.progress-bar--success]="row.tone === 'success'"
                        [class.progress-bar--teal]="row.tone === 'teal'"
                        [style.width.%]="percent(row.value, data.taskCounts.total)"
                      ></span>
                    </div>
                  </div>
                }
              </div>
            </article>

            <article class="table-card">
              <div class="table-toolbar">
                <div>
                  <h2 class="card__title">{{ 'dashboard.deadlines.title' | translate }}</h2>
                  <p class="card__subtitle">{{ 'dashboard.deadlines.subtitle' | translate }}</p>
                </div>
                <a class="btn btn--ghost btn--sm" routerLink="/app/tasks">
                  {{ 'nav.tasks' | translate }}
                  <app-icon name="arrow-right" [size]="15" />
                </a>
              </div>
              @if (data.upcomingDeadlines.length === 0) {
                <app-empty-state
                  icon="calendar"
                  [title]="'dashboard.deadlines.empty' | translate"
                />
              } @else {
                <div class="table-scroll">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>{{ 'common.title' | translate }}</th>
                        <th>{{ 'common.employee' | translate }}</th>
                        <th>{{ 'common.dueDate' | translate }}</th>
                        <th>{{ 'common.priority' | translate }}</th>
                        <th>{{ 'common.status' | translate }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (deadline of data.upcomingDeadlines; track deadline.assignmentId) {
                        <tr>
                          <td>
                            <a class="cell-main" [routerLink]="['/app/tasks', deadline.taskId]">
                              {{ deadline.title }}
                            </a>
                          </td>
                          <td>{{ deadline.employeeName }}</td>
                          <td>
                            <span [class.text-danger]="deadline.isOverdue">
                              {{ deadline.dueDate | localizedDate }}
                            </span>
                          </td>
                          <td><app-badge type="priority" [value]="deadline.priority" /></td>
                          <td><app-badge type="status" [value]="deadline.status" /></td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </article>

            <article class="card">
              <div class="card__header">
                <div>
                  <h2 class="card__title">{{ 'dashboard.departments.title' | translate }}</h2>
                  <p class="card__subtitle">{{ 'dashboard.departments.subtitle' | translate }}</p>
                </div>
                <a class="btn btn--ghost btn--sm" routerLink="/app/departments">
                  {{ 'common.overview' | translate }}
                  <app-icon name="arrow-right" [size]="15" />
                </a>
              </div>
              <div class="card__body stack stack--sm">
                @if (data.departments.length === 0) {
                  <app-empty-state icon="building" [title]="'common.noData' | translate" />
                } @else {
                  @for (department of data.departments; track department.id) {
                    <div class="bar-row">
                      <div class="bar-row__head">
                        <strong>{{ department.name }}</strong>
                        <span class="text-muted">
                          {{ 'departments.employeeCount' | translate: { count: department.employeeCount } }}
                          · {{ 'departments.managerCount' | translate: { count: department.managerCount } }}
                        </span>
                      </div>
                      <div class="progress-bar progress-bar--teal">
                        <span
                          class="progress-bar__fill"
                          [style.width.%]="percent(department.employeeCount, maxDepartmentEmployees(data.departments))"
                        ></span>
                      </div>
                    </div>
                  }
                }
              </div>
            </article>
          </div>

          <aside class="stack stack--md">
            <article class="card">
              <div class="card__header">
                <div>
                  <h2 class="card__title">{{ 'dashboard.onboarding.title' | translate }}</h2>
                  <p class="card__subtitle">{{ 'dashboard.onboarding.subtitle' | translate }}</p>
                </div>
              </div>
              <div class="card__body onboarding-summary">
                <app-progress-ring [value]="data.onboarding.averagePercentage" [size]="104" />
                <div class="onboarding-summary__legend">
                  <div>
                    <span class="legend-dot legend-dot--success"></span>
                    <span>{{ 'dashboard.onboardingStat.completed' | translate }}</span>
                    <strong>{{ data.onboarding.completed }}</strong>
                  </div>
                  <div>
                    <span class="legend-dot legend-dot--primary"></span>
                    <span>{{ 'dashboard.onboardingStat.inProgress' | translate }}</span>
                    <strong>{{ data.onboarding.inProgress }}</strong>
                  </div>
                  <div>
                    <span class="legend-dot legend-dot--neutral"></span>
                    <span>{{ 'dashboard.onboardingStat.notStarted' | translate }}</span>
                    <strong>{{ data.onboarding.notStarted }}</strong>
                  </div>
                </div>
              </div>
            </article>

            <article class="card">
              <div class="card__header">
                <div>
                  <h2 class="card__title">{{ 'dashboard.recentEmployees.title' | translate }}</h2>
                  <p class="card__subtitle">{{ 'dashboard.recentEmployees.subtitle' | translate }}</p>
                </div>
              </div>
              <div class="card__body card__body--flush">
                @if (data.recentEmployees.length === 0) {
                  <app-empty-state icon="users" [title]="'dashboard.recentEmployees.empty' | translate" />
                } @else {
                  <ul class="people-list">
                    @for (employee of data.recentEmployees; track employee.id) {
                      <li>
                        <a class="people-list__item" [routerLink]="['/app/people', employee.id]">
                          <app-avatar [name]="employee.fullName" [size]="38" />
                          <span class="people-list__text">
                            <strong>{{ employee.fullName }}</strong>
                            <span>{{ employee.email }}</span>
                          </span>
                          <span class="people-list__meta">
                            <span>{{ employee.departmentName || ('common.notProvided' | translate) }}</span>
                            <span>{{ employee.createdAt | localizedDate }}</span>
                          </span>
                          <app-icon name="chevron-right" [size]="15" />
                        </a>
                      </li>
                    }
                  </ul>
                }
              </div>
            </article>
          </aside>
        </div>
        }
      } @else if (role() === 'Manager') {
        @if (manager(); as data) {
        <header class="page-header">
          <div class="page-header__text">
            <p class="page-kicker">{{ 'nav.workspace' | translate }} · {{ 'roles.Manager' | translate }}</p>
            <h1 class="page-title">{{ 'dashboard.manager.title' | translate }}</h1>
            <p class="page-subtitle">{{ 'dashboard.manager.subtitle' | translate }}</p>
          </div>
          <div class="page-actions">
            <a class="btn btn--secondary" routerLink="/app/team">
              <app-icon name="team" [size]="16" />
              {{ 'nav.team' | translate }}
            </a>
            <a class="btn btn--primary" routerLink="/app/tasks/new">
              <app-icon name="plus" [size]="16" />
              {{ 'tasks.new' | translate }}
            </a>
          </div>
        </header>

        <div class="grid grid--stats">
          <app-stat-card
            [label]="'dashboard.kpi.team' | translate"
            [value]="data.teamCount"
            [icon]="'team'"
            tone="teal"
          />
          <app-stat-card
            [label]="'dashboard.kpi.assignments' | translate"
            [value]="data.taskCounts.total"
            [hint]="('dashboard.kpi.inProgress' | translate) + ': ' + data.taskCounts.inProgress"
            [icon]="'tasks'"
            tone="primary"
          />
          <app-stat-card
            [label]="'dashboard.kpi.completed' | translate"
            [value]="data.taskCounts.completed"
            [icon]="'check-circle'"
            tone="success"
          />
          <app-stat-card
            [label]="'dashboard.kpi.overdue' | translate"
            [value]="data.taskCounts.overdue"
            [icon]="'alert'"
            tone="danger"
            [alert]="data.taskCounts.overdue > 0"
          />
          <app-stat-card
            [label]="'dashboard.kpi.onboarding' | translate"
            [value]="data.onboarding.averagePercentage + '%'"
            [hint]="data.onboarding.completed + ' / ' + data.onboarding.totalEmployees"
            [icon]="'onboarding'"
            tone="teal"
          />
        </div>

        <div class="grid grid--sidebar">
          <article class="card">
            <div class="card__header">
              <div>
                <h2 class="card__title">{{ 'dashboard.teamProgress.title' | translate }}</h2>
                <p class="card__subtitle">{{ 'dashboard.teamProgress.subtitle' | translate }}</p>
              </div>
              <a class="btn btn--ghost btn--sm" routerLink="/app/team">
                {{ 'dashboard.teamProgress.viewAll' | translate }}
                <app-icon name="arrow-right" [size]="15" />
              </a>
            </div>
            <div class="card__body">
              @if (data.teamProgress.length === 0) {
                <app-empty-state
                  icon="team"
                  [title]="'dashboard.teamProgress.empty' | translate"
                />
              } @else {
                <div class="team-progress">
                  @for (member of data.teamProgress; track member.id) {
                    <div class="team-progress__row">
                      <a class="team-progress__person" [routerLink]="['/app/people', member.id]">
                        <app-avatar [name]="member.fullName" [size]="38" />
                        <span>
                          <strong>{{ member.fullName }}</strong>
                          <app-badge type="integration" [value]="member.integrationState" />
                        </span>
                      </a>
                      <div class="team-progress__meter">
                        <div class="team-progress__meter-head">
                          <span class="text-muted">{{ 'team.integration' | translate }}</span>
                          <strong class="tabular">{{ member.integrationPercentage }}%</strong>
                        </div>
                        <div class="progress-bar">
                          <span
                            class="progress-bar__fill"
                            [class.progress-bar--success]="member.integrationPercentage >= 100"
                            [style.width.%]="member.integrationPercentage"
                          ></span>
                        </div>
                      </div>
                      <div class="team-progress__stats">
                        <span class="text-success">
                          <app-icon name="check" [size]="14" />
                          {{ member.completedTasks }}
                        </span>
                        <span class="text-warning">
                          <app-icon name="clock" [size]="14" />
                          {{ member.pendingTasks }}
                        </span>
                        <span class="text-danger">
                          <app-icon name="alert" [size]="14" />
                          {{ member.overdueTasks }}
                        </span>
                      </div>
                      <a
                        class="btn btn--ghost btn--sm"
                        [routerLink]="['/app/onboarding/employees', member.id]"
                        [attr.title]="'team.manageOnboarding' | translate"
                      >
                        <app-icon name="onboarding" [size]="16" />
                      </a>
                    </div>
                  }
                </div>
              }
            </div>
          </article>

          <aside class="stack stack--md">
            <article class="card">
              <div class="card__header">
                <div>
                  <h2 class="card__title">{{ 'dashboard.onboarding.title' | translate }}</h2>
                  <p class="card__subtitle">{{ 'dashboard.onboarding.subtitle' | translate }}</p>
                </div>
              </div>
              <div class="card__body onboarding-summary">
                <app-progress-ring [value]="data.onboarding.averagePercentage" [size]="104" />
                <div class="onboarding-summary__legend">
                  <div>
                    <span class="legend-dot legend-dot--success"></span>
                    <span>{{ 'dashboard.onboardingStat.completed' | translate }}</span>
                    <strong>{{ data.onboarding.completed }}</strong>
                  </div>
                  <div>
                    <span class="legend-dot legend-dot--primary"></span>
                    <span>{{ 'dashboard.onboardingStat.inProgress' | translate }}</span>
                    <strong>{{ data.onboarding.inProgress }}</strong>
                  </div>
                  <div>
                    <span class="legend-dot legend-dot--neutral"></span>
                    <span>{{ 'dashboard.onboardingStat.notStarted' | translate }}</span>
                    <strong>{{ data.onboarding.notStarted }}</strong>
                  </div>
                </div>
              </div>
            </article>

            <article class="table-card">
              <div class="table-toolbar">
                <div>
                  <h2 class="card__title">{{ 'dashboard.deadlines.title' | translate }}</h2>
                  <p class="card__subtitle">{{ 'dashboard.deadlines.subtitle' | translate }}</p>
                </div>
              </div>
              @if (data.upcomingDeadlines.length === 0) {
                <app-empty-state icon="calendar" [title]="'dashboard.deadlines.empty' | translate" />
              } @else {
                <div class="table-scroll">
                  <table class="data-table">
                    <tbody>
                      @for (deadline of data.upcomingDeadlines; track deadline.assignmentId) {
                        <tr>
                          <td>
                            <a class="cell-main" [routerLink]="['/app/tasks', deadline.taskId]">
                              {{ deadline.title }}
                            </a>
                            <span class="cell-sub">{{ deadline.employeeName }}</span>
                          </td>
                          <td class="cell-end">
                            <span [class.text-danger]="deadline.isOverdue">
                              {{ deadline.dueDate | localizedDate }}
                            </span>
                            <span class="cell-sub">
                              <app-badge type="priority" [value]="deadline.priority" />
                            </span>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </article>
          </aside>
        </div>
        }
      } @else if (role() === 'Employee') {
        @if (employee(); as data) {
        <header class="page-header">
          <div class="page-header__text">
            <p class="page-kicker">{{ 'nav.workspace' | translate }} · {{ 'roles.Employee' | translate }}</p>
            <h1 class="page-title">
              {{ 'dashboard.employee.title' | translate: { name: user()?.firstName } }}
            </h1>
            <p class="page-subtitle">{{ 'dashboard.employee.subtitle' | translate }}</p>
          </div>
          <div class="page-actions">
            <a class="btn btn--secondary" routerLink="/app/my-onboarding">
              <app-icon name="onboarding" [size]="16" />
              {{ 'dashboard.myOnboarding.action' | translate }}
            </a>
            <a class="btn btn--primary" routerLink="/app/my-tasks">
              <app-icon name="clipboard" [size]="16" />
              {{ 'myTasks.title' | translate }}
            </a>
          </div>
        </header>

        <div class="grid grid--stats">
          <app-stat-card
            [label]="'myTasks.openCount' | translate"
            [value]="data.taskCounts.pending + data.taskCounts.inProgress"
            [icon]="'clipboard'"
            tone="primary"
          />
          <app-stat-card
            [label]="'myTasks.inProgressCount' | translate"
            [value]="data.taskCounts.inProgress"
            [icon]="'clock'"
            tone="teal"
          />
          <app-stat-card
            [label]="'myTasks.completedCount' | translate"
            [value]="data.taskCounts.completed"
            [icon]="'check-circle'"
            tone="success"
          />
          <app-stat-card
            [label]="'myTasks.overdueCount' | translate"
            [value]="data.taskCounts.overdue"
            [icon]="'alert'"
            tone="danger"
            [alert]="data.taskCounts.overdue > 0"
          />
          <app-stat-card
            [label]="'dashboard.kpi.onboarding' | translate"
            [value]="data.onboarding.percentage + '%'"
            [hint]="data.onboarding.completed + ' / ' + data.onboarding.total"
            [icon]="'onboarding'"
            tone="teal"
          />
        </div>

        <div class="grid grid--sidebar">
          <div class="stack stack--md">
            <article class="card">
              <div class="card__header">
                <div>
                  <h2 class="card__title">{{ 'dashboard.myTasks.title' | translate }}</h2>
                  <p class="card__subtitle">{{ 'dashboard.myTasks.subtitle' | translate }}</p>
                </div>
                <a class="btn btn--ghost btn--sm" routerLink="/app/my-tasks">
                  {{ 'dashboard.myTasks.viewAll' | translate }}
                  <app-icon name="arrow-right" [size]="15" />
                </a>
              </div>
              <div class="card__body card__body--flush">
                @if (data.upcomingTasks.length === 0) {
                  <app-empty-state icon="clipboard" [title]="'dashboard.myTasks.empty' | translate" />
                } @else {
                  <ul class="task-feed">
                    @for (task of data.upcomingTasks; track task.assignmentId) {
                      <li class="task-feed__item">
                        <span class="task-feed__icon" [class.task-feed__icon--danger]="task.isOverdue">
                          <app-icon [name]="task.isOverdue ? 'alert' : 'clock'" [size]="18" />
                        </span>
                        <div class="task-feed__body">
                          <a class="task-feed__title" [routerLink]="['/app/my-tasks']">{{ task.title }}</a>
                          <span class="task-feed__meta">
                            {{ 'common.dueDate' | translate }}: {{ task.dueDate | localizedDate }}
                          </span>
                        </div>
                        <app-badge type="priority" [value]="task.priority" />
                        <app-badge type="status" [value]="task.status" />
                      </li>
                    }
                  </ul>
                }
              </div>
            </article>

            <article class="card">
              <div class="card__header">
                <div>
                  <h2 class="card__title">{{ 'dashboard.completed.title' | translate }}</h2>
                  <p class="card__subtitle">{{ 'dashboard.completed.subtitle' | translate }}</p>
                </div>
              </div>
              <div class="card__body">
                @if (data.recentCompleted.length === 0) {
                  <app-empty-state icon="check-circle" [title]="'dashboard.completed.empty' | translate" />
                } @else {
                  <ul class="simple-list">
                    @for (task of data.recentCompleted; track task.assignmentId) {
                      <li>
                        <span class="simple-list__icon simple-list__icon--success">
                          <app-icon name="check" [size]="16" />
                        </span>
                        <span class="simple-list__text">{{ task.title }}</span>
                        <app-badge type="priority" [value]="task.priority" />
                      </li>
                    }
                  </ul>
                }
              </div>
            </article>
          </div>

          <aside class="stack stack--md">
            <article class="card onboarding-card">
              <div class="card__header">
                <div>
                  <h2 class="card__title">{{ 'dashboard.myOnboarding.title' | translate }}</h2>
                  <p class="card__subtitle">{{ 'dashboard.myOnboarding.subtitle' | translate }}</p>
                </div>
                <app-badge type="integration" [value]="data.onboarding.state" />
              </div>
              <div class="card__body onboarding-card__body">
                <app-progress-ring [value]="data.onboarding.percentage" [size]="112" />
                @if (data.onboarding.total === 0) {
                  <p class="onboarding-card__text">{{ 'dashboard.integrationBanner.notStarted' | translate }}</p>
                } @else if (data.onboarding.percentage >= 100) {
                  <p class="onboarding-card__text text-success">{{ 'onboarding.allDone' | translate }}</p>
                } @else {
                  <p class="onboarding-card__text">
                    {{ 'dashboard.integrationBanner.text' | translate: { completed: data.onboarding.completed, total: data.onboarding.total } }}
                  </p>
                }
                <div class="mini-stats">
                  <span>
                    <strong>{{ data.onboarding.completed }}</strong>
                    {{ 'dashboard.onboardingStat.completed' | translate }}
                  </span>
                  <span>
                    <strong>{{ data.onboarding.inProgress }}</strong>
                    {{ 'dashboard.onboardingStat.inProgress' | translate }}
                  </span>
                  <span>
                    <strong>{{ data.onboarding.pending }}</strong>
                    {{ 'dashboard.onboardingStat.notStarted' | translate }}
                  </span>
                </div>
                <a class="btn btn--secondary btn--block" routerLink="/app/my-onboarding">
                  {{ 'dashboard.myOnboarding.action' | translate }}
                  <app-icon name="arrow-right" [size]="15" />
                </a>
              </div>
            </article>

            <article class="card">
              <div class="card__header">
                <div>
                  <h2 class="card__title">{{ 'profile.accountInfo' | translate }}</h2>
                </div>
              </div>
              <div class="card__body stack stack--sm">
                <div class="info-pair">
                  <span>{{ 'common.department' | translate }}</span>
                  <strong>{{ user()?.departmentName || ('common.notProvided' | translate) }}</strong>
                </div>
                <div class="info-pair">
                  <span>{{ 'common.manager' | translate }}</span>
                  <strong>{{ user()?.managerName || ('common.notProvided' | translate) }}</strong>
                </div>
                <div class="info-pair">
                  <span>{{ 'profile.memberSince' | translate }}</span>
                  <strong>{{ user()?.createdAt | localizedDate }}</strong>
                </div>
                <a class="btn btn--ghost btn--block" routerLink="/app/profile">
                  {{ 'profile.title' | translate }}
                  <app-icon name="arrow-right" [size]="15" />
                </a>
              </div>
            </article>
          </aside>
        </div>
        }
      }
    </section>
  `,
  styles: [
    `
      .metric-chip {
        padding: 0.3rem 0.6rem;
        border-radius: 999px;
        color: var(--color-text-muted);
        background: var(--color-surface-alt);
        font-size: 0.68rem;
        font-weight: 650;
        white-space: nowrap;
      }

      .distribution-row {
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
      }

      .distribution-row__head,
      .bar-row__head,
      .team-progress__meter-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.6rem;
        font-size: 0.76rem;
      }

      .distribution-row__label {
        color: var(--color-text-soft);
        font-weight: 600;
      }

      .bar-row {
        display: flex;
        flex-direction: column;
        gap: 0.4rem;
        padding-block: 0.25rem;
      }

      .bar-row__head strong {
        font-size: 0.78rem;
        font-weight: 640;
      }

      .bar-row__head span {
        font-size: 0.7rem;
      }

      .onboarding-summary {
        display: flex;
        align-items: center;
        gap: 1.2rem;
        flex-wrap: wrap;
      }

      .onboarding-summary__legend {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 0.45rem;
        min-width: 9rem;
      }

      .onboarding-summary__legend > div {
        display: grid;
        grid-template-columns: auto 1fr auto;
        align-items: center;
        gap: 0.45rem;
        color: var(--color-text-muted);
        font-size: 0.73rem;
      }

      .onboarding-summary__legend strong {
        color: var(--color-text);
        font-size: 0.82rem;
        font-variant-numeric: tabular-nums;
      }

      .legend-dot {
        width: 0.5rem;
        height: 0.5rem;
        border-radius: 50%;
        background: var(--color-text-muted);
      }

      .legend-dot--success {
        background: var(--color-success);
      }

      .legend-dot--primary {
        background: var(--color-primary);
      }

      .legend-dot--neutral {
        background: #b9c5d4;
      }

      .people-list,
      .task-feed,
      .simple-list {
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .people-list__item {
        display: flex;
        align-items: center;
        gap: 0.65rem;
        padding: 0.7rem 1rem;
        color: var(--color-text-soft);
        border-bottom: 1px solid #edf1f6;
      }

      .people-list li:last-child .people-list__item {
        border-bottom: 0;
      }

      .people-list__item:hover {
        background: #fafcff;
        text-decoration: none;
      }

      .people-list__text {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-width: 0;
        line-height: 1.35;
      }

      .people-list__text strong {
        overflow: hidden;
        color: var(--color-text);
        font-size: 0.78rem;
        font-weight: 640;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .people-list__text span,
      .people-list__meta {
        overflow: hidden;
        color: var(--color-text-muted);
        font-size: 0.68rem;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .people-list__meta {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 0.1rem;
        max-width: 8.5rem;
      }

      .people-list__item > app-icon {
        color: var(--color-text-muted);
      }

      .team-progress {
        display: flex;
        flex-direction: column;
      }

      .team-progress__row {
        display: grid;
        grid-template-columns: minmax(11rem, 1.2fr) minmax(8rem, 1fr) auto auto;
        align-items: center;
        gap: 0.9rem;
        padding: 0.7rem 0;
        border-bottom: 1px solid #edf1f6;
      }

      .team-progress__row:last-child {
        border-bottom: 0;
      }

      .team-progress__person {
        display: flex;
        align-items: center;
        gap: 0.55rem;
        min-width: 0;
        color: var(--color-text);
      }

      .team-progress__person:hover {
        text-decoration: none;
      }

      .team-progress__person > span {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 0.2rem;
        min-width: 0;
      }

      .team-progress__person strong {
        overflow: hidden;
        max-width: 100%;
        font-size: 0.78rem;
        font-weight: 640;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .team-progress__stats {
        display: flex;
        align-items: center;
        gap: 0.55rem;
        font-size: 0.72rem;
        font-variant-numeric: tabular-nums;
      }

      .team-progress__stats span {
        display: inline-flex;
        align-items: center;
        gap: 0.2rem;
        font-weight: 650;
      }

      .task-feed__item {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        padding: 0.7rem 1rem;
        border-bottom: 1px solid #edf1f6;
      }

      .task-feed__item:last-child {
        border-bottom: 0;
      }

      .task-feed__icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 2rem;
        height: 2rem;
        flex: 0 0 auto;
        border-radius: 0.55rem;
        color: var(--color-primary);
        background: var(--color-primary-soft);
      }

      .task-feed__icon--danger {
        color: var(--color-danger);
        background: var(--color-danger-soft);
      }

      .task-feed__body {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-width: 0;
        line-height: 1.35;
      }

      .task-feed__title {
        overflow: hidden;
        color: var(--color-text);
        font-size: 0.78rem;
        font-weight: 630;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .task-feed__meta {
        color: var(--color-text-muted);
        font-size: 0.68rem;
      }

      .simple-list li {
        display: flex;
        align-items: center;
        gap: 0.55rem;
        padding: 0.55rem 0;
        border-bottom: 1px solid #edf1f6;
      }

      .simple-list li:last-child {
        border-bottom: 0;
      }

      .simple-list__icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 1.7rem;
        height: 1.7rem;
        flex: 0 0 auto;
        border-radius: 0.45rem;
      }

      .simple-list__icon--success {
        color: var(--color-success);
        background: var(--color-success-soft);
      }

      .simple-list__text {
        flex: 1;
        overflow: hidden;
        font-size: 0.76rem;
        font-weight: 580;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .onboarding-card__body {
        display: flex;
        flex-direction: column;