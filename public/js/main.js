import { WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight } from 'three';
import { World } from './world.js'; import { Actor } from './actor.js'; import { Game } from './game.js'; import { Sound } from './audio.js'; import { Camera } from './camera.js'; import { Tracker } from './motion.js';
import { route } from './worlds.js';
import qrcode from '/vendor/qr/dist/qrcode.mjs';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const TX = {
  en: { name: 'Your runner\'s name', who: 'Who is running?', girl: 'Play as the girl', boy: 'Play as the boy', solo: 'Just me', mama: 'With Mama', hijab: 'With Mama', papa: 'With Papa', friendgirl: 'With a friend', friendboy: 'With a friend', pname: 'And their name', voice: 'Big sister speaks', camera: 'Camera', auto: 'Default camera', phone: 'Phone over wifi (QR code)', scan: 'Find other cameras...', off: n => `${n} (not connected)`, pace: 'Pace', gentle: 'Gentle, age 3 to 4', quick: 'Faster, age 5 and up', len: 'Run length', short: '2 minutes', long: '4 minutes', start: 'Start running', needname: 'Type a name first, so big sister knows who to cheer for.',
    nokey: 'Big sister has no voice yet: add your ElevenLabs key to the .env file and restart. Until then her words show on screen.', vready: 'Big sister is ready and knows the names.', vprog: (a, b) => `Big sister is practising: ${a} of ${b}`, verr: e => `Big sister's voice stopped: ${e}. Her words will show on screen.`,
    opening: 'Opening the camera', model: 'Learning to see you move', none: 'Stand in front of the camera', two: 'I see one. Bring your running buddy in too!', knees: 'Step back until I see your knees', back: 'Take a big step back', close: 'Come a little closer', hands: 'Hands up high to start!', kb: 'Play with the keyboard instead', kbon: 'Keyboard: arrows to move, up to jump, hold space to run, H for hands up. Player two: A, D, W.', now: 'Start now', leave: 'Back to setup',
    denied: 'The browser is blocking the camera. Click the camera icon in the address bar, allow it, then press Start running again.', nocam: 'No camera found. Plug one in, or choose "Phone over wifi" as the camera.', gone: n => `"${n}" is not connected. If it comes from scrcpy or DroidCam, start that first, or choose another camera.`, busy: 'Another app is using the camera. Close it, then press Start running again.', camerr: e => `The camera did not start: ${e}`, lost: 'The camera stopped. Go back to setup and start it again.', nolan: 'This laptop is not on wifi, so a phone cannot reach it. Connect it, then try again.', nowebgl: 'This browser cannot draw 3D. Turn on hardware acceleration in the browser settings, then reload.',
    phoneT: 'Scan with your phone', phoneP: 'Use the same wifi as this laptop. The phone will warn that the page is not private: that is expected, because it is your own laptop. Choose "Advanced", then "Proceed".',
    jump: 'Jump!', left: 'This way!', right: 'This way!', reach: 'Hands up!', run: 'Run!', fin: n => `${n} did it!`, fin2: (a, b) => `${a} and ${b} did it!`, stars: 'stars', jumps: 'jumps', steps: 'steps', again: 'Hands up to run again!', paused: 'Taking a break', resume: 'Keep running' },
  id: { name: 'Nama pelarinya', who: 'Siapa yang lari?', girl: 'Pakai karakter perempuan', boy: 'Pakai karakter laki-laki', solo: 'Sendiri', mama: 'Sama Mama', hijab: 'Sama Mama', papa: 'Sama Papa', friendgirl: 'Sama teman', friendboy: 'Sama teman', pname: 'Nama temannya', voice: 'Bahasa Kakak', camera: 'Kamera', auto: 'Kamera bawaan', phone: 'HP lewat wifi (kode QR)', scan: 'Cari kamera lain...', off: n => `${n} (tidak tersambung)`, pace: 'Kecepatan', gentle: 'Santai, 3-4 tahun', quick: 'Cepat, 5+ tahun', len: 'Lama lari', short: '2 menit', long: '4 menit', start: 'Mulai lari', needname: 'Isi namanya dulu, supaya Kakak tahu siapa yang disemangati.',
    nokey: 'Kakak belum punya suara: isi kunci ElevenLabs di file .env lalu nyalakan ulang. Sementara ini kata-katanya tampil di layar.', vready: 'Kakak sudah siap dan hafal namanya.', vprog: (a, b) => `Kakak sedang latihan: ${a} dari ${b}`, verr: e => `Suara Kakak berhenti: ${e}. Kata-katanya tampil di layar.`,
    opening: 'Membuka kamera', model: 'Belajar melihat gerakanmu', none: 'Berdiri di depan kamera', two: 'Baru kelihatan satu. Ajak temannya masuk!', knees: 'Mundur sampai lututmu kelihatan', back: 'Mundur satu langkah besar', close: 'Maju sedikit', hands: 'Angkat tangan untuk mulai!', kb: 'Main pakai keyboard saja', kbon: 'Keyboard: panah untuk geser, atas untuk lompat, tahan spasi untuk lari, H untuk angkat tangan. Pemain dua: A, D, W.', now: 'Mulai sekarang', leave: 'Kembali ke awal',
    denied: 'Browser memblokir kamera. Klik ikon kamera di kolom alamat, izinkan, lalu tekan Mulai lari lagi.', nocam: 'Kamera tidak ditemukan. Pasang kamera, atau pilih "HP lewat wifi" sebagai kamera.', gone: n => `"${n}" tidak tersambung. Kalau dari scrcpy atau DroidCam, nyalakan dulu, atau pilih kamera lain.`, busy: 'Kamera sedang dipakai aplikasi lain. Tutup dulu, lalu tekan Mulai lari lagi.', camerr: e => `Kamera tidak menyala: ${e}`, lost: 'Kamera berhenti. Kembali ke awal lalu nyalakan lagi.', nolan: 'Laptop ini belum tersambung wifi, jadi HP tidak bisa masuk. Sambungkan dulu, lalu coba lagi.', nowebgl: 'Browser ini tidak bisa menggambar 3D. Nyalakan hardware acceleration di setelan browser, lalu muat ulang.',
    phoneT: 'Pindai pakai HP', phoneP: 'Pakai wifi yang sama dengan laptop ini. HP akan memperingatkan halamannya tidak privat: itu wajar, karena ini laptopmu sendiri. Pilih "Lanjutan", lalu "Lanjutkan".',
    jump: 'Lompat!', left: 'Ke sini!', right: 'Ke sini!', reach: 'Angkat tangan!', run: 'Lari!', fin: n => `${n} berhasil!`, fin2: (a, b) => `${a} dan ${b} berhasil!`, stars: 'bintang', jumps: 'lompatan', steps: 'langkah', again: 'Angkat tangan untuk lari lagi!', paused: 'Istirahat dulu', resume: 'Lanjut lari' },
};
const KEY = 'star-hop', saved = (() => { try { return JSON.parse(localStorage[KEY]); } catch { return null; } })();
const cfg = { name: '', who: 'solo', hero: 'girl', pname: '', lang: navigator.language.startsWith('id') ? 'id' : 'en', cam: 'laptop', camName: '', pace: 'gentle', len: '2', ...saved };
const tx = (k, ...a) => { const v = TX[cfg.lang][k]; return typeof v === 'function' ? v(...a) : v; };
const save = () => { try { localStorage[KEY] = JSON.stringify(cfg); } catch {} };

