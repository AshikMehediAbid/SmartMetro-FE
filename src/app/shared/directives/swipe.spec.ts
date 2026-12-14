import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Swipe } from './swipe';

@Component({
  imports: [Swipe],
  template: `
    <div appSwipe (swipeLeft)="swipes.push('left')" (swipeRight)="swipes.push('right')">
      <p>Text</p>
      <input />
      <div class="table"><span>Cell</span></div>
    </div>
  `,
})
class Host {
  swipes: string[] = [];
}

describe('Swipe', () => {
  let host: Host;
  let root: HTMLElement;

  beforeEach(() => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    host = fixture.componentInstance;
    root = fixture.nativeElement;
  });

  function touch(selector: string, type: string, x: number, y: number, fingers = 1): void {
    const point = { clientX: x, clientY: y };
    const event = Object.assign(new Event(type, { bubbles: true }), {
      touches: type === 'touchend' ? [] : Array(fingers).fill(point),
      changedTouches: [point],
    });
    root.querySelector(selector)!.dispatchEvent(event);
  }

  function drag(selector: string, dx: number, dy: number): void {
    touch(selector, 'touchstart', 200, 200);
    touch(selector, 'touchend', 200 + dx, 200 + dy);
  }

  it('reports the swipe direction', () => {
    drag('p', 100, 10);
    drag('p', -100, 10);
    expect(host.swipes).toEqual(['right', 'left']);
  });

  it('ignores short, vertical and diagonal movements', () => {
    drag('p', 30, 0);
    drag('p', 10, 200);
    drag('p', 100, 90);
    expect(host.swipes).toEqual([]);
  });

  it('ignores pinches and cancelled touches', () => {
    touch('p', 'touchstart', 200, 200, 2);
    touch('p', 'touchend', 300, 200);
    touch('p', 'touchstart', 200, 200);
    touch('p', 'touchcancel', 300, 200);
    touch('p', 'touchend', 300, 200);
    expect(host.swipes).toEqual([]);
  });

  it('ignores form fields', () => {
    drag('input', 100, 0);
    expect(host.swipes).toEqual([]);
  });

  it('leaves a table alone while it is scrolled sideways', () => {
    root.querySelector('.table')!.scrollLeft = 40;
    drag('.table span', 100, 0);
    expect(host.swipes).toEqual([]);
  });
});
