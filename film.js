// Roman Telescope — night 3D explainer built on the Night 3D Explainer Style kit (./engine).
// Voice sets the clock: audio/words.json word timings; total = last word + 3.4 s tail for the ending stamp.
import { THREE, V, D2R, scene, renderer, YEL, RED, CYAN, halo, pts } from './engine/core.js';
import { W, H, clamp, lerp, seg, smooth, easeOut, easeInOut, hash } from './engine/lib.js';
import { buildOcean, buildShip, buildLighthouse, buildClouds, buildSky, buildSatellite, buildGlobe } from './engine/props.js';
import { makeOverlay, loadFonts } from './engine/overlay.js';
import { makeRig } from './engine/camera.js';
import { makePost } from './engine/post.js';

const WORDS = await (await fetch('./audio/words.json')).json();
const CFG = await (await fetch('./config.json')).json();
export const total = WORDS[WORDS.length - 1][1] + 3.4;

// ---------- world: sea, ship, lighthouse, sky, telescope satellite, globe ----------
const sea = new THREE.Group(); scene.add(sea);
const oceanP = buildOcean(sea);
const shipP = buildShip(sea); shipP.ship.visible = false;
const lighthouse = buildLighthouse(sea, V(-4, 0, -62)); lighthouse.home.visible = false;
const clouds = buildClouds(scene);
const sky = buildSky();
const LAT = 34 * D2R, qSea = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(0, Math.sin(LAT), -Math.cos(LAT)));
sky.sky.quaternion.copy(qSea);
const sat = buildSatellite(sea, V(7, 27, -34), V(0, 6.8, -0.6));
sat.satBody.scale.setScalar(2.6);
const GLOBE_C = V(0, 96, -78);
const globeP = buildGlobe(GLOBE_C, 14);
globeP.globeRoot.visible = false;


// ---------- v2 custom world: mountaintop observatory + mosaic photo panel ----------
const obs = new THREE.Group(); obs.position.set(0, 0, -8); scene.add(obs);
const rockMat = new THREE.MeshStandardMaterial({ color: 0x2c3550, roughness: .95, flatShading: true });
const rock = new THREE.Mesh(new THREE.ConeGeometry(13, 15, 9), rockMat); rock.position.y = 3.4; obs.add(rock);
const plateau = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 9, 1.6, 9), rockMat); plateau.position.y = 10.6; obs.add(plateau);
const domeMat = new THREE.MeshStandardMaterial({ color: 0xd8dee8, roughness: .35, metalness: .55 });
const domeBase = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 2.6, 24), domeMat); domeBase.position.set(-1.6, 12.7, 0); obs.add(domeBase);
const dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), domeMat); dome.position.set(-1.6, 14, 0); obs.add(dome);
const slit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.2, .3), new THREE.MeshStandardMaterial({ color: 0x11182c, roughness: .6 }));
slit.position.set(-1.6, 15.2, 3.05); slit.rotation.x = -.5; obs.add(slit);
const scope = new THREE.Mesh(new THREE.CylinderGeometry(.42, .55, 5.4, 16),
  new THREE.MeshStandardMaterial({ color: 0xc9a44a, roughness: .3, metalness: .8 }));