const sound = new Sound(), tracker = new Tracker(1), cam = new Camera($('#video')); let screen = 'load', kb = false, world, game, actors = [], thumbs = {}, voice = null, held = 0, doneAt = 0, paused = false, abort = null;
const keys = {}, kbIn = [0, 1].map(i => ({ lane: 1, off: 0, running: false, handsUp: false, steps: 0, jumps: 0, x: i }));
const show = s => { screen = s; document.body.dataset.screen = s; };
const hud = {
  cue(k) { if (this.k === k) return; this.k = k; const e = $('#cue'); e.dataset.k = k || ''; if (k) { $('#cue use').setAttribute('href', '#i-' + (k === 'left' || k === 'right' ? 'side' : k)); $('#cue b').textContent = tx(k); } },
  stars(n) { const e = $('#stars'); e.querySelector('b').textContent = n; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); },
  progress(f) { $('#track i').style.setProperty('--f', Math.min(1, f)); },
};
sound.onsay = (t, d) => { const e = $('#say'); e.textContent = t; e.classList.add('on'); clearTimeout(hud.t); hud.t = setTimeout(() => e.classList.remove('on'), d * 1000); };

// ---------- setup screen
function labels() {
  document.documentElement.lang = cfg.lang; $$('[data-t]').forEach(e => e.textContent = tx(e.dataset.t)); $$('[data-who]').forEach(e => { e.querySelector('span').textContent = tx(e.dataset.who); e.setAttribute('aria-pressed', cfg.who === e.dataset.who); });
  $$('[data-hero]').forEach(e => { e.setAttribute('aria-label', tx(e.dataset.hero)); e.setAttribute('aria-pressed', cfg.hero === e.dataset.hero); }); $$('[data-who]').forEach(e => { const src = thumbs[e.dataset.who === 'solo' ? cfg.hero : e.dataset.who]; if (src) e.querySelector('img').src = src; }); if (thumbs[cfg.hero]) $('#track i').style.backgroundImage = `url(${thumbs[cfg.hero]})`;
  $$('.seg button').forEach(b => b.setAttribute('aria-pressed', cfg[b.parentElement.dataset.k] === b.dataset.v)); $('#pnameRow').hidden = cfg.who === 'solo'; $('#name').value = cfg.name; $('#pname').value = cfg.pname; camOptions(); note();
}
function note() { const e = $('#vnote'); e.textContent = !voice ? '' : voice.p ? tx('vprog', ...voice.p) : voice.ok ? tx('vready') : voice.reason === 'nokey' ? tx('nokey') : tx('verr', voice.reason); $('#vnote2').textContent = voice?.p ? e.textContent : ''; }
// camera list: value is 'laptop' (whatever the browser prefers), 'phone' (QR code) or 'dev:<id>' for one exact camera
const short = l => l.replace(/\s*\([^()]*\)\s*$/, '') || l; let cams = [];
const devId = () => cfg.cam.startsWith('dev:') ? cfg.cam.slice(4) : undefined;
async function cameras(ask) {
  try { const l = await cam.devices(ask); if (l.length) cams = l; }   // Firefox hides names again once the camera is off: keep the ones we know
   catch (e) { $('#err').textContent = camError(e); }
  if (devId() && !cams.some(d => d.deviceId === devId())) { const same = cams.find(d => short(d.label) === cfg.camName); if (same) { cfg.cam = 'dev:' + same.deviceId; save(); } }   // ids can change, names stay
  camOptions();
}
function camOptions() {
  const names = cams.map(d => short(d.label)), o = [['laptop', tx('auto')], ...cams.map((d, i) => ['dev:' + d.deviceId, names.indexOf(names[i]) === names.lastIndexOf(names[i]) ? names[i] : d.label])];
  if (devId() && !cams.some(d => d.deviceId === devId())) o.push([cfg.cam, cams.length ? tx('off', cfg.camName) : cfg.camName]);
  o.push(['phone', tx('phone')]); if (!cams.length) o.push(['scan', tx('scan')]);
  $('#cam').replaceChildren(...o.map(([v, t]) => new Option(t, v))); $('#cam').value = cfg.cam;
}
$('#cam').onchange = async e => {
  $('#err').textContent = ''; const v = e.target.value; if (v === 'scan') { e.target.value = cfg.cam; return cameras(true); }
  cfg.cam = v; const d = cams.find(d => 'dev:' + d.deviceId === v); cfg.camName = d ? short(d.label) : v.startsWith('dev:') ? cfg.camName : ''; save(); e.target.blur();
};
navigator.mediaDevices?.addEventListener('devicechange', () => cameras());
const camError = e => e.name === 'NotAllowedError' ? tx('denied') : e.name === 'OverconstrainedError' && devId() ? tx('gone', cfg.camName) : e.name === 'NotFoundError' || e.name === 'OverconstrainedError' ? tx('nocam') : e.name === 'NotReadableError' ? tx('busy') : e.message === 'nolan' ? tx('nolan') : tx('camerr', e.message);
function cast() {
  actors.forEach(a => world.scene.remove(a.g)); actors = [cfg.hero, ...(cfg.who === 'solo' ? [] : [cfg.who])].map(n => { const a = new Actor(world.people[n]); a.kind = n; world.scene.add(a.g); return a; });
}
function portraits() {
  const r = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(220, 220); const s = new Scene(), c = new PerspectiveCamera(24, 1, .1, 50); s.add(new HemisphereLight('#fff', '#ffe2c4', 2.2)); const d = new DirectionalLight('#fff1e0', 1.7); d.position.set(-2, 4, 5); s.add(d);
  for (const n of ['girl', 'boy', 'mama', 'hijab', 'papa', 'friendgirl', 'friendboy']) { const a = new Actor(world.people[n]); a.turn.rotation.y = Math.PI - .3; const h = { girl: 1.04, boy: 1.04, mama: 1.6, hijab: 1.6, papa: 1.76, friendgirl: 1.06, friendboy: 1.1 }[n]; c.position.set(0, h + .08, 2.75); c.lookAt(0, h, 0); s.add(a.g); r.render(s, c); thumbs[n] = r.domElement.toDataURL(); s.remove(a.g); }
  r.dispose(); r.forceContextLoss(); $$('[data-hero]').forEach(e => e.querySelector('img').src = thumbs[e.dataset.hero]);
}
$$('[data-who]').forEach(e => e.onclick = () => { const was = cfg.who, auto = ['', 'Mama', 'Papa']; cfg.who = e.dataset.who; if (auto.includes(cfg.pname)) cfg.pname = { mama: 'Mama', hijab: 'Mama', papa: 'Papa' }[cfg.who] || ''; if (was !== cfg.who) { cast(); sound.sfx('collect'); } save(); labels(); });
$$('[data-hero]').forEach(e => e.onclick = () => { if (cfg.hero !== e.dataset.hero) { cfg.hero = e.dataset.hero; cast(); sound.sfx('collect'); } save(); labels(); });
$$('.seg button').forEach(b => b.onclick = () => { cfg[b.parentElement.dataset.k] = b.dataset.v; save(); labels(); });
$('#name').oninput = e => { cfg.name = e.target.value; $('#err').textContent = ''; save(); }; $('#pname').oninput = e => { cfg.pname = e.target.value; save(); };
$('#form').onsubmit = async e => {
  e.preventDefault(); if (busy) return; if (!cfg.name.trim()) { $('#err').textContent = tx('needname'); $('#name').focus(); return; }
  if (cfg.who !== 'solo' && !cfg.pname.trim()) { cfg.pname = cfg.lang === 'id' ? 'Teman' : 'Buddy'; }
  $('#err').textContent = ''; document.activeElement?.blur(); document.documentElement.requestFullscreen?.().catch(() => {}); await sound.start(); sound.music('menu'); begin();
};
let busy = false;
async function begin() {
  busy = true; kb = false; document.body.classList.remove('kb'); const duo = cfg.who !== 'solo'; tracker.set(duo ? 2 : 1, !cfg.who.startsWith('friend')); const more = cam.people !== tracker.n; cam.people = tracker.n; if (more) cam.stop(); hold(0); show('stand'); $('#hint').textContent = tx('opening'); $('#kbnote').textContent = '';
  voice = { p: [0, 1] }; note(); let greeted = false;
  const greet = () => { if (!greeted && screen === 'stand' && $('#phone').hidden) { greeted = true; sound.say(duo ? 'helloDuo' : 'hello', 2); } };
  sound.prepare(cfg.lang, cfg.name.trim(), duo ? cfg.pname.trim() : '', (a, b) => { voice = { p: [a, b] }; note(); }).then(r => { if (r.stale) return; voice = r; note(); greet(); }).catch(e => { voice = { ok: false, reason: e.message }; note(); greet(); });
  try {
    if (cfg.cam === 'phone') { if (cam.source !== 'phone' || !cam.live) { abort = new AbortController(); $('#phone').hidden = false; const ok = await cam.phone(us => { const q = qrcode(0, 'M'); q.addData(us[0]); q.make(); $('#qr').innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); $('#url').textContent = us[0].split('/?')[0] + '/?c=' + us[0].split('c=')[1]; }, abort.signal); $('#phone').hidden = true; greet(); if (!ok) { busy = false; return; } } }
    else if (cam.source !== 'laptop' || !cam.live || cam.device !== devId()) { setTimeout(() => { if (cam.stream && !cam.ready) $('#hint').textContent = tx('model'); }, 1500); await cam.laptop(devId()); cameras(); }
  } catch (e) { if (!kb) console.warn(e); $('#phone').hidden = true; if (screen === 'stand' && !kb) { back(); $('#err').textContent = camError(e); } }
  busy = false; if (screen === 'setup' && !kb) cam.stop();
}
cam.onlost = () => { cam.live = false; if (screen === 'run' || screen === 'stand') { $('#say').textContent = tx('lost'); $('#say').classList.add('on'); } };
function back() { abort?.abort(); $('#phone').hidden = true; cam.stop(); cam.source = null; busy = false; game.clear(); game.state = 'off'; world.travel(['candy']); tracker.unlock(); show('setup'); sound.music('menu'); cast(); pause(false); }
$$('[data-leave]').forEach(b => b.onclick = back);
$('#kb').onclick = () => { abort?.abort(); $('#phone').hidden = true; kb = true; cam.stop(); cam.source = null; document.body.classList.add('kb'); $('#kbnote').textContent = tx('kbon'); $('#hint').textContent = tx('hands'); $('#kb').blur(); };
$('#now').onclick = () => countdown();

