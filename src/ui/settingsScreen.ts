import type { Settings, Difficulty } from '../core/types';

export function mountSettings(get: () => Settings, set: (s: Partial<Settings>) => void, onBack: () => void): HTMLElement {
  const s = document.createElement('div');
  const render = () => {
    const st = get();
    s.innerHTML = `
      <div class="row" style="justify-content:space-between;">
        <div><h2 class="h2">Settings</h2><p class="sub">Customize your game. Settings are saved automatically.</p></div>
        <button class="secondary small" id="set-back">← Back</button>
      </div>
      <div class="panel settings-box">
        <div class="setting-row"><div class="label">Sound Effects</div><button class="small ${st.sound?'primary':'secondary'}" id="set-sound">${st.sound?'ON':'OFF'}</button></div>
        <div class="setting-row"><div class="label">Music</div><button class="small ${st.music?'primary':'secondary'}" id="set-music">${st.music?'ON':'OFF'}</button></div>
        <div class="setting-row"><div class="label">Graphics Quality</div>
          <div class="seg">${(['low','medium','high'] as const).map(g=>`<button class="small ${st.graphics===g?'selected':''}" data-gfx="${g}">${g.toUpperCase()}</button>`).join('')}</div>
        </div>
        <div class="setting-row"><div class="label">Animation Speed</div>
          <div class="seg">${(['normal','slow'] as const).map(a=>`<button class="small ${st.animation===a?'selected':''}" data-anim="${a}">${a.toUpperCase()}</button>`).join('')}</div>
        </div>
        <div class="setting-row"><div class="label">Default Difficulty</div>
          <div class="seg">${(['easy','medium','hard'] as Difficulty[]).map(d=>`<button class="small ${st.difficulty===d?'selected':''}" data-diff="${d}">${d.toUpperCase()}</button>`).join('')}</div>
        </div>
      </div>
      <div style="text-align:center;margin-top:16px;"><button class="secondary" id="set-back2">Back</button></div>
    `;
    s.querySelector<HTMLButtonElement>('#set-back')!.onclick = onBack;
    s.querySelector<HTMLButtonElement>('#set-back2')!.onclick = onBack;
    s.querySelector<HTMLButtonElement>('#set-sound')!.onclick = () => { set({ sound: !get().sound }); render(); };
    s.querySelector<HTMLButtonElement>('#set-music')!.onclick = () => { set({ music: !get().music }); render(); };
    s.querySelectorAll<HTMLButtonElement>('[data-gfx]').forEach(b=> b.onclick = ()=>{ set({ graphics: b.dataset.gfx as any }); render(); });
    s.querySelectorAll<HTMLButtonElement>('[data-anim]').forEach(b=> b.onclick = ()=>{ set({ animation: b.dataset.anim as any }); render(); });
    s.querySelectorAll<HTMLButtonElement>('[data-diff]').forEach(b=> b.onclick = ()=>{ set({ difficulty: b.dataset.diff as any }); render(); });
  };
  render();
  (s as any).refresh = render;
  return s;
}
