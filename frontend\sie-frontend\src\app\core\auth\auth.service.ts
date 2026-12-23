import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { APP_STORAGE_KEYS } from '../utils/storage-keys';
import { LoginRequest, LoginResponse, Session, UserProfile } from '../models';
import { ToastService } from '../services/toast.service';
import { I18nService } from '../i18n/i18n.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);
  private readonly baseUrl = `${environment.apiBaseUrl}/auth`;

  private readonly _session = signal<Session | null>(this.readSession());

  readonly session = this._session.asReadonly();
  readonly user = computed<UserProfile | null>(() => this._session()?.user ?? null);
  readonly isAuthenticated = computed(() => {
    const session = this._session();
    return !!session && new Date(session.expiresAt).getTime() > Date.now();
  });
  readonly role = computed(() => this.user()?.role ?? null);
  readonly isAdmin = computed(() => this.role() === 'Admin');
  readonly isManager = computed(() => this.role() === 'Manager');
  readonly isEmployee = computed(() => this.role() === 'Employee');

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/login`, credentials).pipe(
      tap((response) => {
        const session: Session = {
          token: response.token,
          expiresAt: response.expiresAt,
          user: response.user
        };
        this.persistSession(session);
      })
    );
  }

  refreshProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.baseUrl}/me`).pipe(
      tap((user) => {
        const session = this._session();
        if (session) {
          this.persistSession({ ...session, user });
        }
      })
    );
  }

  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/change-password`, { currentPassword, newPassword });
  }

  getToken(): string | null {
    const session = this._session();
    if (!session || new Date(session.expiresAt).getTime() <= Date.now()) {
      return null;
    }

    return session.token;
  }

  hasRole(...roles: string[]): boolean {
    const role = this.role();
    return !!role && roles.includes(role);
  }

  homeUrl(): string {
    switch (this.role()) {
      case 'Admin':
      case 'Manager':
      case 'Employee':
        return '/app/dashboard';
      default:
        return '/login';
    }
  }

  logout(options: { expired?: boolean; notify?: boolean } = {}): void {
    const hadSession = !!this._session();
    this._session.set(null);
    try {
      localStorage.removeItem(APP_STORAGE_KEYS.session);
    } catch {
      // Ignore storage errors.
    }

    if (options.notify !== false && hadSession) {
      if (options.expired) {
        this.toast.error(this.i18n.t('auth.sessionExpired'), 6000);
      } else {
        this.toast.info(this.i18n.t('toast.logout'));
      }
    }

    const currentUrl = this.router.url;
    const returnUrl = currentUrl && !currentUrl.startsWith('/login') ? currentUrl : undefined;
    void this.router.navigate(['/login'], returnUrl ? { queryParams: { returnUrl } } : undefined);
  }

  private persistSession(session: Session): void {
    this._session.set(session);
    try {
      localStorage.setItem(APP_STORAGE_KEYS.session, JSON.stringify(session));
    } catch {
      // The in-memory session remains valid for the current tab.
    }
  }

  private readSession(): Session | null {
    try {
      const raw = localStorage.getItem(APP_STORAGE_KEYS.session);
      if (!raw) {
        return null;
      }

      const parsed = JSON.parse(raw) as Session;
      if (!parsed?.token || !parsed?.expiresAt || !parsed?.user) {
        localStorage.removeItem(APP_STORAGE_KEYS.session);
        return null;
      }

      if (new Date(parsed.expiresAt).getTime() <= Date.now()) {
        localStorage.removeItem(APP_STORAGE_KEYS.session);
        return null;
      }

      return parsed;
    } catch {
      return null;
    }
  }
}