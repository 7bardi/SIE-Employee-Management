import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { I18nService } from '../i18n/i18n.service';
import { environment } from '../../../environments/environment';

export const languageInterceptor: HttpInterceptorFn = (request, next) => {
  const i18n = inject(I18nService);

  if (!request.url.startsWith(environment.apiBaseUrl)) {
    return next(request);
  }

  return next(
    request.clone({
      setHeaders: {
        'Accept-Language': i18n.language()
      }
    })
  );
};