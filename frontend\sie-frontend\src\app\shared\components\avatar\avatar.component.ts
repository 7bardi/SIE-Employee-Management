import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-avatar',
  standalone: true,
  template: `
    <span
      class="avatar"
      [style.width.px]="size"
      [style.height.px]="size"
      [style.font-size.px]="size * 0.36"
      [style.--avatar-color]="color"
    >
      {{ initials }}
    </span>
  `,
  styles: [
    `
      .avatar {
        display: inline-flex;
        flex: 0 0 auto;
        align-items: center;
        justify-content: center;
        border-radius: 34%;
        color: var(--avatar-color);
        background: color-mix(in srgb, var(--avatar-color) 12%, white);
        border: 1px solid color-mix(in srgb, var(--avatar-color) 18%, white);
        font-weight: 700;
        letter-spacing: 0.02em;
        line-height: 1;
        user-select: none;
      }
    `
  ]
})
export class AvatarComponent {
  @Input({ required: true }) name = '';
  @Input() size = 40;

  get initials(): string {
    const parts = this.name
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (parts.length === 0) {
      return '?';
    }

    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }

    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }

  get color(): string {
    const palette = ['#2563eb', '#0f8a88', '#7c3aed', '#b45309', '#0e7490', '#be123c', '#4d7c0f'];
    let hash = 0;
    for (let index = 0; index < this.name.length; index++) {
      hash = (hash * 31 + this.name.charCodeAt(index)) >>> 0;
    }

    return palette[hash % palette.length];
  }
}