// ---------- body input
let debug = false, fps = 15, ft0 = 0;
const inputs = () => kb ? kbIn : tracker.movers;
cam.onframe = (poses, t, aspect) => {
  const j = tracker.update(poses, t, aspect); drawCam(poses); $('#camera').classList.toggle('moving', tracker.movers.some(m => m.running));
  if (debug) $('#debug').textContent = tracker.movers.map((m, i) => `${i + 1}: ${m.running ? 'RUN' : 'still'}  energy ${m.energy.toFixed(2)}  knees ${m.legs ? 'seen' : 'NOT seen'}  steps ${m.steps}  jumps ${m.jumps}  lane ${m.lane}  size ${m.torso.toFixed(2)}`).join('\n') + `\ntracking ${(fps += (1 / Math.max(.001, t - ft0) - fps) * .1).toFixed(0)} per second, ${cam.ms.toFixed(0)} ms, ${cam.kind}`; ft0 = t;
  if (screen === 'stand' && !kb) stand(t); else if (screen === 'run' && !paused) j.forEach((v, i) => v && game.jump(i));
};
let lt = 0; const hold = v => { held = v; $('#hold').style.setProperty('--h', v); };
function stand(t) {
  const dt = Math.min(.1, t - lt); lt = t; const vis = tracker.movers.map((m, i) => tracker.visible(i, t)), n = vis.filter(Boolean).length; let h = 'hands', ok = false;
  if (!n) h = 'none'; else if (n < tracker.n) h = 'two'; else { const bs = tracker.movers.map(m => m.body); if (bs.some(b => !b.hipSeen || b.torso > .44)) h = 'back'; else if (bs.some(b => b.torso < .075)) h = 'close'; else { ok = true; stand.since ??= t; if (t - stand.since < 10 && tracker.movers.some(m => m.legs === false)) h = 'knees'; } }
  if (!ok) stand.since = undefined;
  $('#hint').textContent = tx(h); $('#stand').dataset.ok = ok; if (ok) sound.say('ready', 1, 9);
  hold(ok && tracker.movers.some(m => m.handsUp) ? held + dt / .7 : Math.max(0, held - dt * 2)); if (held >= 1) countdown();
}
const cx = $('#pts').getContext('2d');
function drawCam(poses) {
  const v = $('#video'), c = $('#pts'); if (c.width !== v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; } const W = c.width, H = c.height; cx.clearRect(0, 0, W, H);
  const duo = tracker.n > 1; tracker.movers.forEach((m, i) => {
    if (!m.body || !tracker.visible(i, performance.now() / 1000)) return; const col = i ? '#1f9e8c' : '#ff7a2f', P = m.body.p, q = k => [P[k].x / (W / H) * W, P[k].y * H]; cx.strokeStyle = cx.fillStyle = '#fff'; cx.lineCap = cx.lineJoin = 'round';
    for (const [w, s] of [[H / 34, '#fff'], [H / 60, col]]) { cx.lineWidth = w; cx.strokeStyle = s; for (const L of [[15, 13, 11, 12, 14, 16], [11, 23, 24, 12], [23, 25, 27], [24, 26, 28]]) { cx.beginPath(); L.forEach((k, n) => n ? cx.lineTo(...q(k)) : cx.moveTo(...q(k))); cx.stroke(); } }
    if (screen === 'run' && !duo && m.center != null && !i) { const a = W / H, w = Math.min(.25 * a, Math.max(.14 * a, m.torso * 1.8)); cx.strokeStyle = '#ffffffcc'; cx.lineWidth = H / 90; cx.setLineDash([H / 22, H / 22]); for (const s of [-.55, .55]) { const X = (m.center + s * w) / a * W; cx.beginPath(); cx.moveTo(X, 0); cx.lineTo(X, H); cx.stroke(); } cx.setLineDash([]); }
  });
  if (duo) { cx.strokeStyle = '#ffffffcc'; cx.lineWidth = H / 90; cx.setLineDash([H / 22, H / 22]); for (const f of [.385, .615]) { cx.beginPath(); cx.moveTo(f * W, 0); cx.lineTo(f * W, H); cx.stroke(); } cx.setLineDash([]); }
}

