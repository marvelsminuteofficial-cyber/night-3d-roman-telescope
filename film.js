// Twin supermassive black holes — 100% custom world, no template props, fully custom world.
// Fast-paced: hook frame already close on black hole A, camera keys every 2-3.5 s.
import { THREE, V, D2R, scene, halo, pts } from './engine/core.js';
import { W, H, clamp, lerp, seg, smooth, easeOut, easeInOut, hash } from './engine/lib.js';
import { makeOverlay, loadFonts } from './engine/overlay.js';
import { makeRig } from './engine/camera.js';
import { makePost } from './engine/post.js';

const WORDS = await (await fetch('./audio/words.json')).json();
const CFG = await (await fetch('./config.json')).json();
export const total = WORDS[WORDS.length - 1][1] + 2.5; // ~38.96 s

scene.fog = new THREE.FogExp2(0x05030f, 0.0045);

// ---------- starfield + nebula wash (custom) ----------
function starShell(n, rMin, rMax, size, seed) {
  const p = pts(n, size, true), pos = p.geometry.attributes.position, col = p.geometry.attributes.color;
  for (let i = 0; i < n; i++) {
    const u = hash(i * 3 + seed) * 2 - 1, a = hash(i * 3 + 1 + seed) * 6.283, r = rMin + hash(i * 3 + 2 + seed) * (rMax - rMin);
    const s = Math.sqrt(1 - u * u);
    pos.setXYZ(i, Math.cos(a) * s * r, u * r * 0.72, Math.sin(a) * s * r - 60);
    const warm = hash(i * 7 + seed), b = 0.35 + hash(i * 5 + seed) * 0.95;
    col.setXYZ(i, b, b * (0.82 + warm * 0.18), b * (1.05 - warm * 0.35));
  }
  scene.add(p); return p;
}
const starsFar = starShell(5200, 190, 320, 1.15, 11);
const starsNear = starShell(900, 70, 150, 0.8, 47);
for (let i = 0; i < 16; i++) {
  const c = [[0.34, 0.16, 0.62], [0.12, 0.3, 0.66], [0.62, 0.24, 0.4], [0.1, 0.44, 0.5]][i % 4];
  halo(c[0]*.45, c[1]*.45, c[2]*.45, 55 + hash(i * 3) * 80, scene,
    V((hash(i * 3 + 1) - 0.5) * 260, (hash(i * 3 + 2) - 0.5) * 190, -190 - hash(i) * 70));
}

// ---------- one black hole: event horizon, photon ring, accretion disk, jets ----------
function spiralPts(n, rIn, rOut, arms, colors, size, seed, flat = 0.055) {
  const p = pts(n, size, true), pos = p.geometry.attributes.position, col = p.geometry.attributes.color;
  for (let i = 0; i < n; i++) {
    const k = Math.pow(hash(i * 3 + seed), 0.72), r = rIn + k * (rOut - rIn);
    const a = (i % arms) / arms * 6.283 + r * 0.34 + (hash(i * 3 + 1 + seed) - 0.5) * (0.55 - k * 0.3);
    pos.setXYZ(i, Math.cos(a) * r, (hash(i * 3 + 2 + seed) - 0.5) * r * flat * 2, Math.sin(a) * r);
    const c = colors[Math.min(colors.length - 1, Math.floor(k * colors.length))], b = (1.0 - k * 0.6) * (0.55 + hash(i * 7 + seed) * 0.45);
    col.setXYZ(i, c[0] * b, c[1] * b, c[2] * b);
  }
  return p;
}
function makeBlackHole(scale, diskColors, jetColor, seed) {
  const g = new THREE.Group();
  const horizon = new THREE.Mesh(new THREE.SphereGeometry(2.6, 40, 28),
    new THREE.MeshBasicMaterial({ color: 0x000000 }));
  g.add(horizon);
  const photon = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.16, 12, 90),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.35, 0.9, 0.38), fog: false }));
  photon.rotation.x = Math.PI / 2 - 0.32; g.add(photon);
  const photon2 = new THREE.Mesh(new THREE.TorusGeometry(3.35, 0.07, 10, 90),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 0.6, 0.45), fog: false, transparent: true, opacity: 0.8 }));
  photon2.rotation.x = Math.PI / 2 + 0.55; g.add(photon2);
  const disk = new THREE.Group(); disk.rotation.x = 0.32; g.add(disk);
  const diskPts = spiralPts(6500, 3.5, 11.5, 3, diskColors, 0.34, seed);
  disk.add(diskPts);
  const diskRing = new THREE.Mesh(new THREE.TorusGeometry(6.4, 1.5, 10, 80),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 0.62, 0.24), transparent: true, opacity: 0.07,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  diskRing.rotation.x = Math.PI / 2; diskRing.scale.z = 0.16; disk.add(diskRing);
  const jets = new THREE.Group(); jets.rotation.z = 0.32; g.add(jets);
  for (const dir of [1, -1]) {
    const jet = new THREE.Mesh(new THREE.ConeGeometry(1.15, 30, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: jetColor, transparent: true, opacity: 0.11,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    jet.position.y = dir * 16.5; if (dir < 0) jet.rotation.x = Math.PI; jets.add(jet);
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.38, 30, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 0.9, 1.2), transparent: true, opacity: 0.2,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    core.position.y = dir * 16.5; if (dir < 0) core.rotation.x = Math.PI; jets.add(core);
  }
  halo(0.55, 0.34, 0.16, 13, g, V(0, 0, 0));
  g.scale.setScalar(scale);
  scene.add(g);
  return { g, disk, diskPts, jets, photon, photon2 };
}
const bhA = makeBlackHole(1.12, [[1.05, 0.72, 0.34], [0.9, 0.48, 0.2], [0.58, 0.28, 0.3], [0.3, 0.24, 0.55]], new THREE.Color(0.2, 0.45, 0.9), 101);
const bhB = makeBlackHole(0.96, [[0.95, 0.65, 0.42], [0.82, 0.42, 0.3], [0.52, 0.28, 0.45], [0.28, 0.28, 0.6]], new THREE.Color(0.48, 0.3, 0.95), 307);

