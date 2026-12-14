import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { SelectMenu } from './select-menu';
import { SelectOption } from './select-options';

const STATIONS = ['Uttara North', 'Uttara Center', 'Pallabi', 'Mirpur 11', 'Mirpur 10', 'Kazipara', 'Agargaon', 'Farmgate', 'Motijheel'];

@Component({
  imports: [FormsModule, SelectMenu],
  template: `
    <label for="station">Station</label>
    <app-select-menu
      inputId="station"
      placeholder="Select a station"
      [options]="options()"
      [(ngModel)]="value"
      [disabled]="disabled()"
    />
  `,
})
class Host {
  options = signal<SelectOption[]>(STATIONS.map((label, index) => ({ value: index + 1, label })));
  value = signal<unknown>(null);
  disabled = signal(false);
}

describe('SelectMenu', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  const query = <T extends HTMLElement>(selector: string) =>
    fixture.nativeElement.querySelector(selector) as T | null;
  const trigger = () => query<HTMLButtonElement>('#station')!;
  const labels = () =>
    [...fixture.nativeElement.querySelectorAll('[role="option"]')].map((el) => el.textContent.trim());

  async function press(key: string, target: HTMLElement = trigger()): Promise<void> {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    await fixture.whenStable();
  }

  async function click(element: HTMLElement): Promise<void> {
    element.click();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
  });

  it('shows the placeholder, then the chosen option', async () => {
    expect(trigger().textContent).toContain('Select a station');

    await click(trigger());
    await click(query('[role="option"]:nth-child(3)')!);

    expect(host.value()).toBe(3);
    expect(trigger().textContent).toContain('Pallabi');
    expect(query('[role="listbox"]')).toBeNull();
  });

  it('follows changes made outside, including back to null', async () => {
    host.value.set(8);
    await fixture.whenStable();
    expect(trigger().textContent).toContain('Farmgate');

    host.value.set(null);
    await fixture.whenStable();
    expect(trigger().textContent).toContain('Select a station');
  });

  it('can offer null as a choice', async () => {
    host.options.update((options) => [{ value: null, label: 'Any station' }, ...options]);
    await fixture.whenStable();
    expect(trigger().textContent).toContain('Any station');
  });

  it('filters while searching and picks the first match on Enter', async () => {
    await click(trigger());
    const search = query<HTMLInputElement>('input')!;
    search.value = 'mirpur';
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(labels()).toEqual(['Mirpur 11', 'Mirpur 10']);

    await press('Enter', search);
    expect(host.value()).toBe(4);
  });

  it('says so when nothing matches', async () => {
    await click(trigger());
    const search = query<HTMLInputElement>('input')!;
    search.value = 'zzz';
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(query('.empty')?.textContent).toContain('No matches found');
  });

  it('works from the keyboard', async () => {
    await press('ArrowDown');
    await press('ArrowDown');
    await press('ArrowDown');
    expect(trigger().getAttribute('aria-activedescendant')).toBe('station-list-1');
    await press('Enter');
    expect(host.value()).toBe(2);

    await press('ArrowDown');
    await press('Escape');
    expect(query('[role="listbox"]')).toBeNull();
    expect(host.value()).toBe(2);
  });

  it('has no search for short lists, where typing jumps to a match', async () => {
    host.options.set([
      { value: 'Entry', label: 'Entry' },
      { value: 'Exit', label: 'Exit' },
    ]);
    await fixture.whenStable();
    await press('e');
    expect(query('input')).toBeNull();
    await press('e');
    await press('Enter');
    expect(host.value()).toBe('Exit');
  });

  it('closes on a press outside and stays closed while disabled', async () => {
    await click(trigger());
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await fixture.whenStable();
    expect(query('[role="listbox"]')).toBeNull();

    host.disabled.set(true);
    await fixture.whenStable();
    expect(trigger().disabled).toBe(true);
    await press('ArrowDown');
    expect(query('[role="listbox"]')).toBeNull();
  });
});