// ---------- flow
async function countdown() {
  if (screen !== 'stand' && screen !== 'done') return; hold(0); show('run'); $('#say').classList.remove('on'); game.clear(); game.state = 'off'; tracker.lock(); tracker.movers.forEach(m => { m.jumps = m.steps = 0; m.lane = 1; }); kbIn.forEach((k, i) => Object.assign(k, { lane: tracker.n > 1 ? i * 2 : 1, jumps: 0, steps: 0 })); hud.stars(0); hud.progress(0); hud.cue(null); world.travel(route(world.route[world.at])); actors.forEach(a => a.reset());
  sound.music('run'); sound.sfx('ready'); sound.say('count', 2); const e = $('#count'), my = countdown.id = {};
  for (const n of ['3', '2', '1']) { e.textContent = n; e.className = ''; void e.offsetWidth; e.className = 'on'; sound.sfx('count'); await new Promise(r => setTimeout(r, 850)); if (screen !== 'run' || countdown.id !== my) { e.className = ''; return; } }
  e.className = ''; sound.sfx('go'); tracker.lock();
  game.begin(actors.map((a, i) => ({ a, get in() { const m = inputs()[i]; if (!kb) m.present = performance.now() / 1000 - m.seenAt < 1; return m; } })), cfg.pace, +cfg.len);
}
function finished() {
  const ms = inputs().slice(0, tracker.n), sum = k => Math.floor(ms.reduce((a, m) => a + m[k], 0)); $('#fin h2').textContent = tracker.n > 1 ? tx('fin2', cfg.name.trim(), cfg.pname.trim()) : tx('fin', cfg.name.trim());
  $('#fin dl').innerHTML = [['stars', game.stars], ['jumps', sum('jumps')], ['steps', sum('steps')]].filter(([k, v]) => v || k === 'stars').map(([k, v]) => `<div><dt>${tx(k)}</dt><dd>${v}</dd></div>`).join(''); doneAt = performance.now() + 6000; show('done'); hud.again = false;
}
function pause(p) { paused = p; $('#pause').hidden = !p; sound.pause(p); }
$('#resume').onclick = () => { document.documentElement.requestFullscreen?.().catch(() => {}); pause(false); };
document.addEventListener('visibilitychange', () => document.hidden && screen === 'run' && pause(true));
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && screen === 'run') pause(true); });
addEventListener('keydown', e => {
  if (e.target.matches('input, select')) return; keys[e.code] = true; if (e.repeat) return;
  if (e.code === 'KeyF') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (e.code === 'Escape' && screen === 'run') pause(!paused); if (e.code === 'KeyD' && !kb) { debug = !debug; $('#debug').hidden = !debug; } if (e.code === 'KeyV') document.body.classList.toggle('nocam'); if (e.code === 'KeyC') tracker.movers.forEach(m => m.calibrate());
  if (!kb) return; if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code) && !e.target.matches('button')) e.preventDefault();
  if (screen === 'stand' && e.code === 'KeyH') return countdown(); if (screen === 'done' && e.code === 'KeyH') return countdown();
  const mv = (i, d) => { kbIn[i].lane = Math.max(0, Math.min(2, kbIn[i].lane + d)); kbIn[i].off = kbIn[i].lane - 1; }, jp = i => { if (screen === 'run' && !paused && i < tracker.n) { kbIn[i].jumps++; game.jump(i); } };
  ({ ArrowLeft: () => mv(0, -1), ArrowRight: () => mv(0, 1), ArrowUp: () => jp(0), KeyA: () => mv(1, -1), KeyD: () => mv(1, 1), KeyW: () => jp(1) })[e.code]?.();
}); addEventListener('keyup', e => keys[e.code] = false); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

