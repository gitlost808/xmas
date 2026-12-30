import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { newYear, pixels } from './newyear.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

// ---------- tree layout (seeded, so the same tree every visit) ----------
let seed = 12;
const rand = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rand() * a.length)];
const greens = [0x1f6b3a, 0x25793f, 0x2d8a49, 0x1a5e33];
const bulbs = [0xffd166, 0xff4d4d, 0x6ec8ff, 0xffffff, 0xff8fd1];
const solid = [], lights = [], occ = new Set();
const put = (list, x, y, z, c, kind) => { list.push({ x, y, z, c, kind }); occ.add(`${x},${y},${z}`); };

for (let x = -11; x <= 11; x++) for (let z = -11; z <= 11; z++)
  if (x * x + z * z <= 120) put(solid, x, -1, z, rand() < 0.15 ? 0xdbe6f2 : 0xf3f7fc, 'ground');
for (let y = 0; y < 3; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) put(solid, x, y, z, 0x6b4426, 'trunk');

// tiered cone: shrinks with height, flares out every 6 layers; hollow inside
const top = 23;
for (let y = 3; y < top; y++) {
  const u = (y - 3) / (top - 3), saw = ((y - 3) % 6) / 6, r = (1 - u) * 9 * (1 - 0.35 * saw) + 0.6;
  for (let x = -10; x <= 10; x++) for (let z = -10; z <= 10; z++) {
    const d = Math.hypot(x, z);
    if (d > r || d < r - 1.8) continue;
    if (d > r - 1 && rand() < 0.1) put(lights, x, y, z, pick(bulbs), 'bulb');
    else put(solid, x, y, z, pick(greens), 'tree');
  }
}
// snow on the ledges: exposed tops, mostly on the wide bottom rows of each tier
for (const s of solid) {
  if (s.kind !== 'tree' || occ.has(`${s.x},${s.y + 1},${s.z}`)) continue;
  if (rand() < ((s.y - 3) % 6 < 2 ? 0.6 : 0.06)) s.c = rand() < 0.5 ? 0xeef4fb : 0xd9e5f2;
}

for (const [x, y] of [[0, 0], [0, 1], [0, 2], [-1, 1], [1, 1], [0, 3]]) put(lights, x, top + y, 0, 0xffd34d, 'star');
const box = (x0, z0, s, c, ribbon) => {
  for (let x = 0; x < s; x++) for (let y = 0; y < s; y++) for (let z = 0; z < s; z++)
    put(solid, x0 + x, y, z0 + z, x === s >> 1 || z === s >> 1 ? ribbon : c, 'gift');
};
box(4, 5, 3, 0xc8323a, 0xf6e7b0); box(-7, 2, 3, 0x2f6fd6, 0xf6e7b0); box(-2, 7, 2, 0xf2c14e, 0xc8323a);

// ---------- scene ----------
const el = document.getElementById('gl');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, alpha: true });
} catch {
  document.getElementById('err').hidden = false;
  document.getElementById('hint').hidden = true;
  throw new Error('WebGL unavailable');
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
camera.position.set(30, 38.6, 30);
const controls = new OrbitControls(camera, el);
controls.target.set(0, 8.6, 0);
Object.assign(controls, { enableZoom: false, enablePan: false, enableDamping: true, autoRotate: !still, autoRotateSpeed: 1, minPolarAngle: 0.8, maxPolarAngle: 1.15 });
scene.add(new THREE.HemisphereLight(0xe6f0ff, 0x30402f, 2));
const sun = new THREE.DirectionalLight(0xfff0dc, 2.2); sun.position.set(10, 25, 14); scene.add(sun);

const cube = new THREE.BoxGeometry(1, 1, 1), m4 = new THREE.Matrix4(), col = new THREE.Color();
const solidMesh = new THREE.InstancedMesh(cube, new THREE.MeshLambertMaterial(), solid.length);
solid.forEach((s, i) => { solidMesh.setMatrixAt(i, m4.makeTranslation(s.x, s.y, s.z)); solidMesh.setColorAt(i, col.set(s.c)); });
scene.add(solidMesh);

const base = lights.length, CAP = base + 400;
const lit = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial({ toneMapped: false }), CAP);
scene.add(lit);

// glow: one soft additive sprite per light, sized in screen pixels
const haloTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(0.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const hPos = new Float32Array(CAP * 3), hCol = new Float32Array(CAP * 3);
const haloGeo = new THREE.BufferGeometry();
haloGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
haloGeo.setAttribute('color', new THREE.BufferAttribute(hCol, 3));
const haloMat = new THREE.PointsMaterial({ map: haloTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: false });
const halos = new THREE.Points(haloGeo, haloMat);
halos.frustumCulled = false;
scene.add(halos);

const placeLight = (L, i, s = 1) => {
  lit.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(L.x, L.y, L.z));
  hPos.set([L.x, L.y, L.z], i * 3);
};
const syncCount = () => {
  lit.count = lights.length; lit.instanceMatrix.needsUpdate = true; lit.boundingSphere = null;
  haloGeo.setDrawRange(0, lights.length); haloGeo.attributes.position.needsUpdate = true;
};
for (const L of lights) { L.col = new THREE.Color(L.c); L.ph = Math.random() * 7; }
lights.forEach((L, i) => { placeLight(L, i); lit.setColorAt(i, L.col); });

