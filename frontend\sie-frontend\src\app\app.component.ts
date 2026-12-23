import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmDialogComponent } from './shared/components/confirm/confirm-dialog.component';
import { ToastContainerComponent } from './shared/components/toast/toast-container.component';
import { I18nService } from './core/i18n/i18n.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastContainerComponent, ConfirmDialogComponent],
  template: `
    <a class="skip-link" href="#main-content">{{ i18n.t('app.skipToContent') }}</a>
    <router-outlet />
    <app-toast-container />
    <app-confirm-dialog />
  `
})
export class AppComponent {
  readonly i18n = inject(I18nService);
}