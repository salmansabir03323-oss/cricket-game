import type { InningsState, DeliveryOutcome, MatchState, MatchResult } from './types';
import { getTeam } from './teams';

export function formatOvers(legalBalls: number): string {
  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${overs}.${balls}`;
}

export function currentRunRate(runs: number, legalBalls: number): number {
  if (legalBalls === 0) return 0;
  return (runs / legalBalls) * 6;
}

export function requiredRunRate(target: number, runs: number, legalBalls: number, oversLimit: number): number {
  const ballsRemaining = oversLimit * 6 - legalBalls;
  const runsNeeded = target - runs;
  if (ballsRemaining <= 0) return runsNeeded > 0 ? 99.99 : 0;
  return (runsNeeded / ballsRemaining) * 6;
}

export function createInnings(battingTeamId: string, bowlingTeamId: string, oversLimit: number): InningsState {
  const batTeam = getTeam(battingTeamId);
  const bowlTeam = getTeam(bowlingTeamId);
  return {
    battingTeamId, bowlingTeamId, runs: 0, wickets: 0, legalBalls: 0, oversLimit,
    strikerIndex: 0, nonStrikerIndex: 1, nextBatsmanIndex: 2,
    bowlerIndex: 10, // start with last (a bowler)
    overBalls: [],
    battingCard: batTeam.players.map(p => ({ playerId: p.id, name: p.name, runs: 0, balls: 0, fours: 0, sixes: 0, out: false })),
    bowlingCard: bowlTeam.players.map(p => ({ playerId: p.id, name: p.name, balls: 0, runs: 0, wickets: 0 })),
    isComplete: false,
    freeHit: false,
  };
}

export function cloneInnings(inn: InningsState): InningsState {
  return { ...inn, overBalls: [...inn.overBalls], battingCard: inn.battingCard.map(b=>({...b})), bowlingCard: inn.bowlingCard.map(b=>({...b})) };
}

export function applyOutcome(inn: InningsState, outcome: DeliveryOutcome): InningsState {
  const s = cloneInnings(inn);
  const striker = s.battingCard[s.strikerIndex];
  const bowler = s.bowlingCard[s.bowlerIndex];

  // extras
  if (outcome.extraType === 'wide') {
    s.runs += 1 + outcome.extraRuns;
    bowler.runs += 1 + outcome.extraRuns;
    s.overBalls.push('Wd');
    s.freeHit = false; // wide doesn't set free hit
    return checkCompletion(s, null);
  }
  if (outcome.extraType === 'noball') {
    s.runs += 1 + outcome.runs;
    bowler.runs += 1 + outcome.runs;
    striker.runs += outcome.runs;
    if (outcome.runs === 4) striker.fours++;
    if (outcome.runs === 6) striker.sixes++;
    if (outcome.runs > 0) striker.balls += 1; // faced
    else striker.balls += 1;
    s.overBalls.push('Nb');
    s.freeHit = true;
    // rotate on odd runs
    if (outcome.runs % 2 === 1) swapStrike(s);
    // wicket on noball only runout
    if (outcome.wicket === 'runout') {
      applyWicket(s, outcome);
    }
    return checkCompletion(s, null);
  }

  // legal delivery
  s.legalBalls += 1;
  bowler.balls += 1;
  striker.balls += 1;
  s.runs += outcome.runs;
  bowler.runs += outcome.runs;
  striker.runs += outcome.runs;
  if (outcome.runs === 4) striker.fours++;
  if (outcome.runs === 6) striker.sixes++;
  s.freeHit = false;

  if (outcome.wicket) {
    s.overBalls.push('W');
    applyWicket(s, outcome);
    if (outcome.wicket !== 'runout') bowler.wickets += 1;
  } else {
    s.overBalls.push(outcome.runs === 0 ? '•' : String(outcome.runs));
    if (outcome.runs % 2 === 1) swapStrike(s);
  }

  // over complete
  if (s.legalBalls % 6 === 0 && s.legalBalls > 0 && !s.isComplete) {
    swapStrike(s);
    s.overBalls = [];
    rotateBowler(s);
  }

  return checkCompletion(s, null);
}

function applyWicket(s: InningsState, outcome: DeliveryOutcome) {
  const striker = s.battingCard[s.strikerIndex];
  striker.out = true;
  s.wickets += 1;
  if (s.wickets < 10 && s.nextBatsmanIndex < 11) {
    // new batsman takes strike (runout on odd run? simplified: striker out)
    if (outcome.wicket === 'runout' && outcome.runs % 2 === 1) {
      // non-striker crossed - but simplified: keep non-striker, replace striker
    }
    s.strikerIndex = s.nextBatsmanIndex;
    s.nextBatsmanIndex += 1;
  }
}

function swapStrike(s: InningsState) {
  const tmp = s.strikerIndex;
  s.strikerIndex = s.nonStrikerIndex;
  s.nonStrikerIndex = tmp;
}

function rotateBowler(s: InningsState) {
  const bowlTeam = getTeam(s.bowlingTeamId);
  // pick next bowler from back (bowlers/allrounders) who is not same
  const candidates: number[] = [];
  for (let i = bowlTeam.players.length - 1; i >= 0; i--) {
    const role = bowlTeam.players[i].role;
    if ((role === 'bowler' || role === 'allrounder') && i !== s.bowlerIndex) candidates.push(i);
  }
  if (candidates.length === 0) return;
  // rotate deterministically by over count
  const overNum = Math.floor(s.legalBalls / 6);
  s.bowlerIndex = candidates[overNum % candidates.length];
}

function checkCompletion(s: InningsState, _target: number | null): InningsState {
  if (s.wickets >= 10 || s.legalBalls >= s.oversLimit * 6) {
    s.isComplete = true;
  }
  return s;
}

export function isChaseComplete(state: MatchState): boolean {
  if (state.currentInnings !== 1 || state.target === null) return false;
  const inn = state.innings[1];
  if (!inn) return false;
  return inn.runs >= state.target;
}

export function buildResult(state: MatchState): MatchResult {
  const inn1 = state.innings[0];
  const inn2 = state.innings[1]!;
  const t1 = getTeam(inn1.battingTeamId);
  const t2 = getTeam(inn2.battingTeamId);
  let winnerTeamId: string | null = null;
  let winMargin = '';
  if (inn2.runs >= (state.target ?? 0)) {
    winnerTeamId = inn2.battingTeamId;
    const wkts = 10 - inn2.wickets;
    winMargin = `${wkts} wicket${wkts !== 1 ? 's' : ''}`;
  } else if (inn1.runs > inn2.runs) {
    winnerTeamId = inn1.battingTeamId;
    const runs = inn1.runs - inn2.runs;
    winMargin = `${runs} run${runs !== 1 ? 's' : ''}`;
  } else {
    winnerTeamId = null;
    winMargin = 'Tie';
  }

  const allBatters = [...inn1.battingCard, ...inn2.battingCard];
  const top = allBatters.reduce((a,b) => b.runs > a.runs ? b : a, allBatters[0]);
  const allBowlers = [...inn1.bowlingCard, ...inn2.bowlingCard].filter(b=>b.balls>0);
  const best = allBowlers.reduce((a,b) => (b.wickets > a.wickets || (b.wickets===a.wickets && b.runs < a.runs)) ? b : a, allBowlers[0] || {name:'-',wickets:0,runs:0});
  const winnerName = winnerTeamId ? getTeam(winnerTeamId).name : 'Nobody';
  const summary = winnerTeamId ? `${winnerName} won by ${winMargin}` : 'Match tied';

  return {
    winnerTeamId, winMargin, summary,
    topScorer: top ? { name: top.name, runs: top.runs } : null,
    bestBowler: best ? { name: best.name, wickets: best.wickets, runs: best.runs } : null,
    playerOfMatch: top?.name ?? 'N/A',
    inningsScores: [
      { teamId: inn1.battingTeamId, runs: inn1.runs, wickets: inn1.wickets, overs: formatOvers(inn1.legalBalls) },
      { teamId: inn2.battingTeamId, runs: inn2.runs, wickets: inn2.wickets, overs: formatOvers(inn2.legalBalls) },
    ],
  };
}
