import { MAX_SLOT_LABEL, shortLabel } from '@/src/ui/short-label';

describe('shortLabel', () => {
  it('keeps a name that fits, with no tooltip', () => {
    expect(shortLabel('Bookmarked')).toEqual({ text: 'Bookmarked' });
    expect(shortLabel('Later')).toEqual({ text: 'Later' });
  });

  it('cuts a long name with an ellipsis and gives the full name as the tooltip', () => {
    const r = shortLabel('Read it this weekend');
    expect(r).toEqual({ text: 'Read it t…', title: 'Read it this weekend' });
    expect([...r.text]).toHaveLength(MAX_SLOT_LABEL);
    expect(shortLabel('Send to my team', 6)).toEqual({ text: 'Send…', title: 'Send to my team' });
  });

  it('counts characters, not UTF-16 units', () => {
    expect(shortLabel('📚📚📚📚📚📚📚📚📚📚').text).toBe('📚📚📚📚📚📚📚📚📚📚');
    expect(shortLabel('📚📚📚📚📚📚📚📚📚📚📚').text).toBe('📚📚📚📚📚📚📚📚📚…');
  });
});