scope.position.set(-1.6, 15.6, 1.6); scope.rotation.x = 1.0; obs.add(scope);
halo(1.3, .9, .45, 7, obs, V(-1.6, 17.6, 3.4));
const dishMat = new THREE.MeshStandardMaterial({ color: 0xb9c6d8, roughness: .4, metalness: .5, side: THREE.DoubleSide });
for (const [dx, dz, sc] of [[4.6, 1.8, 1], [5.6, -2.6, .7], [-5.8, -2.2, .8]]) {
  const dish = new THREE.Mesh(new THREE.SphereGeometry(2.1 * sc, 22, 10, 0, Math.PI * 2, 0, Math.PI / 3.2), dishMat);
  dish.position.set(dx, 12.6, dz); dish.rotation.x = 2.5; obs.add(dish);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(.16, .22, 2.2, 8), rockMat);
  mast.position.set(dx, 11.4, dz); obs.add(mast);
}
for (let i = 0; i < 26; i++) {
  const a = hash(i * 3) * 6.28, r = 5.6 + hash(i * 3 + 1) * 2.2;
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.14, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffb45e }));
  lamp.position.set(Math.cos(a) * r, 11.55, Math.sin(a) * r); obs.add(lamp);
}
const obsLight = new THREE.PointLight(0xff9a3c, 60, 42, 2); obsLight.position.set(0, 16, 4); obs.add(obsLight);
// mosaic photo panel where the globe used to be: 28 glowing tiles = the Roman mosaic
const mosaic = new THREE.Group(); mosaic.position.copy(GLOBE_C); scene.add(mosaic);
for (let i = 0; i < 28; i++) {
  const col = i % 7, row = Math.floor(i / 7);
  const tile = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4),
    new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(.72 - hash(i * 3) * .25, .75, .16 + hash(i * 3 + 1) * .22), transparent: true, opacity: .92 }));
  tile.position.set((col - 3) * 6.9, (1.5 - row) * 6.9, 0); mosaic.add(tile);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(tile.geometry),
    new THREE.LineBasicMaterial({ color: 0xffc46b, transparent: true, opacity: .55 }));
  edge.position.copy(tile.position); mosaic.add(edge);
}
mosaic.add(spiral(5200, 26, 3, [[1, .85, .55], [1, .65, .4], [.7, .55, 1]], .3));
halo(.8, .6, 1.1, 52, mosaic, V(0, 0, -4));

// ---------- extra deep-sky props: galactic core, Carina nebula, planets, galaxies ----------
function spiral(n, radius, arms, colors, size) {
  const p = pts(n, size, true); const pos = p.geometry.attributes.position, col = p.geometry.attributes.color;
  for (let i = 0; i < n; i++) {
    const r = Math.pow(hash(i * 3), 0.62) * radius, a = (i % arms) / arms * 6.283 + r * 0.16 + (hash(i * 3 + 1) - 0.5) * 0.5;
    pos.setXYZ(i, Math.cos(a) * r, (hash(i * 3 + 2) - 0.5) * radius * 0.16 * (1 - r / radius), Math.sin(a) * r);
    const c = colors[Math.min(colors.length - 1, Math.floor(r / radius * colors.length))], b = 0.65 + hash(i * 7) * 0.6;
    col.setXYZ(i, c[0] * b, c[1] * b, c[2] * b);
  }
  return p;
}
const core = new THREE.Group(); core.position.set(2, 142, -168); core.rotation.x = 1.12; scene.add(core);
core.add(spiral(9000, 42, 3, [[1, .82, .5], [1, .62, .34], [.75, .5, .95], [.45, .6, 1]], 0.55));
halo(0.95, 0.62, 0.32, 40, core, V(0, 0, 0));
const nebula = new THREE.Group(); nebula.position.set(-46, 112, -150); scene.add(nebula);
for (let i = 0; i < 24; i++) {
  const cols = [[0.85, .32, .45], [.45, .32, .85], [.26, .62, .8], [.85, .54, .26]];
  const c = cols[i % 4];
  halo(c[0], c[1], c[2], 11 + hash(i * 3) * 18, nebula,
    V((hash(i * 3 + 1) - .5) * 48, (hash(i * 3 + 2) - .5) * 32, (hash(i * 3 + 3) - .5) * 14));
}
nebula.add(spiral(2600, 27, 2, [[1, .7, .85], [.8, .55, 1], [.5, .75, 1]], 0.4));
const planets = [];
const planetCols = [0xe0a458, 0x7ec8e3, 0xd97b6c, 0xa8d8a8, 0xc9a8e8, 0xf0d8a0];
for (let i = 0; i < 6; i++) {
  const g = new THREE.Group(); const r = 1.4 + hash(i * 3) * 1.6;
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 26, 18),
    new THREE.MeshStandardMaterial({ color: planetCols[i], roughness: .6, flatShading: true }));
  m.castShadow = true; g.add(m);
  if (i % 2 === 0) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.65, r * .13, 8, 44),
      new THREE.MeshStandardMaterial({ color: 0xd9c9a8, roughness: .5, metalness: .3 }));
    ring.rotation.x = 1.35; g.add(ring);
  }
  halo(1.2, 1.0, 0.75, r * 4.6, g, V(0, 0, 0));
  scene.add(g);
  planets.push({ g, orbit: 24 + i * 6, speed: .13 + hash(i) * .11, phase: hash(i + 4) * 6.28, y: 96 + (hash(i + 8) - .5) * 20 });
}
const galaxies = [];
for (let i = 0; i < 5; i++) {
  const g = new THREE.Group();
  g.position.set(-84 + i * 42, 168 + hash(i * 3) * 30, -235 - hash(i) * 26);
  g.rotation.set(1 + hash(i) * .5, 0, hash(i + 2) * 3);
  g.add(spiral(1500, 14 + hash(i) * 7, 2, [[1, .85, .6], [.8, .65, 1], [.5, .7, 1]], 0.38));
  halo(1.1, 0.95, 1.4, 26, g, V(0, 0, 0));
  scene.add(g); galaxies.push(g);
}

