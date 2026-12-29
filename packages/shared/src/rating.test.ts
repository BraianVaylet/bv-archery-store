import { describe, expect, it } from 'vitest';
import { formatAverage } from './rating.ts';

describe('formatAverage', () => {
  it.each([
    [4.9, '4,9'],
    [5, '5,0'],
    [4.25, '4,3'],
    [3.3333333, '3,3'],
  ])('PER-A2: %f se escribe «%s»', (average, text) => {
    expect(formatAverage(average)).toBe(text);
  });
});
