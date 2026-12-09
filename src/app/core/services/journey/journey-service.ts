import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  JourneyApiResponse,
  JourneyItem,
  JourneyListRequest,
  PagedResponse,
} from '../../models/journey';

export const DEFAULT_JOURNEY_PAGE_SIZE = 20;
/** The server rejects a larger page size with 400; it does not clamp. */
export const MAX_JOURNEY_PAGE_SIZE = 100;

/**
 * Reads the signed-in passenger's journeys. The user comes from the access token, which
 * the token interceptor attaches, so no user id or e-mail is ever sent.
 */
@Service()
export class JourneyService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.API_BASE_URL}journeys`;

  getJourneys(request: JourneyListRequest = {}): Observable<PagedResponse<JourneyItem>> {
    let params = new HttpParams()
      .set('page', request.page ?? 1)
      .set('pageSize', request.pageSize ?? DEFAULT_JOURNEY_PAGE_SIZE);

    if (request.ticketType) {
      params = params.set('ticketType', request.ticketType);
    }
    if (request.from) {
      params = params.set('from', request.from);
    }
    if (request.to) {
      params = params.set('to', request.to);
    }

    return this.http
      .get<JourneyApiResponse<PagedResponse<JourneyItem>>>(this.baseUrl, { params })
      .pipe(
        map(
          (response) =>
            response.data ?? {
              items: [],
              totalCount: 0,
              page: request.page ?? 1,
              pageSize: request.pageSize ?? DEFAULT_JOURNEY_PAGE_SIZE,
            },
        ),
      );
  }

  /** Errors with 404 for an unknown id and for another passenger's journey. */
  getJourney(id: number): Observable<JourneyItem | null> {
    return this.http
      .get<JourneyApiResponse<JourneyItem>>(`${this.baseUrl}/${id}`)
      .pipe(map((response) => response.data));
  }
}