// lights the visitor hung, remembered per browser as [solid index, bulb index]
const clock = new THREE.Clock();
const hung = new Map();
const resetBtn = document.getElementById('reset');
const saveHung = () => { store.set('voxel-tree-lights', [...hung]); resetBtn.hidden = !hung.size; };
const hang = (id, b, pop) => {
  if (hung.has(id) || lights.length >= CAP) return;
  const s = solid[id], L = { id, x: s.x, y: s.y, z: s.z, c: bulbs[b], kind: 'hung', col: new THREE.Color(bulbs[b]), ph: Math.random() * 7, born: pop ? clock.elapsedTime : -9 };
  hung.set(id, b); lights.push(L); placeLight(L, lights.length - 1, 1.06); syncCount();
};
// remove one hung light: the last light takes over its slot
const unhang = i => {
  const L = lights[i], last = lights.pop();
  hung.delete(L.id);
  if (last !== L) { lights[i] = last; placeLight(last, i, 1.06); }
  syncCount();
};
for (const [id, b] of store.get('voxel-tree-lights', [])) if (solid[id]?.kind === 'tree' && bulbs[b]) hang(id, b, false);
syncCount(); saveHung();
resetBtn.addEventListener('click', () => { lights.length = base; hung.clear(); syncCount(); saveHung(); });

// ---------- sky layers: stars and pixel snow, behind and in front ----------
const back = document.getElementById('back'), front = document.getElementById('front');
const bg = back.getContext('2d'), fg = front.getContext('2d');
let W = 0, H = 0, k = 1;
const stars = Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.random() ** 1.6 * 0.8, s: Math.random() < 0.15 ? 2 : 1, ph: Math.random() * 7 }));
const flakes = Array.from({ length: 170 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), w: Math.random() * 7 }));

// ---------- New Year: pixel countdown, then fireworks behind the tree ----------
// ?now=2026-12-31T23:59:45 starts the page at that local time, to rehearse midnight
const asked = Date.parse(new URLSearchParams(location.search).get('now'));
const shift = Number.isNaN(asked) ? 0 : asked - Date.now();
const nyBox = document.getElementById('newyear'), digits = document.getElementById('digits');
let ny = { mode: 'off', text: '' }, drawn = '';
const drawDigits = () => {
  const { cells, width } = pixels(ny.text), dpr = renderer.getPixelRatio();
  const big = ny.mode === 'party' || ny.left <= 10;
  const px = Math.max(3, Math.floor(Math.min((W - 32) / width, H * (big && H > 500 ? 0.15 : 0.1) / 5, big && W > 760 ? 22 : 13)));
  digits.width = width * px * dpr; digits.height = 5 * px * dpr;
  digits.style.width = `${width * px}px`; digits.style.height = `${5 * px}px`;
  const g = digits.getContext('2d'), edge = Math.max(1, Math.round(px / 5));
  g.scale(dpr, dpr);
  for (const [x, y] of cells) {
    g.fillStyle = '#b9791f'; g.fillRect(x * px, y * px, px, px);
    g.fillStyle = '#ffd34d'; g.fillRect(x * px, y * px, px, px - edge);
  }
};
const tickNewYear = () => {
  const was = ny.mode;
  ny = newYear(new Date(Date.now() + shift));
  if (ny.mode !== was) {
    nyBox.hidden = ny.mode === 'off';
    document.getElementById('caption').textContent = ny.mode === 'count' ? `until ${ny.year}` : 'Happy New Year!';
    document.getElementById('greeting').textContent = ny.mode === 'party' ? `Happy New Year ${ny.year}!` : '';
    fit();
  }
  if (ny.text && ny.text !== drawn) drawDigits();
  drawn = ny.text;
};

