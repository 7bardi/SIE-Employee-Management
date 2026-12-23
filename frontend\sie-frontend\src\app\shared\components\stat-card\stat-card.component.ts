import { Component, Input } from '@angular/core';
import { IconComponent, IconName } from '../icon/icon.component';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [IconComponent],
  template: `
    <article class="stat-card" [class]="'stat-card--' + tone">
      <div class="stat-card__body">
        <span class="stat-card__label">{{ label }}</span>
        <strong class="stat-card__value">{{ value }}</strong>
        @if (hint) {
          <span class="stat-card__hint" [class.stat-card__hint--alert]="alert">{{ hint }}</span>
        }
      </div>
      <span class="stat-card__icon">
        <app-icon [name]="icon" [size]="21" />
      </span>
    </article>
  `,
  styles: [
    `
      .stat-card {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 1rem;
        min-height: 7.2rem;
        padding: 1.1rem 1.15rem;
        background: var(--color-surface);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-lg);
        box-shadow: var(--shadow-xs);
      }

      .stat-card__body {
        display: flex;
        flex-direction: column;
        gap: 0.2rem;
        min-width: 0;
      }

      .stat-card__label {
        color: var(--color-text-muted);
        font-size: 0.76rem;
        font-weight: 600;
        line-height: 1.35;
      }

      .stat-card__value {
        color: var(--color-text);
        font-size: 1.75rem;
        line-height: 1.1;
        font-weight: 720;
        font-variant-numeric: tabular-nums;
        letter-spacing: -0.035em;
      }

      .stat-card__hint {
        margin-top: 0.3rem;
        color: var(--color-text-muted);
        font-size: 0.71rem;
        line-height: 1.35;
      }

      .stat-card__hint--alert {
        color: var(--color-danger);
        font-weight: 600;
      }

      .stat-card__icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 2.55rem;
        height: 2.55rem;
        border-radius: 0.85rem;
        flex: 0 0 auto;
      }

      .stat-card--primary .stat-card__icon {
        color: var(--color-primary);
        background: var(--color-primary-soft);
      }

      .stat-card--teal .stat-card__icon {
        color: var(--color-teal);
        background: var(--color-teal-soft);
      }

      .stat-card--warning .stat-card__icon {
        color: var(--color-warning);
        background: var(--color-warning-soft);
      }

      .stat-card--danger .stat-card__icon {
        color: var(--color-danger);
        background: var(--color-danger-soft);
      }

      .stat-card--success .stat-card__icon {
        color: var(--color-success);
        background: var(--color-success-soft);
      }
    `
  ]
})
export class StatCardComponent {
  @Input({ required: true }) label = '';
  @Input({ required: true }) value: string | number = '';
  @Input() hint = '';
  @Input() icon: IconName = 'dashboard';
  @Input() tone: 'primary' | 'teal' | 'warning' | 'danger' | 'success' = 'primary';
  @Input() alert = false;
}

[executed on device: DESKTOP-TD8JMQT (865db633-f4e4-46e9-802f-9f8111e52dd4)]