// CORE: renderer, scene, fog, material helpers, procedural texture generators, environment map, glow sprites, shared GLSL noise.
// Everything is drawn in code (canvas + three.js). No image files are loaded.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { W, H, hash } from './lib.js';
export { THREE };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const D2R = Math.PI / 180;
export const frac = (x) => x - Math.floor(x);
export const YEL = '#F6B91E', ORG = '#FF8A1F', RED = '#E8443A', CYAN = '#6FE3FF';

// ---------- renderer ----------
export const stage = document.getElementById('stage');
export const renderer = new THREE.WebGLRenderer({ canvas: stage, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
export const rt = new THREE.WebGLRenderTarget(W / 2, H / 2, { type: THREE.HalfFloatType, samples: 0 });
export const accum = new THREE.WebGLRenderTarget(W / 2, H / 2, { type: THREE.HalfFloatType, depthBuffer: false });

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
export const HOR = [0.011, 0.045, 0.07];                                        // horizon / fog colour (linear)
scene.fog = new THREE.FogExp2(0x000000, 0.0085); scene.fog.color.setRGB(...HOR);
export const mat = (color, roughness = 0.75, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: true, ...extra });
export const glow = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), fog: false });
export function add(geo, material, x, y, z, parent = scene) { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
export const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const rbox = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 2, r);
// ---------- procedural textures (canvas, drawn once) ----------
export const cv = (w, h, draw) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); draw(c.getContext('2d'), w, h); return c; };
export const texOf = (c, { rep = [1, 1], srgb = true, wrapT = THREE.RepeatWrapping, flipY = true } = {}) => {
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = wrapT; t.repeat.set(...rep); t.flipY = flipY;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export let SD = 1; export const rnd = () => hash((SD++) * 0.6173 + 0.5);
export const grain = (c, x0, y0, w, h, n, dir, col) => {   // wavy grain lines (dir 'v' = along y)
  for (let g = 0; g < n; g++) { c.strokeStyle = `rgba(${col},${0.06 + 0.16 * rnd()})`; c.lineWidth = 0.8 + rnd() * 2.2; c.beginPath();
    const o = rnd() * (dir === 'v' ? w : h), ph = rnd() * 6, am = 1 + rnd() * 3;
    for (let s = 0; s <= 40; s++) { const k = s / 40; if (dir === 'v') c.lineTo(x0 + o + Math.sin(k * 9 + ph) * am, y0 + k * h); else c.lineTo(x0 + k * w, y0 + o + Math.sin(k * 9 + ph) * am); } c.stroke(); } };
// deck: 5 planks per metre, running along the ship, butt joints and nail heads
export const deckTex = texOf(cv(512, 512, (c, w, h) => { const P = 5, pw = w / P;
  for (let i = 0; i < P; i++) { const b = 0.85 + 0.25 * rnd(); c.fillStyle = `rgb(${172 * b | 0},${124 * b | 0},${76 * b | 0})`; c.fillRect(i * pw, 0, pw, h);
    grain(c, i * pw, 0, pw, h, 26, 'v', '70,38,14');
    if (rnd() < 0.7) { const kx = i * pw + pw * (0.3 + 0.4 * rnd()), ky = rnd() * h; c.fillStyle = 'rgba(70,38,14,0.45)'; c.beginPath(); c.ellipse(kx, ky, 4, 9, 0, 0, 7); c.fill(); }
    const jy = rnd() * h; c.fillStyle = 'rgba(28,16,8,0.85)'; c.fillRect(i * pw, jy, pw, 3);
    c.fillStyle = 'rgba(40,40,46,0.9)'; for (const yy of [jy - 9, jy + 12]) for (const xx of [i * pw + 18, i * pw + pw - 18]) { c.beginPath(); c.arc(xx, (yy + h) % h, 2.6, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(25,14,6,0.95)'; c.fillRect(i * pw, 0, 3.5, h); } }), { rep: [1.4, 1.4] });
// hull: varnished rail cap, red planks with rivets, cream boot stripe, dark antifouling (flipY off: v=0 is the deck edge)
export const hullTex = texOf(cv(1024, 512, (c, w, h) => {
  c.fillStyle = '#5a3218'; c.fillRect(0, 0, w, 0.09 * h); grain(c, 0, 0, w, 0.09 * h, 20, 'h', '30,14,4');
  const P = 5, y0 = 0.09 * h, y1 = 0.56 * h, ph = (y1 - y0) / P;
  for (let i = 0; i < P; i++) { const b = 0.82 + 0.22 * rnd(); c.fillStyle = `rgb(${196 * b | 0},${46 * b | 0},${34 * b | 0})`; c.fillRect(0, y0 + i * ph, w, ph);
    grain(c, 0, y0 + i * ph, w, ph, 14, 'h', '90,14,8');
    for (let x = 0; x < w; x += 128 + 0 * i) { const xx = x + (i % 2) * 64; c.fillStyle = 'rgba(50,10,6,0.8)'; c.fillRect(xx, y0 + i * ph, 2.5, ph); }
    c.fillStyle = 'rgba(40,8,6,0.9)'; c.fillRect(0, y0 + i * ph, w, 3);
    for (let x = 16; x < w; x += 32) { c.fillStyle = 'rgba(30,6,4,0.7)'; c.beginPath(); c.arc(x, y0 + i * ph + 9, 3, 0, 7); c.fill(); c.fillStyle = 'rgba(255,190,160,0.35)'; c.beginPath(); c.arc(x - 1, y0 + i * ph + 8, 1.4, 0, 7); c.fill(); } }
  c.fillStyle = '#efe4c6'; c.fillRect(0, y1, w, 0.07 * h); c.fillStyle = '#c9a24a'; c.fillRect(0, y1 + 0.07 * h, w, 4);
  c.fillStyle = '#0e2a33'; c.fillRect(0, y1 + 0.07 * h + 4, w, h); grain(c, 0, y1 + 0.08 * h, w, h * 0.35, 12, 'h', '0,0,0');
}), { rep: [0.55, 1], wrapT: THREE.ClampToEdgeWrapping, flipY: false });
// painted vertical planks for the cabin
export const cabinTex = texOf(cv(512, 512, (c, w, h) => { const P = 7, pw = w / P;
  for (let i = 0; i < P; i++) { const b = 0.9 + 0.12 * rnd(); c.fillStyle = `rgb(${236 * b | 0},${222 * b | 0},${190 * b | 0})`; c.fillRect(i * pw, 0, pw, h);
    grain(c, i * pw, 0, pw, h, 8, 'v', '120,90,50'); c.fillStyle = 'rgba(80,56,30,0.55)'; c.fillRect(i * pw, 0, 3, h); }
  c.fillStyle = 'rgba(70,50,30,0.25)'; c.fillRect(0, h - 40, w, 40); }), { rep: [1.5, 1] });
export const darkWoodTex = texOf(cv(256, 256, (c, w, h) => { c.fillStyle = '#6b4126'; c.fillRect(0, 0, w, h); grain(c, 0, 0, w, h, 40, 'v', '30,14,4'); }), { rep: [1, 2] });
export const staveTex = texOf(cv(512, 256, (c, w, h) => { const P = 12, pw = w / P;
  for (let i = 0; i < P; i++) { const b = 0.8 + 0.3 * rnd(); c.fillStyle = `rgb(${150 * b | 0},${94 * b | 0},${50 * b | 0})`; c.fillRect(i * pw, 0, pw, h); grain(c, i * pw, 0, pw, h, 5, 'v', '50,24,8'); c.fillStyle = 'rgba(30,14,4,0.8)'; c.fillRect(i * pw, 0, 2, h); } }));
export const ropeTex = texOf(cv(128, 128, (c, w, h) => { c.fillStyle = '#c9a46a'; c.fillRect(0, 0, w, h);
  for (let i = -8; i < 16; i++) { c.strokeStyle = 'rgba(90,60,28,0.75)'; c.lineWidth = 5; c.beginPath(); c.moveTo(i * 16, 0); c.lineTo(i * 16 + 64, h); c.stroke(); c.strokeStyle = 'rgba(255,235,190,0.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(i * 16 + 6, 0); c.lineTo(i * 16 + 70, h); c.stroke(); } }), { rep: [20, 1] });
// sail cloth: weave, panel seams with stitching, corner patches and a compass-star emblem
export const sailTex = texOf(cv(512, 1024, (c, w, h) => {
  c.fillStyle = '#f3e9d2'; c.fillRect(0, 0, w, h);
  const id = c.getImageData(0, 0, w, h), d = id.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (y * w + x) * 4, wv = ((x % 4 < 2) ^ (y % 4 < 2)) ? 7 : -5, n = (hash(x * 0.13 + y * 7.31) - 0.5) * 10; d[k] += wv + n; d[k + 1] += wv + n; d[k + 2] += wv + n * 0.8; }
  c.putImageData(id, 0, 0);
  const NP = 9; for (let i = 1; i < NP; i++) { const y = i / NP * h; c.fillStyle = 'rgba(150,120,80,0.18)'; c.fillRect(0, y - 9, w, 18); c.strokeStyle = 'rgba(120,92,58,0.55)'; c.lineWidth = 2; c.setLineDash([7, 6]);
    for (const o of [-6, 6]) { c.beginPath(); c.moveTo(0, y + o); c.lineTo(w, y + o); c.stroke(); } c.setLineDash([]); }
  for (let i = 0; i < NP; i++) { c.fillStyle = `rgba(150,120,80,${0.04 * rnd()})`; c.fillRect(0, i / NP * h, w, h / NP); }
  c.fillStyle = 'rgba(210,190,150,0.7)'; c.beginPath(); c.moveTo(0, h); c.lineTo(110, h); c.lineTo(0, h - 160); c.fill(); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 150); c.lineTo(70, 0); c.fill();
  c.strokeStyle = 'rgba(120,92,58,0.6)'; c.lineWidth = 10; c.strokeRect(0, 0, w, h);
  const cx = w * 0.36, cy = h * 0.68; c.save(); c.translate(cx, cy);
  c.fillStyle = 'rgba(28,72,128,0.85)'; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 4 === 0 ? 120 : i % 2 ? 26 : 70; c.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } c.closePath(); c.fill();
  c.strokeStyle = 'rgba(28,72,128,0.85)'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 92, 0, 7); c.stroke(); c.fillStyle = 'rgba(232,160,40,0.95)'; c.beginPath(); c.arc(0, 0, 18, 0, 7); c.fill(); c.restore();
}));
// flag: amber with a navy star
export const flagTex = texOf(cv(256, 160, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#FFC82E'); g.addColorStop(1, '#FF8A1F'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#16305e'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? 22 : 52; c.lineTo(90 + Math.sin(a) * r, 80 - Math.cos(a) * r); } c.closePath(); c.fill(); }));
// ocean ripples (tileable normal map)
export const rippleTex = (() => { const N = 256, c = cv(N, N, () => {}), x2 = c.getContext('2d'), id = x2.createImageData(N, N), hgt = new Float32Array(N * N);
  const waves = []; for (let i = 0; i < 14; i++) waves.push([Math.round((rnd() - 0.5) * 16), Math.round((rnd() - 0.5) * 16) || 1, rnd() * 6.28, 0.3 + rnd()]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (const [a, b, p, A] of waves) s += A * Math.sin((a * x + b * y) / N * Math.PI * 2 + p) / Math.hypot(a, b); hgt[y * N + x] = s; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = hgt[y * N + (x + 1) % N] - hgt[y * N + (x + N - 1) % N], dy = hgt[((y + 1) % N) * N + x] - hgt[((y + N - 1) % N) * N + x];
    const n = V(-dx * 2.2, -dy * 2.2, 1).normalize(), k = (y * N + x) * 4; id.data[k] = (n.x * 0.5 + 0.5) * 255; id.data[k + 1] = (n.y * 0.5 + 0.5) * 255; id.data[k + 2] = (n.z * 0.5 + 0.5) * 255; id.data[k + 3] = 255; }
  x2.putImageData(id, 0, 0); return texOf(c, { srgb: false, rep: [70, 70] }); })();
// brushed brass (roughness) and crinkled gold foil
export const brushTex = texOf(cv(256, 256, (c, w, h) => { c.fillStyle = '#6a6a6a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { const g = 70 + rnd() * 80 | 0; c.strokeStyle = `rgba(${g},${g},${g},0.5)`; c.lineWidth = 1; const y = rnd() * h; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + (rnd() - 0.5) * 4); c.stroke(); } }), { srgb: false });
export const foilTex = texOf(cv(256, 256, (c, w, h) => { for (let i = 0; i < 260; i++) { const b = 0.55 + 0.6 * rnd(); c.fillStyle = `rgb(${Math.min(255, 235 * b) | 0},${Math.min(255, 178 * b) | 0},${70 * b | 0})`; c.beginPath(); const x = rnd() * w, y = rnd() * h; c.moveTo(x, y); for (let k = 0; k < 4; k++) c.lineTo(x + (rnd() - 0.5) * 70, y + (rnd() - 0.5) * 70); c.fill(); } }));
export const panelTex = texOf(cv(256, 128, (c, w, h) => { c.fillStyle = '#0b1f4d'; c.fillRect(0, 0, w, h); for (let x = 0; x < 8; x++) for (let y = 0; y < 4; y++) { const g = c.createLinearGradient(0, y * 32, 0, y * 32 + 32); g.addColorStop(0, '#2a5bc4'); g.addColorStop(1, '#102c6e'); c.fillStyle = g; c.fillRect(x * 32 + 2, y * 32 + 2, 28, 28); } }));
// soft round sprite + 4-point glint
export const glowTex = texOf(cv(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,0.55)'); g.addColorStop(0.5, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }), { srgb: false });
export const glintTex = texOf(cv(256, 256, (c) => { c.translate(128, 128); for (const r of [0, Math.PI / 2]) { c.save(); c.rotate(r); const g = c.createLinearGradient(-128, 0, 128, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-128, -2.5, 256, 5); c.restore(); }
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 60); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-128, -128, 256, 256); }), { srgb: false });
export const halo = (r, g, b, size, parent, pos, glint = false) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glint ? glintTex : glowTex, color: new THREE.Color(r, g, b), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  s.scale.setScalar(size); s.position.copy(pos); parent.add(s); s.userData.base = size; return s; };

// environment for metals and water (a night sky with one warm and one cyan panel)
export const envTex = (() => { const es = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vD; void main(){ float h = normalize(vD).y; vec3 c = mix(vec3(0.06,0.22,0.3), vec3(0.03,0.02,0.12), smoothstep(-0.05, 0.6, h)); if (h < 0.0) c = vec3(0.01, 0.03, 0.06); gl_FragColor = vec4(c, 1.0); }' })));
  const panel = (col, pos, w = 18, h = 9) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })); m.position.copy(pos); m.lookAt(0, 0, 0); es.add(m); };
  panel(new THREE.Color(7, 3.6, 1.1), V(32, 14, 26)); panel(new THREE.Color(0.5, 2.6, 3.4), V(-30, 18, -24)); panel(new THREE.Color(1.6, 1.5, 2.2), V(0, 40, 0), 30, 30);
  const t = pm.fromScene(es, 0.03).texture; pm.dispose(); return t; })();
export const brass = (rough = 0.32) => new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: rough, roughnessMap: brushTex, envMap: envTex, envMapIntensity: 1.6 });

// ---------- shared GLSL noise ----------
export const NOISE = `float hh(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y), mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }`;
export const pts = (n, size, atten, blending = THREE.AdditiveBlending, alpha = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * (alpha ? 4 : 3)), alpha ? 4 : 3));
  const m = new THREE.PointsMaterial({ size, sizeAttenuation: atten, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending, fog: false }); const p = new THREE.Points(g, m); p.frustumCulled = false; return p; };
