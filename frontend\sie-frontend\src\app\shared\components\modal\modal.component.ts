import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [IconComponent, TranslatePipe],
  template: `
    @if (open) {
      <div class="modal-layer" (click)="onBackdrop($event)">
        <section
          class="modal"
          [class]="'modal--' + size"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="titleId"
          #dialog
          (click)="$event.stopPropagation()"
        >
          <header class="modal__header">
            <div class="modal__heading">
              <h2 class="modal__title" [id]="titleId">{{ title }}</h2>
              @if (subtitle) {
                <p class="modal__subtitle">{{ subtitle }}</p>
              }
            </div>
            <button
              type="button"
              class="modal__close"
              (click)="close()"
              [attr.aria-label]="'a11y.closeModal' | translate"
            >
              <app-icon name="close" [size]="19" />
            </button>
          </header>

          <div class="modal__body">
            <ng-content />
          </div>

          @if (hasFooter) {
            <footer class="modal__footer">
              <ng-content select="[modalFooter]" />
            </footer>
          }
        </section>
      </div>
    }
  `,
  styles: [
    `
      .modal-layer {
        position: fixed;
        inset: 0;
        z-index: 80;
        display: grid;
        place-items: center;
        padding: 1rem;
        background: rgba(7, 17, 34, 0.54);
        backdrop-filter: blur(3px);
        animation: fade-in 0.16s ease-out;
        overflow-y: auto;
      }

      .modal {
        width: min(100%, 32rem);
        max-height: min(88vh, 56rem);
        display: flex;
        flex-direction: column;
        background: var(--color-surface);
        border: 1px solid rgba(255, 255, 255, 0.5);
        border-radius: var(--radius-xl);
        box-shadow: 0 24px 80px rgba(5, 15, 35, 0.24);
        animation: modal-in 0.18s ease-out;
      }

      .modal--sm {
        width: min(100%, 24rem);
      }

      .modal--lg {
        width: min(100%, 46rem);
      }

      .modal--xl {
        width: min(100%, 60rem);
      }

      .modal__header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 1rem;
        padding: 1.25rem 1.35rem 1rem;
        border-bottom: 1px solid var(--color-border);
      }

      .modal__heading {
        min-width: 0;
      }

      .modal__title {
        margin: 0;
        color: var(--color-text);
        font-size: 1.08rem;
        font-weight: 700;
        letter-spacing: -0.01em;
      }

      .modal__subtitle {
        margin: 0.3rem 0 0;
        color: var(--color-text-muted);
        font-size: 0.82rem;
        line-height: 1.5;
      }

      .modal__close {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 2rem;
        height: 2rem;
        flex: 0 0 auto;
        border: 0;
        border-radius: 0.6rem;
        color: var(--color-text-muted);
        background: transparent;
      }

      .modal__close:hover {
        color: var(--color-text);
        background: var(--color-surface-alt);
      }

      .modal__body {
        padding: 1.25rem 1.35rem;
        overflow-y: auto;
      }

      .modal__footer {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 0.65rem;
        padding: 1rem 1.35rem;
        border-top: 1px solid var(--color-border);
        background: var(--color-surface-muted);
        border-radius: 0 0 var(--radius-xl) var(--radius-xl);
      }

      @keyframes fade-in {
        from {
          opacity: 0;
        }
      }

      @keyframes modal-in {
        from {
          opacity: 0;
          transform: translateY(8px) scale(0.985);
        }
      }

      @media (max-width: 540px) {
        .modal-layer {
          place-items: end center;
          padding: 0;
        }

        .modal,
        .modal--sm,
        .modal--lg,
        .modal--xl {
          width: 100%;
          max-height: 92vh;
          border-radius: var(--radius-xl) var(--radius-xl) 0 0;
        }

        .modal__footer {
          border-radius: 0;
        }
      }
    `
  ]
})
export class ModalComponent implements OnChanges, AfterViewInit, OnDestroy {
  @Input({ required: true }) open = false;
  @Input({ required: true }) title = '';
  @Input() subtitle = '';
  @Input() size: 'sm' | 'md' | 'lg' | 'xl' = 'md';
  @Input() closeOnEscape = true;
  @Input() hasFooter = false;
  @Output() closed = new EventEmitter<void>();

  @ViewChild('dialog') private dialog?: ElementRef<HTMLElement>;
  readonly titleId = `modal-title-${Math.random().toString(36).slice(2, 9)}`;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']) {
      document.body.classList.toggle('modal-open', this.open);
      if (this.open) {
        setTimeout(() => this.dialog?.nativeElement.focus());
      }
    }
  }

  ngAfterViewInit(): void {
    if (this.open) {
      setTimeout(() => this.dialog?.nativeElement.focus());
    }
  }

  ngOnDestroy(): void {
    document.body.classList.remove('modal-open');
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open && this.closeOnEscape) {
      this.close();
    }
  }

  close(): void {
    this.closed.emit();
  }

  onBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close();
    }
  }
}