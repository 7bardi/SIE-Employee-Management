import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResult, TeamMember, TeamQuery, UserDetails, UserOption } from '../models';
import { toHttpParams } from '../utils/http.util';

@Injectable({ providedIn: 'root' })
export class TeamApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/team`;

  getTeam(query: TeamQuery): Observable<PagedResult<TeamMember>> {
    return this.http.get<PagedResult<TeamMember>>(this.baseUrl, {
      params: toHttpParams({ ...query })
    });
  }

  getOptions(): Observable<UserOption[]> {
    return this.http.get<UserOption[]>(`${this.baseUrl}/options`);
  }

  getMember(id: number): Observable<UserDetails> {
    return this.http.get<UserDetails>(`${this.baseUrl}/${id}`);
  }
}