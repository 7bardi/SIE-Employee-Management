import { Component, inject } from '@angular/core';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ModalComponent } from '../modal/modal.component';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [ModalComponent, TranslatePipe],
  template: `
    @if (confirm.state(); as state) {
      <app-modal
        [open]="true"
        [title]="state.title"
        [size]="'sm'"
        [hasFooter]="true"
        (closed)="confirm.resolve(false)"
      >
        <p class="confirm-message">{{ state.message }}</p>

        <div modalFooter>
          <button type="button" class="btn btn--secondary" (click)="confirm.resolve(false)">
            {{ state.cancelLabel || ('common.cancel' | translate) }}
          </button>
          <button
            type="button"
            class="btn"
            [class.btn--danger]="state.tone === 'danger'"
            [class.btn--primary]="state.tone !== 'danger'"
            (click)="confirm.resolve(true)"
          >
            {{ state.confirmLabel || ('common.confirm' | translate) }}
          </button>
        </div>
      </app-modal>
    }
  `,
  styles: [
    `
      .confirm-message {
        margin: 0;
        color: var(--color-text-soft);
        font-size: 0.88rem;
        line-height: 1.65;
        white-space: pre-line;
      }
    `
  ]
})
export class ConfirmDialogComponent {
  readonly confirm = inject(ConfirmService);
}