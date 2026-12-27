import * as T from 'three';
import { GLTFLoader } from '/vendor/three/examples/jsm/loaders/GLTFLoader.js';
import { WORLDS } from './worlds.js';
export const LANE = 2, FAR = 88;
const bend = { value: new T.Vector2(0, .0021) };
/** Rolls the whole world gently over the horizon, like a storybook hill. */
export function curve(mat) {
  if (mat.userData.c) return mat; mat.userData.c = 1;
  mat.onBeforeCompile = s => { s.uniforms.uBend = bend; s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n float bz=min(0.0,mvPosition.z+8.0); mvPosition.xy-=uBend*bz*bz; gl_Position=projectionMatrix*mvPosition;'); };
  mat.customProgramCacheKey = () => 'bend'; return mat;
}
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
/** Ground pieces show one world in front of the seam (the next arch) and the following world behind it. */
const seamZ = { value: -1e4 };
function seam(mat, u) {
  mat.userData.c = 1; mat.customProgramCacheKey = () => 'seam' + !!mat.map;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, { uBend: bend, uSeam: seamZ });
    s.vertexShader = 'uniform vec2 uBend; varying float vZ;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vZ=(modelMatrix*vec4(transformed,1.)).z; float bz=min(0.0,mvPosition.z+8.0); mvPosition.xy-=uBend*bz*bz; gl_Position=projectionMatrix*mvPosition;');
    s.fragmentShader = `uniform float uSeam; varying float vZ; ${mat.map ? 'uniform sampler2D mapB;' : 'uniform vec3 colA, colB;'}\n` + s.fragmentShader.replace('#include <map_fragment>', mat.map
      ? 'vec4 roadA=texture2D(map,vMapUv), roadB=texture2D(mapB,vMapUv); diffuseColor*=mix(roadB,roadA,step(uSeam,vZ));' : 'diffuseColor.rgb*=mix(colB,colA,smoothstep(uSeam-.4,uSeam+.4,vZ));');
  }; return mat;
}
function roadTexture({ edge, base, mark, motif }) {
  const W = 1024, H = 1024, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, W, 0); for (const [p, k] of [[0, edge[0]], [.075, edge[1]], [.076, base[0]], [.3, base[1]], [.5, base[2]], [.7, base[1]], [.924, base[0]], [.925, edge[1]], [1, edge[0]]]) g.addColorStop(p, k);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (motif === 'plank') { x.fillStyle = mark; for (let i = 0; i < 8; i++) { x.globalAlpha = .55; x.fillRect(W * .076, i * H / 8, W * .848, 9); x.globalAlpha = .1; if (i % 2) x.fillRect(W * .076, i * H / 8, W * .848, H / 8); x.globalAlpha = .5; for (const u of [.11, .89]) { x.beginPath(); x.arc(W * u, (i + .5) * H / 8, 8, 0, 7); x.fill(); } } x.globalAlpha = 1; }
  x.strokeStyle = '#ffffff'; x.lineWidth = 9; x.lineCap = 'round'; x.setLineDash([36, 28]); for (const u of [.038, .962]) { x.beginPath(); x.moveTo(W * u, 0); x.lineTo(W * u, H); x.stroke(); }
  x.setLineDash([]); x.lineJoin = 'round';
  const star = (u, v, r) => { x.fillStyle = x.strokeStyle = mark; x.lineWidth = r * .35; x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * .52 : r; x.lineTo(u + q * Math.cos(a), v + q * Math.sin(a)); } x.closePath(); x.fill(); x.stroke(); };
  const flake = (u, v, r) => { x.strokeStyle = mark; x.lineWidth = r * .24; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, P = (q, b) => [u + q * r * Math.cos(a + b), v + q * r * Math.sin(a + b)]; x.beginPath(); x.moveTo(u, v); x.lineTo(...P(1.2, 0)); x.moveTo(...P(1.05, .42)); x.lineTo(...P(.65, 0)); x.lineTo(...P(1.05, -.42)); x.stroke(); } };
  if (motif === 'plank') { x.strokeStyle = '#fffaf0'; x.lineWidth = 12; x.setLineDash([80, 48]); for (const u of [.36, .64]) { x.beginPath(); x.moveTo(W * u, 24); x.lineTo(W * u, H + 24); x.stroke(); } }
  else for (let i = 0; i < 6; i++) for (const u of [.36, .64]) (motif === 'flake' ? flake : star)(W * u, (i + .5) * H / 6, motif === 'flake' ? 24 : 19);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(1, 20); return t;
}
const col = c => new T.Color(c), LOOK = Object.fromEntries(Object.entries(WORLDS).map(([k, w]) => [k, { ...w, sky: w.sky.map(col), ground: col(w.ground), cord: col(w.cord) }]));
const mix = (a, b, k) => a + (b - a) * k, FACING = ['house', 'igloo', 'bunny', 'penguin'], WIDE = ['house', 'igloo', 'umbrella', 'palm', 'saturn'], HOP = ['bunny', 'penguin'];
const SIZE = { flower: [1.2, 1.9], bunny: [1.1, 1.5], cloud: [1, 2], house: [1.3, 1.7], lolly: [.8, 1.5], lolly2: [.8, 1.5], icecream: [.8, 1.4], palm: [1.3, 2], pine: [1.1, 1.9], igloo: [1.2, 1.6], penguin: [1.1, 1.5], ice: [.8, 1.3], shell: [.9, 1.5], beachball: [.9, 1.4], glowshroom: [.8, 1.6], moonlamp: [.8, 1.3], crystal: [.8, 1.6], saturn: [1.2, 2.2] };
export class World {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(50, 1, .1, 420); this.fog = this.scene.fog = new T.Fog('#e3f5ff', 24, 98);
    this.scene.add(this.hemi = new T.HemisphereLight('#ffffff', '#ffe2c4', 2.15)); const d = this.sun = new T.DirectionalLight('#fff1e0', 1.75); d.position.set(-7, 14, 8); d.castShadow = true; d.shadow.mapSize.set(1536, 1536); d.shadow.radius = 5; d.shadow.normalBias = .03;
    Object.assign(d.shadow.camera, { left: -9, right: 9, top: 14, bottom: -14, near: 1, far: 50 }); d.target.position.set(0, 0, -5); this.scene.add(d, d.target);
    this.sky = new T.Mesh(new T.SphereGeometry(300, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: col('#fff') }, b: { value: col('#fff') }, n: { value: 0 } }, vertexShader: 'varying float h;varying vec3 d;void main(){d=position;h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b;uniform float n;varying float h;varying vec3 d;float r(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){float k=smoothstep(-.02,.42,h);vec3 e=normalize(d);vec2 g=vec2(atan(e.x,-e.z),asin(e.y))*26.,c=floor(g),o=vec2(r(c),r(c+7.))*.6+.2;float s=step(.62,r(c+3.))*smoothstep(.13,.05,length(g-c-o))*smoothstep(.04,.2,h);gl_FragColor=vec4(mix(a,b,k)+n*s*vec3(1.,.95,.75),1.);\n#include <colorspace_fragment>\n}' })); this.scene.add(this.sky);
    this.roads = Object.fromEntries(Object.entries(WORLDS).map(([k, w]) => [k, roadTexture(w.road)])); this.ua = { mapB: { value: this.roads.candy } }; this.ug = { colA: { value: col('#fff') }, colB: { value: col('#fff') } }; this.uc = { colA: { value: col('#fff') }, colB: { value: col('#fff') } };
    const road = new T.Mesh(new T.PlaneGeometry(7, 160, 14, 90).rotateX(-Math.PI / 2), this.roadMat = seam(new T.MeshStandardMaterial({ map: this.roads.candy, roughness: .5 }), this.ua)); road.position.z = -68; road.receiveShadow = true; road.frustumCulled = false; this.scene.add(road);
    const cord = new T.CylinderGeometry(.15, .15, 160, 10, 90).rotateX(Math.PI / 2), cm = seam(new T.MeshStandardMaterial({ roughness: .35 }), this.uc); for (const s of [1, -1]) { const m = new T.Mesh(cord, cm); m.position.set(s * 3.5, .03, -68); m.frustumCulled = false; this.scene.add(m); }
    const gr = new T.Mesh(new T.PlaneGeometry(260, 200, 30, 60).rotateX(-Math.PI / 2), seam(new T.MeshStandardMaterial({ roughness: 1 }), this.ug)); gr.position.set(0, -.35, -80); gr.receiveShadow = true; gr.frustumCulled = false; this.scene.add(gr);
    this.scen = []; this.dist = 0; this.shake = 0; this.zoom = 0; this.route = ['candy']; this.at = 0; this.seams = []; this.dress();
  }
  async load(onp) {
    const l = new GLTFLoader(), names = ['props', 'worlds', 'girl', 'boy', 'mama', 'hijab', 'papa', 'friendgirl', 'friendboy']; let i = 0;
    const g = Object.fromEntries(await Promise.all(names.map(async n => { const s = (await l.loadAsync(`/assets/${n}.glb`)).scene; onp?.(++i / names.length); return [n, s]; })));
    const mats = {}; for (const s of Object.values(g)) s.traverse(o => { if (o.isMesh) { const n = o.material.name; mats[n] ??= curve(new T.MeshStandardMaterial({ name: n, vertexColors: true, side: T.DoubleSide, roughness: n.startsWith('satin') ? .32 : .8, emissive: n.startsWith('glow') ? '#665544' : '#000' })); o.material = mats[n]; } });
    this.P = {}; for (const c of [...g.props.children, ...g.worlds.children]) { c.position.set(0, 0, 0); this.P[c.name] = c; } this.people = g;
    this.plant();
    for (let k = 0; k < 9; k++) { const c = this.make('cloud', false); c.scale.setScalar(rnd(3, 6)); c.position.set(rnd(-70, 70), rnd(16, 34), -rnd(80, 115)); c.userData.sky = rnd(.2, .7); this.scene.add(c); this.scen.push({ o: c, sky: 1 }); }
    this.rain = this.make('rainbow', false); this.rain.scale.setScalar(5); this.rain.position.set(-8, -4, -150); this.rain.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.fog = false; o.material.transparent = true; o.material.opacity = .5; o.material.onBeforeCompile = () => {}; o.material.customProgramCacheKey = () => 'flat'; } }); this.scene.add(this.rain);
    this.confInit();
  }
  plant() { for (const s of [1, -1]) for (let z = 12; z > -FAR; z -= 5.2) this.scatter(s, z); }
  /** Start a new route. Everything on screen changes to its first world at once. */
  travel(route) {
    this.route = route; this.at = 0; this.seams = []; this.dress();
    this.scen = this.scen.filter(e => { if (e.sky) return true; this.scene.remove(e.o); (this.pool[e.n] ??= []).push(e.o); return false; }); this.plant();
  }
  /** Which world is at this distance? Seams are the z positions where the next worlds begin, nearest first. */
  worldAt(z) { return this.route[Math.min(this.route.length - 1, this.at + this.seams.filter(s => z < s).length)]; }
  dress() {
    const a = this.route[this.at], b = this.route[this.at + 1] || a; this.A = LOOK[a]; this.B = LOOK[b]; this.roadMat.map = this.roads[a]; this.ua.mapB.value = this.roads[b];
    for (const [u, k] of [[this.ug, 'ground'], [this.uc, 'cord']]) { u.colA.value.copy(this.A[k]); u.colB.value.copy(this.B[k]); }
  }
  make(n, shadow = true) { const o = this.P[n].clone(true); o.traverse(m => { if (m.isMesh) { m.castShadow = shadow; m.receiveShadow = shadow; } }); return o; }
  scatter(side, z, slot) {
    const near = Math.random() < .5, n = pick(WORLDS[this.worldAt(z)][near ? 'near' : 'far']);
    this.pool ??= {}; const o = this.pool[n]?.pop() || this.make(n, false), x = near ? rnd(4.7, 6.2) : rnd(8, 19);
    o.scale.setScalar(rnd(...SIZE[n] || [1.1, 1.9])); o.position.set(side * (WIDE.includes(n) ? Math.max(x, 9) : x + (n === 'cloud' ? 1.6 : 0)), -.32, z + rnd(-1.4, 1.4)); o.rotation.y = FACING.includes(n) ? -side * .5 : rnd(-.3, .3); o.visible = true; this.scene.add(o);
    const e = slot || {}; Object.assign(e, { o, n, side, by: o.position.y, ph: rnd(0, 6) }); if (!slot) this.scen.push(e);
  }
  confInit() {
    const N = this.N = 260, g = new T.PlaneGeometry(.17, .12), im = this.conf = new T.InstancedMesh(g, curve(new T.MeshBasicMaterial({ side: T.DoubleSide, color: '#fff' })), N); im.frustumCulled = false; const cs = ['#ff7f45', '#ffffff', '#3d9be9', '#58c7b8', '#ffd34d', '#a9e8c8'];
    this.bits = Array.from({ length: N }, (_, i) => { im.setColorAt(i, new T.Color(cs[i % 6])); return { life: 0, p: new T.Vector3(0, -50, 0), v: new T.Vector3(), r: new T.Euler(), s: 1 }; }); this.bi = 0; this.d = new T.Object3D(); this.scene.add(im);
  }
  burst(x, y, z, n = 18, pow = 1) { for (let i = 0; i < n; i++) { const b = this.bits[this.bi = (this.bi + 1) % this.N], a = rnd(0, 6.28); b.p.set(x, y, z); b.v.set(Math.cos(a) * rnd(.6, 3) * pow, rnd(1.5, 5) * pow, Math.sin(a) * rnd(.4, 2) * pow); b.life = b.max = rnd(.7, 1.5) * (pow > 1.4 ? 1.7 : 1); b.s = rnd(.7, 1.4); b.r.set(rnd(0, 6), rnd(0, 6), 0); } }
  update(dt, move, wide) {
    this.dist += move; for (const r of Object.values(this.roads)) r.offset.y = this.dist / 8 % 1;
    this.seams = this.seams.map(z => z + move); if (this.seams[0] > 14) { this.seams.shift(); this.at++; this.dress(); } seamZ.value = this.seams[0] ?? -1e4;
    const t = performance.now() / 1000;
    for (const e of this.scen) { if (e.sky) { e.o.position.x += e.o.userData.sky * dt; if (e.o.position.x > 90) e.o.position.x = -90; continue; } e.o.position.z += move; if (HOP.includes(e.n)) { const h = Math.abs(Math.sin(t * 5 + e.ph)); e.o.position.y = e.by + h * .35; } if (e.o.position.z > 13) { const z = e.o.position.z; this.scene.remove(e.o); (this.pool[e.n] ??= []).push(e.o); this.scatter(e.side, z - FAR - 12, e); } }
    for (let i = 0; i < this.N; i++) { const b = this.bits[i]; if (b.life > 0) { b.life -= dt; b.v.y -= 7 * dt; b.v.multiplyScalar(1 - dt * 1.1); b.p.addScaledVector(b.v, dt); b.p.z += move * .8; b.r.x += dt * 8; b.r.y += dt * 5; } this.d.position.copy(b.p); this.d.rotation.copy(b.r); this.d.scale.setScalar(b.life > 0 ? b.s * Math.min(1, b.life / b.max * 2) : 0); this.d.updateMatrix(); this.conf.setMatrixAt(i, this.d.matrix); } this.conf.instanceMatrix.needsUpdate = true;
    // sky, light and hills blend into the next world while its arch comes closer
    const { A, B } = this, k = T.MathUtils.smoothstep(seamZ.value, -34, 6), u = this.sky.material.uniforms, m = p => mix(A[p], B[p], k);
    bend.value.set(Math.sin(this.dist * .012) * m('curve'), m('hill') + Math.sin(this.dist * .03) * m('wave'));
    u.a.value.lerpColors(A.sky[0], B.sky[0], k); u.b.value.lerpColors(A.sky[1], B.sky[1], k); u.n.value = m('stars'); this.fog.color.copy(u.a.value); this.hemi.intensity = 2.15 * m('light'); this.sun.intensity = 1.75 * m('light');
    this.shake = Math.max(0, this.shake - dt * 3); this.r.render(this.scene, this.cam);
  }
  view(p, l, k = 1) { this.look ??= new T.Vector3(...l); this.cam.position.lerp(new T.Vector3(...p), k); this.look.lerp(new T.Vector3(...l), k); this.cam.lookAt(this.look); this.cam.rotation.z += Math.sin(performance.now() * .05) * this.shake * .012; }
  size(w, h, q) { this.r.setPixelRatio(q); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w / h < 1.2 ? 66 : 50; this.cam.updateProjectionMatrix(); }
}
