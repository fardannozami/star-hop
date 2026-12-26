// Star Hop local server.
//   http://localhost:4321   the game (this laptop only)
//   https://<lan-ip>:4322   phone camera page + its connection handshake (home wifi, nothing else)
import { networkInterfaces } from 'node:os';
import { mkdirSync, existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join, normalize } from 'node:path';
import { createHash, randomInt } from 'node:crypto';

const ROOT = import.meta.dir, PUB = join(ROOT, 'public'), NM = join(ROOT, 'node_modules');
const PORT = Number(process.env.PORT || 4321), CAM_PORT = PORT + 1;
const KEY = process.env.ELEVENLABS_API_KEY?.trim();
const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_v4';
const API = process.env.ELEVENLABS_API || 'https://api.elevenlabs.io';
const CACHE = process.env.VOICE_CACHE || join(ROOT, 'voice-cache');
mkdirSync(CACHE, { recursive: true });
const json = (o, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store' } });

// ---------- static files
const VENDOR = { '/vendor/three/': 'three/', '/vendor/mediapipe/': '@mediapipe/tasks-vision/', '/vendor/fonts/': '@fontsource/', '/vendor/qr/': 'qrcode-generator/' };
async function file(path) {
  let full;
  for (const [p, d] of Object.entries(VENDOR)) if (path.startsWith(p)) full = join(NM, d, normalize('/' + path.slice(p.length)));
  full ??= join(PUB, normalize(path === '/' ? '/index.html' : path));
  const f = Bun.file(full);
  if (!(await f.exists())) return new Response('Not found', { status: 404 });
  const h = { 'cache-control': path.startsWith('/vendor/') || path.startsWith('/models/') ? 'max-age=86400' : 'no-cache' };
  if (full.endsWith('.mjs')) h['content-type'] = 'text/javascript';
  return new Response(f, { headers: h });
}

// ---------- ElevenLabs big-sister voice, cached to disk so each line is paid for once
let voiceId = process.env.ELEVENLABS_VOICE_ID?.trim() || null;
let picking = null;
const pickVoice = async () => voiceId || (picking ??= findVoice().finally(() => { picking = null; }));
async function findVoice() {
  const r = await fetch(`${API}/v2/voices?page_size=100`, { headers: { 'xi-api-key': KEY } });
  if (!r.ok) throw await elevenError(r);
  const score = v => {
    const l = Object.values(v.labels || {}).join(' ').toLowerCase() + ' ' + (v.description || '').toLowerCase();
    if (!/\bfemale\b/.test(l)) return -9;
    return (/young/.test(l) ? 4 : 0) + (/playful|cute|bright|cheer|bubbly|energetic|excited/.test(l) ? 3 : 0) + (/warm|friendly|sweet/.test(l) ? 2 : 0);
  };
  const best = ((await r.json()).voices || []).sort((a, b) => score(b) - score(a))[0];
  if (!best) throw Object.assign(new Error('No voices in this ElevenLabs account. Add one, or set ELEVENLABS_VOICE_ID.'), { code: 'novoice' });
  console.log(`Big sister voice: ${best.name} (${best.voice_id})`);
  return (voiceId = best.voice_id);
}
async function elevenError(r) {
  let d = ''; try { const j = await r.json(); d = j.detail?.message || (typeof j.detail === 'string' ? j.detail : ''); } catch {}
  return Object.assign(new Error(d || `ElevenLabs answered ${r.status}`), { code: r.status });
}
// at most 3 requests at once
let running = 0; const queue = [];
const slot = () => running < 3 ? (running++, Promise.resolve()) : new Promise(r => queue.push(r));
const release = () => queue.length ? queue.shift()() : running--;
const pending = new Map();
async function speak(text, lang) {
  const voice = await pickVoice();
  const id = createHash('sha256').update([MODEL, voice, lang, text].join('|')).digest('hex').slice(0, 24);
  const path = join(CACHE, id + '.mp3');
  if (existsSync(path)) return id;
  if (pending.has(id)) return pending.get(id);
  const job = (async () => {
    await slot();
    try {
      for (let n = 0; ; n++) {
        const r = await fetch(`${API}/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
          method: 'POST', headers: { 'xi-api-key': KEY, 'content-type': 'application/json' }, signal: AbortSignal.timeout(40000),
          body: JSON.stringify({ text, model_id: MODEL, language_code: lang, voice_settings: { stability: 0.35, similarity_boost: 0.75 } }),
        });
        if (r.ok) { await Bun.write(path + '.part', await r.arrayBuffer()); renameSync(path + '.part', path); return id; }
        if ((r.status === 429 || r.status >= 500) && n < 3) { await Bun.sleep(1200 * (n + 1)); continue; }
        throw await elevenError(r);
      }
    } finally { release(); }
  })().finally(() => pending.delete(id));
  pending.set(id, job); return job;
}

// ---------- phone camera handshake (one phone at a time, needs the code from the QR)
let room = null;
const newRoom = () => (room = { code: String(randomInt(1e8, 1e9)), offer: null, answer: null });
async function signal(req, url, fromPhone) {
  const p = url.pathname;
  if (!fromPhone && p === '/api/phone/new') {
    newRoom();
    return json({ code: room.code, urls: lanIPs().map(ip => `https://${ip}:${CAM_PORT}/?c=${room.code}`), ready: camServer });
  }
  if (!room || url.searchParams.get('c') !== room.code) return json({ error: 'expired' }, 410);
  if (fromPhone && p === '/api/phone/offer' && req.method === 'POST') { const b = await req.text(); if (b.length > 60000) return json({}, 413); room.offer = b; room.answer = null; return json({ ok: 1 }); }
  if (!fromPhone && p === '/api/phone/offer') { const o = room.offer; room.offer = null; return json({ offer: o }); }
  if (!fromPhone && p === '/api/phone/answer' && req.method === 'POST') { room.answer = await req.text(); return json({ ok: 1 }); }
  if (fromPhone && p === '/api/phone/answer') return json({ answer: room.answer });
  return json({}, 404);
}
const lanIPs = () => Object.entries(networkInterfaces()).filter(([n]) => !/^(docker|br-|veth|virbr|tun|tailscale|zt|lo)/.test(n))
  .flatMap(([, a]) => a).filter(a => a.family === 'IPv4' && !a.internal).map(a => a.address);

// ---------- servers
const game = Bun.serve({
  hostname: '127.0.0.1', port: PORT, idleTimeout: 120,
  async fetch(req) {
    const url = new URL(req.url);
    // only our own page may use the API: other websites must not be able to spend voice credits
    if (!/^(localhost|127\.0\.0\.1):\d+$/.test(req.headers.get('host') || '')) return new Response('Forbidden', { status: 403 });
    const origin = req.headers.get('origin');
    if (origin && origin !== `http://${req.headers.get('host')}`) return new Response('Forbidden', { status: 403 });
    if (url.pathname.startsWith('/api/phone/')) return signal(req, url, false);
    if (url.pathname === '/api/voice/status') return json({ hasKey: !!KEY, model: MODEL });
    if (url.pathname === '/api/voice' && req.method === 'POST') {
      if (!KEY) return json({ error: 'nokey' }, 503);
      try {
        const { text, lang } = await req.json();
        if (typeof text !== 'string' || !text || text.length > 300 || !['id', 'en'].includes(lang)) return json({ error: 'bad request' }, 400);
        return json({ url: `/voice/${await speak(text, lang)}.mp3` });
      } catch (e) { console.error('Voice:', e.message); return json({ error: e.message, code: e.code }, 502); }
    }
    const v = url.pathname.match(/^\/voice\/([0-9a-f]{24})\.mp3$/);
    if (v) return new Response(Bun.file(join(CACHE, v[1] + '.mp3')), { headers: { 'cache-control': 'max-age=31536000' } });
    return file(url.pathname);
  },
});

let camServer = false;
try {
  const dir = join(ROOT, '.cert'), key = join(dir, 'key.pem'), crt = join(dir, 'cert.pem');
  if (!existsSync(crt)) {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const r = Bun.spawnSync(['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '820', '-subj', '/CN=Star Hop', '-addext', 'subjectAltName=DNS:star-hop.local', '-keyout', key, '-out', crt]);
    if (r.exitCode) throw new Error('openssl could not make a certificate');
  }
  Bun.serve({
    hostname: '0.0.0.0', port: CAM_PORT, tls: { key: readFileSync(key), cert: readFileSync(crt) },
    fetch(req) {
      const url = new URL(req.url);
      if (url.pathname.startsWith('/api/phone/')) return signal(req, url, true);
      if (url.pathname === '/') return file('/phone.html');
      return new Response('Not found', { status: 404 });
    },
  });
  camServer = true;
} catch (e) { console.warn('Phone camera is off:', e.message); }

console.log(`\n  Star Hop is ready:  http://localhost:${game.port}\n  Voice: ${KEY ? MODEL : 'no key yet. Add ELEVENLABS_API_KEY to .env and restart'}\n`);
