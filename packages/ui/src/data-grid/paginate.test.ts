import { describe, expect, it } from 'vitest';
import { paginate } from './paginate';

describe('paginate', () => {
  it('gives the rows of a page', () => {
    expect(paginate(100_000, 0, 50)).toEqual({ page: 0, pageCount: 2000, start: 0, end: 50 });
    expect(paginate(100_000, 1999, 50)).toEqual({
      page: 1999,
      pageCount: 2000,
      start: 99_950,
      end: 100_000,
    });
  });

  it('has a shorter last page', () => {
    expect(paginate(120, 2, 50)).toEqual({ page: 2, pageCount: 3, start: 100, end: 120 });
  });

  it('moves back to the last page when the list gets shorter', () => {
    expect(paginate(30, 5, 25)).toEqual({ page: 1, pageCount: 2, start: 25, end: 30 });
  });

  it('has one empty page when there are no rows', () => {
    expect(paginate(0, 3, 25)).toEqual({ page: 0, pageCount: 1, start: 0, end: 0 });
  });
});
