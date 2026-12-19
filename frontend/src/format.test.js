import { describe, expect, it } from 'vitest';
import { relativeTime } from './format';

describe('relativeTime', () => {
  const now = Date.parse('2026-12-19T12:00:00Z');
  it('formats recent times and future timestamps', () => {
    expect(relativeTime(now + 1000, now)).toBe('Just now');
    expect(relativeTime(now - 5 * 60000, now)).toBe('5 min ago');
    expect(relativeTime(now - 2 * 3600000, now)).toBe('2 hr ago');
    expect(relativeTime(now - 86400000, now)).toBe('1 day ago');
  });
});
