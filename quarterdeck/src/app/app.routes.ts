import { ResolveFn, Routes } from '@angular/router';
import { slugToDept } from './domain/slug';

const courseTitle: ResolveFn<string> = (route) =>
  `${slugToDept(route.paramMap.get('dept') ?? '')} ${route.paramMap.get('num') ?? ''}`.trim();

export const routes: Routes = [
  {
    path: '',
    title: 'Find classes',
    loadComponent: () => import('./pages/search/search-page').then((m) => m.SearchPage),
  },
  {
    path: 'course/:dept/:num',
    title: courseTitle,
    loadComponent: () => import('./pages/course/course-page').then((m) => m.CoursePage),
  },
  {
    path: 'plan',
    title: 'My quarter',
    loadComponent: () => import('./pages/plan/plan-page').then((m) => m.PlanPage),
  },
  {
    path: 'about',
    title: 'About and accessibility',
    loadComponent: () => import('./pages/about/about-page').then((m) => m.AboutPage),
  },
  {
    path: '**',
    title: 'Page not found',
    loadComponent: () => import('./pages/not-found/not-found-page').then((m) => m.NotFoundPage),
  },
];
