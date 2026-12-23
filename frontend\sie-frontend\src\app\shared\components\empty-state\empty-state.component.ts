import { Component, Input } from '@angular/core';
import { IconComponent, IconName } from '../icon/icon.component';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="empty">
      <span class="empty__icon">
        <app-icon [name]="icon" [size]="24" />
      </span>
      <h3 class="empty__title">{{ title }}</h3>
      @if (message) {
        <p class="empty__message">{{ message }}</p>
      }
      <ng-content />
    </div>
  `,
  styles: [
    `
      .empty {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 0.55rem;
        padding: 3rem 1.5rem;
        text-align: center;
      }

      .empty__icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 3.25rem;
        height: 3.25rem;
        margin-bottom: 0.35rem;
        border-radius: 1rem;
        color: var(--color-primary);
        background: var(--color-primary-soft);
      }

      .empty__title {
        margin: 0;
        color: var(--color-text);
        font-size: 0.98rem;
        font-weight: 650;
      }

      .empty__message {
        max-width: 28rem;
        margin: 0;
        color: var(--color-text-muted);
        font-size: 0.86rem;
        line-height: 1.55;
      }
    `
  ]
})
export class EmptyStateComponent {
  @Input({ required: true }) title = '';
  @Input() message = '';
  @Input() icon: IconName = 'list';
}