import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * One drawn icon family for the whole app: 24px grid, 2px stroke (the same weight as the ticket
 * rules), square caps and mitred joins so they read like printed marks. Always decorative
 * (aria-hidden); the text next to an icon carries the meaning.
 */
const ICONS = {
  search: ['M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 1 0 0-13z', 'M16 16l4.5 4.5'],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
  check: ['M4.5 12.5l5 5L19.5 7'],
  x: ['M6 6l12 12', 'M18 6L6 18'],
  alert: ['M12 3.5L2.5 20h19z', 'M12 9.5v5', 'M12 17.3v.2'],
  info: ['M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z', 'M12 11v6', 'M12 7.4v.2'],
  calendar: ['M4 6h16v14H4z', 'M4 10.5h16', 'M8 3.5v4', 'M16 3.5v4'],
  download: ['M12 4v11', 'M7 10.5l5 5 5-5', 'M5 20h14'],
  upload: ['M12 16V5', 'M7 9.5l5-5 5 5', 'M5 20h14'],
  refresh: ['M19.5 12A7.5 7.5 0 1 1 17 6.4', 'M19.5 4v4.5H15'],
  clock: ['M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z', 'M12 7.5V12l3 2'],
  pin: ['M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 1 1 13 0c0 4.8-6.5 11-6.5 11z', 'M12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5z'],
  chevronDown: ['M6 9l6 6 6-6'],
  chevronRight: ['M9 6l6 6-6 6'],
  chevronLeft: ['M15 6l-6 6 6 6'],
  external: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v6H4V6h6'],
  copy: ['M8.5 8.5h11.5v11.5H8.5z', 'M15.5 4H4v11.5'],
  pencil: ['M4 20h4L19 9l-4-4L4 16z', 'M13 7l4 4'],
  trash: ['M4 7h16', 'M9 7V4h6v3', 'M6.5 7l1 13h9l1-13'],
  list: ['M9 6h11', 'M9 12h11', 'M9 18h11', 'M4 6h1', 'M4 12h1', 'M4 18h1'],
  week: ['M3.5 5h17v15h-17z', 'M9.2 5v15', 'M14.8 5v15', 'M3.5 9.5h17'],
  arrowLeft: ['M19 12H5', 'M11 6l-6 6 6 6'],
  arrowRight: ['M5 12h14', 'M13 6l6 6-6 6'],
  book: ['M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z', 'M5 17a3 3 0 0 1 3-3h10'],
  person: ['M12 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7z', 'M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5'],
  ticket: ['M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z', 'M14.5 7.5v1.5', 'M14.5 11.25v1.5', 'M14.5 15v1.5'],
  filter: ['M4 5h16l-6 7.5V19l-4 1.5v-8z'],
  print: ['M7 9V4h10v5', 'M7 17H4V9h16v8h-3', 'M7 13.5h10V20H7z'],
  undo: ['M9 14L4 9l5-5', 'M4 9h10a6 6 0 0 1 0 12h-3'],
  stack: ['M12 3l9 5-9 5-9-5z', 'M3 13l9 5 9-5'],
  bars: ['M3.5 20h17', 'M7 16.5V11', 'M12 16.5V5.5', 'M17 16.5V13'],
  table: ['M4 5h16v14H4z', 'M4 10h16', 'M4 14.5h16', 'M10 5v14'],
} satisfies Record<string, string[]>;

export type IconName = keyof typeof ICONS;

@Component({
  selector: 'qd-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'qd-icon', 'aria-hidden': 'true' },
  template: `<svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    [attr.stroke-width]="stroke()"
    stroke-linecap="square"
    stroke-linejoin="miter"
    focusable="false"
  >
    @for (d of paths(); track $index) {
      <path [attr.d]="d" />
    }
  </svg>`,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      line-height: 0;
    }
    svg {
      width: 1.15em;
      height: 1.15em;
    }
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly stroke = input(2);
  protected readonly paths = computed(() => ICONS[this.name()]);
}
