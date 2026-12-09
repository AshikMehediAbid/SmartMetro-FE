import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { JourneyItem, PagedResponse } from '../../models/journey';
import { JourneyService } from './journey-service';

const LIST_URL = `${environment.API_BASE_URL}journeys`;

const journey: JourneyItem = {
  id: 7,
  ticketType: 'SingleJourney',
  rapidPassId: null,
  ticketId: '3f2504e0-4f89-11d3-9a0c-0305e82c3301',
  fromStationName: 'Uttara North',
  toStationName: 'Motijheel',
  fare: 100,
  startAt: '2026-12-01T03:00:00Z',
  endAt: '2026-12-01T03:40:00Z',
  status: 'Complete',
};

describe('JourneyService', () => {
  let service: JourneyService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(JourneyService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('requests the first page of 20 by default, with no filters', () => {
    service.getJourneys().subscribe();

    const request = http.expectOne((req) => req.url === LIST_URL);
    expect(request.request.method).toBe('GET');
    expect(request.request.urlWithParams).toBe(`${LIST_URL}?page=1&pageSize=20`);
    request.flush({ data: { items: [], totalCount: 0, page: 1, pageSize: 20 }, message: null });
  });

  it('sends page, pageSize, ticketType and the exact from/to instants', () => {
    service
      .getJourneys({
        page: 3,
        pageSize: 50,
        ticketType: 'RapidPass',
        from: '2026-11-30T18:00:00.000Z',
        to: '2026-12-05T18:00:00.000Z',
      })
      .subscribe();

    const request = http.expectOne((req) => req.url === LIST_URL);
    const params = request.request.params;
    expect(params.get('page')).toBe('3');
    expect(params.get('pageSize')).toBe('50');
    expect(params.get('ticketType')).toBe('RapidPass');
    expect(params.get('from')).toBe('2026-11-30T18:00:00.000Z');
    expect(params.get('to')).toBe('2026-12-05T18:00:00.000Z');
    // ':' is valid in a query string, and a 'Z' instant has no '+' that could be read as a space.
    expect(request.request.urlWithParams).toBe(
      `${LIST_URL}?page=3&pageSize=50&ticketType=RapidPass` +
        '&from=2026-11-30T18:00:00.000Z&to=2026-12-05T18:00:00.000Z',
    );
    request.flush({ data: { items: [], totalCount: 0, page: 3, pageSize: 50 }, message: null });
  });

  it('never sends a user id or e-mail', () => {
    service.getJourneys({ ticketType: 'SingleJourney' }).subscribe();

    const request = http.expectOne((req) => req.url === LIST_URL);
    expect(request.request.params.keys().sort()).toEqual(['page', 'pageSize', 'ticketType']);
    request.flush({ data: { items: [], totalCount: 0, page: 1, pageSize: 20 }, message: null });
  });

  it('unwraps the paged data from the response envelope', () => {
    let result: PagedResponse<JourneyItem> | undefined;
    service.getJourneys().subscribe((page) => (result = page));

    const page: PagedResponse<JourneyItem> = { items: [journey], totalCount: 42, page: 1, pageSize: 20 };
    http.expectOne((req) => req.url === LIST_URL).flush({ data: page, message: null });

    expect(result).toEqual(page);
  });

  it('requests one journey by its integer id and unwraps it', () => {
    let result: JourneyItem | null | undefined;
    service.getJourney(7).subscribe((item) => (result = item));

    const request = http.expectOne(`${LIST_URL}/7`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys()).toEqual([]);
    request.flush({ data: journey, message: null });

    expect(result).toEqual(journey);
  });

  it('passes a 404 through as an HTTP error with its status', () => {
    let status: number | undefined;
    service.getJourney(999).subscribe({ error: (error) => (status = error.status) });

    http
      .expectOne(`${LIST_URL}/999`)
      .flush({ data: null, message: 'Journey not found.' }, { status: 404, statusText: 'Not Found' });

    expect(status).toBe(404);
  });
});
