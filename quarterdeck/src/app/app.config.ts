import { provideHttpClient, withFetch } from '@angular/common/http';
import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';

import { routes } from './app.routes';
import { QdTitleStrategy } from './core/a11y/title-strategy';
import { PlanStore } from './core/state/plan-store';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
    ),
    provideHttpClient(withFetch()),
    { provide: TitleStrategy, useClass: QdTitleStrategy },
    // Saved plans and the chosen term come from IndexedDB before the first page renders,
    // so nothing flashes from "no plan" to "Plan A". The live term list loads afterwards.
    provideAppInitializer(() => inject(PlanStore).load()),
  ],
};
