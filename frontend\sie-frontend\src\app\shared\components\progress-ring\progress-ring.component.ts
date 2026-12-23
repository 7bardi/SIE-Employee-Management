import { Component, Input } from '@angular/core';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-progress-ring',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    <div
      class="progress-ring"
      [style.width.px]="size"
      [style.height.px]="size"
      role="img"
      [attr.aria-label]="'a11y.progress' | translate: { value: clampedValue }"
    >
      <svg [attr.viewBox]="'0 0 ' + size + ' ' + size">
        <circle
          class="progress-ring__track"
          [attr.cx]="size / 2"
          [attr.cy]="size / 2"
          [attr.r]="radius"
          [attr.stroke-width]="stroke"
        />
        <circle
          class="progress-ring__value"
          [class.progress-ring__value--complete]="clampedValue >= 100"
          [attr.cx]="size / 2"
          [attr.cy]="size / 2"
          [attr.r]="radius"
          [attr.stroke-width]="stroke"
          [attr.stroke-dasharray]="circumference"
          [attr.stroke-dashoffset]="dashOffset"
        />
      </svg>
      <span class="progress-ring__label" [style.font-size.px]="size * 0.21">{{ clampedValue }}%</span>
    </div>
  `,
  styles: [
    `
      .progress-ring {
        position: relative;
        display: inline-grid;
        place-items: center;
        flex: 0 0 auto;
      }

      svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        transform: rotate(-90deg);
      }

      circle {
        fill: none;
      }

      .progress-ring__track {
        stroke: #e8edf4;
      }

      .progress-ring__value {
        stroke: var(--color-primary);
        stroke-linecap: round;
        transition:
          stroke-dashoffset 0.5s ease,
          stroke 0.3s ease;
      }

      .progress-ring__value--complete {
        stroke: var(--color-success);
      }

      .progress-ring__label {
        color: var(--color-text);
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }
    `
  ]
})
export class ProgressRingComponent {
  @Input() value = 0;
  @Input() size = 92;
  @Input() stroke = 8;

  get clampedValue(): number {
    return Math.min(100, Math.max(0, Math.round(this.value)));
  }

  get radius(): number {
    return (this.size - this.stroke) / 2;
  }

  get circumference(): number {
    return 2 * Math.PI * this.radius;
  }

  get dashOffset(): number {
    return this.circumference * (1 - this.clampedValue / 100);
  }
}