const rockets = [], sparks = [];
let nextRocket = 0;
const drawFireworks = (t, dt) => {
  if (ny.mode === 'party' && !still && t > nextRocket) {
    // busy for the first three minutes, then one now and again all day
    nextRocket = t + (ny.since < 180 ? 0.35 + Math.random() * 0.6 : 3 + Math.random() * 3);
    rockets.push({ x: 0.08 + Math.random() * 0.84, y: 1, to: 0.12 + Math.random() * 0.4, c: bulbs[Math.floor(Math.random() * bulbs.length)] });
  }
  const u = Math.min(W, H), dot = Math.max(2, Math.round(3.5 * k)), css = c => `#${c.toString(16).padStart(6, '0')}`;
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i];
    r.y -= dt * 0.75;
    bg.globalAlpha = 0.9; bg.fillStyle = css(r.c); bg.fillRect(Math.round(r.x * W), Math.round(r.y * H), dot, dot * 3);
    if (r.y > r.to) continue;
    rockets.splice(i, 1);
    for (let n = 0; n < 60; n++) {
      const a = Math.random() * Math.PI * 2, v = u * (0.06 + 0.3 * Math.sqrt(Math.random()));
      sparks.push({ x: r.x * W, y: r.y * H, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: Math.random() < 0.2 ? 0xffffff : r.c, age: 0, life: 1.1 + Math.random() * 0.9 });
    }
  }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.age += dt;
    if (s.age > s.life) { sparks[i] = sparks[sparks.length - 1]; sparks.pop(); continue; }
    const drag = Math.exp(-1.6 * dt);
    s.vx *= drag; s.vy = s.vy * drag + u * 0.12 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    bg.globalAlpha = 1 - (s.age / s.life) ** 2; bg.fillStyle = css(s.c);
    bg.fillRect(Math.round(s.x), Math.round(s.y), dot, dot);
  }
};

const draw2d = (t, dt) => {
  bg.clearRect(0, 0, W, H); fg.clearRect(0, 0, W, H);
  bg.fillStyle = fg.fillStyle = '#fff';
  for (const s of stars) {
    bg.globalAlpha = still ? 0.7 : 0.3 + 0.7 * Math.abs(Math.sin(t * 0.7 + s.ph));
    const z = Math.round(s.s * k); bg.fillRect(Math.round(s.x * W), Math.round(s.y * H), z, z);
  }
  drawFireworks(t, dt);
  bg.fillStyle = '#fff';
  for (const f of flakes) {
    if (!still) {
      f.y += dt * (0.03 + 0.09 * f.z); f.x += Math.sin(t * 0.6 + f.w) * dt * 0.01;
      if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
    }
    const g = f.z < 0.7 ? bg : fg, s = Math.max(1, Math.round((1.5 + f.z * 4.5) * k));
    g.globalAlpha = 0.45 + 0.5 * f.z; g.fillRect(Math.round(f.x * W), Math.round(f.y * H), s, s);
  }
  bg.globalAlpha = fg.globalAlpha = 1;
};

const fit = () => {
  W = innerWidth; H = innerHeight;
  if (!W || !H) return;
  const a = W / H, half = Math.max(16, 11.5 / a), dpr = renderer.getPixelRatio();
  renderer.setSize(W, H, false);
  // zoom out a little to fit the countdown above the star; wide screens have no free sky there
  const sky = ny.mode === 'off' ? 0 : half * (a > 0.75 ? 0.5 : 0.15), mid = half + sky / 2;
  Object.assign(camera, { left: -mid * a, right: mid * a, top: half + sky, bottom: -half });
  camera.updateProjectionMatrix();
  haloMat.size = (H * dpr) / (2 * mid) * 2.6;
  k = Math.min(2, Math.max(0.8, Math.min(W, H) / 500));
  for (const c of [back, front]) { c.width = W * dpr; c.height = H * dpr; c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); }
  if (ny.text) drawDigits();
};
const ro = new ResizeObserver(fit); ro.observe(document.body); fit(); tickNewYear();

// ---------- tap to hang a light ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const hint = document.getElementById('hint');
let down = null;
setTimeout(() => hint.classList.add('gone'), 7000);
el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; hint.classList.add('gone'); });
el.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || performance.now() - down.t > 500) return;
  ndc.set(e.clientX / W * 2 - 1, -(e.clientY / H) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects([solidMesh, lit])[0];
  if (!hit) return;
  if (hit.object === lit) { if (lights[hit.instanceId].kind === 'hung') unhang(hit.instanceId); }
  else if (solid[hit.instanceId].kind === 'tree') hang(hit.instanceId, Math.floor(Math.random() * bulbs.length), !still);
  else return;
  saveHung();
});

// ---------- loop ----------
// in the last ten seconds the lights go out and fill the tree from the bottom up, the star at midnight
const filling = L => L.y < top * (1 - ny.left / 10) ? 1 : 0.08;
const level = (L, t) => ny.mode === 'count' && ny.left <= 10 && !still ? filling(L) : L.kind === 'star' || still ? 1 : 0.25 + 0.75 * Math.min(1, Math.max(0, Math.sin(t * 1.6 + L.ph) * 3 + 0.5));
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  tickNewYear();
  lights.forEach((L, i) => {
    col.copy(L.col).multiplyScalar(level(L, t));
    lit.setColorAt(i, col);
    hCol.set([col.r * 0.8, col.g * 0.8, col.b * 0.8], i * 3);
    const p = (t - L.born) / 0.35;
    if (p >= 0 && p <= 1.2) { placeLight(L, i, 1.06 + 0.9 * Math.max(0, 1 - p) ** 2); lit.instanceMatrix.needsUpdate = true; }
  });
  lit.instanceColor.needsUpdate = true;
  haloGeo.attributes.color.needsUpdate = true;
  controls.update();
  renderer.render(scene, camera);
  draw2d(t, dt);
});
