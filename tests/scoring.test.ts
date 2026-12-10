import { describe, it, expect } from 'vitest';
import { createInnings, applyOutcome, formatOvers, currentRunRate, requiredRunRate } from '../src/core/scoring';
import type { DeliveryOutcome } from '../src/core/types';

function legal(runs: number, boundary: 4|6|null = null): DeliveryOutcome {
  return { runs, extraType: 'none', extraRuns: 0, wicket: null, isLegal: true, boundary, commentary: '', ballLabel: String(runs) };
}

describe('scoring', () => {
  it('adds runs and legal balls', () => {
    let inn = createInnings('pak', 'ind', 2);
    inn = applyOutcome(inn, legal(4, 4));
    expect(inn.runs).toBe(4);
    expect(inn.legalBalls).toBe(1);
    expect(inn.battingCard[0].fours).toBe(1);
  });

  it('rotates strike on odd run', () => {
    let inn = createInnings('pak', 'ind', 2);
    const strikerBefore = inn.strikerIndex;
    inn = applyOutcome(inn, legal(1));
    expect(inn.strikerIndex).not.toBe(strikerBefore);
  });

  it('completes over after 6 legal balls and rotates strike', () => {
    let inn = createInnings('pak', 'ind', 2);
    const strikerBefore = inn.strikerIndex;
    for (let i=0;i<6;i++) inn = applyOutcome(inn, legal(0));
    expect(formatOvers(inn.legalBalls)).toBe('1.0');
    expect(inn.strikerIndex).not.toBe(strikerBefore); // rotated at over end
    expect(inn.overBalls.length).toBe(0);
  });

  it('wide adds extra and does not count as legal', () => {
    let inn = createInnings('pak', 'ind', 2);
    inn = applyOutcome(inn, { runs:0, extraType:'wide', extraRuns:0, wicket:null, isLegal:false, boundary:null, commentary:'', ballLabel:'Wd' });
    expect(inn.runs).toBe(1);
    expect(inn.legalBalls).toBe(0);
  });

  it('noball adds extra and does not count as legal', () => {
    let inn = createInnings('pak', 'ind', 2);
    inn = applyOutcome(inn, { runs:2, extraType:'noball', extraRuns:0, wicket:null, isLegal:false, boundary:null, commentary:'', ballLabel:'Nb' });
    expect(inn.runs).toBe(3); // 1 nb + 2 runs
    expect(inn.legalBalls).toBe(0);
  });

  it('wicket increments wickets', () => {
    let inn = createInnings('pak', 'ind', 2);
    inn = applyOutcome(inn, { runs:0, extraType:'none', extraRuns:0, wicket:'bowled', isLegal:true, boundary:null, commentary:'', ballLabel:'W' });
    expect(inn.wickets).toBe(1);
    expect(inn.legalBalls).toBe(1);
  });

  it('innings completes at 10 wickets', () => {
    let inn = createInnings('pak', 'ind', 5);
    for (let i=0;i<10;i++) {
      if (inn.isComplete) break;
      inn = applyOutcome(inn, { runs:0, extraType:'none', extraRuns:0, wicket:'bowled', isLegal:true, boundary:null, commentary:'', ballLabel:'W' });
    }
    expect(inn.wickets).toBe(10);
    expect(inn.isComplete).toBe(true);
  });

  it('run rates compute', () => {
    expect(currentRunRate(30, 30)).toBeCloseTo(6);
    expect(requiredRunRate(61, 30, 30, 10)).toBeCloseTo(6.2, 1);
  });
});
