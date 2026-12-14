import {
  afterRenderEffect,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { SelectOption } from './select-options';

/** Tallest the list gets, in px: the search box and about five options. The rest scrolls. */
const MAX_HEIGHT = 300;
/** Space, in px, between the field and the list, and around the list at the screen edges. */
const GAP = 6;
/** Shorter lists are quicker to read than to search. */
const MIN_OPTIONS_FOR_SEARCH = 8;

/**
 * Dropdown for use with ngModel, in place of a native <select>: phones show those full screen.
 * Put the label beside it with `for`, not around it, or a click on an option also clicks the field.
 */
@Component({
  selector: 'app-select-menu',
  templateUrl: './select-menu.html',
  styleUrl: './select-menu.css',
  host: { '(keydown)': 'onKeydown($event)' },
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: SelectMenu, multi: true }],
})
export class SelectMenu implements ControlValueAccessor {
  readonly inputId = input.required<string>();
  readonly options = input.required<readonly SelectOption[]>();
  /** Shown while the value matches no option. */
  readonly placeholder = input('Select');
  /** Bootstrap icon class, such as bi-geo-alt. */
  readonly icon = input('');

  protected readonly value = signal<unknown>(null);
  protected readonly disabled = signal(false);
  protected readonly isOpen = signal(false);
  protected readonly query = signal('');
  /** Option the keyboard is on, or -1. */
  protected readonly activeIndex = signal(-1);

  protected readonly listId = computed(() => `${this.inputId()}-list`);
  protected readonly selected = computed(() =>
    this.options().find((option) => option.value === this.value()),
  );
  protected readonly searchable = computed(() => this.options().length >= MIN_OPTIONS_FOR_SEARCH);
  protected readonly filtered = computed(() => {
    const query = this.query().trim().toLowerCase();
    return this.options().filter((option) => option.label.toLowerCase().includes(query));
  });
  protected readonly activeOptionId = computed(() =>
    this.isOpen() && this.filtered()[this.activeIndex()]
      ? `${this.listId()}-${this.activeIndex()}`
      : null,
  );

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly search = viewChild<ElementRef<HTMLInputElement>>('search');
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');

  private onChange: (value: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    afterRenderEffect(() => {
      const panel = this.panel()?.nativeElement;
      if (!panel) {
        return;
      }
      // The top layer keeps the list above everything and unclipped by cards with hidden overflow.
      panel.showPopover?.();
      untracked(() => this.focusOnOpen());
    });

    afterRenderEffect(() => {
      // Filtering changes the list's height, which moves it when it sits above the field.
      this.filtered();
      this.place();
      this.scrollToActive();
    });

    effect((onCleanup) => {
      if (this.isOpen()) {
        onCleanup(this.listenWhileOpen());
      }
    });
  }

  writeValue(value: unknown): void {
    this.value.set(value);
  }

  registerOnChange(onChange: (value: unknown) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
    if (disabled) {
      this.isOpen.set(false);
    }
  }

  protected toggle(): void {
    if (this.isOpen()) {
      this.close();
    } else {
      this.open();
    }
  }

  protected choose(option: SelectOption): void {
    if (option.value !== this.value()) {
      this.value.set(option.value);
      this.onChange(option.value);
    }
    this.close();
    this.focusTrigger();
  }

  protected onSearch(query: string): void {
    this.query.set(query);
    this.activeIndex.set(query ? 0 : -1);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey || this.disabled()) {
      return;
    }

    const inSearch = event.target === this.search()?.nativeElement;
    if (this.isOpen() ? this.handleOpenKey(event.key, inSearch) : this.handleClosedKey(event.key)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  /** Returns true when the key was used. Enter and Space open the list through the button's own click. */
  private handleClosedKey(key: string): boolean {
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      this.open();
      return true;
    }
    return this.typeAhead(key);
  }

  /** Returns true when the key was used. */
  private handleOpenKey(key: string, inSearch: boolean): boolean {
    const last = this.filtered().length - 1;

    switch (key) {
      case 'ArrowDown':
        this.activeIndex.update((index) => Math.min(index + 1, last));
        return true;
      case 'ArrowUp':
        this.activeIndex.update((index) => Math.max(index - 1, 0));
        return true;
      case 'Escape':
        this.close();
        this.focusTrigger();
        return true;
      case 'Tab':
        // Not used up: the browser then moves on from the field itself.
        this.close();
        this.focusTrigger();
        return false;
      case 'Enter':
        this.chooseActive();
        return true;
    }

    if (inSearch) {
      return false;
    }
    if (key === ' ') {
      this.chooseActive();
      return true;
    }
    if (key === 'Home' || key === 'End') {
      this.activeIndex.set(key === 'Home' ? 0 : last);
      return true;
    }
    return this.typeAhead(key);
  }

