import type { MatchState, MatchConfig, MatchPhase, BowlingChoice, BattingChoice, Team, Timing } from './types';
import { createInnings, applyOutcome, buildResult, isChaseComplete } from './scoring';
import { resolveDelivery } from './rules';
import { createRng, RNG } from './rng';
import { getTeam } from './teams';

export type MatchEventType = 'state' | 'outcome' | 'inningsEnd' | 'matchEnd';
export type MatchListener = (state: MatchState) => void;

export class MatchEngine {
  state: MatchState;
  rng: RNG;
  private listeners: MatchListener[] = [];

  constructor(config: MatchConfig, seed?: number) {
    this.rng = createRng(seed);
    this.state = this.initialState(config, seed ?? Math.floor(Math.random()*1e9));
  }

  private initialState(config: MatchConfig, seed: number): MatchState {
    return {
      config,
      innings: [createInnings(config.team1Id, config.team2Id, config.oversLimit), null],
      currentInnings: 0,
      phase: 'TOSS',
      target: null,
      result: null,
      rngSeed: seed,
      pendingDelivery: null,
      lastOutcome: null,
      commentary: ['Welcome to Cricket Pro!'],
    };
  }

  onChange(fn: MatchListener) { this.listeners.push(fn); }
  private emit() { this.listeners.forEach(l => l(this.state)); }

  getState() { return this.state; }

  setToss(winnerId: string, decision: 'bat'|'bowl') {
    this.state.tossWinnerId = winnerId;
    this.state.tossDecision = decision;
    // Determine batting first
    const playerChoseBat = (winnerId === this.state.config.playerTeamId && decision === 'bat') ||
      (winnerId !== this.state.config.playerTeamId && decision === 'bowl');
    // Actually compute: if toss winner chooses bat, they bat; if bowl, other bats
    const tossWinner = winnerId;
    const other = this.state.config.team1Id === tossWinner ? this.state.config.team2Id : this.state.config.team1Id;
    const battingFirst = decision === 'bat' ? tossWinner : other;
    const bowlingFirst = battingFirst === this.state.config.team1Id ? this.state.config.team2Id : this.state.config.team1Id;
    this.state.innings[0] = createInnings(battingFirst, bowlingFirst, this.state.config.oversLimit);
    this.state.commentary.unshift(`${getTeam(tossWinner).name} won the toss and chose to ${decision}.`);
    this.emit();
  }

  start() {
    this.state.phase = 'AWAITING_BOWLING';
    this.prepareNextDelivery();
    this.emit();
  }

  currentInnings() { return this.state.innings[this.state.currentInnings]!; }

  isPlayerBatting(): boolean {
    const inn = this.currentInnings();
    return inn.battingTeamId === this.state.config.playerTeamId;
  }
  isPlayerBowling(): boolean {
    const inn = this.currentInnings();
    return inn.bowlingTeamId === this.state.config.playerTeamId;
  }

  prepareNextDelivery() {
    const inn = this.currentInnings();
    if (inn.isComplete) { this.endInnings(); return; }
    this.state.pendingDelivery = null;
    this.state.lastOutcome = null;
    if (this.isPlayerBatting()) {
      // AI bowls automatically, then wait for batting
      const bowling = aiBowling(this.state, this.rng);
      this.state.pendingDelivery = { bowling };
      this.state.phase = 'AWAITING_BATTING';
    } else {
      // player bowls
      this.state.phase = 'AWAITING_BOWLING';
    }
  }

  submitBowling(choice: BowlingChoice) {
    if (this.state.phase !== 'AWAITING_BOWLING') return;
    this.state.pendingDelivery = { bowling: choice };
    // AI will bat on resolve
    this.state.phase = 'BALL_RUNNING';
    this.emit();
  }

  submitBatting(choice: BattingChoice) {
    if (this.state.phase !== 'AWAITING_BATTING' || !this.state.pendingDelivery) return;
    this.state.pendingDelivery.batting = choice;
    this.state.phase = 'BALL_RUNNING';
    this.emit();
  }

  // Called when ball-running animation reaches batting moment for player bowling case
  generateAIBatting(): BattingChoice {
    const inn = this.currentInnings();
    const bowling = this.state.pendingDelivery!.bowling;
    return aiBatting(this.state, bowling, this.rng);
  }

  resolve() {
    if (this.state.phase !== 'BALL_RUNNING' || !this.state.pendingDelivery) return;
    const inn = this.currentInnings();
    const bowling = this.state.pendingDelivery.bowling;
    let batting = this.state.pendingDelivery.batting;
    if (!batting) {
      batting = this.generateAIBatting();
      this.state.pendingDelivery.batting = batting;
    }
    const batter = inn.battingCard[inn.strikerIndex];
    const bowler = inn.bowlingCard[inn.bowlerIndex];
    const batTeam = getTeam(inn.battingTeamId);
    const bowlTeam = getTeam(inn.bowlingTeamId);
    const batterSkill = batTeam.players[inn.strikerIndex]?.batting ?? 60;
    const bowlerSkill = bowlTeam.players[inn.bowlerIndex]?.bowling ?? 60;

    const outcome = resolveDelivery({
      batting, bowling,
      difficulty: this.state.config.difficulty,
      batterSkill, bowlerSkill,
      rng: this.rng,
      freeHit: inn.freeHit,
    });

    this.state.lastOutcome = outcome;
    const updated = applyOutcome(inn, outcome);
    this.state.innings[this.state.currentInnings] = updated;
    this.state.commentary.unshift(outcome.commentary);
    if (this.state.commentary.length > 20) this.state.commentary.length = 20;
    this.state.phase = 'DELIVERY_COMPLETE';
    this.emit();
  }

