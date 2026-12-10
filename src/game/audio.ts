export class AudioManager {
  private ctx: AudioContext | null = null;
  private _sound = true;
  private _music = false; // music is subtle ambient; default off to be safe
  private musicTimer: number | null = null;
  private masterGain: GainNode | null = null;

  setSound(on: boolean) { this._sound = on; }
  setMusic(on: boolean) { this._music = on; if (!on) this.stopMusic(); else this.startMusic(); }
  get sound() { return this._sound; }
  get music() { return this._music; }

  private ensure() {
    if (!this.ctx) {
      const Ctx = (window.AudioContext || (window as any).webkitAudioContext);
      if (Ctx) {
        this.ctx = new Ctx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.6;
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx?.state === 'suspended') { this.ctx.resume().catch(()=>{}); }
    return this.ctx;
  }

  private beep(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.2, slide = 0) {
    if (!this._sound) return;
    const ctx = this.ensure();
    if (!ctx || !this.masterGain) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq+slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g); g.connect(this.masterGain);
    o.start(); o.stop(ctx.currentTime + dur);
  }

  private noise(dur: number, vol = 0.15) {
    if (!this._sound) return;
    const ctx = this.ensure();
    if (!ctx || !this.masterGain) return;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i=0;i<bufferSize;i++) data[i] = Math.random()*2-1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 1800;
    src.connect(filter); filter.connect(g); g.connect(this.masterGain);
    src.start(); src.stop(ctx.currentTime + dur);
  }

  click() { this.beep(700, 0.06, 'square', 0.08); }
  hit() { this.noise(0.08, 0.25); this.beep(160, 0.12, 'triangle', 0.25, -60); }
  boundary() { this.beep(523, 0.12, 'sine', 0.18); setTimeout(()=>this.beep(784,0.18,'sine',0.18), 100); this.noise(0.4,0.08); }
  six() { this.beep(523,0.1,'sine',0.18); setTimeout(()=>this.beep(659,0.1,'sine',0.18),90); setTimeout(()=>this.beep(988,0.25,'sine',0.2),180); this.noise(0.5,0.1); }
  wicket() { this.noise(0.05,0.3); this.beep(220,0.15,'square',0.15,-120); setTimeout(()=>this.beep(110,0.25,'sawtooth',0.08),80); }
  crowd() { this.noise(0.8, 0.06); }
  over() { this.beep(440,0.08,'sine',0.1); setTimeout(()=>this.beep(660,0.12,'sine',0.1),100); }

  startMusic() {
    if (!this._music || this.musicTimer) return;
    // very subtle ambient pulse; only when music enabled
    const tick = () => {
      if (!this._music) return;
      const ctx = this.ensure();
      if (ctx && this.masterGain && this._sound) {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type='sine'; o.frequency.value = 110;
        g.gain.setValueAtTime(0.015, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime+1.5);
        o.connect(g); g.connect(this.masterGain); o.start(); o.stop(ctx.currentTime+1.5);
      }
      this.musicTimer = window.setTimeout(tick, 3000);
    };
    tick();
  }
  stopMusic() { if (this.musicTimer) { window.clearTimeout(this.musicTimer); this.musicTimer = null; } }
}
