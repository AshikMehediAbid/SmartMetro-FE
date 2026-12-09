import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, DecimalPipe, Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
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
import { JourneyService } from '../../../core/services/journey/journey-service';
import {
  formatDuration,
  JOURNEY_ERROR_TEXT,
  JourneyErrorKind,
  journeyErrorKind,
  JourneyView,
  toJourneyView,
} from '../journey-display';

type LoadResult = { journey: JourneyView } | { error: JourneyErrorKind };

@Component({
  selector: 'app-journey-detail',
  imports: [DatePipe, DecimalPipe],
  templateUrl: './journey-detail.html',
  styleUrl: './journey-detail.css',
})
export class JourneyDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly journeyService = inject(JourneyService);
  private readonly retry$ = new Subject<void>();

  readonly loading = signal(true);
  readonly journey = signal<JourneyView | null>(null);
  readonly error = signal<JourneyErrorKind | null>(null);
  readonly errorText = computed(() => {
    const error = this.error();
    return error ? JOURNEY_ERROR_TEXT[error] : null;
  });
  readonly duration = computed(() => {
    const minutes = this.journey()?.durationMinutes;
    return minutes === null || minutes === undefined ? null : formatDuration(minutes);
  });

  constructor() {
    combineLatest([this.route.paramMap, this.retry$.pipe(startWith(undefined))])
      .pipe(
        map(([params]) => params.get('id')),
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap((idText) => this.load(idText)),
        takeUntilDestroyed(),
      )
      .subscribe((outcome) => {
        this.loading.set(false);
        if ('error' in outcome) {
          this.journey.set(null);
          this.error.set(outcome.error);
        } else {
          this.journey.set(outcome.journey);
        }
      });
  }

  /** Returns to the list with its filters and page when we came from there. */
  backToList(): void {
    const state = this.location.getState() as { fromJourneyList?: boolean } | null;
    if (state?.fromJourneyList) {
      this.location.back();
    } else {
      this.router.navigate(['/journeys']);
    }
  }

  retry(): void {
    this.retry$.next();
  }

  signIn(): void {
    this.router.navigateByUrl('/login');
  }

  private load(idText: string | null): Observable<LoadResult> {
    // The id is the journey's integer id; anything else cannot exist.
    const id = idText && /^\d+$/.test(idText) ? Number(idText) : NaN;
    if (!Number.isSafeInteger(id) || id < 1) {
      return of<LoadResult>({ error: 'not-found' });
    }

    return this.journeyService.getJourney(id).pipe(
      map((journey): LoadResult => (journey ? { journey: toJourneyView(journey) } : { error: 'not-found' })),
      catchError((error: HttpErrorResponse) => of<LoadResult>({ error: journeyErrorKind(error.status) })),
      // The token interceptor completes without a value when the session cannot be refreshed.
      defaultIfEmpty<LoadResult, LoadResult>({ error: 'unauthorized' }),
    );
  }
}
