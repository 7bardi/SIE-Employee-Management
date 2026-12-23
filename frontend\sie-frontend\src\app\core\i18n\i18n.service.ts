import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';
import { APP_STORAGE_KEYS } from '../utils/storage-keys';
import { DEFAULT_LANGUAGE, LANGUAGES, Language, LanguageOption, TRANSLATIONS } from './translations';

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly document = inject(DOCUMENT);
  private readonly availableCodes = new Set<Language>(LANGUAGES.map((language) => language.code));
  private readonly _language = signal<Language>(this.readInitialLanguage());

  readonly language = this._language.asReadonly();
  readonly languages = LANGUAGES;
  readonly currentLanguage = computed<LanguageOption>(
    () => LANGUAGES.find((language) => language.code === this._language()) ?? LANGUAGES[0]
  );
  readonly isRtl = computed(() => this.currentLanguage().dir === 'rtl');

  constructor() {
    this.applyDocumentLanguage(this._language());
  }

  setLanguage(language: Language): void {
    if (!this.availableCodes.has(language) || language === this._language()) {
      return;
    }

    this._language.set(language);
    this.applyDocumentLanguage(language);

    try {
      localStorage.setItem(APP_STORAGE_KEYS.language, language);
    } catch {
      // Storage can be unavailable in private browsing; the in-memory language still applies.
    }
  }

  t(key: string, params?: Record<string, string | number | boolean | null | undefined>): string {
    const language = this._language();
    const value = TRANSLATIONS[language][key] ?? TRANSLATIONS.en[key] ?? key;

    if (!params) {
      return value;
    }

    return value.replace(/\{(\w+)\}/g, (match, name: string) => {
      const replacement = params[name];
      return replacement === null || replacement === undefined ? match : String(replacement);
    });
  }

  translate(key: string, params?: Record<string, string | number | boolean | null | undefined>): string {
    return this.t(key, params);
  }

  formatDate(
    value: string | Date | null | undefined,
    style: 'short' | 'long' | 'datetime' | 'time' | 'monthYear' = 'short'
  ): string {
    if (!value) {
      return this.t('common.notProvided');
    }

    const date = this.parseDate(value);
    if (!date || Number.isNaN(date.getTime())) {
      return this.t('common.notProvided');
    }

    const locale = this.localeFor(this._language());
    const options: Intl.DateTimeFormatOptions =
      style === 'long'
        ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
        : style === 'datetime'
          ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
          : style === 'time'
            ? { hour: '2-digit', minute: '2-digit' }
            : style === 'monthYear'
              ? { month: 'long', year: 'numeric' }
              : { day: '2-digit', month: 'short', year: 'numeric' };

    return new Intl.DateTimeFormat(locale, options).format(date);
  }

  private parseDate(value: string | Date): Date {
    if (value instanceof Date) {
      return value;
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [year, month, day] = value.split('-').map(Number);
      return new Date(year, month - 1, day);
    }

    return new Date(value);
  }

  private localeFor(language: Language): string {
    return language === 'ar' ? 'ar-TN' : language === 'fr' ? 'fr-FR' : 'en-GB';
  }

  private applyDocumentLanguage(language: Language): void {
    const option = LANGUAGES.find((item) => item.code === language) ?? LANGUAGES[0];
    const root = this.document.documentElement;
    root.lang = option.code;
    root.dir = option.dir;
    root.dataset['lang'] = option.code;
  }

  private readInitialLanguage(): Language {
    try {
      const stored = localStorage.getItem(APP_STORAGE_KEYS.language);
      if (stored && this.availableCodes.has(stored as Language)) {
        return stored as Language;
      }
    } catch {
      // Ignore unavailable storage.
    }

    return DEFAULT_LANGUAGE;
  }
}

[executed on device: DESKTOP-TD8JMQT (865db633-f4e4-46e9-802f-9f8111e52dd4)]