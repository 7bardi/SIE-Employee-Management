import { Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent, IconName } from '../icon/icon.component';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [IconComponent, TranslatePipe],
  template: `
    <div class="toast-stack" aria-live="polite" aria-atomic="false">
      @for (toast of toasts.toasts(); track toast.id) {
        <article class="toast" [class]="'toast--' + toast.type" role="status">
          <span class="toast__icon">
            <app-icon [name]="iconFor(toast.type)" [size]="18" />
          </span>
          <p class="toast__message">{{ toast.message }}</p>
          <button
            type="button"
            class="toast__close"
            (click)="toasts.dismiss(toast.id)"
            [attr.aria-label]="'common.dismiss' | translate"
          >
            <app-icon name="close" [size]="15" />
          </button>
        </article>
      }
    </div>
  `,
  styles: [
    `
      .toast-stack {
        position: fixed;
        inset-block-start: 1rem;
        inset-inline-end: 1rem;
        z-index: 120;
        display: flex;
        flex-direction: column;
        gap: 0.6rem;
        width: min(24rem, calc(100vw - 2rem));
        pointer-events: none;
      }

      .toast {
        display: flex;
        align-items: flex-start;
        gap: 0.65rem;
        padding: 0.8rem 0.85rem;
        border: 1px solid var(--color-border);
        border-radius: var(--radius-md);
        background: var(--color-surface);
        box-shadow: var(--shadow-lg);
        pointer-events: auto;
        animation: toast-in 0.22s ease-out;
      }

      .toast__icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 1.8rem;
        height: 1.8rem;
        flex: 0 0 auto;
        border-radius: 0.55rem;
      }

      .toast__message {
        flex: 1;
        margin: 0.2rem 0 0;
        color: var(--color-text);
        font-size: 0.82rem;
        line-height: 1.45;
      }

      .toast__close {
        width: 1.6rem;
        height: 1.6rem;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 0;
        border-radius: 0.45rem;
        color: var(--color-text-muted);
        background: transparent;
      }

      .toast__close:hover {
        background: var(--color-surface-alt);
        color: var(--color-text);
      }

      .toast--success .toast__icon {
        color: var(--color-success);
        background: var(--color-success-soft);
      }

      .toast--error .toast__icon {
        color: var(--color-danger);
        background: var(--color-danger-soft);
      }

      .toast--info .toast__icon {
        color: var(--color-primary);
        background: var(--color-primary-soft);
      }

      @keyframes toast-in {
        from {
          opacity: 0;
          transform: translateY(-6px);
        }
      }

      @media (max-width: 640px) {
        .toast-stack {
          inset-inline: 1rem;
          width: auto;
        }
      }
    `
  ]
})
export class ToastContainerComponent {
  readonly toasts = inject(ToastService);

  iconFor(type: string): IconName {
    return type === 'success' ? 'check-circle' : type === 'error' ? 'x-circle' : 'info';
  }
}