  /** Typing on the field searches long lists and jumps to the next match in short ones. */
  private typeAhead(key: string): boolean {
    if (key.length !== 1 || key === ' ') {
      return false;
    }

    if (!this.isOpen()) {
      this.open();
    }
    if (this.searchable()) {
      this.onSearch(this.query() + key);
      return true;
    }

    const options = this.filtered();
    for (let step = 1; step <= options.length; step++) {
      const index = (Math.max(this.activeIndex(), -1) + step) % options.length;
      if (options[index].label.toLowerCase().startsWith(key.toLowerCase())) {
        this.activeIndex.set(index);
        break;
      }
    }
    return true;
  }

  private chooseActive(): void {
    const option = this.filtered()[this.activeIndex()];
    if (option) {
      this.choose(option);
    }
  }

  private open(): void {
    this.query.set('');
    this.activeIndex.set(this.options().findIndex((option) => option.value === this.value()));
    this.isOpen.set(true);
  }

  private close(): void {
    this.isOpen.set(false);
    this.onTouched();
  }

  private focusTrigger(): void {
    this.trigger().nativeElement.focus({ preventScroll: true });
  }

  private focusOnOpen(): void {
    const search = this.search()?.nativeElement;
    // On touch screens the keyboard would cover half the list, so it waits for a tap on the search box.
    if (search && window.matchMedia?.('(pointer: fine)').matches) {
      search.focus({ preventScroll: true });
    } else {
      this.focusTrigger();
    }
  }

  private listenWhileOpen(): () => void {
    const closeIfOutside = (event: Event) => {
      if (!this.host.contains(event.target as Node)) {
        this.close();
      }
    };
    const place = () => this.place();
    const viewport = window.visualViewport;

    document.addEventListener('pointerdown', closeIfOutside, true);
    document.addEventListener('wheel', closeIfOutside, { capture: true, passive: true });
    document.addEventListener('scroll', place, { capture: true, passive: true });
    window.addEventListener('resize', place);
    // The on-screen keyboard only changes the visual viewport.
    viewport?.addEventListener('resize', place);
    viewport?.addEventListener('scroll', place);

    return () => {
      document.removeEventListener('pointerdown', closeIfOutside, true);
      document.removeEventListener('wheel', closeIfOutside, true);
      document.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
      viewport?.removeEventListener('resize', place);
      viewport?.removeEventListener('scroll', place);
    };
  }

  /** Puts the list under the field, or above it when there is more room there. */
  private place(): void {
    const panel = this.panel()?.nativeElement;
    if (!panel) {
      return;
    }

    const field = this.trigger().nativeElement.getBoundingClientRect();
    const screenTop = (window.visualViewport?.offsetTop ?? 0) + GAP;
    const screenBottom =
      screenTop + (window.visualViewport?.height ?? window.innerHeight) - GAP * 2;

    const roomBelow = screenBottom - field.bottom - GAP;
    const roomAbove = Math.min(field.top - GAP, screenBottom) - screenTop;

    panel.style.left = `${field.left}px`;
    panel.style.width = `${field.width}px`;
    panel.style.maxHeight = `${MAX_HEIGHT}px`;
    // Searchable lists count as full height, so they do not switch sides while typing.
    const needed = this.searchable() ? MAX_HEIGHT : panel.offsetHeight;
    const below = roomBelow >= needed || roomBelow >= roomAbove;
    panel.style.maxHeight = `${Math.min(MAX_HEIGHT, below ? roomBelow : roomAbove)}px`;

    const height = panel.offsetHeight;
    const top = below ? field.bottom + GAP : field.top - GAP - height;
    // The keyboard can cover the field; the list still stays in view.
    panel.style.top = `${Math.max(screenTop, Math.min(top, screenBottom - height))}px`;
  }

  private scrollToActive(): void {
    const list = this.list()?.nativeElement;
    const option = list?.children[this.activeIndex()] as HTMLElement | undefined;
    if (!list || !option) {
      return;
    }

    // Not scrollIntoView: that can also scroll the page.
    const box = list.getBoundingClientRect();
    const row = option.getBoundingClientRect();
    if (row.top < box.top) {
      list.scrollTop -= box.top - row.top + GAP;
    } else if (row.bottom > box.bottom) {
      list.scrollTop += row.bottom - box.bottom + GAP;
    }
  }
}
