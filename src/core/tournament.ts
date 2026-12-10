import type { TournamentState, TeamId } from './types';
import { createRng } from './rng';
import { simulateMatchScore } from './matchEngine';
import { getTeam } from './teams';

export function createTournament(playerTeamId: TeamId, allTeamIds: TeamId[]): TournamentState {
  // pick 4 teams including player
  const others = allTeamIds.filter(id => id !== playerTeamId);
  const rng = createRng();
  const picked = [playerTeamId];
  while (picked.length < 4 && others.length > 0) {
    const idx = Math.floor(rng.next() * others.length);
    picked.push(others.splice(idx,1)[0]);
  }
  // shuffle
  for (let i=picked.length-1;i>0;i--){ const j=Math.floor(rng.next()*(i+1)); [picked[i],picked[j]]=[picked[j],picked[i]]; }
  return {
    teams: picked,
    playerTeamId,
    semis: [ { a: picked[0], b: picked[1] }, { a: picked[2], b: picked[3] } ],
    stage: 'semi1',
  };
}

export function getNextTournamentMatch(t: TournamentState): { a: TeamId; b: TeamId; stage: 'semi1'|'semi2'|'final' } | null {
  if (t.stage === 'semi1') return { ...t.semis[0], stage: 'semi1' };
  if (t.stage === 'semi2') return { ...t.semis[1], stage: 'semi2' };
  if (t.stage === 'final' && t.final) return { ...t.final, stage: 'final' };
  return null;
}

export function isPlayerMatch(t: TournamentState): boolean {
  const m = getNextTournamentMatch(t);
  if (!m) return false;
  return m.a === t.playerTeamId || m.b === t.playerTeamId;
}

export function recordTournamentResult(t: TournamentState, winnerId: TeamId, scoreA: string, scoreB: string): TournamentState {
  const next = { ...t, semis: t.semis.map(s=>({...s})) as TournamentState['semis'], final: t.final ? { ...t.final } : undefined };
  if (next.stage === 'semi1') {
    next.semis[0].winnerId = winnerId; next.semis[0].scoreA = scoreA; next.semis[0].scoreB = scoreB;
    next.stage = 'semi2';
  } else if (next.stage === 'semi2') {
    next.semis[1].winnerId = winnerId; next.semis[1].scoreA = scoreA; next.semis[1].scoreB = scoreB;
    next.final = { a: next.semis[0].winnerId!, b: next.semis[1].winnerId! };
    next.stage = 'final';
  } else if (next.stage === 'final' && next.final) {
    next.final.winnerId = winnerId; next.final.scoreA = scoreA; next.final.scoreB = scoreB;
    next.stage = 'complete';
  }
  return next;
}

export function simulateTournamentMatch(t: TournamentState, oversLimit: number): { winnerId: TeamId; scoreA: string; scoreB: string } {
  const m = getNextTournamentMatch(t)!;
  const rng = createRng();
  const res = simulateMatchScore(m.a, m.b, oversLimit, rng);
  // ensure not tie for tournament
  if (res.aRuns === res.bRuns) res.aRuns += 1;
  const winnerId = res.aRuns >= res.bRuns ? m.a : m.b;
  return { winnerId, scoreA: `${res.aRuns}/${res.aWkts}`, scoreB: `${res.bRuns}/${res.bWkts}` };
}

export function tournamentChampion(t: TournamentState): TeamId | null {
  return t.stage === 'complete' ? t.final?.winnerId ?? null : null;
}
