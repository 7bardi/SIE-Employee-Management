import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { environment } from '../../../environments/environment';

let handlingUnauthorized = false;

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const token = auth.getToken();
  const isApiRequest = request.url.startsWith(environment.apiBaseUrl);

  const authorizedRequest =
    token && isApiRequest && !request.url.endsWith('/auth/login')
      ? request.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`
          }
        })
      : request;

  return next(authorizedRequest).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        isApiRequest &&
        !request.url.endsWith('/auth/login') &&
        !handlingUnauthorized
      ) {
        handlingUnauthorized = true;
        auth.logout({ expired: true });
        setTimeout(() => {
          handlingUnauthorized = false;
        }, 1000);
      }

      return throwError(() => error);
    })
  );
};