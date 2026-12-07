import course from '../../testing/fixtures/course-compsci161.json';
import type { ApiCatalogCourse } from '../core/api/anteater.types';
import { toPrereqView } from './prereq';

const cs161 = course.data as unknown as ApiCatalogCourse;

describe('toPrereqView', () => {
  it('turns COMPSCI 161 prerequisites into labeled groups', () => {
    const view = toPrereqView(cs161.prerequisiteTree, cs161.prerequisites);
    expect(view?.kind).toBe('group');
    if (view?.kind !== 'group') return;
    expect(view.op).toBe('all');
    expect(view.items).toHaveLength(4);

    const [ics46, , , either] = view.items;
    // "D-" is the default passing grade, so only real minimums are shown.
    expect(ics46).toMatchObject({
      kind: 'course',
      dept: 'I&C SCI',
      number: '46',
      minGrade: 'C',
      known: true,
      title: 'Data Structure Implementation and Analysis',
    });
    expect(view.items[1]).toMatchObject({ kind: 'course', number: '6B', minGrade: undefined });

    expect(either.kind).toBe('group');
    if (either.kind !== 'group') return;
    expect(either.op).toBe('one');
    expect(either.items[0]).toMatchObject({ kind: 'course', label: 'MATH 2B' });
    expect(either.items[1]).toMatchObject({ kind: 'exam', label: 'AP Calculus BC exam', minScore: '4' });
  });

  it('returns null when there are no prerequisites', () => {
    expect(toPrereqView({})).toBeNull();
    expect(toPrereqView(null)).toBeNull();
  });

  it('collapses groups with a single requirement', () => {
    const view = toPrereqView({ AND: [{ prereqType: 'course', courseId: 'MATH 2A', coreq: false }] });
    expect(view).toMatchObject({ kind: 'course', label: 'MATH 2A', known: false });
  });
});
