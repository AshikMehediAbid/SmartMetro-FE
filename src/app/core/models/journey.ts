// Types for the journey history API (GET /api/journeys and GET /api/journeys/{id}).
// Enums are sent as strings and the JSON is camelCase.

export type JourneyTicketType = 'RapidPass' | 'SingleJourney';
export type JourneyStatus = 'InProgress' | 'Complete' | 'TimeOut';

export const JOURNEY_TICKET_TYPES: readonly JourneyTicketType[] = ['RapidPass', 'SingleJourney'];

export interface JourneyItem {
  /** The journey's own integer id. Not a ticket id or a RapidPass id (those are GUIDs). */
  id: number;
  ticketType: JourneyTicketType;
  /** Set only when ticketType is 'RapidPass'. */
  rapidPassId: string | null;
  /** Set only when ticketType is 'SingleJourney'. */
  ticketId: string | null;
  fromStationName: string | null;
  /** While the trip is InProgress this is the entry station, not the destination. */
  toStationName: string | null;
  /** Whole taka. 0 for an open RapidPass trip: the real fare is charged at exit. */
  fare: number;
  /** UTC ISO-8601 ending in 'Z'. */
  startAt: string;
  /** UTC ISO-8601 ending in 'Z'; null while InProgress. */
  endAt: string | null;
  status: JourneyStatus;
}

export interface PagedResponse<T> {
  items: T[];
  /** All matching items, not just this page. */
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface JourneyApiResponse<T> {
  data: T | null;
  message: string | null;
}

/** The query sent to GET /api/journeys. `from` and `to` are exact UTC instants. */
export interface JourneyListRequest {
  page?: number;
  pageSize?: number;
  ticketType?: JourneyTicketType;
  /** Inclusive: trips with startAt >= from. */
  from?: string;
  /** Exclusive: trips with startAt < to. */
  to?: string;
}
