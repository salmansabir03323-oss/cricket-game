export type TeamId = string;
export type Difficulty = 'easy' | 'medium' | 'hard';
export type MatchMode = 'quick' | 'tournament' | 'practice';
export type ShotType = 'defend' | 'drive' | 'loft' | 'power';
export type Direction = 'left' | 'straight' | 'right';
export type DeliveryType = 'fast' | 'medium' | 'spin' | 'yorker' | 'bouncer' | 'swing';
export type Aim = 'left' | 'middle' | 'right';
export type Timing = 'too_early' | 'early' | 'good' | 'perfect' | 'late' | 'too_late' | 'miss';
export type WicketKind = 'bowled' | 'caught' | 'lbw' | 'runout' | null;
export type ExtraType = 'none' | 'wide' | 'noball';

export interface Player { id: string; name: string; batting: number; bowling: number; role: 'batsman'|'bowler'|'allrounder'; }
export interface Team { id: TeamId; name: string; shortName: string; color: string; secondary: string; emblem: string; players: Player[]; }

export interface MatchConfig {
  mode: MatchMode;
  team1Id: TeamId;
  team2Id: TeamId;
  oversLimit: number;
  difficulty: Difficulty;
  playerTeamId: TeamId; // which team human controls
  practiceType?: 'batting' | 'bowling';
}

export interface BowlingChoice { type: DeliveryType; aim: Aim; accuracy: number; } // accuracy 0-1 from meter
export interface BattingChoice { shot: ShotType; direction: Direction; timing: Timing; }

export interface DeliveryOutcome {
  runs: number;
  extraType: ExtraType;
  extraRuns: number;
  wicket: WicketKind;
  wicketPlayerId?: string;
  isLegal: boolean;
  boundary: 4|6|null;
  commentary: string;
  ballLabel: string; // for over display
}

export interface BatterCard { playerId: string; name: string; runs: number; balls: number; fours: number; sixes: number; out: boolean; }
export interface BowlerCard { playerId: string; name: string; balls: number; runs: number; wickets: number; }

export interface InningsState {
  battingTeamId: TeamId; bowlingTeamId: TeamId;
  runs: number; wickets: number; legalBalls: number;
  oversLimit: number;
  strikerIndex: number; nonStrikerIndex: number; nextBatsmanIndex: number;
  bowlerIndex: number;
  overBalls: string[];
  battingCard: BatterCard[];
  bowlingCard: BowlerCard[];
  isComplete: boolean;
  freeHit: boolean;
}

export type MatchPhase =
  | 'TOSS'
  | 'INNINGS_BREAK'
  | 'AWAITING_BOWLING'
  | 'BALL_RUNNING'
  | 'AWAITING_BATTING'
  | 'RESOLVING'
  | 'DELIVERY_COMPLETE'
  | 'MATCH_COMPLETE'
  | 'PAUSED';

export interface PendingDelivery {
  bowling: BowlingChoice;
  batting?: BattingChoice;
}

export interface MatchResult {
  winnerTeamId: TeamId | null;
  winMargin: string;
  summary: string;
  topScorer: { name: string; runs: number } | null;
  bestBowler: { name: string; wickets: number; runs: number } | null;
  playerOfMatch: string;
  inningsScores: { teamId: TeamId; runs: number; wickets: number; overs: string }[];
}

export interface MatchState {
  config: MatchConfig;
  innings: [InningsState, InningsState | null];
  currentInnings: 0 | 1;
  phase: MatchPhase;
  phaseBeforePause?: MatchPhase;
  target: number | null;
  result: MatchResult | null;
  rngSeed: number;
  pendingDelivery: PendingDelivery | null;
  lastOutcome: DeliveryOutcome | null;
  commentary: string[];
  tossWinnerId?: TeamId;
  tossDecision?: 'bat' | 'bowl';
}

export interface Settings {
  sound: boolean;
  music: boolean;
  graphics: 'low' | 'medium' | 'high';
  animation: 'normal' | 'slow';
  difficulty: Difficulty;
}

export interface TournamentState {
  teams: TeamId[]; // 4
  playerTeamId: TeamId;
  semis: Array<{ a: TeamId; b: TeamId; winnerId?: TeamId; scoreA?: string; scoreB?: string }>;
  final?: { a: TeamId; b: TeamId; winnerId?: TeamId; scoreA?: string; scoreB?: string };
  stage: 'semi1' | 'semi2' | 'final' | 'complete';
}

