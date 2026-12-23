import { Injectable, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { I18nService } from './i18n.service';

@Injectable({ providedIn: 'root' })
export class I18nTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly i18n = inject(I18nService);
  private currentKey: string | null = null;

  constructor() {
    super();
    effect(() => {
      this.i18n.language();
      this.applyTitle();
    });
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const key = this.buildTitle(snapshot);
    this.currentKey = key || null;
    this.applyTitle();
  }

  private applyTitle(): void {
    const translated = this.currentKey ? this.i18n.t(this.currentKey) : this.i18n.t('app.name');
    this.title.setTitle(`SIE — ${translated}`);
  }
}