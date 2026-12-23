import { HttpParams } from '@angular/common/http';

export function toHttpParams(values: Record<string, unknown>): HttpParams {
  let params = new HttpParams();

  Object.entries(values).forEach(([key, value]) => {
    if (value === null || value === undefined || value === '') {
      return;
    }

    params = params.set(key, String(value));
  });

  return params;
}