// host-galaxy star streams swirling around each hole + tidal bridge between them
function galaxyStream(seed, colors) {
  const p = spiralPts(4200, 9, 34, 2, colors, 0.42, seed, 0.16);
  p.rotation.x = 0.5; scene.add(p); return p;
}
const galA = galaxyStream(503, [[0.62, 0.48, 0.32], [0.5, 0.4, 0.45], [0.32, 0.36, 0.6]]);
const galB = galaxyStream(701, [[0.58, 0.46, 0.42], [0.48, 0.36, 0.52], [0.3, 0.34, 0.62]]);
const bridge = pts(2600, 0.36, true); scene.add(bridge);
const bridgeSeed = [];
for (let i = 0; i < 2600; i++) bridgeSeed.push([hash(i * 3 + 9), (hash(i * 3 + 10) - 0.5), (hash(i * 3 + 11) - 0.5), hash(i * 7 + 9)]);

// gravitational-wave ripple rings from the pair's centre
const gwRings = [];
for (let i = 0; i < 7; i++) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 8, 110),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 1.5, 1.9), transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  ring.rotation.x = Math.PI / 2 - 0.42; scene.add(ring); gwRings.push(ring);
}

// ---------- custom Chandra-style X-ray telescope prop ----------
const chandra = new THREE.Group(); scene.add(chandra);
{
  const gold = new THREE.MeshStandardMaterial({ color: 0xc9973f, roughness: 0.34, metalness: 0.9 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xc7d2e2, roughness: 0.3, metalness: 0.85 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x232c44, roughness: 0.55, metalness: 0.5 });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 6.4, 24), gold); chandra.add(tube);
  const aperture = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.9, 0.9, 24), silver); aperture.position.y = 3.6; chandra.add(aperture);
  const eye = new THREE.Mesh(new THREE.CircleGeometry(0.78, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.5, 2.0), fog: false }));
  eye.position.y = 4.06; eye.rotation.x = -Math.PI / 2; chandra.add(eye);
  const bus = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.7, 1.9), dark); bus.position.y = -4.0; chandra.add(bus);
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x1c3f8f, roughness: 0.25, metalness: 0.6, emissive: 0x0a1e4d, emissiveIntensity: 0.7 });
  for (const dir of [1, -1]) {
    const wing = new THREE.Group(); wing.position.set(dir * 1.0, -3.4, 0); wing.rotation.z = dir * 0.5; chandra.add(wing);
    for (let i = 0; i < 3; i++) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 1.7), panelMat);
      panel.position.x = dir * (1.4 + i * 2.65); wing.add(panel);
    }
  }
  const dish = new THREE.Mesh(new THREE.SphereGeometry(1.25, 22, 10, 0, Math.PI * 2, 0, Math.PI / 3.1),
    new THREE.MeshStandardMaterial({ color: 0xdbe5f2, roughness: 0.35, metalness: 0.6, side: THREE.DoubleSide }));
  dish.position.set(0, -5.4, 0.8); dish.rotation.x = 2.7; chandra.add(dish);
  halo(0.3, 0.55, 0.8, 5.5, chandra, V(0, 4.1, 0));
  chandra.rotation.set(0.9, 0.4, -0.7);
}

