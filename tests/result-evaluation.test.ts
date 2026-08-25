import { describe, expect, it } from 'vitest';
import { resultEvaluation } from '../src/ui/result-evaluation';

describe('resultEvaluation', () => {
  it.each([[1, 'Great!'], [2, 'Excellent!'], [3, 'Perfect!']] as const)('maps %i star(s) to %s', (stars, message) => {
    expect(resultEvaluation(stars)).toBe(message);
  });

  it('returns no evaluation when no star was awarded', () => {
    expect(resultEvaluation(0)).toBe('');
  });
});
