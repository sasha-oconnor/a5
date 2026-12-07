import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

export const APP_NAME = 'Quarterdeck';

/** Every page gets a unique tab title ("My quarter · Quarterdeck"), WCAG 2.4.2. */
@Injectable({ providedIn: 'root' })
export class QdTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const page = this.buildTitle(snapshot);
    this.title.setTitle(page ? `${page} · ${APP_NAME}` : `${APP_NAME}: plan a conflict-free UCI quarter`);
  }
}

/** Pages whose real title is only known after data loads (a course) call this. */
export function pageTitle(page: string): string {
  return `${page} · ${APP_NAME}`;
}