// ---------- lights ----------
const key = new THREE.DirectionalLight(new THREE.Color(1.0, 0.82, 0.6), 2.4); scene.add(key, key.target);
const rim = new THREE.DirectionalLight(new THREE.Color(0.35, 0.75, 1.2), 1.5); scene.add(rim, rim.target);
scene.add(new THREE.HemisphereLight(new THREE.Color(0.4, 0.36, 0.85), new THREE.Color(0.08, 0.04, 0.14), 0.7));
const glowA = new THREE.PointLight(0xff9a3c, 900, 130, 2); scene.add(glowA);
const glowB = new THREE.PointLight(0xb478ff, 800, 130, 2); scene.add(glowB);

// ---------- fast camera rail (keys every 2-3.5 s) ----------
const camera = new THREE.PerspectiveCamera(52, W / H, 0.05, 1400);
const A0 = V(-15, 1, -42), B0 = V(15, 4, -48), MID = V(0, 2.5, -45);
const KEYS = [
  [0.0, V(-7.5, 4.5, -24), A0],                       // HOOK: already close on hole A
  [2.6, V(6, 7, -26), B0],                            // whip across to twin B
  [5.2, V(0, 10, -2), MID],                           // pull back: both monsters, 570 numeral
  [8.2, V(-20, -3, -26), A0],                         // dive under A's disk
  [11.4, V(16, 13, -14), MID],                        // orbit wide, 10M+ numeral
  [14.2, V(-4, -9, -8), V(2, 4, -44)],                // Chandra foreground pass
  [17.1, V(23, 2, -30), B0],                          // close on B, 2B numeral
  [20.1, V(-26, 16, -8), MID],                        // galaxy streams wide
  [23.1, V(24, -10, -12), MID],                       // opposite orbit, circling kings
  [26.0, V(0, 6, -16), MID],                          // merger preview, GW rings ignite
  [29.0, V(-9, 1, -28), MID],                         // dive toward centre
  [31.9, V(12, 14, -4), MID],                         // pull back ringing space
  [35.1, V(0, 8, 6), MID],                            // ending wide, stamp
  [total, V(0, 10, 13), MID],
];
const rig = makeRig(camera, KEYS, total, { bankAmount: 0.13 });

// ---------- overlay ----------
const A = {};
const O = makeOverlay(camera);
await loadFonts();
const captions = O.makeCaptions(WORDS, { keywords: CFG.keywords || [], y: 300 });
function overlay(t) {
  O.clear();
  O.chip(A.a, 'MG B2016+112', { sub: 'TWIN BLACK HOLES FOUND', dx: 150, dy: -210, a0: 0.8, a1: 4.6 }, t);
  O.numeral(A.mid, Math.round(570 * easeInOut(seg(t, 6.05, 7.35))) + '', 'LIGHT-YEARS APART', 6.05, 9.95, t, 0, 330);
  O.numeral(A.a, Math.round(10 * easeInOut(seg(t, 12.3, 13.1))) + 'M' + (t > 13.1 ? '+' : ''), 'SUNS EACH', 12.3, 14.7, t, 60, -320);
  O.chip(A.tel, 'CHANDRA X-RAY', { sub: 'SAW THEM FIRST', dx: 170, dy: -150, a0: 14.1, a1: 16.9 }, t);
  O.numeral(A.b, Math.round(2 * easeInOut(seg(t, 15.6, 16.4))) + 'B', 'YEARS OLD UNIVERSE', 15.6, 18.4, t, -60, 320);
  O.chip(A.mid, 'TWO GALAXIES CRASHED', { sub: 'THE KINGS NOW CIRCLE', dx: 0, dy: -330, a0: 21.5, a1: 24.9 }, t);
  O.chip(A.mid, 'GRAVITATIONAL WAVES', { sub: 'SPACE WILL RING', dx: 0, dy: 360, a0: 27.0, a1: 30.8 }, t);
  O.stamp('A COSMIC CRASH', W / 2, 1400, 35.4, total - 0.3, t);
  captions(t);
  O.ovTex.needsUpdate = true;
}

