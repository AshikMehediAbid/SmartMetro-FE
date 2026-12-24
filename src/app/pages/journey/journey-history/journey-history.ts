import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  catchError,
  combineLatest,
  defaultIfEmpty,
  map,
  Observable,
  of,
  startWith,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { JourneyItem, JourneyTicketType, PagedResponse } from '../../../core/models/journey';
import {
  DEFAULT_JOURNEY_PAGE_SIZE,
  JourneyService,
} from '../../../core/services/journey/journey-service';
import {
  JOURNEY_ERROR_TEXT,
  JourneyErrorKind,
  journeyErrorKind,
  toJourneyView,
} from '../journey-display';
import {
  hasJourneyFilters,
  isLocalDateRangeValid,
  JourneyListQuery,
  parseJourneyListQuery,
  toJourneyListRequest,
  toJourneyQueryParams,
} from '../journey-filters';

type LoadResult = { page: PagedResponse<JourneyItem> } | { error: JourneyErrorKind };

const EMPTY_QUERY: JourneyListQuery = { page: 1, ticketType: null, fromDate: null, toDate: null };

@Component({
  selector: 'app-journey-history',
  imports: [DatePipe, DecimalPipe, RouterLink],
  templateUrl: './journey-history.html',
  styleUrl: './journey-history.css',
})
export class JourneyHistory {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly journeyService = inject(JourneyService);
  private readonly retry$ = new Subject<void>();

  readonly pageSize = DEFAULT_JOURNEY_PAGE_SIZE;
  readonly ticketTypeOptions: { value: JourneyTicketType | null; label: string }[] = [
    { value: null, label: 'All' },
    { value: 'RapidPass', label: 'RapidPass' },
    { value: 'SingleJourney', label: 'Single journey' },
  ];

  /** The list state, always read from the URL query params. */
  readonly query = signal<JourneyListQuery>(EMPTY_QUERY);
  readonly loading = signal(true);
  readonly error = signal<JourneyErrorKind | null>(null);
  readonly result = signal<PagedResponse<JourneyItem> | null>(null);

  readonly fromDraft = signal('');
  readonly toDraft = signal('');
  readonly rangeInvalid = computed(
    () => !isLocalDateRangeValid(this.fromDraft() || null, this.toDraft() || null),
  );

  readonly journeys = computed(() => (this.result()?.items ?? []).map(toJourneyView));
  readonly totalCount = computed(() => this.result()?.totalCount ?? 0);
  readonly totalPages = computed(() => Math.ceil(this.totalCount() / this.pageSize));
  readonly hasFilters = computed(() => hasJourneyFilters(this.query()));
  readonly errorText = computed(() => {
    const error = this.error();
    return error ? JOURNEY_ERROR_TEXT[error] : null;
  });

  constructor() {
    combineLatest([this.route.queryParamMap, this.retry$.pipe(startWith(undefined))])
      .pipe(
        map(([params]) => parseJourneyListQuery(params)),
        tap((query) => {
          this.query.set(query);
          this.fromDraft.set(query.fromDate ?? '');
          this.toDraft.set(query.toDate ?? '');
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap((query) => this.load(query)),
        takeUntilDestroyed(),
      )
      .subscribe((outcome) => {
        this.loading.set(false);
        if ('error' in outcome) {
          this.result.set(null);
          this.error.set(outcome.error);
        } else {
          this.result.set(outcome.page);
        }
      });
  }

  selectTicketType(ticketType: JourneyTicketType | null): void {
    if (ticketType === this.query().ticketType) {
      return;
    }
    this.navigate({ ...this.query(), ticketType, page: 1 });
  }

  onFromDateInput(event: Event): void {
    this.fromDraft.set((event.target as HTMLInputElement).value);
  }

  onToDateInput(event: Event): void {
    this.toDraft.set((event.target as HTMLInputElement).value);
  }

  applyDates(): void {
    if (this.rangeInvalid()) {
      return;
    }
    this.navigate({
      ...this.query(),
      fromDate: this.fromDraft() || null,
      toDate: this.toDraft() || null,
      page: 1,
    });
  }

  clearFilters(): void {
    this.navigate(EMPTY_QUERY);
  }

  goToPage(page: number): void {
    this.navigate({ ...this.query(), page });
    window.scrollTo({ top: 0 });
  }

  retry(): void {
    this.retry$.next();
  }

  signIn(): void {
    this.router.navigateByUrl('/login');
  }

  private navigate(query: JourneyListQuery): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: toJourneyQueryParams(query),
      // Same page with other filters, so it stays where it is.
      scroll: 'manual',
    });
  }

  private load(query: JourneyListQuery): Observable<LoadResult> {
    return this.journeyService.getJourneys(toJourneyListRequest(query, this.pageSize)).pipe(
      map((page): LoadResult => ({ page })),
      catchError((error: HttpErrorResponse) => of<LoadResult>({ error: journeyErrorKind(error.status) })),
      // The token interceptor completes without a value when the session cannot be refreshed.
      defaultIfEmpty<LoadResult, LoadResult>({ error: 'unauthorized' }),
    );
  }
}
