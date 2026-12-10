import type { TournamentState } from '../core/types';
import { getTeam } from '../core/teams';
import { getNextTournamentMatch, isPlayerMatch, tournamentChampion } from '../core/tournament';

export function mountTournament(onPlay: () => void, onSim: () => void, onBack: () => void): HTMLElement {
  const s = document.createElement('div');
  s.innerHTML = `
    <div class="row" style="justify-content:space-between;">
      <div><h2 class="h2">Tournament</h2><p class="sub">4-team knockout. Win the semi-final to reach the final.</p></div>
      <button class="secondary small" id="tour-back">← Back</button>
    </div>
    <div class="bracket" id="bracket"></div>
    <div style="text-align:center; margin-top:24px;" id="tour-actions"></div>
    <div style="text-align:center; margin-top:12px; color:#b8c7bc;" id="tour-msg"></div>
  `;
  s.querySelector<HTMLButtonElement>('#tour-back')!.onclick = onBack;
  (s as any).render = (t: TournamentState) => {
    const bracket = s.querySelector<HTMLElement>('#bracket')!;
    const teamName = (id?: string) => id ? getTeam(id).name : 'TBD';
    const teamCls = (id?: string, win?: string) => (id && win === id) ? 'winner' : '';
    const semi = (m: any, title: string) => `
      <div class="bracket-match">
        <div class="bm-title">${title}</div>
        <div class="bm-team ${teamCls(m.a, m.winnerId)}"><span>${teamName(m.a)}</span><span>${m.scoreA ?? ''}</span></div>
        <div class="bm-team ${teamCls(m.b, m.winnerId)}"><span>${teamName(m.b)}</span><span>${m.scoreB ?? ''}</span></div>
      </div>`;
    const final = t.final ? semi(t.final, 'Final') : `<div class="bracket-match bracket-final"><div class="bm-title">Final</div><div class="bm-team"><span>TBD</span></div><div class="bm-team"><span>TBD</span></div></div>`;
    bracket.innerHTML = `
      <div class="bracket-col">${semi(t.semis[0],'Semi Final 1')}${semi(t.semis[1],'Semi Final 2')}</div>
      <div style="font-size:28px;color:#f5c542;">▶</div>
      <div class="bracket-col">${final}</div>
    `;
    const actions = s.querySelector<HTMLElement>('#tour-actions')!;
    const msg = s.querySelector<HTMLElement>('#tour-msg')!;
    const champ = tournamentChampion(t);
    if (champ) {
      actions.innerHTML = `<div style="font-size:24px;color:#f5c542;font-weight:900;margin-bottom:12px;">🏆 Champion: ${getTeam(champ).name}!</div><button class="secondary" id="tour-done">Back to Menu</button>`;
      actions.querySelector<HTMLButtonElement>('#tour-done')!.onclick = onBack;
      msg.textContent = champ === t.playerTeamId ? 'Congratulations! You won the tournament!' : 'Tournament complete. Better luck next time!';
      return;
    }
    const next = getNextTournamentMatch(t);
    if (next) {
      const playerIn = isPlayerMatch(t);
      const label = next.stage === 'final' ? 'Final' : next.stage === 'semi1' ? 'Semi Final 1' : 'Semi Final 2';
      if (playerIn) {
        actions.innerHTML = `<button class="primary" id="tour-play">PLAY ${label.toUpperCase()}</button>`;
        actions.querySelector<HTMLButtonElement>('#tour-play')!.onclick = onPlay;
        msg.textContent = `${label}: ${getTeam(next.a).name} vs ${getTeam(next.b).name} — Your match!`;
      } else {
        actions.innerHTML = `<button class="primary" id="tour-sim">SIMULATE ${label.toUpperCase()}</button>`;
        actions.querySelector<HTMLButtonElement>('#tour-sim')!.onclick = onSim;
        msg.textContent = `${label}: ${getTeam(next.a).name} vs ${getTeam(next.b).name} (AI match)`;
      }
    }
  };
  return s;
}