// ---------- pose: pure function of t ----------
function pose(t) {
  const orbit = 0.16 + t * 0.021;                       // slow circling, visibly closing in
  const sep = lerp(30, 21, smooth(seg(t, 0, total)));   // falling toward each other
  const cx = 0, cy = 2.5, cz = -45;
  const ax = cx - Math.cos(orbit) * sep / 2, az = cz + Math.sin(orbit) * sep * 0.32;
  const bx = cx + Math.cos(orbit) * sep / 2, bz = cz - Math.sin(orbit) * sep * 0.32;
  bhA.g.position.set(ax, cy - 1.2 + Math.sin(t * 0.5) * 0.5, az);
  bhB.g.position.set(bx, cy + 1.6 + Math.cos(t * 0.44) * 0.5, bz);
  bhA.disk.rotation.z = t * 0.55; bhB.disk.rotation.z = -t * 0.48;
  bhA.jets.rotation.y = t * 0.3; bhB.jets.rotation.y = -t * 0.26;
  const pulse = 1 + Math.sin(t * 2.6) * 0.035;
  bhA.photon.scale.setScalar(pulse); bhB.photon.scale.setScalar(2 - pulse);
  galA.position.copy(bhA.g.position); galA.rotation.z = t * 0.07;
  galB.position.copy(bhB.g.position); galB.rotation.z = -t * 0.06;
  // tidal bridge of stars stretched between the twins
  const bp = bridge.geometry.attributes.position, bc = bridge.geometry.attributes.color;
  for (let i = 0; i < bridgeSeed.length; i++) {
    const [k, oy, oz, tw] = bridgeSeed[i];
    const sag = Math.sin(k * Math.PI) * 3.2;
    bp.setXYZ(i,
      lerp(ax, bx, k) + oy * (2 + sag),
      lerp(bhA.g.position.y, bhB.g.position.y, k) + oy * 5 - sag * 0.4 + Math.sin(t * 1.4 + tw * 9) * 0.35,
      lerp(az, bz, k) + oz * (2 + sag));
    const b = 0.35 + tw * 0.75;
    bc.setXYZ(i, b, b * 0.82, b * 1.05);
  }
  bp.needsUpdate = true; bc.needsUpdate = true;
  // gravitational-wave rings: faint early, strong from the merger line (25.7 s)
  const gwPower = 0.25 + 0.75 * smooth(seg(t, 25.4, 28.1));
  for (let i = 0; i < gwRings.length; i++) {
    const ph = (t * 0.16 + i / gwRings.length) % 1;
    const ring = gwRings[i];
    ring.position.set(cx, cy, cz);
    ring.scale.setScalar(4 + ph * 52);
    ring.material.opacity = (1 - ph) * 0.5 * gwPower;
  }
  // Chandra drifts through the foreground mid-film
  const telK = smooth(seg(t, 10.5, 19));
  chandra.position.set(lerp(-13, 9, telK), lerp(-11, -7.5, telK) + Math.sin(t * 0.7) * 0.4, lerp(-16, -20, telK));
  chandra.rotation.y = 0.4 + t * 0.05;
  starsFar.rotation.y = t * 0.0022; starsNear.rotation.y = -t * 0.0035;
  glowA.position.copy(bhA.g.position); glowB.position.copy(bhB.g.position);
  scene.updateMatrixWorld(true);
  A.a = bhA.g.position.clone(); A.b = bhB.g.position.clone();
  A.mid = V(cx, cy, cz); A.tel = chandra.position.clone().add(V(0, 3, 0));
}
function shoot(t, k = 0, n = 1) { rig.shoot(t, k, n); }
function lights() {
  const focus = camera.position.clone().add(V(0, 0, -20));
  key.position.copy(focus).add(V(-24, 36, 26)); key.target.position.copy(focus);
  rim.position.copy(focus).add(V(30, 14, -30)); rim.target.position.copy(focus);
}
const renderAt = makePost(O.ovTex, { bloomStrength: 0.16, bloomRadius: 0.4, bloomThreshold: 1.15 })(camera, { pose, shoot, lights, overlay });
window.renderAt = renderAt; window.total = total;
export { renderAt };
