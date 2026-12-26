import * as T from 'three';
import { GLTFLoader } from '/vendor/three/examples/jsm/loaders/GLTFLoader.js';
export const LANE = 2, FAR = 88;
const bend = { value: new T.Vector2(0, .0021) };
/** Rolls the whole world gently over the horizon, like a storybook hill. */
export function curve(mat) {
  if (mat.userData.c) return mat; mat.userData.c = 1;
  mat.onBeforeCompile = s => { s.uniforms.uBend = bend; s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n float bz=min(0.0,mvPosition.z+8.0); mvPosition.xy-=uBend*bz*bz; gl_Position=projectionMatrix*mvPosition;'); };
  mat.customProgramCacheKey = () => 'bend'; return mat;
}
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
function roadTexture() {
  const W = 1024, H = 1024, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, W, 0); for (const [p, k] of [[0, '#3d9be9'], [.075, '#5fb1f2'], [.076, '#fffaf0'], [.3, '#fff3dc'], [.5, '#fffcf4'], [.7, '#fff3dc'], [.924, '#fffaf0'], [.925, '#5fb1f2'], [1, '#3d9be9']]) g.addColorStop(p, k);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#ffffff'; x.lineWidth = 9; x.lineCap = 'round'; x.setLineDash([36, 28]); for (const u of [.038, .962]) { x.beginPath(); x.moveTo(W * u, 0); x.lineTo(W * u, H); x.stroke(); }
  const star = (u, v, r, col) => { x.fillStyle = x.strokeStyle = col; x.lineJoin = 'round'; x.setLineDash([]); x.lineWidth = r * .35; x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * .52 : r; x.lineTo(u + q * Math.cos(a), v + q * Math.sin(a)); } x.closePath(); x.fill(); x.stroke(); };
  for (let i = 0; i < 6; i++) for (const u of [.36, .64]) star(W * u, (i + .5) * H / 6, 19, '#ffd98a');
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
const MOOD = [['#e3f5ff', '#7cc8fa'], ['#e2f8f1', '#86d9d6'], ['#fff0cf', '#ffc98a'], ['#e6f3ff', '#8fbdf7']].map(a => a.map(c => new T.Color(c)));
export class World {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(50, 1, .1, 420); this.fog = this.scene.fog = new T.Fog('#e3f5ff', 24, 98);
    this.scene.add(new T.HemisphereLight('#ffffff', '#ffe2c4', 2.15)); const d = this.sun = new T.DirectionalLight('#fff1e0', 1.75); d.position.set(-7, 14, 8); d.castShadow = true; d.shadow.mapSize.set(1536, 1536); d.shadow.radius = 5; d.shadow.normalBias = .03;
    Object.assign(d.shadow.camera, { left: -9, right: 9, top: 14, bottom: -14, near: 1, far: 50 }); d.target.position.set(0, 0, -5); this.scene.add(d, d.target);
    this.sky = new T.Mesh(new T.SphereGeometry(300, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: MOOD[0][0].clone() }, b: { value: MOOD[0][1].clone() } }, vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b;varying float h;void main(){float k=smoothstep(-.02,.42,h);gl_FragColor=vec4(mix(a,b,k),1.);\n#include <colorspace_fragment>\n}' })); this.scene.add(this.sky);
    this.tex = roadTexture(); this.tex.repeat.set(1, 20);
    const road = new T.Mesh(new T.PlaneGeometry(7, 160, 14, 90).rotateX(-Math.PI / 2), curve(new T.MeshStandardMaterial({ map: this.tex, roughness: .5 }))); road.position.z = -68; road.receiveShadow = true; road.frustumCulled = false; this.scene.add(road);
    const cord = new T.CylinderGeometry(.15, .15, 160, 10, 90).rotateX(Math.PI / 2), cm = curve(new T.MeshStandardMaterial({ color: '#ffc02e', roughness: .35 })); for (const s of [1, -1]) { const m = new T.Mesh(cord, cm); m.position.set(s * 3.5, .03, -68); m.frustumCulled = false; this.scene.add(m); }
    const gr = new T.Mesh(new T.PlaneGeometry(260, 200, 30, 60).rotateX(-Math.PI / 2), curve(new T.MeshStandardMaterial({ color: '#bfe8ae', roughness: 1 }))); gr.position.set(0, -.35, -80); gr.receiveShadow = true; gr.frustumCulled = false; this.scene.add(gr);
    this.scen = []; this.dist = 0; this.shake = 0; this.zoom = 0; this.mood = 0;
  }
  async load(onp) {
    const l = new GLTFLoader(), names = ['props', 'girl', 'boy', 'mama', 'hijab', 'papa', 'friendgirl', 'friendboy']; let i = 0;
    const g = Object.fromEntries(await Promise.all(names.map(async n => { const s = (await l.loadAsync(`/assets/${n}.glb`)).scene; onp?.(++i / names.length); return [n, s]; })));
    const mats = {}; for (const s of Object.values(g)) s.traverse(o => { if (o.isMesh) { const n = o.material.name; mats[n] ??= curve(new T.MeshStandardMaterial({ name: n, vertexColors: true, side: T.DoubleSide, roughness: n.startsWith('satin') ? .32 : .8, emissive: n.startsWith('glow') ? '#665544' : '#000' })); o.material = mats[n]; } });
    this.P = {}; for (const c of [...g.props.children]) { c.position.set(0, 0, 0); this.P[c.name] = c; } this.people = g;
    const edge = s => { for (let z = 12; z > -FAR; z -= 5.2) this.scatter(s, z); }; edge(1); edge(-1);
    for (let k = 0; k < 9; k++) { const c = this.make('cloud', false); c.scale.setScalar(rnd(3, 6)); c.position.set(rnd(-70, 70), rnd(16, 34), -rnd(80, 115)); c.userData.sky = rnd(.2, .7); this.scene.add(c); this.scen.push({ o: c, sky: 1 }); }
    this.rain = this.make('rainbow', false); this.rain.scale.setScalar(5); this.rain.position.set(-8, -4, -150); this.rain.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.fog = false; o.material.transparent = true; o.material.opacity = .5; o.material.onBeforeCompile = () => {}; o.material.customProgramCacheKey = () => 'flat'; } }); this.scene.add(this.rain);
    this.confInit();
  }
  make(n, shadow = true) { const o = this.P[n].clone(true); o.traverse(m => { if (m.isMesh) { m.castShadow = shadow; m.receiveShadow = shadow; } }); return o; }
  scatter(side, z, slot) {
    const near = Math.random() < .5, n = near ? pick(['flower', 'flower', 'bunny', 'cloud', 'lolly', 'lolly2', 'icecream']) : pick(['cotton', 'cotton2', 'cotton3', 'house', 'lolly', 'icecream', 'cloud', 'cotton', 'lolly2']);
    this.pool ??= {}; const o = this.pool[n]?.pop() || this.make(n, false); const x = near ? rnd(4.7, 6.2) : rnd(8, 19), s = { flower: rnd(1.2, 1.9), bunny: rnd(1.1, 1.5), cloud: rnd(1, 2), house: rnd(1.3, 1.7), lolly: rnd(.8, 1.5), lolly2: rnd(.8, 1.5), icecream: rnd(.8, 1.4) }[n] ?? rnd(1.1, 1.9);
    o.scale.setScalar(s); o.position.set(side * (n === 'house' ? Math.max(x, 9) : x + (n === 'cloud' ? 1.6 : 0)), -.32, z + rnd(-1.4, 1.4)); o.rotation.y = n === 'house' ? -side * .5 : n === 'bunny' ? -side * .5 : rnd(-.3, .3); o.visible = true; this.scene.add(o);
    const e = slot || {}; Object.assign(e, { o, n, side, by: o.position.y, ph: rnd(0, 6) }); if (!slot) this.scen.push(e);
  }
  confInit() {
    const N = this.N = 260, g = new T.PlaneGeometry(.17, .12), im = this.conf = new T.InstancedMesh(g, curve(new T.MeshBasicMaterial({ side: T.DoubleSide, color: '#fff' })), N); im.frustumCulled = false; const cs = ['#ff7f45', '#ffffff', '#3d9be9', '#58c7b8', '#ffd34d', '#a9e8c8'];
    this.bits = Array.from({ length: N }, (_, i) => { im.setColorAt(i, new T.Color(cs[i % 6])); return { life: 0, p: new T.Vector3(0, -50, 0), v: new T.Vector3(), r: new T.Euler(), s: 1 }; }); this.bi = 0; this.d = new T.Object3D(); this.scene.add(im);
  }
  burst(x, y, z, n = 18, pow = 1) { for (let i = 0; i < n; i++) { const b = this.bits[this.bi = (this.bi + 1) % this.N], a = rnd(0, 6.28); b.p.set(x, y, z); b.v.set(Math.cos(a) * rnd(.6, 3) * pow, rnd(1.5, 5) * pow, Math.sin(a) * rnd(.4, 2) * pow); b.life = b.max = rnd(.7, 1.5) * (pow > 1.4 ? 1.7 : 1); b.s = rnd(.7, 1.4); b.r.set(rnd(0, 6), rnd(0, 6), 0); } }
  update(dt, move, wide) {
    this.dist += move; this.tex.offset.y = this.dist / 8 % 1; const t = performance.now() / 1000;
    for (const e of this.scen) { if (e.sky) { e.o.position.x += e.o.userData.sky * dt; if (e.o.position.x > 90) e.o.position.x = -90; continue; } e.o.position.z += move; if (e.n === 'bunny') { const h = Math.abs(Math.sin(t * 5 + e.ph)); e.o.position.y = e.by + h * .35; } if (e.o.position.z > 13) { const z = e.o.position.z; this.scene.remove(e.o); (this.pool[e.n] ??= []).push(e.o); this.scatter(e.side, z - FAR - 12, e); } }
    for (let i = 0; i < this.N; i++) { const b = this.bits[i]; if (b.life > 0) { b.life -= dt; b.v.y -= 7 * dt; b.v.multiplyScalar(1 - dt * 1.1); b.p.addScaledVector(b.v, dt); b.p.z += move * .8; b.r.x += dt * 8; b.r.y += dt * 5; } this.d.position.copy(b.p); this.d.rotation.copy(b.r); this.d.scale.setScalar(b.life > 0 ? b.s * Math.min(1, b.life / b.max * 2) : 0); this.d.updateMatrix(); this.conf.setMatrixAt(i, this.d.matrix); } this.conf.instanceMatrix.needsUpdate = true;
    bend.value.x = Math.sin(this.dist * .012) * .0016 * (1 - (this.flat || 0)); const i = Math.min(2.999, this.mood * 3), a = Math.floor(i), f = i - a, u = this.sky.material.uniforms; u.a.value.lerpColors(MOOD[a][0], MOOD[a + 1][0], f); u.b.value.lerpColors(MOOD[a][1], MOOD[a + 1][1], f); this.fog.color.copy(u.a.value);
    this.shake = Math.max(0, this.shake - dt * 3); this.r.render(this.scene, this.cam);
  }
  view(p, l, k = 1) { this.look ??= new T.Vector3(...l); this.cam.position.lerp(new T.Vector3(...p), k); this.look.lerp(new T.Vector3(...l), k); this.cam.lookAt(this.look); this.cam.rotation.z += Math.sin(performance.now() * .05) * this.shake * .012; }
  size(w, h, q) { this.r.setPixelRatio(q); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w / h < 1.2 ? 66 : 50; this.cam.updateProjectionMatrix(); }
}
