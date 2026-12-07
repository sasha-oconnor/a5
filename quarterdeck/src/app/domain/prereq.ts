import type { ApiCourseRef, ApiPrereqNode } from '../core/api/anteater.types';

export type PrereqView =
  | { kind: 'group'; op: 'all' | 'one' | 'none'; items: PrereqView[] }
  | {
      kind: 'course';
      dept: string;
      number: string;
      label: string;
      coreq: boolean;
      minGrade?: string;
      /** true when the catalog knows this course (so a link to it works) */
      known: boolean;
      title?: string;
    }
  | { kind: 'exam'; label: string; minScore?: string }
  | { kind: 'other'; label: string };

const OP_LABEL = { all: 'All of these', one: 'One of these', none: 'None of these' } as const;

export function groupLabel(op: 'all' | 'one' | 'none'): string {
  return OP_LABEL[op];
}

/** "AP CALCULUS BC" -> "AP Calculus BC" */
function niceName(name: string): string {
  return name
    .toLowerCase()
    .split(' ')
    .map((w) => (w.length <= 2 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

function describe(value: unknown): string {
  if (!value || typeof value !== 'object') return String(value ?? '');
  const v = value as { type?: string; value?: string };
  const type = (v.type ?? '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  return [type, v.value].filter(Boolean).join(': ');
}

function leaf(node: Record<string, unknown>, refs: readonly ApiCourseRef[]): PrereqView {
  switch (node['prereqType']) {
    case 'course': {
      const id = String(node['courseId'] ?? '');
      const m = /^(.*\S)\s+(\S+)$/.exec(id);
      const dept = m ? m[1] : id;
      const number = m ? m[2] : '';
      const minGrade = typeof node['minGrade'] === 'string' && node['minGrade'] !== 'D-' ? node['minGrade'] : undefined;
      const ref = refs.find((r) => r.department === dept && r.courseNumber === number);
      return {
        kind: 'course',
        dept,
        number,
        label: `${dept} ${number}`.trim(),
        coreq: node['coreq'] === true,
        minGrade,
        known: !!ref,
        ...(ref?.title ? { title: ref.title.trim() } : {}),
      };
    }
    case 'exam':
      return {
        kind: 'exam',
        label: `${niceName(String(node['examName'] ?? 'Exam'))} exam`,
        minScore: typeof node['minGrade'] === 'string' ? node['minGrade'] : undefined,
      };
    case 'standing':
      return { kind: 'other', label: `Standing: ${describe(node['standing'] ?? node)}` };
    case 'affiliation':
      return { kind: 'other', label: `Restricted to ${describe(node['affiliation'] ?? node)}` };
    default:
      return { kind: 'other', label: 'Another requirement (see the catalog text above)' };
  }
}

function walk(node: ApiPrereqNode, refs: readonly ApiCourseRef[]): PrereqView | null {
  const n = node as Record<string, unknown>;
  for (const [key, op] of [
    ['AND', 'all'],
    ['OR', 'one'],
    ['NOT', 'none'],
  ] as const) {
    const children = n[key];
    if (Array.isArray(children)) {
      const items = children.map((c) => walk(c as ApiPrereqNode, refs)).filter((c): c is PrereqView => c !== null);
      if (items.length === 0) return null;
      // A group with one child adds nothing but nesting (except NOT, which changes the meaning).
      if (items.length === 1 && op !== 'none') return items[0];
      return { kind: 'group', op, items };
    }
  }
  if ('prereqType' in n) return leaf(n, refs);
  return null;
}

/** Turns the API's prerequisite tree into nested, labeled groups; null when there are none. */
export function toPrereqView(tree: ApiPrereqNode | null | undefined, refs: readonly ApiCourseRef[] = []): PrereqView | null {
  if (!tree || Object.keys(tree).length === 0) return null;
  return walk(tree, refs);
}
