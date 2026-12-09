import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Observable, of, throwError } from 'rxjs';
import { JourneyItem } from '../../../core/models/journey';
import { JourneyService } from '../../../core/services/journey/journey-service';
import { JourneyDetail } from './journey-detail';

const completedTrip: JourneyItem = {
  id: 10,
  ticketType: 'SingleJourney',
  rapidPassId: null,
  ticketId: 'f00dbabe-0000-0000-0000-000000000002',
  fromStationName: 'Agargaon',
  toStationName: 'Motijheel',
  fare: 60,
  startAt: '2026-12-07T10:00:00Z',
  endAt: '2026-12-07T11:05:00Z',
  status: 'Complete',
};

describe('JourneyDetail', () => {
  let requestedIds: number[];
  let respond: () => Observable<JourneyItem | null>;

  beforeEach(() => {
    requestedIds = [];
    respond = () => of(completedTrip);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'journeys/:id', component: JourneyDetail }]),
        {
          provide: JourneyService,
          useValue: {
            getJourney: (id: number) => {
              requestedIds.push(id);
              return respond();
            },
          },
        },
      ],
    });
  });

  async function open(url: string): Promise<string> {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url, JourneyDetail);
    harness.detectChanges();
    return harness.routeNativeElement?.textContent ?? '';
  }

  it('shows every field of a completed journey, with its duration and ticket id', async () => {
    const text = await open('/journeys/10');

    expect(requestedIds).toEqual([10]);
    expect(text).toContain('Agargaon');
    expect(text).toContain('Motijheel');
    expect(text).toContain('৳60');
    expect(text).toContain('1 h 5 min');
    expect(text).toContain('Ticket ID');
    expect(text).toContain('f00dbabe-0000-0000-0000-000000000002');
  });

  it('shows an open RapidPass trip with a pending fare, no destination and no duration', async () => {
    respond = () =>
      of({
        ...completedTrip,
        ticketType: 'RapidPass',
        rapidPassId: 'a1b2c3d4-0000-0000-0000-000000000001',
        ticketId: null,
        toStationName: 'Agargaon',
        fare: 0,
        endAt: null,
        status: 'InProgress',
      });
    const text = await open('/journeys/10');

    expect(text).toContain('Pending');
    expect(text).not.toContain('৳0');
    expect(text).toContain('In progress');
    expect(text).not.toContain('Duration');
    expect(text).toContain('RapidPass ID');
    expect(text.match(/Agargaon/g)?.length).toBe(1);
  });

  it('shows the not-found state on 404', async () => {
    respond = () =>
      throwError(() => new HttpErrorResponse({ status: 404, error: { data: null, message: 'Journey not found.' } }));
    const text = await open('/journeys/999');

    expect(text).toContain('Journey not found');
    expect(text).toContain('We could not find this journey');
  });

  it('shows the not-found state for an id that is not an integer, without calling the API', async () => {
    const text = await open('/journeys/3f2504e0-4f89-11d3-9a0c-0305e82c3301');

    expect(requestedIds).toEqual([]);
    expect(text).toContain('Journey not found');
  });

  it('shows a sign-in prompt on 401', async () => {
    respond = () => throwError(() => new HttpErrorResponse({ status: 401 }));
    const text = await open('/journeys/10');

    expect(text).toContain('Please sign in again');
  });
});
