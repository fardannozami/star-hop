import { script, plain } from './lines.js';
const SFX = ['collect', 'star', 'jump', 'land', 'bump', 'pop', 'whoosh', 'count', 'go', 'cue', 'ready', 'fanfare'];
export class Sound {
  constructor() { this.buf = {}; this.lines = {}; this.text = {}; this.last = {}; this.onsay = () => {}; this.token = 0; }
  async start() {                       // must be called from a click
    if (this.ctx) return this.ctx.resume();
    const c = this.ctx = new AudioContext(), g = v => { const n = c.createGain(); n.gain.value = v; return n; };
    this.out = c.createDynamicsCompressor(); this.out.threshold.value = -10; this.out.connect(c.destination);
    this.musicG = g(.34); this.duck = g(1); this.sfxG = g(.55); this.voiceG = g(1.25);
    this.musicG.connect(this.duck).connect(this.out); this.sfxG.connect(this.out); this.voiceG.connect(this.out);
    await Promise.all([...SFX, 'run', 'menu'].map(async n => { this.buf[n] = await this.load(`/audio/${n}.ogg`); }));
    if (this.want) { const w = this.want; this.want = null; this.music(w); }
  }
  async load(u) { const r = await fetch(u); if (!r.ok) throw new Error(u); return this.ctx.decodeAudioData(await r.arrayBuffer()); }
  sfx(n, rate = 1, vol = 1) { if (!this.buf[n]) return; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.buf[n]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(this.sfxG); s.start(); }
  music(n) {
    if (this.want === n) return; this.want = n; if (!this.buf[n]) return;
    const t = this.ctx.currentTime; if (this.track) { this.track.g.gain.setTargetAtTime(0, t, .35); this.track.s.stop(t + 2); }
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.buf[n]; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(1, t, .3); s.connect(g).connect(this.musicG); s.start(); this.track = { s, g };
  }
  pause(p) { if (this.ctx) p ? this.ctx.suspend() : this.ctx.resume(); }

  /** Record every line with the names in it. Already-recorded ones come straight from disk. */
  async prepare(lang, name, partner, progress = () => {}) {
    const my = ++this.token, sc = script(lang, name, partner), key = [lang, name, partner].join('|');
    this.text = sc; if (this.key !== key) { this.lines = {}; this.key = key; }
    const st = await (await fetch('/api/voice/status')).json();
    if (!st.hasKey) return { ok: false, reason: 'nokey' };
    const jobs = Object.entries(sc).flatMap(([k, ts]) => ts.map((t, i) => [k, i, t])); let done = 0, err = null;
    progress(0, jobs.length);
    await Promise.all(jobs.map(async ([k, i, text]) => {
      if (this.lines[k]?.[i]) { progress(++done, jobs.length); return; }
      if (err) return;
      const r = await fetch('/api/voice', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, lang }) }), j = await r.json();
      if (!r.ok) { err ??= j.error; return; }
      const b = await this.load(j.url); if (my !== this.token) return;
      (this.lines[k] ??= [])[i] = b; progress(++done, jobs.length);
    }));
    return my !== this.token ? { stale: true } : err ? { ok: false, reason: err } : { ok: true };
  }
  /** pri 0 chatter, 1 coaching, 2 story moments. Higher interrupts lower. */
  say(k, pri = 0, cool = 0) {
    const now = performance.now() / 1000, takes = this.text[k]; if (!takes?.length) return 0;
    if (now - (this.last[k] ?? -99) < cool) return 0;
    if (this.cur && now < this.cur.end && pri <= this.cur.pri && !(pri === 2 && this.cur.pri === 2)) return 0;
    let i = Math.floor(Math.random() * takes.length); if (takes.length > 1 && i === this.last[k + '#']) i = (i + 1) % takes.length;
    this.last[k] = now; this.last[k + '#'] = i;
    if (this.cur?.s) { const c = this.cur; c.g.gain.setTargetAtTime(0, this.ctx.currentTime, .03); c.s.stop(this.ctx.currentTime + .15); }
    const b = this.lines[k]?.[i], txt = plain(takes[i]), d = b ? b.duration : 1.1 + txt.length * .045; this.cur = { pri, end: now + d + .15 };
    if (b) {
      const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.connect(g).connect(this.voiceG); s.start(); this.cur.s = s; this.cur.g = g;
      const t = this.ctx.currentTime, q = this.duck.gain; q.cancelScheduledValues(t); q.setTargetAtTime(.38, t, .06); q.setTargetAtTime(1, t + d, .3);
    }
    this.onsay(txt, d + .4); return d;
  }
}
