import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink, IconComponent, TranslatePipe],
  template: `
    <main class="error-page">
      <section class="error-card">
        <span class="error-card__icon"><app-icon name="search" [size]="30" /></span>
        <p class="error-card__code">404</p>
        <h1>{{ 'errors.notFoundTitle' | translate }}</h1>
        <p>{{ 'errors.notFoundText' | translate }}</p>
        <div class="error-card__actions">
          <a class="btn btn--secondary" routerLink="/login">
            {{ 'auth.signIn' | translate }}
          </a>
          @if (auth.isAuthenticated()) {
            <a class="btn btn--primary" routerLink="/app/dashboard">
              <app-icon name="dashboard" [size]="16" />
              {{ 'errors.backToDashboard' | translate }}
            </a>
          }
        </div>
      </section>
    </main>
  `,
  styles: [
    `
      .error-page {
        display: grid;
        place-items: center;
        min-height: 100vh;
        padding: 1.5rem;
        background:
          radial-gradient(circle at 15% 10%, rgba(37, 99, 235, 0.12), transparent 40%),
          radial-gradient(circle at 100% 100%, rgba(13, 143, 140, 0.14), transparent 45%),
          var(--color-bg);
      }

      .error-card {
        width: min(100%, 30rem);
        padding: 2.2rem;
        text-align: center;
        background: var(--color-surface);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-xl);
        box-shadow: var(--shadow-lg);
      }

      .error-card__icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 4rem;
        height: 4rem;
        border-radius: 1.2rem;
        color: var(--color-primary);
        background: var(--color-primary-soft);
      }

      .error-card__code {
        margin: 0.9rem 0 0;
        color: var(--color-text-muted);
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.24em;
      }

      .error-card h1 {
        margin: 0.3rem 0 0;
        font-size: 1.5rem;
        letter-spacing: -0.03em;
      }

      .error-card p {
        margin: 0.6rem 0 0;
        color: var(--color-text-muted);
        font-size: 0.85rem;
        line-height: 1.6;
      }

      .error-card__actions {
        display: flex;
        justify-content: center;
        gap: 0.5rem;
        flex-wrap: wrap;
        margin-top: 1.4rem;
      }
    `
  ]
})
export class NotFoundComponent {
  readonly auth = inject(AuthService);
}