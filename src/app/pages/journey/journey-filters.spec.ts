import { convertToParamMap } from '@angular/router';
import {
  isLocalDateRangeValid,
  localDateRangeToUtc,
  parseJourneyListQuery,
  parseLocalDate,
  toJourneyListRequest,
  toJourneyQueryParams,
} from './journey-filters';

const runsInDhaka = new Date(2026, 11, 1).getTimezoneOffset() === -360;

describe('localDateRangeToUtc', () => {
  it('starts at local midnight of the first day and ends at local midnight of the day after the last', () => {
    const range = localDateRangeToUtc('2026-12-01', '2026-12-05');

    expect(range.from).toBe(new Date(2026, 11, 1).toISOString());
    // `to` is exclusive on the server, so 5 December must be sent as the start of 6 December.
    expect(range.to).toBe(new Date(2026, 11, 6).toISOString());
  });

  it('always sends a UTC instant ending in Z', () => {
    const range = localDateRangeToUtc('2026-12-01', '2026-12-05');

    expect(range.from).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(range.to).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });

  // The example from the API notes. It needs the test machine to run in Bangladesh time.
  it.runIf(runsInDhaka)('turns 1–5 December in Dhaka into the expected UTC instants', () => {
    expect(localDateRangeToUtc('2026-12-01', '2026-12-05')).toEqual({
      from: '2026-11-30T18:00:00.000Z',
      to: '2026-12-05T18:00:00.000Z',
    });
  });

  it('covers a whole single day when both dates are the same', () => {
    const range = localDateRangeToUtc('2026-12-09', '2026-12-09');

    expect(range.from).toBe(new Date(2026, 11, 9).toISOString());
    expect(range.to).toBe(new Date(2026, 11, 10).toISOString());
  });

  it('rolls the exclusive end over a month and a year boundary', () => {
    expect(localDateRangeToUtc(null, '2026-11-30').to).toBe(new Date(2026, 11, 1).toISOString());
    expect(localDateRangeToUtc(null, '2026-12-31').to).toBe(new Date(2027, 0, 1).toISOString());
  });

  it('leaves out a side that is not set or not a real date', () => {
    expect(localDateRangeToUtc(null, null)).toEqual({});
    expect(localDateRangeToUtc('2026-12-01', null)).toEqual({ from: new Date(2026, 11, 1).toISOString() });
    expect(localDateRangeToUtc('2026-02-31', 'notadate')).toEqual({});
  });
});

describe('parseLocalDate', () => {
  it('accepts a real yyyy-MM-dd day', () => {
    expect(parseLocalDate('2028-02-29')?.getDate()).toBe(29);
  });

  it('rejects other formats and impossible days', () => {
    expect(parseLocalDate('2026-02-30')).toBeNull();
    expect(parseLocalDate('2026-13-01')).toBeNull();
    expect(parseLocalDate('01/12/2026')).toBeNull();
    expect(parseLocalDate('2026-12-01T00:00:00Z')).toBeNull();
    expect(parseLocalDate('')).toBeNull();
  });
});

describe('isLocalDateRangeValid', () => {
  it('allows an open range, a single day and a forward range', () => {
    expect(isLocalDateRangeValid(null, null)).toBe(true);
    expect(isLocalDateRangeValid('2026-12-05', null)).toBe(true);
    expect(isLocalDateRangeValid('2026-12-05', '2026-12-05')).toBe(true);
    expect(isLocalDateRangeValid('2026-12-01', '2026-12-05')).toBe(true);
  });

  it('rejects a start day after the end day', () => {
    expect(isLocalDateRangeValid('2026-12-06', '2026-12-05')).toBe(false);
  });
});

describe('parseJourneyListQuery', () => {
  it('reads every filter from the URL', () => {
    const query = parseJourneyListQuery(
      convertToParamMap({ page: '3', ticketType: 'SingleJourney', from: '2026-12-01', to: '2026-12-05' }),
    );

    expect(query).toEqual({ page: 3, ticketType: 'SingleJourney', fromDate: '2026-12-01', toDate: '2026-12-05' });
  });

  it('falls back to defaults for values the API would reject', () => {
    expect(
      parseJourneyListQuery(convertToParamMap({ page: '0', ticketType: 'Foo', from: 'notadate' })),
    ).toEqual({ page: 1, ticketType: null, fromDate: null, toDate: null });
    expect(parseJourneyListQuery(convertToParamMap({ page: 'abc' })).page).toBe(1);
    expect(parseJourneyListQuery(convertToParamMap({ page: '-2' })).page).toBe(1);
  });

  it('drops a reversed date range instead of sending it', () => {
    const query = parseJourneyListQuery(convertToParamMap({ from: '2026-12-06', to: '2026-12-05' }));

    expect(query.fromDate).toBeNull();
    expect(query.toDate).toBeNull();
  });
});

describe('toJourneyListRequest', () => {
  it('builds the API request with UTC instants and the page size', () => {
    const request = toJourneyListRequest(
      { page: 2, ticketType: 'RapidPass', fromDate: '2026-12-01', toDate: '2026-12-05' },
      20,
    );

    expect(request).toEqual({
      page: 2,
      pageSize: 20,
      ticketType: 'RapidPass',
      from: new Date(2026, 11, 1).toISOString(),
      to: new Date(2026, 11, 6).toISOString(),
    });
  });

  it('leaves out filters that are not set', () => {
    expect(toJourneyListRequest({ page: 1, ticketType: null, fromDate: null, toDate: null }, 20)).toEqual({
      page: 1,
      pageSize: 20,
    });
  });
});

describe('toJourneyQueryParams', () => {
  it('keeps local days in the URL and removes defaults', () => {
    expect(
      toJourneyQueryParams({ page: 1, ticketType: null, fromDate: '2026-12-01', toDate: null }),
    ).toEqual({ page: null, ticketType: null, from: '2026-12-01', to: null });
    expect(
      toJourneyQueryParams({ page: 4, ticketType: 'RapidPass', fromDate: null, toDate: null })['page'],
    ).toBe(4);
  });
});