// ---------- lights (kit rig) ----------
const moon = new THREE.DirectionalLight(new THREE.Color(0.62, 0.74, 1.0), 2.6); scene.add(moon, moon.target);
moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
Object.assign(moon.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 160 }); moon.shadow.bias = -0.0005;
const warmKey = new THREE.DirectionalLight(new THREE.Color(1.0, 0.6, 0.28), 1.7); scene.add(warmKey, warmKey.target);
const rim = new THREE.DirectionalLight(new THREE.Color(0.3, 0.92, 1.0), 1.0); scene.add(rim, rim.target);
scene.add(new THREE.HemisphereLight(new THREE.Color(0.42, 0.42, 0.95), new THREE.Color(0.05, 0.2, 0.25), 0.55));

// ---------- camera rail: ship -> lighthouse -> telescope -> globe -> core -> nebula -> planets -> galaxies -> home ----------
const camera = new THREE.PerspectiveCamera(52, W / H, 0.05, 1200);
const KEYS = [
  [0.0, V(16, 13.5, 14), V(-1, 13.5, -8)],
  [4.6, V(11, 15, 4), V(-1.5, 14, -14)],
  [7.4, V(5, 19, -2), V(2, 24, -30)],
  [12.0, V(1.5, 13, -6), V(7, 27, -34)],
  [16.6, V(13.5, 22, -18), V(7, 27, -34)],
  [20.2, V(6, 44, -34), V(0, 92, -76)],
  [23.6, V(-20, 82, -40), V(0, 96, -78)],
  [27.2, V(-4, 116, -96), V(2, 142, -168)],
  [31.0, V(-20, 118, -104), V(-46, 112, -150)],
  [35.0, V(-30, 104, -42), V(0, 96, -78)],
  [39.0, V(26, 126, -38), V(-4, 172, -235)],
  [43.0, V(10, 72, -30), V(4, 60, -60)],
  [47.0, V(-13, 20, 6), V(0, 13, -12)],
  [total, V(17, 15.5, 16), V(-1, 13.5, -10)],
];
const rig = makeRig(camera, KEYS, total);