  next() {
    if (this.state.phase !== 'DELIVERY_COMPLETE') return;
    const inn = this.currentInnings();
    // check chase
    if (isChaseComplete(this.state)) {
      inn.isComplete = true;
      this.endInnings();
      return;
    }
    if (inn.isComplete) {
      this.endInnings();
      return;
    }
    this.prepareNextDelivery();
    this.emit();
  }

  private endInnings() {
    const inn = this.currentInnings();
    inn.isComplete = true;
    if (this.state.currentInnings === 0) {
      this.state.target = inn.runs + 1;
      const batting2 = inn.bowlingTeamId;
      const bowling2 = inn.battingTeamId;
      this.state.innings[1] = createInnings(batting2, bowling2, this.state.config.oversLimit);
      this.state.currentInnings = 1;
      this.state.phase = 'INNINGS_BREAK';
      this.state.commentary.unshift(`Innings break! Target is ${this.state.target}.`);
      this.emit();
    } else {
      this.state.phase = 'MATCH_COMPLETE';
      this.state.result = buildResult(this.state);
      this.state.commentary.unshift(this.state.result.summary);
      this.emit();
    }
  }

  startSecondInnings() {
    if (this.state.phase !== 'INNINGS_BREAK') return;
    this.prepareNextDelivery();
    this.emit();
  }

  pause() {
    if (this.state.phase === 'MATCH_COMPLETE' || this.state.phase === 'PAUSED') return;
    this.state.phaseBeforePause = this.state.phase;
    this.state.phase = 'PAUSED';
    this.emit();
  }
  resume() {
    if (this.state.phase !== 'PAUSED') return;
    this.state.phase = this.state.phaseBeforePause ?? 'AWAITING_BOWLING';
    this.emit();
  }

  restart() {
    const cfg = this.state.config;
    this.rng = createRng();
    this.state = this.initialState(cfg, Math.floor(Math.random()*1e9));
    this.emit();
  }
}

function aiBowling(state: MatchState, rng: RNG): BowlingChoice {
  const diff = state.config.difficulty;
  const types: BowlingChoice['type'][] = ['fast','medium','spin','yorker','bouncer','swing'];
  let type = rng.pick(types);
  const inn = state.innings[state.currentInnings]!;
  const overProgress = inn.legalBalls / (inn.oversLimit * 6);
  if (diff === 'hard') {
    if (overProgress > 0.75) type = rng.pick(['yorker','fast','bouncer','swing']);
    else type = rng.pick(['fast','swing','yorker','spin','medium','bouncer']);
  } else if (diff === 'easy') {
    type = rng.pick(['medium','fast','medium','spin']);
  }
  const aims: BowlingChoice['aim'][] = ['left','middle','right'];
  const aim = diff === 'easy' ? (rng.chance(0.6) ? 'middle' : rng.pick(aims)) : rng.pick(aims);
  const accuracy = diff === 'easy' ? 0.5 + rng.next()*0.3 : diff === 'hard' ? 0.7 + rng.next()*0.3 : 0.55 + rng.next()*0.35;
  return { type, aim, accuracy };
}

function aiBatting(state: MatchState, bowling: BowlingChoice, rng: RNG): BattingChoice {
  const diff = state.config.difficulty;
  const shots: BattingChoice['shot'][] = ['defend','drive','loft','power'];
  let shot: BattingChoice['shot'] = 'drive';
  if (bowling.type === 'yorker' || bowling.type === 'bouncer') shot = rng.chance(0.5) ? 'defend' : 'drive';
  else if (bowling.type === 'spin') shot = rng.pick(['drive','loft','defend','drive']);
  else shot = rng.pick(shots);
  if (diff === 'easy') shot = rng.pick(['defend','drive','defend','loft']);
  if (diff === 'hard' && rng.chance(0.3)) shot = rng.pick(['drive','power','loft']);

  const dirs: BattingChoice['direction'][] = ['left','straight','right'];
  let direction: BattingChoice['direction'] = rng.pick(dirs);
  // sometimes aim away from ball
  if (bowling.aim === 'left') direction = rng.pick(['left','straight','left']);
  if (bowling.aim === 'right') direction = rng.pick(['right','straight','right']);

  const timings: Timing[] = diff === 'hard'
    ? ['perfect','good','good','perfect','early','late']
    : diff === 'easy'
    ? ['early','late','too_early','too_late','good','miss','early']
    : ['good','perfect','early','late','good','too_early','late'];
  const timing = rng.pick(timings);
  return { shot, direction, timing };
}

export function simulateMatchScore(teamAId: string, teamBId: string, oversLimit: number, rng: RNG): { aRuns: number; aWkts: number; bRuns: number; bWkts: number } {
  const a = getTeam(teamAId); const b = getTeam(teamBId);
  const aStrength = a.players.reduce((s,p)=>s+p.batting,0)/11;
  const bStrength = b.players.reduce((s,p)=>s+p.batting,0)/11;
  const base = oversLimit * 7;
  const aRuns = clampInt(Math.round(base + (aStrength-65)*0.6 + (rng.next()-0.5)*oversLimit*4), oversLimit*3, oversLimit*14);
  const bRuns = clampInt(Math.round(base + (bStrength-65)*0.6 + (rng.next()-0.5)*oversLimit*4), oversLimit*3, oversLimit*14);
  const aWkts = clampInt(rng.int(2,9),0,10);
  const bWkts = clampInt(rng.int(2,9),0,10);
  return { aRuns, aWkts, bRuns, bWkts };
}
function clampInt(v:number,a:number,b:number){return Math.max(a,Math.min(b,v));}

