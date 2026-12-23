import { Component, Input, inject } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';

export type BadgeType = 'status' | 'priority' | 'integration' | 'role' | 'custom';
export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'purple' | 'teal';

@Component({
  selector: 'app-badge',
  standalone: true,
  template: `
    <span class="badge" [class]="'badge--' + resolvedTone">
      @if (dot) {
        <span class="badge__dot" aria-hidden="true"></span>
      }
      {{ label || resolvedLabel }}
    </span>
  `,
  styles: [
    `
      .badge {
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        width: fit-content;
        padding: 0.28rem 0.62rem;
        border-radius: 999px;
        font-size: 0.73rem;
        font-weight: 650;
        line-height: 1.15;
        letter-spacing: 0.005em;
        white-space: nowrap;
      }

      .badge__dot {
        width: 0.42rem;
        height: 0.42rem;
        border-radius: 50%;
        background: currentColor;
      }

      .badge--success {
        color: #087443;
        background: #e7f8ef;
      }

      .badge--warning {
        color: #9a5b03;
        background: #fff5df;
      }

      .badge--danger {
        color: #b42323;
        background: #fdecec;
      }

      .badge--info {
        color: #095f9e;
        background: #e9f5ff;
      }

      .badge--neutral {
        color: #526176;
        background: #eef2f7;
      }

      .badge--purple {
        color: #6535b5;
        background: #f1ebff;
      }

      .badge--teal {
        color: #0b6b69;
        background: #e4f8f6;
      }
    `
  ]
})
export class BadgeComponent {
  @Input({ required: true }) type: BadgeType = 'custom';
  @Input({ required: true }) value = '';
  @Input() label = '';
  @Input() tone: BadgeTone | '' = '';
  @Input() dot = false;

  private readonly i18n = inject(I18nService);

  get resolvedLabel(): string {
    if (!this.value) {
      return '';
    }

    switch (this.type) {
      case 'status':
        return this.i18n.t(`status.${this.value}`);
      case 'priority':
        return this.i18n.t(`priority.${this.value}`);
      case 'integration':
        return this.i18n.t(`integration.${this.value}`);
      case 'role':
        return this.i18n.t(`roles.${this.value}`);
      default:
        return this.value;
    }
  }

  get resolvedTone(): BadgeTone {
    if (this.tone) {
      return this.tone;
    }

    switch (this.type) {
      case 'status':
        return this.value === 'Completed' ? 'success' : this.value === 'InProgress' ? 'info' : 'warning';
      case 'priority':
        return this.value === 'Urgent'
          ? 'danger'
          : this.value === 'High'
            ? 'warning'
            : this.value === 'Medium'
              ? 'info'
              : 'neutral';
      case 'integration':
        return this.value === 'Completed' ? 'success' : this.value === 'InProgress' ? 'info' : 'neutral';
      case 'role':
        return this.value === 'Admin' ? 'purple' : this.value === 'Manager' ? 'teal' : 'neutral';
      default:
        return 'neutral';
    }
  }
}

[executed on device: DESKTOP-TD8JMQT (865db633-f4e4-46e9-802f-9f8111e52dd4)]