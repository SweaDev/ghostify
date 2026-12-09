import { EMPTY, emptyFor } from '@/src/ui/empty-states';

describe('emptyFor', () => {
  it('keeps the built-in lists’ own words, also when renamed', () => {
    expect(emptyFor('later', 'Read later')).toEqual(EMPTY.later);
    expect(emptyFor('queued', 'Up next')).toEqual(EMPTY.queued);
  });

  it('names a list of the user’s own', () => {
    expect(emptyFor('tab-1', 'Recipes').title).toBe('Nothing in Recipes yet');
  });
});
