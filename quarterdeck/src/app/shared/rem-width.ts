import { DOCUMENT } from '@angular/common';
import { DestroyRef, Directive, ElementRef, afterNextRender, inject, output } from '@angular/core';

/**
 * Reports an element's width in rem, so layout choices made in code follow the reader's text
 * size the way CSS does. It reports once right after the first render, which Angular applies
 * before the browser paints, and then whenever ResizeObserver sees the width change.
 */
@Directive({ selector: '[qdRemWidth]' })
export class RemWidth {
  readonly qdRemWidth = output<number>();

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const doc = inject(DOCUMENT);
    const view = doc.defaultView;
    if (!view) return;
    const report = (px: number) => {
      const rem = parseFloat(view.getComputedStyle(doc.documentElement).fontSize) || 16;
      this.qdRemWidth.emit(px / rem);
    };
    afterNextRender({ read: () => report(el.getBoundingClientRect().width) });
    if (!view.ResizeObserver) return;
    const observer = new view.ResizeObserver(([entry]) => report(entry.contentRect.width));
    observer.observe(el);
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }
}
