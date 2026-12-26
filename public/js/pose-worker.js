// Body tracking runs here, off the main thread, so the game keeps drawing smoothly.
import { FilesetResolver, PoseLandmarker } from '/vendor/mediapipe/vision_bundle.mjs';
import factory from '/vendor/mediapipe/wasm/vision_wasm_module_internal.js';
// MediaPipe clears this global after its first tracker, and the cached module never sets it again. Keep it available.
Object.defineProperty(globalThis, 'ModuleFactory', { get: () => factory, set() {} });
let fs, lms = [], people = 1, kind = 'full', cpu = false, found = [null, null], ms = 0, frames = 0, slow = 0; const cv = [0, 1].map(() => new OffscreenCanvas(1, 1));
const make = () => PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: `/models/pose_landmarker_${kind}.task`, delegate: cpu ? 'CPU' : 'GPU' }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .5 });
// One tracker per person. MediaPipe's own multi-person mode often misses the second body, especially a small one.
async function fill() {
  fs ??= await FilesetResolver.forVisionTasks('/vendor/mediapipe/wasm', true);
  if (people > 1 && kind === 'full') { kind = 'lite'; lms.forEach(l => l.close()); lms = []; }   // two bodies: speed matters more than precision
  while (lms.length < people) try { lms.push(await make()); } catch (e) { if (cpu) throw e; console.warn('GPU tracking unavailable, using CPU', e); cpu = true; kind = 'lite'; }
}
function detect(v, t) {
  const f = found; if (people < 2) return lms[0].detectForVideo(v, t).landmarks || [];
  const W = 640, H = Math.round(W * v.height / v.width), mid = (p, a, b, k) => (p[a][k] + p[b][k]) / 2;
  const tor = p => Math.hypot((mid(p, 11, 12, 'x') - mid(p, 23, 24, 'x')) * W / H, mid(p, 11, 12, 'y') - mid(p, 23, 24, 'y'));
  const same = (a, b) => Math.hypot((mid(a, 23, 24, 'x') - mid(b, 23, 24, 'x')) * W / H, mid(a, 23, 24, 'y') - mid(b, 23, 24, 'y')) < Math.max(tor(a), tor(b)) * .4;
  for (let i = 0; i < 2; i++) {
    const c = cv[i], x = c.getContext('2d'), o = f[1 - i]; if (c.height !== H || c.width !== W) { c.width = W; c.height = H; } x.drawImage(v, 0, 0, W, H);
    if (!f[i] && o) {                     // still looking for this person: paint the other one out so we cannot find them twice
      const h = tor(o), cx = mid(o, 11, 12, 'x'), hx = mid(o, 23, 24, 'x'), w = h * .62 * H / W, y0 = mid(o, 11, 12, 'y') - h * 1.1, l = Math.min(cx, hx) - w, r = Math.max(cx, hx) + w; x.fillStyle = '#b9b2b5'; x.fillRect(l * W, y0 * H, (r - l) * W, (h * 3.7) * H);
    }
    const p = lms[i].detectForVideo(c, t).landmarks?.[0] || null; f[i] = p && !(i === 1 && f[0] && same(p, f[0])) && !(i === 0 && !f[0] && o && same(p, o)) ? p : null;
  }
  return f.filter(Boolean);
}
onmessage = async ({ data: d }) => {
  if (d.people) { try { people = d.people; if (d.cpu && !cpu) { cpu = true; kind = 'lite'; } found = [null, null]; await fill(); postMessage({ ready: true }); } catch (e) { postMessage({ error: String(e?.message || e) }); } return; }
  const a = performance.now(); let poses = []; try { poses = detect(d.img, d.t); } catch (e) { console.warn(e); } d.img.close();
  ms += (performance.now() - a - ms) * .1; frames++; postMessage({ poses, t: d.t, ms, kind });
  if (kind === 'full' && frames > 40 && ms > 30 && ++slow > 45) {      // slow laptop: change to the lighter model, without a gap
    slow = -1e9; const n = people; kind = 'lite';
    try { const m = await make(); if (n === people && lms.length === 1) { lms[0].close(); lms = [m]; ms = 0; } else m.close(); } catch (e) { console.warn(e); }
  }
};
