import { TEAMS } from '../core/teams';
import type { MatchConfig, MatchMode, Difficulty } from '../core/types';

export function mountSetup(onStart: (config: MatchConfig) => void, onBack: () => void, mode: MatchMode = 'quick'): HTMLElement {
  const s = document.createElement('div');
  let team1 = TEAMS[0].id;
  let team2 = TEAMS[1].id;
  let overs = 5;
  let difficulty: Difficulty = 'medium';
  let playerTeam = TEAMS[0].id;

  const render = () => {
    const t1 = TEAMS.find(t=>t.id===team1)!;
    const t2 = TEAMS.find(t=>t.id===team2)!;
    s.innerHTML = `
      <div class="row" style="justify-content:space-between;align-items:flex-start;">
        <div><h2 class="h2">Match Setup</h2><p class="sub">${mode === 'tournament' ? 'Tournament match configuration' : mode === 'quick' ? 'Quick Match - pick your teams and play' : 'Configure your match'}</p></div>
        <button class="secondary small" id="s-back">← Back</button>
      </div>
      <div class="setup-wrap">
        <div class="panel team-card" style="border-top:4px solid ${t1.color}">
          <div class="team-emblem">${t1.emblem}</div>
          <div class="team-name" style="color:${t1.color}">${t1.name}</div>
          <div class="team-meta">${t1.shortName} • 11 Players</div>
          <div class="row" style="margin-top:8px;">
            <button class="small secondary" id="t1-prev">◀</button>
            <button class="small secondary" id="t1-next">▶</button>
          </div>
        </div>
        <div class="vs">VS</div>
        <div class="panel team-card" style="border-top:4px solid ${t2.color}">
          <div class="team-emblem">${t2.emblem}</div>
          <div class="team-name" style="color:${t2.color}">${t2.name}</div>
          <div class="team-meta">${t2.shortName} • 11 Players</div>
          <div class="row" style="margin-top:8px;">
            <button class="small secondary" id="t2-prev">◀</button>
            <button class="small secondary" id="t2-next">▶</button>
          </div>
        </div>
      </div>

      <div class="row" style="gap:32px; margin-top:18px; flex-wrap:wrap;">
        <div class="option-group">
          <div class="option-label">Overs</div>
          <div class="seg" id="overs-seg">
            ${[2,5,10,20].map(o=>`<button class="${o===overs?'selected':''}" data-o="${o}">${o} Ov</button>`).join('')}
          </div>
        </div>
        <div class="option-group">
          <div class="option-label">Difficulty</div>
          <div class="seg" id="diff-seg">
            ${(['easy','medium','hard'] as Difficulty[]).map(d=>`<button class="${d===difficulty?'selected':''}" data-d="${d}">${d[0].toUpperCase()+d.slice(1)}</button>`).join('')}
          </div>
        </div>
        <div class="option-group">
          <div class="option-label">Your Team</div>
          <div class="seg" id="pt-seg">
            <button class="${playerTeam===team1?'selected':''}" data-pt="${team1}">${t1.shortName}</button>
            <button class="${playerTeam===team2?'selected':''}" data-pt="${team2}">${t2.shortName}</button>
          </div>
        </div>
      </div>
      <div class="setup-bottom">
        <div class="error-msg" id="setup-err"></div>
        <div class="row">
          <button class="secondary" id="s-back2">Back</button>
          <button class="primary" id="s-start">START MATCH 🏏</button>
        </div>
      </div>
    `;

    const q = (id: string) => s.querySelector<HTMLButtonElement>(`#${id}`)!;
    q('s-back').onclick = onBack;
    q('s-back2').onclick = onBack;
    const cycle = (which: 1|2, dir: number) => {
      const ids = TEAMS.map(t=>t.id);
      if (which===1) { let i=ids.indexOf(team1); i=(i+dir+ids.length)%ids.length; team1=ids[i]; if (playerTeam!==team1 && playerTeam!==team2) playerTeam=team1; }
      else { let i=ids.indexOf(team2); i=(i+dir+ids.length)%ids.length; team2=ids[i]; if (playerTeam!==team1 && playerTeam!==team2) playerTeam=team2; }
      if (playerTeam!==team1 && playerTeam!==team2) playerTeam=team1;
      render();
    };
    q('t1-prev').onclick = ()=>cycle(1,-1); q('t1-next').onclick=()=>cycle(1,1);
    q('t2-prev').onclick = ()=>cycle(2,-1); q('t2-next').onclick=()=>cycle(2,1);

    s.querySelectorAll<HTMLButtonElement>('#overs-seg button').forEach(b=> b.onclick = ()=>{ overs = Number(b.dataset.o); render(); });
    s.querySelectorAll<HTMLButtonElement>('#diff-seg button').forEach(b=> b.onclick = ()=>{ difficulty = b.dataset.d as Difficulty; render(); });
    s.querySelectorAll<HTMLButtonElement>('#pt-seg button').forEach(b=> b.onclick = ()=>{ playerTeam = b.dataset.pt!; render(); });

    q('s-start').onclick = () => {
      const err = s.querySelector<HTMLElement>('#setup-err')!;
      if (team1 === team2) { err.textContent = 'Please select two different teams.'; return; }
      err.textContent = '';
      onStart({ mode, team1Id: team1, team2Id: team2, oversLimit: overs, difficulty, playerTeamId: playerTeam });
    };
  };
  render();
  (s as any).setMode = (_m: MatchMode) => {}; // placeholder
  (s as any).setDefaults = (cfg: Partial<MatchConfig>) => {
    if (cfg.team1Id) team1 = cfg.team1Id;
    if (cfg.team2Id) team2 = cfg.team2Id;
    if (cfg.oversLimit) overs = cfg.oversLimit;
    if (cfg.difficulty) difficulty = cfg.difficulty;
    if (cfg.playerTeamId) playerTeam = cfg.playerTeamId;
    render();
  };
  return s;
}