// ---------- frame loop
let q = Math.min(devicePixelRatio, 1.5), last = 0, ft = 16; const resize = () => world.size(innerWidth, innerHeight, q);
function frame(ms) {
  requestAnimationFrame(frame); const raw = ms - last, dt = Math.min(.05, raw / 1000); last = ms; if (paused) return; const t = ms / 1000;
  ft += (Math.min(raw, 100) - ft) * .02; if (ft > 24 && q > .7 && t > 8) { q = Math.max(.7, q - .15); ft = 16; resize(); }
  if (kb) kbIn.forEach(k => { k.running = !!keys.Space; k.handsUp = !!keys.KeyH; if (k.running && screen === 'run') k.steps += dt * 4.4; }); let move = 0;
  if (game.state !== 'off') move = game.update(dt, t); else { const duo = actors.length > 1, s = screen === 'setup' || screen === 'load'; actors.forEach((a, i) => { a.turn.rotation.y += ((s ? .42 : 0) - a.turn.rotation.y) * .06; a.update(dt, { run: 0, speed: 0, tx: s ? (duo ? (i ? .55 : -.6) : 0) : duo ? (i ? 1 : -1) * .9 : 0, mover: !s && !kb && tracker.visible(i, t) ? tracker.movers[i] : null }); }); }
  const S = screen, duo = actors.length > 1, px = game.state === 'run' ? actors.reduce((a, b) => a + b.x, 0) / actors.length : 0, k = 1 - Math.exp(-dt * 3.2), wide = innerWidth / innerHeight > 1.15;
  if (S === 'setup' || S === 'load') world.view(wide ? [duo ? -1.75 : -1.35, 1.6, duo ? 6 : 4.9] : [0, 1.5, 7], wide ? [duo ? -1.75 : -1.25, 1.15, 0] : [0, 2.2, 0], S === 'load' ? 1 : k); else if (S === 'stand') world.view([0, 2.6, 7.6], [0, 1.5, -4], k); else if (S === 'done') world.view([0, 1.7, duo ? 7 : 6.2], [0, 3.1, -6], k * .6); else world.view([px * .55, duo ? 3.5 : 3.05, duo ? 6.4 : 5.5], [px * .72, 1.05, -5], k * 1.6);
  world.update(dt, move);
  if (S === 'done') { const now = performance.now(); if (now > doneAt) { if (!hud.again) { hud.again = true; $('#again').classList.add('on'); sound.say('again', 2); } hold(inputs().slice(0, tracker.n).some(m => m.handsUp) && !kb ? held + dt / .8 : Math.max(0, held - dt * 2)); if (held >= 1) countdown(); } else { $('#again').classList.remove('on'); } }
}
(async () => {
  try { world = new World($('#gl')); } catch (e) { console.error(e); $('#loading').textContent = tx('nowebgl'); return; }
  await world.load(f => $('#loading i').style.setProperty('--f', f)); game = new Game(world, sound, hud); game.onfinish = () => setTimeout(() => screen === 'run' && finished(), 1600); portraits(); cast(); labels(); cameras(); resize(); addEventListener('resize', resize); show('setup'); requestAnimationFrame(frame); if (!cfg.name) $('#name').focus();
  const st = await (await fetch('/api/voice/status')).json(); if (!st.hasKey) { voice = { ok: false, reason: 'nokey' }; note(); }
  window.__rr = { actors: () => actors, game, tracker, world, sound, cam, cfg, stats: () => ({ screen, ft, q, pose: cam.ms, kind: cam.kind }) };
})();
