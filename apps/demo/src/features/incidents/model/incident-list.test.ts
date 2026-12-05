import { describe, expect, it } from 'vitest';
import type { Incident } from './incident';
import { insertByTime, replaceById } from './incident-list';

function incident(id: string, time: number): Incident {
  return { id, title: 'Aid Response', category: 'medical', address: '', time, location: null };
}

const ids = (list: readonly Incident[]) => list.map((item) => item.id);

describe('insertByTime', () => {
  const list = [incident('c', 30), incident('b', 20), incident('a', 10)];

  it('keeps the list newest first', () => {
    expect(ids(insertByTime(list, incident('new', 40)))).toEqual(['new', 'c', 'b', 'a']);
    expect(ids(insertByTime(list, incident('new', 25)))).toEqual(['c', 'new', 'b', 'a']);
    expect(ids(insertByTime(list, incident('new', 5)))).toEqual(['c', 'b', 'a', 'new']);
    expect(ids(insertByTime([], incident('new', 5)))).toEqual(['new']);
  });

  it('puts a new incident after the ones with the same time', () => {
    expect(ids(insertByTime(list, incident('new', 20)))).toEqual(['c', 'b', 'new', 'a']);
  });

  it('returns a new array and leaves the old one as it was', () => {
    const result = insertByTime(list, incident('new', 40));

    expect(result).not.toBe(list);
    expect(ids(list)).toEqual(['c', 'b', 'a']);
  });
});

describe('replaceById', () => {
  const list = [incident('c', 30), incident('b', 20), incident('a', 10)];

  it('keeps the position when the time stays the same', () => {
    const edited = { ...incident('b', 20), title: 'Car Fire' };
    const result = replaceById(list, edited);

    expect(ids(result)).toEqual(['c', 'b', 'a']);
    expect(result[1]).toBe(edited);
  });

  it('moves the incident when its time changes', () => {
    expect(ids(replaceById(list, incident('a', 50)))).toEqual(['a', 'c', 'b']);
  });
});
