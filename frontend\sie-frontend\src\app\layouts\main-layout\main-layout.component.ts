import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, ActivatedRoute, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { Language } from '../../core/i18n/translations';
import { UserRole } from '../../core/models';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { IconComponent, IconName } from '../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

interface NavItem {
  labelKey: string;
  route: string;
  icon: IconName;
}

interface NavSection {
  labelKey: string;
  items: NavItem[];
}

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent, AvatarComponent, TranslatePipe],
  template: `
    <div class="shell">
      <button
        type="button"
        class="sidebar-backdrop"
        [class.sidebar-backdrop--visible]="mobileMenuOpen()"
        (click)="closeMenus()"
        [attr.aria-label]="'nav.closeMenu' | translate"
        tabindex="-1"
      ></button>

      <aside class="sidebar" [class.sidebar--open]="mobileMenuOpen()">
        <div class="sidebar__brand">
          <a class="brand" routerLink="/app/dashboard" (click)="closeMenus()">
            <span class="brand__mark" aria-hidden="true">
              <svg viewBox="0 0 32 32" role="img">
                <path d="M7 9.5 16 4l9 5.5v7L16 22l-9-5.5Z" fill="none" stroke="currentColor" stroke-width="2" />
                <path d="M10.5 13.2 16 16.5l5.5-3.3M16 16.5V25" fill="none" stroke="currentColor" stroke-width="2" />
              </svg>
            </span>
            <span class="brand__text">
              <strong class="brand__name">SIE</strong>
              <span class="brand__org">SITEX</span>
            </span>
          </a>
          <button
            type="button"
            class="icon-button sidebar__close"
            (click)="closeMenus()"
            [attr.aria-label]="'nav.closeMenu' | translate"
          >
            <app-icon name="close" [size]="19" />
          </button>
        </div>

        <nav class="sidebar__nav" [attr.aria-label]="'a11y.mainNavigation' | translate">
          @for (section of sections(); track section.labelKey) {
            @if (section.items.length) {
              <div class="nav-section">
                <p class="nav-section__label">{{ section.labelKey | translate }}</p>
                @for (item of section.items; track item.route) {
                  <a
                    class="nav-link"
                    [routerLink]="item.route"
                    routerLinkActive="nav-link--active"
                    [routerLinkActiveOptions]="{ exact: item.route === '/app/dashboard' }"
                    (click)="closeMenus()"
                  >
                    <span class="nav-link__icon"><app-icon [name]="item.icon" [size]="19" /></span>
                    <span class="nav-link__label">{{ item.labelKey | translate }}</span>
                    <span class="nav-link__arrow"><app-icon name="chevron-right" [size]="15" /></span>
                  </a>
                }
              </div>
            }
          }
        </nav>

        <div class="sidebar__footer">
          <div class="sidebar-card">
            <span class="sidebar-card__icon"><app-icon name="shield" [size]="18" /></span>
            <div class="sidebar-card__text">
              <strong>{{ user()?.fullName }}</strong>
              <span>{{ roleKey() | translate }}</span>
            </div>
          </div>
        </div>
      </aside>

      <div class="workspace">
        <header class="topbar">
          <div class="topbar__start">
            <button
              type="button"
              class="icon-button topbar__menu"
              (click)="toggleMobileMenu($event)"
              [attr.aria-label]="'nav.openMenu' | translate"
              [attr.aria-expanded]="mobileMenuOpen()"
            >
              <app-icon name="menu" [size]="21" />
            </button>

            <div class="topbar__context">
              <span class="topbar__eyebrow">{{ 'nav.workspace' | translate }}</span>
              <strong class="topbar__title">{{ pageTitleKey() | translate }}</strong>
            </div>
          </div>

          <div class="topbar__actions">
            <div class="topbar__date" aria-hidden="true">
              <app-icon name="calendar" [size]="16" />
              <span>{{ i18n.formatDate(today, 'long') }}</span>
            </div>

            <div class="menu-anchor" (click)="$event.stopPropagation()">
              <button
                type="button"
                class="topbar-button"
                (click)="toggleLanguageMenu($event)"
                [attr.aria-label]="'common.language' | translate"
                [attr.aria-expanded]="languageMenuOpen()"
              >
                <app-icon name="globe" [size]="18" />
                <span>{{ i18n.currentLanguage().shortLabel }}</span>
                <app-icon name="chevron-down" [size]="14" />
              </button>

              @if (languageMenuOpen()) {
                <div class="dropdown dropdown--language" role="menu">
                  @for (language of i18n.languages; track language.code) {
                    <button
                      type="button"
                      class="dropdown__item"
                      [class.dropdown__item--active]="language.code === i18n.language()"
                      (click)="setLanguage(language.code)"
                      role="menuitem"
                    >
                      <span class="dropdown__flag" aria-hidden="true">{{ language.shortLabel }}</span>
                      <span>{{ language.label }}</span>
                      @if (language.code === i18n.language()) {
                        <app-icon name="check" [size]="15" />
                      }
                    </button>
                  }
                </div>
              }
            </div>

            <span class="topbar__divider" aria-hidden="true"></span>

            <div class="menu-anchor" (click)="$event.stopPropagation()">
              <button
                type="button"
                class="user-button"
                (click)="toggleUserMenu($event)"
                [attr.aria-label]="'a11y.userMenu' | translate"
                [attr.aria-expanded]="userMenuOpen()"
              >
                <app-avatar [name]="user()?.fullName || ''" [size]="34" />
                <span class="user-button__text">
                  <strong>{{ user()?.fullName }}</strong>
                  <span>{{ roleKey() | translate }}</span>
                </span>
                <app-icon name="chevron-down" [size]="14" />
              </button>

              @if (userMenuOpen()) {
                <div class="dropdown dropdown--user" role="menu">
                  <div class="dropdown__header">
                    <app-avatar [name]="user()?.fullName || ''" [size]="38" />
                    <div>
                      <strong>{{ user()?.fullName }}</strong>
                      <span>{{ user()?.email }}</span>
                    </div>
                  </div>
                  <a class="dropdown__item" routerLink="/app/profile" (click)="closeMenus()" role="menuitem">
                    <app-icon name="user" [size]="17" />
                    <span>{{ 'nav.myAccount' | translate }}</span>
                  </a>
                  <button type="button" class="dropdown__item dropdown__item--danger" (click)="logout()" role="menuitem">
                    <app-icon name="logout" [size]="17" />
                    <span>{{ 'nav.logout' | translate }}</span>
                  </button>
                </div>
              }
            </div>
          </div>
        </header>

        <main class="content" id="main-content" tabindex="-1">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styleUrl: './main-layout.component.scss'
})
export class MainLayoutComponent {
  readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  readonly today = new Date();
  readonly user = this.auth.user;
  readonly mobileMenuOpen = signal(false);
  readonly userMenuOpen = signal(false);
  readonly languageMenuOpen = signal(false);
  readonly pageTitleKey = signal('nav.dashboard');

  readonly roleKey = computed(() => {
    switch (this.auth.role()) {
      case 'Admin':
        return 'layout.roleAdmin';
      case 'Manager':
        return 'layout.roleManager';
      default:
        return 'layout.roleEmployee';
    }
  });

  readonly sections = computed<NavSection[]>(() => {
    const role = this.auth.role() as UserRole | null;
    const workspace: NavItem[] = [{ labelKey: 'nav.dashboard', route: '/app/dashboard', icon: 'dashboard' }];

    const administration: NavItem[] = [];
    const onboarding: NavItem[] = [];

    if (role === 'Admin') {
      administration.push(
        { labelKey: 'nav.employees', route: '/app/employees', icon: 'users' },
        { labelKey: 'nav.departments', route: '/app/departments', icon: 'building' },
        { labelKey: 'nav.tasks', route: '/app/tasks', icon: 'tasks' },
        { labelKey: 'nav.onboarding', route: '/app/onboarding', icon: 'onboarding' }
      );
    }

    if (role === 'Manager') {
      administration.push(
        { labelKey: 'nav.team', route: '/app/team', icon: 'team' },
        { labelKey: 'nav.tasks', route: '/app/tasks', icon: 'tasks' },
        { labelKey: 'nav.onboarding', route: '/app/onboarding', icon: 'onboarding' }
      );
    }

    if (role === 'Employee') {
      workspace.push(
        { labelKey: 'nav.myTasks', route: '/app/my-tasks', icon: 'clipboard' },
        { labelKey: 'nav.myOnboarding', route: '/app/my-onboarding', icon: 'onboarding' }
      );
    }

    return [
      { labelKey: 'nav.workspace', items: workspace },
      { labelKey: 'nav.administration', items: administration },
      {
        labelKey: 'nav.myAccount',
        items: [{ labelKey: 'nav.profile', route: '/app/profile', icon: 'user' }]
      },
      { labelKey: '', items: onboarding }
    ];
  });

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(() => {
        this.updatePageTitle();
        this.closeMenus();
      });

    this.updatePageTitle();
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.userMenuOpen.set(false);
    this.languageMenuOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeMenus();
  }

  toggleMobileMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.mobileMenuOpen.update((value) => !value);
    this.userMenuOpen.set(false);
    this.languageMenuOpen.set(false);
  }

  toggleUserMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.userMenuOpen.update((value) => !value);
    this.languageMenuOpen.set(false);
  }

  toggleLanguageMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.languageMenuOpen.update((value) => !value);
    this.userMenuOpen.set(false);
  }

  setLanguage(language: Language): void {
    this.i18n.setLanguage(language);
    this.languageMenuOpen.set(false);
  }

  closeMenus(): void {
    this.mobileMenuOpen.set(false);
    this.userMenuOpen.set(false);
    this.languageMenuOpen.set(false);
  }

  logout(): void {
    this.closeMenus();
    this.auth.logout();
  }

  private updatePageTitle(): void {
    let route: ActivatedRoute | null = this.router.routerState?.root ?? null;
    let title: string | null = null;

    while (route) {
      const routeTitle = route.snapshot?.routeConfig?.title;
      if (typeof routeTitle === 'string') {
        title = routeTitle;
      }
      route = route.firstChild ?? null;
    }

    this.pageTitleKey.set(title ?? 'nav.dashboard');
  }
}