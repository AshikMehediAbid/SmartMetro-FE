import { JourneyItem } from '../../core/models/journey';
import {
  formatDuration,
  journeyDestination,
  journeyErrorKind,
  journeyFare,
  journeyReference,
  toJourneyView,
} from './journey-display';

function makeJourney(overrides: Partial<JourneyItem> = {}): JourneyItem {
  return {
    id: 1,
    ticketType: 'RapidPass',
    rapidPassId: 'a1b2c3d4-0000-0000-0000-000000000001',
    ticketId: null,
    fromStationName: 'Uttara North',
    toStationName: 'Motijheel',
    fare: 60,
    startAt: '2026-12-01T03:00:00Z',
    endAt: '2026-12-01T03:35:00Z',
    status: 'Complete',
    ...overrides,
  };
}

const openRapidPassTrip = makeJourney({
  status: 'InProgress',
  fare: 0,
  endAt: null,
  // While a trip is open the API puts the entry station here.
  toStationName: 'Uttara North',
});

const openSingleJourneyTrip = makeJourney({
  ticketType: 'SingleJourney',
  rapidPassId: null,
  ticketId: 'f00dbabe-0000-0000-0000-000000000002',
  status: 'InProgress',
  fare: 40,
  endAt: null,
  toStationName: 'Uttara North',
});

describe('open trip display rules', () => {
  it('does not show the entry station as the destination', () => {
    const view = toJourneyView(openRapidPassTrip);

    expect(view.toName).toBe('In progress');
    expect(view.toIsPlaceholder).toBe(true);
    expect(view.fromName).toBe('Uttara North');
  });

  it('shows a RapidPass fare as pending, not ৳0, until the trip is complete', () => {
    expect(journeyFare(openRapidPassTrip)).toBeNull();
    expect(journeyFare(makeJourney({ status: 'TimeOut', fare: 0, endAt: null }))).toBeNull();
  });

  it('shows the single-journey fare already paid at purchase while the trip is open', () => {
    expect(journeyFare(openSingleJourneyTrip)).toBe(40);
    expect(journeyDestination(openSingleJourneyTrip).isPlaceholder).toBe(true);
  });

  it('has no duration and no exit while open', () => {
    const view = toJourneyView(openRapidPassTrip);

    expect(view.isOpen).toBe(true);
    expect(view.endAt).toBeNull();
    expect(view.durationMinutes).toBeNull();
    expect(view.statusLabel).toBe('In progress');
  });
});

describe('completed trip display rules', () => {
  it('shows the exit station, the charged fare and the duration', () => {
    const view = toJourneyView(makeJourney());

    expect(view.toName).toBe('Motijheel');
    expect(view.toIsPlaceholder).toBe(false);
    expect(view.fare).toBe(60);
    expect(view.durationMinutes).toBe(35);
    expect(view.statusLabel).toBe('Completed');
    expect(view.isOpen).toBe(false);
  });

  it('labels the timed-out status, which the backend does not set yet', () => {
    const view = toJourneyView(makeJourney({ status: 'TimeOut', endAt: null }));

    expect(view.statusLabel).toBe('Timed out');
    expect(view.statusTone).toBe('timeout');
    expect(view.toIsPlaceholder).toBe(true);
  });

  it('falls back to a label when a station name is missing', () => {
    const view = toJourneyView(makeJourney({ fromStationName: null, toStationName: null }));

    expect(view.fromName).toBe('Unknown station');
    expect(view.toName).toBe('Unknown station');
  });
});

describe('journeyReference', () => {
  it('uses the RapidPass id for a RapidPass trip', () => {
    expect(journeyReference(makeJourney())).toEqual({
      label: 'RapidPass ID',
      value: 'a1b2c3d4-0000-0000-0000-000000000001',
    });
  });

  it('uses the ticket id for a single-journey trip', () => {
    expect(journeyReference(openSingleJourneyTrip)).toEqual({
      label: 'Ticket ID',
      value: 'f00dbabe-0000-0000-0000-000000000002',
    });
  });
});

describe('formatDuration', () => {
  it('formats minutes and hours', () => {
    expect(formatDuration(0)).toBe('Under 1 min');
    expect(formatDuration(35)).toBe('35 min');
    expect(formatDuration(60)).toBe('1 h');
    expect(formatDuration(95)).toBe('1 h 35 min');
  });
});

describe('journeyErrorKind', () => {
  it('maps HTTP status codes, not body shapes, to error kinds', () => {
    expect(journeyErrorKind(0)).toBe('offline');
    expect(journeyErrorKind(400)).toBe('bad-request');
    expect(journeyErrorKind(401)).toBe('unauthorized');
    expect(journeyErrorKind(404)).toBe('not-found');
    expect(journeyErrorKind(500)).toBe('server');
    expect(journeyErrorKind(503)).toBe('server');
  });
});
