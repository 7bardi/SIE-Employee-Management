import { Component, EventEmitter, Input, Output } from '@angular/core';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { IconComponent } from '../icon/icon.component';

type PageItem = number | 'ellipsis-start' | 'ellipsis-end';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [TranslatePipe, IconComponent],
  template: `
    @if (totalPages > 1) {
      <nav class="pagination" [attr.aria-label]="'common.page' | translate">
        <span class="pagination__summary">
          {{ (page - 1) * pageSize + 1 }}–{{ lastItem }} {{ 'common.of' | translate }} {{ totalCount }}
          {{ 'common.results' | translate }}
        </span>
        <div class="pagination__controls">
          <button
            type="button"
            class="pagination__button"
            [disabled]="page <= 1"
            (click)="goTo(page - 1)"
            [attr.aria-label]="'common.previous' | translate"
          >
            <app-icon name="chevron-left" [size]="16" />
          </button>

          @for (item of pages; track item) {
            @if (item === 'ellipsis-start' || item === 'ellipsis-end') {
              <span class="pagination__ellipsis">…</span>
            } @else {
              <button
                type="button"
                class="pagination__button"
                [class.pagination__button--active]="item === page"
                [attr.aria-current]="item === page ? 'page' : null"
                (click)="goTo(item)"
              >
                {{ item }}
              </button>
            }
          }

          <button
            type="button"
            class="pagination__button"
            [disabled]="page >= totalPages"
            (click)="goTo(page + 1)"
            [attr.aria-label]="'common.next' | translate"
          >
            <app-icon name="chevron-right" [size]="16" />
          </button>
        </div>
      </nav>
    }
  `,
  styles: [
    `
      .pagination {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.9rem 1rem;
        border-top: 1px solid var(--color-border);
        flex-wrap: wrap;
      }

      .pagination__summary {
        color: var(--color-text-muted);
        font-size: 0.77rem;
      }

      .pagination__controls {
        display: flex;
        align-items: center;
        gap: 0.25rem;
      }

      .pagination__button {
        min-width: 2rem;
        height: 2rem;
        padding: 0 0.45rem;
        border: 1px solid transparent;
        border-radius: 0.55rem;
        color: var(--color-text-soft);
        background: transparent;
        font-size: 0.78rem;
        font-weight: 600;
        transition:
          background 0.15s ease,
          color 0.15s ease,
          border-color 0.15s ease;
      }

      .pagination__button:hover:not(:disabled) {
        color: var(--color-text);
        background: var(--color-surface-alt);
      }

      .pagination__button--active {
        color: var(--color-primary);
        background: var(--color-primary-soft);
        border-color: color-mix(in srgb, var(--color-primary) 14%, transparent);
      }

      .pagination__button:disabled {
        opacity: 0.35;
        cursor: not-allowed;
      }

      .pagination__ellipsis {
        padding: 0 0.2rem;
        color: var(--color-text-muted);
      }
    `
  ]
})
export class PaginationComponent {
  @Input() page = 1;
  @Input() pageSize = 10;
  @Input() totalCount = 0;
  @Input() totalPages = 0;
  @Output() pageChange = new EventEmitter<number>();

  get lastItem(): number {
    return Math.min(this.page * this.pageSize, this.totalCount);
  }

  get pages(): PageItem[] {
    const total = this.totalPages;
    const current = this.page;
    if (total <= 7) {
      return Array.from({ length: total }, (_, index) => index + 1);
    }

    const items: PageItem[] = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);

    if (start > 2) {
      items.push('ellipsis-start');
    }

    for (let page = start; page <= end; page++) {
      items.push(page);
    }

    if (end < total - 1) {
      items.push('ellipsis-end');
    }

    items.push(total);
    return items;
  }

  goTo(page: number): void {
    if (page < 1 || page > this.totalPages || page === this.page) {
      return;
    }

    this.pageChange.emit(page);
  }
}