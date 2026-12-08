import { describe, expect, it } from 'vitest';
import { LONG_TRAILS } from '@/lib/long-trails';
import {
  catalogDifficultyComplete,
  DIFFICULTY_LABEL,
  getTrailDifficulty,
} from '@/lib/trail-difficulty';

describe('trail difficulty', () => {
  it('rates every catalog trail', () => {
    expect(catalogDifficultyComplete()).toBe(true);
    for (const trail of LONG_TRAILS) {
      expect(DIFFICULTY_LABEL[getTrailDifficulty(trail.id)]).toBeTruthy();
    }
  });

  it('keeps the triple crown in the harder bands', () => {
    expect(getTrailDifficulty('at')).toBe('challenging');
    expect(getTrailDifficulty('pct')).toBe('expert');
    expect(getTrailDifficulty('cdt')).toBe('expert');
  });
});
