import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { EMPTY, Observable, of, throwError } from 'rxjs';
import { JourneyItem, JourneyListRequest, PagedResponse } from '../../../core/models/journey';
import { JourneyService } from '../../../core/services/journey/journey-service';
import { JourneyHistory } from './journey-history';

const openRapidPassTrip: JourneyItem = {
  id: 11,
  ticketType: 'RapidPass',
  rapidPassId: 'a1b2c3d4-0000-0000-0000-000000000001',
  ticketId: null,
  fromStationName: 'Uttara North',
  toStationName: 'Uttara North',
  fare: 0,
  startAt: '2026-12-08T03:00:00Z',
  endAt: null,
  status: 'InProgress',
};

const completedTrip: JourneyItem = {
  id: 10,
  ticketType: 'SingleJourney',
  rapidPassId: null,
  ticketId: 'f00dbabe-0000-0000-0000-000000000002',
  fromStationName: 'Agargaon',
  toStationName: 'Motijheel',
  fare: 60,
  startAt: '2026-12-07T10:00:00Z',
  endAt: '2026-12-07T10:25:00Z',
  status: 'Complete',
};

function page(items: JourneyItem[], totalCount = items.length, pageNumber = 1): PagedResponse<JourneyItem> {
  return { items, totalCount, page: pageNumber, pageSize: 20 };
}

describe('JourneyHistory', () => {
  let requests: JourneyListRequest[];
  let respond: () => Observable<PagedResponse<JourneyItem>>;

  beforeEach(() => {
    requests = [];
    respond = () => of(page([]));

    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'journeys', component: JourneyHistory }]),
        {
          provide: JourneyService,
          useValue: {
            getJourneys: (request: JourneyListRequest) => {
              requests.push(request);
              return respond();
            },
          },
        },
      ],
    });
  });

  async function open(url = '/journeys'): Promise<{ harness: RouterTestingHarness; text: () => string }> {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url, JourneyHistory);
    harness.detectChanges();
    return { harness, text: () => harness.routeNativeElement?.textContent ?? '' };
  }

  it('shows the empty state for a passenger with no trips', async () => {
    const { text } = await open();

    expect(text()).toContain('No journeys yet');
    expect(requests).toEqual([{ page: 1, pageSize: 20 }]);
  });

  it('shows "Pending" fare and no destination for an open RapidPass trip', async () => {
    respond = () => of(page([openRapidPassTrip, completedTrip]));
    const { harness } = await open();

    const cards = harness.routeNativeElement!.querySelectorAll('.journey-card');
    expect(cards.length).toBe(2);

    const openCard = cards[0].textContent ?? '';
    expect(openCard).toContain('Pending');
    expect(openCard).not.toContain('৳0');
    expect(openCard).toContain('In progress');
    expect(openCard.match(/Uttara North/g)?.length).toBe(1);

    const doneCard = cards[1].textContent ?? '';
    expect(doneCard).toContain('Motijheel');
    expect(doneCard).toContain('৳60');
    expect(cards[1].getAttribute('href')).toBe('/journeys/10');
  });

  it('sends the filters from the URL, with the date range in UTC', async () => {
    await open('/journeys?page=2&ticketType=RapidPass&from=2026-12-01&to=2026-12-05');

    expect(requests).toEqual([
      {
        page: 2,
        pageSize: 20,
        ticketType: 'RapidPass',
        from: new Date(2026, 11, 1).toISOString(),
        to: new Date(2026, 11, 6).toISOString(),
      },
    ]);
  });

  it('resets to page 1 when the ticket type changes', async () => {
    respond = () => of(page([completedTrip], 45, 3));
    const { harness } = await open('/journeys?page=3');

    const singleJourneyTab = Array.from(
      harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('.type-tab'),
    ).find((button) => button.textContent?.trim() === 'Single journey')!;
    singleJourneyTab.click();
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/journeys?ticketType=SingleJourney');
    expect(requests.at(-1)).toEqual({ page: 1, pageSize: 20, ticketType: 'SingleJourney' });
  });

  it('pages using totalCount', async () => {
    respond = () => of(page([completedTrip], 45));
    const { text } = await open();

    expect(text()).toContain('Page 1 of 3');
  });

  it('does not apply a date range that ends before it starts', async () => {
    const { harness } = await open();
    const [fromInput, toInput] = Array.from(
      harness.routeNativeElement!.querySelectorAll<HTMLInputElement>('input[type="date"]'),
    );

    fromInput.value = '2026-12-06';
    fromInput.dispatchEvent(new Event('input'));
    toInput.value = '2026-12-05';
    toInput.dispatchEvent(new Event('input'));
    harness.detectChanges();

    const apply = harness.routeNativeElement!.querySelector<HTMLButtonElement>('.apply-button')!;
    expect(apply.disabled).toBe(true);
    expect(harness.routeNativeElement!.textContent).toContain(
      'The start date must be on or before the end date.',
    );
    expect(requests.length).toBe(1);
  });

  it('shows a sign-in prompt, not the server message, on 401', async () => {
    respond = () =>
      throwError(() => new HttpErrorResponse({ status: 401, error: { data: null, message: 'User not found' } }));
    const { text } = await open();

    expect(text()).toContain('Please sign in again');
    expect(text()).not.toContain('User not found');
  });

  it('treats a session the interceptor could not refresh as signed out', async () => {
    respond = () => EMPTY;
    const { text } = await open();

    expect(text()).toContain('Please sign in again');
  });

  it('shows a friendly message on 500', async () => {
    respond = () =>
      throwError(
        () => new HttpErrorResponse({ status: 500, error: { data: null, message: 'An unexpected error occurred.' } }),
      );
    const { text } = await open();

    expect(text()).toContain('Something went wrong');
    expect(text()).not.toContain('An unexpected error occurred.');
  });
});
