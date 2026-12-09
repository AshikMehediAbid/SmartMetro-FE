import { JourneyItem, JourneyStatus, JourneyTicketType } from '../../core/models/journey';

// Display rules shared by the journey list and the journey detail page.

export type JourneyStatusTone = 'open' | 'complete' | 'timeout';

export interface JourneyView {
  id: number;
  /** UTC instants; DatePipe shows them in the user's local time. */
  startAt: string;
  endAt: string | null;
  status: JourneyStatus;
  statusLabel: string;
  statusTone: JourneyStatusTone;
  isOpen: boolean;
  ticketType: JourneyTicketType;
  ticketTypeLabel: string;
  fromName: string;
  /** The exit station, or a placeholder such as "In progress" when there is no exit yet. */
  toName: string;
  toIsPlaceholder: boolean;
  /** Whole taka, or null while the fare is not known yet ("Pending"). */
  fare: number | null;
  referenceLabel: string;
  reference: string | null;
  /** Whole minutes between entry and exit, or null when there is no exit yet. */
  durationMinutes: number | null;
}

const STATUS_LABELS: Record<JourneyStatus, string> = {
  InProgress: 'In progress',
  Complete: 'Completed',
  TimeOut: 'Timed out',
};

const STATUS_TONES: Record<JourneyStatus, JourneyStatusTone> = {
  InProgress: 'open',
  Complete: 'complete',
  TimeOut: 'timeout',
};

const TICKET_TYPE_LABELS: Record<JourneyTicketType, string> = {
  RapidPass: 'RapidPass',
  SingleJourney: 'Single journey',
};

/** Placeholder shown instead of the destination when the trip has no recorded exit. */
const NO_EXIT_LABELS: Record<JourneyStatus, string> = {
  InProgress: 'In progress',
  Complete: 'Unknown station',
  TimeOut: 'No exit recorded',
};

export function journeyStatusLabel(status: JourneyStatus): string {
  return STATUS_LABELS[status] ?? 'Unknown';
}

export function journeyTicketTypeLabel(ticketType: JourneyTicketType): string {
  return TICKET_TYPE_LABELS[ticketType] ?? ticketType;
}

/**
 * The destination is only real once the passenger has tapped out. While a trip is open,
 * toStationName holds the entry station, so it must not be shown as the destination.
 */
export function journeyDestination(journey: JourneyItem): { name: string; isPlaceholder: boolean } {
  if (journey.status === 'Complete' && journey.toStationName) {
    return { name: journey.toStationName, isPlaceholder: false };
  }
  return { name: NO_EXIT_LABELS[journey.status] ?? 'Unknown station', isPlaceholder: true };
}

/**
 * A RapidPass fare is charged from the wallet at exit, so until the trip is complete the
 * fare field is 0 and means "not known yet", not "free". A single-journey ticket was paid
 * at purchase, so its fare is real even while the trip is open.
 */
export function journeyFare(journey: JourneyItem): number | null {
  if (journey.ticketType === 'RapidPass' && journey.status !== 'Complete') {
    return null;
  }
  return journey.fare;
}

export function journeyReference(journey: JourneyItem): { label: string; value: string | null } {
  return journey.ticketType === 'RapidPass'
    ? { label: 'RapidPass ID', value: journey.rapidPassId }
    : { label: 'Ticket ID', value: journey.ticketId };
}

export function journeyDurationMinutes(journey: JourneyItem): number | null {
  if (!journey.endAt) {
    return null;
  }
  const milliseconds = Date.parse(journey.endAt) - Date.parse(journey.startAt);
  if (Number.isNaN(milliseconds)) {
    return null;
  }
  return Math.max(0, Math.round(milliseconds / 60_000));
}

export function formatDuration(minutes: number): string {
  if (minutes < 1) {
    return 'Under 1 min';
  }
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

export function toJourneyView(journey: JourneyItem): JourneyView {
  const destination = journeyDestination(journey);
  const reference = journeyReference(journey);

  return {
    id: journey.id,
    startAt: journey.startAt,
    endAt: journey.endAt,
    status: journey.status,
    statusLabel: journeyStatusLabel(journey.status),
    statusTone: STATUS_TONES[journey.status] ?? 'open',
    isOpen: journey.status === 'InProgress',
    ticketType: journey.ticketType,
    ticketTypeLabel: journeyTicketTypeLabel(journey.ticketType),
    fromName: journey.fromStationName || 'Unknown station',
    toName: destination.name,
    toIsPlaceholder: destination.isPlaceholder,
    fare: journeyFare(journey),
    referenceLabel: reference.label,
    reference: reference.value,
    durationMinutes: journeyDurationMinutes(journey),
  };
}

// Errors: branch on the HTTP status code only. A 400 can come back in two body shapes,
// and server messages are not meant for passengers.

export type JourneyErrorKind = 'unauthorized' | 'not-found' | 'bad-request' | 'offline' | 'server';

export function journeyErrorKind(status: number | undefined): JourneyErrorKind {
  switch (status) {
    case 0:
      return 'offline';
    case 400:
      return 'bad-request';
    case 401:
      return 'unauthorized';
    case 404:
      return 'not-found';
    default:
      return 'server';
  }
}

export const JOURNEY_ERROR_TEXT: Record<JourneyErrorKind, { title: string; message: string }> = {
  unauthorized: {
    title: 'Please sign in again',
    message: 'Your session has ended. Sign in to see your journeys.',
  },
  'not-found': {
    title: 'Journey not found',
    message: 'We could not find this journey in your history.',
  },
  'bad-request': {
    title: 'These filters did not work',
    message: 'Clear the filters and try again.',
  },
  offline: {
    title: 'Could not reach SmartMetro',
    message: 'Check your internet connection and try again.',
  },
  server: {
    title: 'Something went wrong',
    message: 'We could not load this right now. Please try again in a moment.',
  },
};
