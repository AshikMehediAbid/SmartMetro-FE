import { JOURNEY_TICKET_TYPES, JourneyListRequest, JourneyTicketType } from '../../core/models/journey';

/**
 * The journey list's state as kept in the URL query string, so that refresh and back
 * navigation keep it. Dates are the local calendar days the user picked (yyyy-MM-dd),
 * and toDate is the last day included.
 */
export interface JourneyListQuery {
  page: number;
  ticketType: JourneyTicketType | null;
  fromDate: string | null;
  toDate: string | null;
}

interface QueryParamReader {
  get(name: string): string | null;
}

const LOCAL_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parses a yyyy-MM-dd local date. Returns null for anything else, including 2026-02-31. */
export function parseLocalDate(value: string | null | undefined): Date | null {
  const match = value ? LOCAL_DATE_PATTERN.exec(value) : null;
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, monthIndex, day);
  const isRealDay =
    date.getFullYear() === year && date.getMonth() === monthIndex && date.getDate() === day;
  return isRealDay ? date : null;
}

/** Both days are inclusive, so the range is valid when the first day is not after the last. */
export function isLocalDateRangeValid(fromDate: string | null, toDate: string | null): boolean {
  const from = parseLocalDate(fromDate);
  const to = parseLocalDate(toDate);
  return !from || !to || from.getTime() <= to.getTime();
}

/**
 * Turns the local days the user picked into the exact UTC instants the API expects.
 * `from` is the start of the first day. `to` is exclusive on the server, so it is the
 * start of the day after the last picked day. In Dhaka (UTC+6), 1–5 December becomes
 * from = 2026-11-30T18:00:00.000Z and to = 2026-12-05T18:00:00.000Z.
 */
export function localDateRangeToUtc(
  fromDate: string | null,
  toDate: string | null,
): { from?: string; to?: string } {
  const range: { from?: string; to?: string } = {};
  const from = parseLocalDate(fromDate);
  const to = parseLocalDate(toDate);

  if (from) {
    range.from = from.toISOString();
  }
  if (to) {
    range.to = new Date(to.getFullYear(), to.getMonth(), to.getDate() + 1).toISOString();
  }
  return range;
}

/** Reads the list state from the URL, dropping any value the API would reject. */
export function parseJourneyListQuery(params: QueryParamReader): JourneyListQuery {
  const pageText = params.get('page');
  const page = pageText && /^\d+$/.test(pageText) ? Number(pageText) : 1;

  const ticketTypeText = params.get('ticketType');
  const ticketType = JOURNEY_TICKET_TYPES.includes(ticketTypeText as JourneyTicketType)
    ? (ticketTypeText as JourneyTicketType)
    : null;

  let fromDate = parseLocalDate(params.get('from')) ? params.get('from') : null;
  let toDate = parseLocalDate(params.get('to')) ? params.get('to') : null;
  if (!isLocalDateRangeValid(fromDate, toDate)) {
    fromDate = null;
    toDate = null;
  }

  return { page: Number.isSafeInteger(page) && page >= 1 ? page : 1, ticketType, fromDate, toDate };
}

/** The URL query params for a list state. null removes a param, which keeps the URL short. */
export function toJourneyQueryParams(query: JourneyListQuery): Record<string, string | number | null> {
  return {
    page: query.page > 1 ? query.page : null,
    ticketType: query.ticketType,
    from: query.fromDate,
    to: query.toDate,
  };
}

export function toJourneyListRequest(query: JourneyListQuery, pageSize: number): JourneyListRequest {
  return {
    page: query.page,
    pageSize,
    ...(query.ticketType ? { ticketType: query.ticketType } : {}),
    ...localDateRangeToUtc(query.fromDate, query.toDate),
  };
}

export function hasJourneyFilters(query: JourneyListQuery): boolean {
  return query.ticketType !== null || query.fromDate !== null || query.toDate !== null;
}
