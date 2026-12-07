import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { type PrereqView, groupLabel } from '../domain/prereq';
import { courseLink } from '../domain/slug';

/**
 * Prerequisites as nested lists: "All of these" / "One of these" groups with the courses and
 * exams inside, each course linking to its own page. Screen readers announce the nesting
 * ("list, 4 items ... list, 2 items"), so the logic is as clear by ear as by eye.
 */
@Component({
  selector: 'qd-prereq-tree',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, RouterLink],
  template: `
    <ng-template #node let-n>
      @switch (n.kind) {
        @case ('group') {
          <p class="pt__op">{{ label(n.op) }}</p>
          <ul class="pt__list" role="list">
            @for (child of n.items; track $index) {
              <li class="pt__item" [class.pt__item--group]="child.kind === 'group'">
                <ng-container [ngTemplateOutlet]="node" [ngTemplateOutletContext]="{ $implicit: child }" />
              </li>
            }
          </ul>
        }
        @case ('course') {
          @if (n.known) {
            <a class="pt__course" [routerLink]="link(n)">{{ n.label }}</a>
          } @else {
            <span class="pt__course">{{ n.label }}</span>
          }
          @if (n.title) {
            <span class="pt__title">{{ n.title }}</span>
          }
          @if (n.minGrade) {
            <span class="pt__note">{{ n.minGrade }} or better</span>
          }
          @if (n.coreq) {
            <span class="pt__note">or take it the same quarter</span>
          }
        }
        @case ('exam') {
          <span class="pt__exam">{{ n.label }}</span>
          @if (n.minScore) {
            <span class="pt__note">score of {{ n.minScore }} or higher</span>
          }
        }
        @default {
          <span>{{ n.label }}</span>
        }
      }
    </ng-template>

    @if (view(); as v) {
      @if (v.kind === 'group') {
        <ng-container [ngTemplateOutlet]="node" [ngTemplateOutletContext]="{ $implicit: v }" />
      } @else {
        <ul class="pt__list pt__list--root" role="list">
          <li class="pt__item"><ng-container [ngTemplateOutlet]="node" [ngTemplateOutletContext]="{ $implicit: v }" /></li>
        </ul>
      }
    } @else {
      <p class="pt__none">No prerequisites listed in the catalog.</p>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .pt__op {
      margin-bottom: var(--qd-space-2);
      font-family: var(--qd-font-display);
      font-size: var(--qd-text-sm);
      font-weight: 720;
    }
    .pt__list {
      display: grid;
      gap: var(--qd-space-2);
      margin: 0;
      padding-left: var(--qd-space-3);
      border-left: var(--qd-rule) solid var(--qd-ink);
    }
    .pt__list--root {
      padding-left: 0;
      border-left: 0;
    }
    .pt__item {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0 var(--qd-space-2);
      line-height: 1.35;
    }
    .pt__item--group {
      display: block;
      margin-block: var(--qd-space-1);
      padding: var(--qd-space-2) var(--qd-space-3);
      border: 1px dashed var(--qd-ink-soft);
      border-radius: var(--qd-radius-sm);
      background: var(--qd-paper-tint);
    }
    .pt__course {
      font-family: var(--qd-font-mono);
    }
    .pt__course,
    .pt__exam {
      font-size: var(--qd-text-sm);
      font-weight: 600;
    }
    .pt__title {
      flex-basis: 100%;
      font-size: var(--qd-text-xs);
      color: var(--qd-ink-soft);
    }
    .pt__note {
      font-size: var(--qd-text-xs);
      font-weight: 650;
      color: var(--qd-warn);
    }
    .pt__none {
      color: var(--qd-ink-soft);
    }
  `,
})
export class PrereqTree {
  readonly view = input<PrereqView | null>(null);

  protected label = groupLabel;

  protected link(n: { dept: string; number: string }): string[] {
    return courseLink(n.dept, n.number);
  }
}
