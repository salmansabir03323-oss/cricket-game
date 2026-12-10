import { describe, it, expect } from 'vitest';
import { resolveDelivery } from '../src/core/rules';
import { RNG } from '../src/core/rng';

describe('rules', () => {
  it('perfect drive usually makes contact / runs', () => {
    let positive = 0;
    for (let i=0;i<80;i++) {
      const out = resolveDelivery({
        batting: { shot:'drive', direction:'straight', timing:'perfect' },
        bowling: { type:'medium', aim:'middle', accuracy:0.8 },
        difficulty:'medium', batterSkill:75, bowlerSkill:60, rng: new RNG(i*100+1), freeHit:false
      });
      if (out.wicket === null && out.extraType === 'none') positive++;
    }
    expect(positive).toBeGreaterThan(40);
  });

  it('miss timing can produce wicket or dot', () => {
    let wickets = 0; let dotsOrWickets = 0;
    for (let i=0;i<120;i++) {
      const out = resolveDelivery({
        batting: { shot:'power', direction:'straight', timing:'miss' },
        bowling: { type:'yorker', aim:'middle', accuracy:0.9 },
        difficulty:'hard', batterSkill:55, bowlerSkill:85, rng: new RNG(i+7), freeHit:false
      });
      if (out.wicket) wickets++;
      if (out.runs === 0) dotsOrWickets++;
    }
    expect(dotsOrWickets).toBeGreaterThan(60);
  });

  it('poor accuracy can produce wide', () => {
    let wides = 0;
    for (let i=0;i<200;i++) {
      const out = resolveDelivery({
        batting: { shot:'defend', direction:'straight', timing:'good' },
        bowling: { type:'fast', aim:'left', accuracy:0.1 },
        difficulty:'medium', batterSkill:60, bowlerSkill:60, rng: new RNG(i+33), freeHit:false
      });
      if (out.extraType === 'wide') wides++;
    }
    expect(wides).toBeGreaterThan(5);
  });
});
