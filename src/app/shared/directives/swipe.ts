import { DestroyRef, Directive, ElementRef, inject, output, Renderer2 } from '@angular/core';

/** Shortest sideways movement, in px, that counts as a swipe. */
const MIN_DISTANCE = 60;
/** Slower movements, in ms, are drags or long presses rather than swipes. */
const MAX_DURATION = 600;

/** Reports quick one-finger sideways swipes on the host element. */
@Directive({ selector: '[appSwipe]' })
export class Swipe {
  readonly swipeLeft = output<void>();
  readonly swipeRight = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private start: { x: number; y: number; time: number } | null = null;

  constructor() {
    const renderer = inject(Renderer2);
    // Passive: the page keeps scrolling normally while we watch the finger.
    const passive = { passive: true };
    const stopListening = [
      renderer.listen(this.host, 'touchstart', (event: TouchEvent) => this.onStart(event), passive),
      renderer.listen(this.host, 'touchend', (event: TouchEvent) => this.onEnd(event), passive),
      renderer.listen(this.host, 'touchcancel', () => { this.start = null; }, passive),
    ];
    inject(DestroyRef).onDestroy(() => stopListening.forEach((stop) => stop()));
  }

  private onStart(event: TouchEvent): void {
    // A second finger means pinch zoom, so it also cancels a swipe in progress.
    if (event.touches.length !== 1 || this.belongsToSomethingElse(event.target as Element)) {
      this.start = null;
      return;
    }

    const touch = event.touches[0];
    this.start = { x: touch.clientX, y: touch.clientY, time: Date.now() };
  }

  private onEnd(event: TouchEvent): void {
    const start = this.start;
    this.start = null;
    if (!start || Date.now() - start.time > MAX_DURATION) {
      return;
    }

    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    // Mostly vertical movement is scrolling.
    if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * 2) {
      return;
    }

    (dx > 0 ? this.swipeRight : this.swipeLeft).emit();
  }

  /** True when a sideways drag here already means something: text editing, an open dropdown, a dialog, a zoomed page or a scrolled table. */
  private belongsToSomethingElse(target: Element): boolean {
    if (
      target.closest('input, textarea, select, [popover]') ||
      document.querySelector('[aria-modal="true"]') ||
      (window.visualViewport?.scale ?? 1) > 1.01
    ) {
      return true;
    }

    for (let el: Element | null = target; el && el !== this.host; el = el.parentElement) {
      if (el.scrollLeft > 0) {
        return true;
      }
    }
    return false;
  }
}
