import type { BattingChoice, BowlingChoice, DeliveryOutcome, Difficulty, Timing } from './types';
import { TIMING_CONTACT, TIMING_POWER, SHOT_BASE_POWER, SHOT_ELEVATION, DELIVERY_WICKET_MOD } from './constants';
import { RNG } from './rng';

export interface ResolveInput {
  batting: BattingChoice;
  bowling: BowlingChoice;
  difficulty: Difficulty;
  batterSkill: number; // 0-100
  bowlerSkill: number; // 0-100
  rng: RNG;
  freeHit: boolean;
}

function clamp(v: number, a: number, b: number) { return Math.max(a, Math.min(b, v)); }

export function resolveDelivery(input: ResolveInput): DeliveryOutcome {
  const { batting, bowling, difficulty, batterSkill, bowlerSkill, rng, freeHit } = input;
  const timing = batting.timing;

  // Wide / no-ball from poor accuracy
  if (bowling.accuracy < 0.25 && rng.chance(0.35)) {
    return { runs: 0, extraType: 'wide', extraRuns: 0, wicket: null, isLegal: false, boundary: null, commentary: 'Wide ball! Extra run awarded.', ballLabel: 'Wd' };
  }
  if (bowling.accuracy < 0.20 && rng.chance(0.25)) {
    // no-ball, but still playable
    const batRuns = contactRuns(batting, bowling, difficulty, batterSkill, bowlerSkill, rng);
    return { runs: batRuns.runs, extraType: 'noball', extraRuns: 0, wicket: null, isLegal: false, boundary: batRuns.boundary, commentary: `No ball! ${batRuns.runs > 0 ? batRuns.runs + ' run(s) on the free hit delivery.' : 'No runs off it.'}`, ballLabel: 'Nb' };
  }

  const diffMod = difficulty === 'easy' ? 0.08 : difficulty === 'hard' ? -0.08 : 0;
  const skillMod = (batterSkill - bowlerSkill) / 400; // small
  const contactProb = clamp((TIMING_CONTACT[timing] ?? 0.1) + diffMod + skillMod - (bowling.accuracy > 0.85 ? 0.05 : 0), 0.05, 0.99);

  const contacted = rng.chance(contactProb);

  if (!contacted) {
    // miss
    const wicketChance = (0.25 + (DELIVERY_WICKET_MOD[bowling.type] - 1) * 0.25) * (bowling.accuracy > 0.7 ? 1.1 : 0.8);
    const bowledBias = (bowling.type === 'yorker' || bowling.aim === 'middle') ? 0.15 : 0;
    if (!freeHit && rng.chance(wicketChance + bowledBias)) {
      const kind = rng.chance(0.7 + bowledBias) ? 'bowled' : (rng.chance(0.5) ? 'lbw' : 'caught');
      // LBW only somewhat plausible on certain deliveries
      const finalKind = kind === 'lbw' && bowling.aim !== 'middle' ? 'bowled' : kind;
      return { runs: 0, extraType: 'none', extraRuns: 0, wicket: finalKind, isLegal: true, boundary: null, commentary: wicketComment(finalKind, bowling.type), ballLabel: 'W' };
    }
    return { runs: 0, extraType: 'none', extraRuns: 0, wicket: null, isLegal: true, boundary: null, commentary: missComment(bowling.type), ballLabel: '0' };
  }

  return contactRuns(batting, bowling, difficulty, batterSkill, bowlerSkill, rng, freeHit);
}

function contactRuns(batting: BattingChoice, bowling: BowlingChoice, difficulty: Difficulty, batterSkill: number, bowlerSkill: number, rng: RNG, freeHit = false): DeliveryOutcome {
  const timing = batting.timing;
  const powerBase = (SHOT_BASE_POWER[batting.shot] ?? 0.5) * (TIMING_POWER[timing] ?? 0.5);
  const skillMod = (batterSkill - 60) / 200;
  const bowlMod = (bowlerSkill - 60) / 250;
  const aimMismatch = (batting.direction === 'left' && bowling.aim === 'right') || (batting.direction === 'right' && bowling.aim === 'left') ? 0.12 : 0;
  const power = clamp(powerBase + skillMod - bowlMod + aimMismatch + (rng.next() - 0.5) * 0.15, 0, 1.2);
  const elevation = clamp((SHOT_ELEVATION[batting.shot] ?? 0.3) * (timing === 'perfect' ? 0.9 : 1.1) + (rng.next() - 0.5) * 0.15, 0, 1.2);

  // catch risk on lofted mishits
  if (!freeHit && elevation > 0.6 && timing !== 'perfect') {
    const catchChance = 0.28 + (difficulty === 'hard' ? 0.08 : difficulty === 'easy' ? -0.08 : 0) + (bowling.type === 'bouncer' ? 0.08 : 0);
    if (rng.chance(catchChance)) {
      return { runs: 0, extraType: 'none', extraRuns: 0, wicket: 'caught', isLegal: true, boundary: null, commentary: 'Caught! Mistimed shot goes straight to the fielder.', ballLabel: 'W' };
    }
  }

  // boundary / runs
  let runs = 0;
  let boundary: 4|6|null = null;
  if (power > 0.92 && elevation < 0.75) { runs = 4; boundary = 4; }
  else if (power > 0.95 && elevation >= 0.75) { runs = 6; boundary = 6; }
  else if (power > 0.78) { runs = rng.chance(0.55) ? 4 : 2; boundary = runs === 4 ? 4 : null; }
  else if (power > 0.58) { runs = rng.chance(0.35) ? 2 : 1; }
  else if (power > 0.35) { runs = rng.chance(0.55) ? 1 : 0; }
  else { runs = 0; }

  // small chance of 3
  if (runs === 2 && rng.chance(0.12)) runs = 3;

  // run out chance on 2/3
  if (!freeHit && (runs === 2 || runs === 3) && rng.chance(difficulty === 'easy' ? 0.04 : 0.08)) {
    return { runs: 0, extraType: 'none', extraRuns: 0, wicket: 'runout', isLegal: true, boundary: null, commentary: 'Run out! A risky run and the fielder hits the stumps.', ballLabel: 'W' };
  }

  // defend tends to dot/single
  if (batting.shot === 'defend') {
    if (runs > 1) runs = rng.chance(0.7) ? 1 : 0;
    boundary = null;
  }

  const commentary = runs === 6 ? 'SIX! Smashed over the boundary!' :
    runs === 4 ? 'FOUR! Beautiful shot to the boundary.' :
    runs === 0 ? dotComment(batting.shot) :
    `${runs} run${runs>1?'s':''} taken.`;

  return { runs, extraType: 'none', extraRuns: 0, wicket: null, isLegal: true, boundary, commentary, ballLabel: String(runs) };
}

function wicketComment(kind: string, delivery: string): string {
  if (kind === 'bowled') return `Bowled! The ${delivery} delivery crashes into the stumps.`;
  if (kind === 'lbw') return 'LBW! Plumb in front, the umpire raises the finger.';
  if (kind === 'caught') return 'Caught! Edged and taken safely.';
  return 'Out!';
}
function missComment(delivery: string): string {
  const lines = [`Beaten by the ${delivery} ball.`, 'Swing and a miss!', 'Good delivery, no contact.', 'Defended awkwardly, no run.'];
  return lines[Math.floor(Math.random()*lines.length)];
}
function dotComment(shot: string): string {
  const lines = [`Solid ${shot}, but no run.`, 'Blocked into the field. Dot ball.', 'Good fielding, no run.', 'Straight to the fielder.'];
  return lines[Math.floor(Math.random()*lines.length)];
}
