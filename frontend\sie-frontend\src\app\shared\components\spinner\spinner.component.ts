import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-spinner',
  standalone: true,
  template: `
    <span class="spinner" [style.width.px]="size" [style.height.px]="size" role="status">
      <span class="visually-hidden">Loading</span>
    </span>
  `,
  styles: [
    `
      .spinner {
        display: inline-block;
        flex: 0 0 auto;
        border: 2px solid color-mix(in srgb, currentColor 20%, transparent);
        border-top-color: currentColor;
        border-radius: 50%;
        animation: spin 0.7s linear infinite;
      }

      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }
    `
  ]
})
export class SpinnerComponent {
  @Input() size = 20;
}