// ---------- overlay ----------
const A = {};
const O = makeOverlay(camera);
await loadFonts();
const captions = O.makeCaptions(WORDS, { keywords: CFG.keywords || [], y: 300 });
function overlay(t) {
  O.clear();
  O.numeral(A.lantern, Math.round(300 * easeInOut(seg(t, 1.0, 2.4))) + 'M', 'STARS IN ONE PHOTO', 1.0, 4.5, t, 60, -300);
  O.chip(A.home, 'FIRST IMAGES', { sub: '7 DECEMBER 2026', dx: 190, dy: -110, a0: 5.0, a1: 7.3 }, t);
  O.chip(A.sat, 'ROMAN TELESCOPE', { sub: '1 MILLION MILES AWAY', dx: -215, dy: -150, a0: 12.9, a1: 16.9 }, t);
  O.chip(A.sat, '100× HUBBLE', { sub: 'WIDER FIELD OF VIEW', dx: 205, dy: -130, a0: 17.3, a1: 20.3 }, t);
  O.numeral(A.globe, Math.round(10 * easeInOut(seg(t, 20.9, 22.2))) + 'B', 'PIXELS IN ONE MOSAIC', 20.9, 24.1, t, 0, -330);
  O.numeral(A.core, Math.round(300 * easeInOut(seg(t, 24.4, 25.8))) + 'M', 'SUNS IN THE GALACTIC HEART', 24.4, 27.2, t, 0, 330);
  O.chip(A.nebula, 'CARINA NEBULA', { sub: '2.5 MILLION STARS', dx: 215, dy: -110, a0: 31.7, a1: 34.7 }, t);
  O.numeral(A.globe, Math.round(100 * easeInOut(seg(t, 35.1, 36.5))) + ',000', 'NEW PLANETS TO HUNT', 35.1, 38.6, t, -110, 340);
  O.chip(A.galaxy, 'DARK ENERGY', { sub: 'STRETCHING THE UNIVERSE', dx: -205, dy: -120, a0: 39.2, a1: 42.9 }, t);
  O.stamp('A WIDER EYE', W / 2, 1400, 46.9, total - 0.4, t);
  captions(t);
  O.ovTex.needsUpdate = true;
}

// ---------- pose ----------
function pose(t) {
  oceanP.update(t); shipP.update(t); lighthouse.update(t); clouds.update(t);
  const space = seg(t, 18, 26) * (1 - seg(t, 43, 49));
  sat.update(t, { jam: false, on: t > 12.5 && t < 20.5, satOn: true });
  sky.update(t, { spin: 0.004 * t, space, trail: 0, starOp: 0.6 + 0.4 * smooth(seg(t, 0.5, 2)) });
  mosaic.rotation.y = Math.sin(t * .12) * .16; mosaic.rotation.x = Math.sin(t * .09) * .07;
  core.rotation.z = t * 0.02;
  nebula.rotation.z = Math.sin(t * 0.08) * 0.05;
  for (const p of planets) {
    const a = p.phase + t * p.speed;
    p.g.position.set(Math.cos(a) * p.orbit, p.y + Math.sin(t * .4 + p.phase) * 2.2, -78 + Math.sin(a) * p.orbit * .55);
    p.g.rotation.y = t * .4;
  }
  for (let i = 0; i < galaxies.length; i++) galaxies[i].rotation.z = t * .015 * (i % 2 ? 1 : -1);
  scene.updateMatrixWorld(true);
  A.lantern = V(-1.6, 16.5, -4.6);
  A.home = V(0, 15, -8);
  A.sat = sat.sat.getWorldPosition(V());
  A.globe = GLOBE_C.clone(); A.core = core.position.clone();
  A.nebula = nebula.position.clone(); A.galaxy = V(0, 176, -245);
}
function shoot(t, k = 0, n = 1) { rig.shoot(t, k, n, [sky.follow]); }
function lights() {
  const focus = camera.position.clone().add(V(0, 0, -18));
  moon.position.copy(focus).add(V(-26, 44, 20)); moon.target.position.copy(focus);
  warmKey.position.copy(focus).add(V(20, 12, 24)); warmKey.target.position.copy(focus);
  const away = focus.clone().sub(camera.position).setY(0).normalize();
  rim.position.copy(focus).addScaledVector(away, 40).add(V(0, 18, 0)); rim.target.position.copy(focus);
}
const renderAt = makePost(O.ovTex)(camera, { pose, shoot, lights, overlay });
window.renderAt = renderAt; window.total = total;
export { renderAt };
