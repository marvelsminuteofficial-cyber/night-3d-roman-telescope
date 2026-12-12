// PROPS: the world library. Each builder makes one thing, returns its handles and an update(t) that poses it (a pure function of t).
//   buildOcean   rippled night sea with per-vertex colour and a normal map      buildShip      toy wooden ship: sail, flag, lanterns, foam, spray, smoke
//   buildSatellite  foil satellite + signal beam                                buildLighthouse  rocks, tower, sweeping beam
//   buildClouds  drifting low-poly clouds                                       buildSky       gradient dome, Milky Way, 1700 twinkling stars, Polaris, star trails
//   buildGlobe   low-poly Earth with atmosphere, grid, axis, pins               buildClock     brass chronometer with a drawn face
import { W, H, clamp, lerp, seg, smooth, easeOut, easeInOut, backOut, spring, halton, hash } from './lib.js';
import { THREE, V, D2R, frac, mat, glow, add, boxG, rbox, cv, texOf, rnd, halo, envTex, brass, NOISE, HOR, pts, scene, YEL, ORG, RED, CYAN,
  deckTex, hullTex, cabinTex, darkWoodTex, staveTex, ropeTex, sailTex, flagTex, rippleTex, brushTex, foilTex, panelTex, glowTex, glintTex } from './core.js';

// ---------- ocean ----------
export const waveH = (x, z, t) => 0.16 * Math.sin(x * 0.35 + t * 1.3) + 0.12 * Math.sin(z * 0.42 - t * 1.1) + 0.06 * Math.sin((x + z) * 0.9 + t * 2.1) + 0.045 * Math.sin(x * 1.7 - z * 0.6 + t * 2.6) + 0.035 * Math.sin(-x * 0.8 + z * 1.9 + t * 3.1);
export function buildOcean(sea) {
  const oceanGeo = new THREE.PlaneGeometry(2, 2, 150, 150); oceanGeo.rotateX(-Math.PI / 2);
  { const p = oceanGeo.attributes.position.array, remap = (u) => 330 * (0.14 * u + 0.86 * u * u * u); for (let i = 0; i < p.length; i += 3) { p[i] = remap(p[i]); p[i + 2] = remap(p[i + 2]); } }
  const oceanBase = oceanGeo.attributes.position.array.slice();
  const NOV = oceanBase.length / 3, oceanTint = new Float32Array(NOV);
  for (let i = 0; i < NOV; i++) { const x = oceanBase[i * 3], z = oceanBase[i * 3 + 2]; oceanTint[i] = 0.5 + 0.5 * Math.sin(x * 0.11 + 1.3) * Math.sin(z * 0.09 - 0.7) * 0.8 + 0.2 * (hash(i * 0.37) - 0.5); }
  oceanGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NOV * 3), 3));
  const oceanMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1, flatShading: true, normalMap: rippleTex, normalScale: new THREE.Vector2(0.18, 0.18), envMap: envTex, envMapIntensity: 0.25 });
  const ocean = add(oceanGeo, oceanMat, 0, 0, 0, sea); ocean.castShadow = false;
  const DEEP = [0.003, 0.016, 0.045], CREST = [0.008, 0.052, 0.09], VIOL = [0.012, 0.01, 0.048];
  function update(t) {
    const p = oceanGeo.attributes.position.array, col = oceanGeo.attributes.color.array;
    for (let i = 0, v = 0; i < p.length; i += 3, v++) { const x = oceanBase[i], z = oceanBase[i + 2], h = waveH(x, z, t); p[i + 1] = h;
      const k = clamp((h + 0.3) / 0.62), tn = oceanTint[v], foamK = clamp((h - 0.27) / 0.12) * 0.5;
      for (let c = 0; c < 3; c++) col[i + c] = lerp(lerp(DEEP[c], VIOL[c], clamp(1 - tn) * 0.6), CREST[c], k * k) + foamK * 0.35; }
    oceanGeo.attributes.position.needsUpdate = true; oceanGeo.attributes.color.needsUpdate = true; oceanGeo.computeVertexNormals();
    rippleTex.offset.set(t * 0.012, -t * 0.02);
  }
  return { ocean, oceanGeo, update };
}

// ---------- ship (heading north = -z), riding the waves ----------
export function buildShip(sea, ocean = null) {
  const ship = new THREE.Group(); sea.add(ship);
  const hullShape = new THREE.Shape(); hullShape.moveTo(-1.15, -3); hullShape.lineTo(1.15, -3); hullShape.lineTo(1.25, 1.2); hullShape.quadraticCurveTo(1.0, 2.8, 0, 3.7); hullShape.quadraticCurveTo(-1.0, 2.8, -1.25, 1.2); hullShape.closePath();
  { const hullG = new THREE.ExtrudeGeometry(hullShape, { depth: 1.05, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 3, curveSegments: 16 }); hullG.rotateX(-Math.PI / 2);
    add(hullG, new THREE.MeshStandardMaterial({ map: hullTex, bumpMap: hullTex, bumpScale: 1.5, roughness: 0.45, metalness: 0.05, envMap: envTex, envMapIntensity: 0.35 }), 0, -0.35, 0, ship);
    const deckG = new THREE.ShapeGeometry(hullShape, 16); deckG.rotateX(-Math.PI / 2);
    add(deckG, new THREE.MeshStandardMaterial({ map: deckTex, bumpMap: deckTex, bumpScale: 2, roughness: 0.7 }), 0, 0.79, 0, ship).scale.set(0.92, 1, 0.92);
    add(rbox(2.55, 0.12, 0.12, 0.04), mat(0x5a3218, 0.5, 0, { flatShading: false }), 0, 0.42, 1.0, ship);
    // bulwark rail + stanchions along the deck edge
    const pts = hullShape.getSpacedPoints(64).map((p) => V(p.x * 0.9, 1.2, -p.y * 0.9));
    const railMat = new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.4, envMap: envTex, envMapIntensity: 0.4 });
    const rail = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, 0.035, 6, true), railMat, 0, 0, 0, ship); rail.castShadow = false;
    for (let i = 0; i < 64; i += 3) { const p = pts[i]; if (p.z > 0.4 && p.z < 2.1 && Math.abs(p.x) < 0.9) continue; add(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 6), railMat, p.x, 1.0, p.z, ship); } }
  // portholes: brass rings with warm glass
  const portGlass = glow(2.4, 1.35, 0.45);
  for (const sx of [-1, 1]) for (const z of [-0.9, 0.2, 1.3, 2.3]) { const x = sx * (1.15 + 0.1 * (3 + z * -1 + 0) / 4.2 * (z < 1.2 ? 1 : 0.6) + 0.1);
    const r = add(new THREE.TorusGeometry(0.11, 0.035, 8, 20), brass(0.3), x, 0.32, z, ship); r.rotation.y = Math.PI / 2;
    const g = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), portGlass); g.position.set(x + sx * 0.005, 0.32, z); g.rotation.y = sx * Math.PI / 2; ship.add(g); }
  // cabin
  const cabinMat = new THREE.MeshStandardMaterial({ map: cabinTex, bumpMap: cabinTex, bumpScale: 1.2, roughness: 0.75 });
  add(rbox(1.5, 0.95, 1.6, 0.05), cabinMat, 0, 1.27, 1.25, ship);
  add(rbox(1.78, 0.12, 1.9, 0.04), new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.55 }), 0, 1.8, 1.25, ship);
  add(rbox(1.6, 0.06, 1.72, 0.02), mat(0x2f6f7a, 0.6, 0, { flatShading: false }), 0, 1.89, 1.25, ship);
  const winMat = glow(2.8, 1.65, 0.55), frameMat = mat(0x3b2416, 0.6);
  for (const x of [-0.76, 0.76]) for (const z of [0.85, 1.65]) { const w = new THREE.Mesh(boxG(0.02, 0.3, 0.3), winMat); w.position.set(x, 1.33, z); ship.add(w);
    const f = add(boxG(0.04, 0.36, 0.05), frameMat, x, 1.33, z, ship); f.castShadow = false; const f2 = add(boxG(0.04, 0.05, 0.36), frameMat, x, 1.33, z, ship); f2.castShadow = false;
    halo(1.6, 0.85, 0.3, 0.9, ship, V(x * 1.04, 1.33, z)); }
  add(rbox(0.5, 0.7, 0.05, 0.02), new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.5 }), 0, 1.15, 0.44, ship);
  add(new THREE.SphereGeometry(0.03, 8, 6), brass(0.25), 0.17, 1.15, 0.41, ship);
  // life ring on the cabin's starboard wall
  { const lr = new THREE.Group(); lr.position.set(0.77, 1.3, 1.25); lr.rotation.y = Math.PI / 2; ship.add(lr);
    for (let i = 0; i < 4; i++) { const m = add(new THREE.TorusGeometry(0.17, 0.055, 8, 8, Math.PI / 2), mat(i % 2 ? 0xf4efe6 : 0xff5a1f, 0.6), 0, 0, 0, lr); m.rotation.z = i * Math.PI / 2; } }
  // stove pipe for the smoke
  add(new THREE.CylinderGeometry(0.06, 0.07, 0.4, 10), new THREE.MeshStandardMaterial({ color: 0x23252c, roughness: 0.4, metalness: 0.7, envMap: envTex }), -0.45, 2.1, 1.7, ship);
  // mast, boom, crow's nest ring, flag
  const spar = new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.45, envMap: envTex, envMapIntensity: 0.3 });
  add(new THREE.CylinderGeometry(0.06, 0.1, 6.2, 10), spar, 0, 3.9, -0.6, ship);
  add(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), spar, 0, 2.2, -1.85, ship).rotation.x = Math.PI / 2;
  add(new THREE.SphereGeometry(0.1, 10, 8), brass(0.3), 0, 7.04, -0.6, ship);
  for (const y of [2.4, 4.4]) add(new THREE.TorusGeometry(0.1, 0.022, 6, 14), brass(0.3), 0, y, -0.6, ship).rotation.x = Math.PI / 2;
  // rigging
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x4a3420, roughness: 0.9 });
  const rope = (a, b, r = 0.012) => { const d = b.clone().sub(a), m = add(new THREE.CylinderGeometry(r, r, d.length(), 5), ropeMat, 0, 0, 0, ship); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.castShadow = false; return m; };
  rope(V(0, 6.95, -0.6), V(0, 1.0, -3.62)); rope(V(0, 6.95, -0.6), V(0, 1.25, 2.95));
  for (const sx of [-1, 1]) { rope(V(0, 5.6, -0.6), V(sx * 1.08, 1.2, -0.3)); rope(V(0, 5.6, -0.6), V(sx * 1.1, 1.2, 0.25)); }
  rope(V(0, 2.15, -3.0), V(0.3, 1.2, -2.6), 0.01);
  // sail: a subdivided triangle that billows and flutters (per frame)
  const SAIL = (() => { const N = 18, A = [0, 0], B = [0, 5.0], C = [-2.4, 0.2], pos = [], uv = [], ab = [], idx = [], row = [];
    for (let i = 0; i <= N; i++) { row.push(pos.length / 3); for (let j = 0; j <= N - i; j++) { const a = i / N, b = j / N, x = A[0] + (B[0] - A[0]) * a + (C[0] - A[0]) * b, y = A[1] + (B[1] - A[1]) * a + (C[1] - A[1]) * b; pos.push(x, y, 0); uv.push(-x / 2.4, y / 5.0); ab.push(a, b); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) { const p = row[i] + j, q = row[i + 1] + j; idx.push(p, p + 1, q); if (j < N - i - 1) idx.push(p + 1, q + 1, q); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return { g, ab }; })();
  const sail = add(SAIL.g, new THREE.MeshStandardMaterial({ map: sailTex, roughness: 0.85, side: THREE.DoubleSide, emissive: 0x2a1a08, emissiveIntensity: 0.1 }), 0, 1.95, -0.6, ship); sail.rotation.y = -Math.PI / 2;
  const flagGeo = new THREE.PlaneGeometry(0.9, 0.52, 14, 6); flagGeo.translate(0.45, 0, 0); const flagBase = flagGeo.attributes.position.array.slice();
  const flag = add(flagGeo, new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.7, emissive: 0x4a2a00, emissiveIntensity: 0.35 }), 0, 6.75, -0.6, ship); flag.rotation.y = -Math.PI / 2; flag.castShadow = false;
  // barrels, crate, rope coil
  const barrel = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0.79, z); g.rotation.y = ry; ship.add(g);
    const prof = []; for (let i = 0; i <= 10; i++) { const k = i / 10; prof.push(new THREE.Vector2(0.17 + 0.04 * Math.sin(Math.PI * k), k * 0.5)); }
    add(new THREE.LatheGeometry(prof, 14), new THREE.MeshStandardMaterial({ map: staveTex, roughness: 0.65, flatShading: true }), 0, 0, 0, g);
    for (const y of [0.08, 0.42]) add(new THREE.TorusGeometry(0.195, 0.012, 5, 18), new THREE.MeshStandardMaterial({ color: 0x2a2a30, metalness: 0.8, roughness: 0.35, envMap: envTex }), 0, y, 0, g).rotation.x = Math.PI / 2;
    add(new THREE.CircleGeometry(0.17, 14), mat(0x6b4126, 0.7), 0, 0.5, 0, g).rotation.x = -Math.PI / 2; };
  barrel(0.58, -0.05, 0.3); barrel(-0.55, 0.05, 1.1); barrel(-0.62, -0.42, 2.0);
  add(rbox(0.42, 0.34, 0.42, 0.02), new THREE.MeshStandardMaterial({ map: staveTex, roughness: 0.7 }), 0.55, 0.96, -2.1, ship).rotation.y = 0.4;
  { const coil = new THREE.Group(); coil.position.set(-0.62, 0.8, 2.72); ship.add(coil); const rm = new THREE.MeshStandardMaterial({ map: ropeTex, bumpMap: ropeTex, bumpScale: 2, roughness: 0.9 });
    for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(0.2 - i * 0.012, 0.028, 8, 28), rm, 0, 0.03 + i * 0.05, 0, coil).rotation.x = Math.PI / 2; }
  // brass sextant on deck next to the book
  { const sx = new THREE.Group(); sx.position.set(0.66, 0.84, 2.32); sx.rotation.set(-Math.PI / 2 + 0.12, 0, 0.9); ship.add(sx); const b = brass(0.25);
    add(new THREE.TorusGeometry(0.24, 0.016, 6, 24, Math.PI / 3), b, 0, 0, 0, sx).rotation.z = Math.PI / 3;
    for (const a of [Math.PI / 3, 2 * Math.PI / 3]) { const m = add(new THREE.CylinderGeometry(0.01, 0.01, 0.24, 6), b, Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0, sx); m.rotation.z = a - Math.PI / 2; }
    add(new THREE.CylinderGeometry(0.022, 0.026, 0.16, 10), b, 0.05, 0.16, 0.03, sx).rotation.z = Math.PI / 2;
    add(boxG(0.05, 0.04, 0.008), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, metalness: 1, roughness: 0.05, envMap: envTex }), -0.03, 0.2, 0.02, sx);
    add(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 8), mat(0x2a160a, 0.5), 0, 0.03, -0.04, sx); }
  // lanterns: stern (as v1) + one on the mast; flicker in pose()
  const lanternRig = (pos, parent) => { const g = new THREE.Group(); g.position.copy(pos); parent.add(g);
    add(new THREE.CylinderGeometry(0.07, 0.11, 0.06, 8), brass(0.3), 0, 0.15, 0, g); add(new THREE.ConeGeometry(0.09, 0.08, 8), brass(0.3), 0, 0.22, 0, g); add(new THREE.TorusGeometry(0.035, 0.008, 5, 10), brass(0.3), 0, 0.29, 0, g);
    add(new THREE.CylinderGeometry(0.11, 0.09, 0.05, 8), brass(0.3), 0, -0.14, 0, g);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 8), glow(2.6, 1.5, 0.5)); g.add(body);
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; add(new THREE.CylinderGeometry(0.008, 0.008, 0.27, 4), mat(0x2a1a0e, 0.5), Math.cos(a) * 0.095, 0, Math.sin(a) * 0.095, g).castShadow = false; }
    const h = halo(1.6, 0.8, 0.25, 0.8, g, V()); const l = new THREE.PointLight(0xff9a3c, 6, 8, 2); g.add(l); return { g, h, l, body }; };
  const lanternA = lanternRig(V(0.95, 1.2, 2.75), ship), lanternB = lanternRig(V(0.0, 3.0, -0.38), ship);
  const lantern = lanternA.body;
  // nav lights: port red, starboard green
  const navR = add(new THREE.SphereGeometry(0.05, 8, 6), glow(4, 0.25, 0.2), -0.84, 1.98, 0.42, ship), navG = add(new THREE.SphereGeometry(0.05, 8, 6), glow(0.25, 3.6, 0.9), 0.84, 1.98, 0.42, ship);
  halo(2.2, 0.15, 0.12, 0.7, ship, navR.position); halo(0.15, 2.0, 0.6, 0.7, ship, navG.position);
  const FOAM = 700, foam = pts(FOAM, 0.2, true); sea.add(foam);
  const hullEdge = hullShape.getSpacedPoints(120).map((p) => [p.x, -p.y]);
  const GLN = 900, glints = pts(GLN, 5, false); sea.add(glints);
  const SPR = 120, spray = pts(SPR, 0.09, true); sea.add(spray);
  const SMK = 40, smoke = pts(SMK, 0.5, true, THREE.NormalBlending, true); sea.add(smoke);
  function update(t) {
    const hb = waveH(0, -3.2, t), hs = waveH(0, 2.8, t), hp = waveH(-1.2, 0, t), hst = waveH(1.2, 0, t);
    ship.position.y = (hb + hs + hp + hst) / 4 * 0.8 + 0.03 * Math.sin(t * 1.2);
    ship.rotation.x = Math.atan2(hb - hs, 6) * 0.9 + 0.012 * Math.sin(t * 1.15 + 1); ship.rotation.z = Math.atan2(hst - hp, 2.4) * 0.8 + 0.03 * Math.sin(t * 0.9);
    // sail billow + flutter on the free edge, flag wave
    { const sp = SAIL.g.attributes.position.array, ab = SAIL.ab, breath = 1 + 0.1 * Math.sin(t * 1.3) + 0.05 * Math.sin(t * 2.9);
      for (let v = 0; v < ab.length / 2; v++) { const a = ab[v * 2], b = ab[v * 2 + 1], s = b / Math.max(1e-3, 1 - a);
        const belly = 0.42 * Math.sin(Math.PI * Math.min(1, s * 0.85)) * Math.min(1, a * 3 + 0.3) * (1 - a * 0.7) * breath;
        const flut = (0.05 * s * s * Math.sin(7 * s + 5 * a - t * 8) + 0.012 * Math.sin(t * 3.3 + a * 6)) * Math.min(1, b * 4);
        sp[v * 3 + 2] = -(belly + flut); }
      SAIL.g.attributes.position.needsUpdate = true; SAIL.g.computeVertexNormals(); }
    { const fp = flagGeo.attributes.position.array; for (let i = 0; i < fp.length; i += 3) { const x = flagBase[i], y = flagBase[i + 1], k = x / 0.9;
        fp[i + 2] = k * (0.09 * Math.sin(x * 7 - t * 9) + 0.03 * Math.sin(y * 9 - t * 7 + x * 3)); fp[i + 1] = y - k * k * 0.06 + 0.015 * k * Math.sin(x * 6 - t * 9); }
      flagGeo.attributes.position.needsUpdate = true; flagGeo.computeVertexNormals(); }
    // lantern flicker
    for (const [L, ph, li] of [[lanternA, 0, 1.6], [lanternB, 2.1, 0.9]]) { const f = 1 + 0.07 * Math.sin(t * 13.1 + ph) + 0.05 * Math.sin(t * 23.7 + ph * 2) + 0.04 * Math.sin(t * 5.3 + ph);
      L.l.intensity = li * f; L.h.scale.setScalar(0.8 * f); L.body.material.color.setRGB(2.6 * f, 1.5 * f, 0.5 * f); }
    lanternB.g.rotation.z = 0.08 * Math.sin(t * 1.4) - ship.rotation.z * 0.6; lanternB.g.rotation.x = 0.05 * Math.sin(t * 1.1 + 1);
    // foam around the hull: blobs born at the hull, drifting out and fading
    { const fp = foam.geometry.attributes.position.array, fc = foam.geometry.attributes.color.array, cs = Math.cos(0), sy = ship.position.y;
      for (let i = 0; i < FOAM; i++) { const e = hullEdge[Math.floor(hash(i * 1.7) * hullEdge.length)], P = 1.6 + hash(i + 900) * 2.2, tau = frac(t / P + hash(i + 400));
        const ex = e[0], ez = e[1], nl = Math.hypot(ex, ez * 0.4) || 1, out = 0.08 + tau * (0.5 + hash(i + 7) * 0.9) + 0.05;
        const x = ex + ex / nl * out + (hash(i + 3) - 0.5) * 0.3, z = ez + ez * 0.4 / nl * out * 0.6 + (hash(i + 8) - 0.5) * 0.4;
        fp[i * 3] = x; fp[i * 3 + 2] = z; fp[i * 3 + 1] = Math.max(waveH(x, z, t), sy - 0.2) + 0.04;
        const a = Math.sin(Math.PI * tau) * (0.08 + 0.12 * hash(i + 11)); fc[i * 3] = a * 0.75; fc[i * 3 + 1] = a * 0.95; fc[i * 3 + 2] = a; }
      foam.geometry.attributes.position.needsUpdate = true; foam.geometry.attributes.color.needsUpdate = true; }
    // glints: brief sparkles on the wave tops, cyan-white, a few warm near the lanterns
    { const gp = glints.geometry.attributes.position.array, gc = glints.geometry.attributes.color.array;
      for (let i = 0; i < GLN; i++) { const r = 2.2 + Math.pow(hash(i * 2.3), 1.6) * 60, a = hash(i * 3.1) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r - 6;
        gp[i * 3] = x; gp[i * 3 + 2] = z; gp[i * 3 + 1] = waveH(x, z, t) + 0.05;
        const fl = Math.pow(Math.max(0, Math.sin(t * (2.2 + hash(i + 5) * 3) + hash(i + 9) * 40)), 24) * (1.6 - r / 50) * 0.8, warm = r < 7 && hash(i + 13) < 0.5;
        gc[i * 3] = fl * (warm ? 1.6 : 0.7); gc[i * 3 + 1] = fl * (warm ? 1.0 : 1.2); gc[i * 3 + 2] = fl * (warm ? 0.4 : 1.5); }
      glints.geometry.attributes.position.needsUpdate = true; glints.geometry.attributes.color.needsUpdate = true; }
    // bow spray: little arcs of droplets every time the bow dips
    { const sp = spray.geometry.attributes.position.array, sc = spray.geometry.attributes.color.array; ship.updateMatrixWorld(true); const q = V();
      for (let i = 0; i < SPR; i++) { const P = 1.9 + hash(i + 70) * 0.6, tau = frac(t / P + hash(i + 71) * 0.3) * P, life = 0.7;
        if (tau > life) { sc[i * 3] = sc[i * 3 + 1] = sc[i * 3 + 2] = 0; continue; }
        const side = hash(i + 72) < 0.5 ? -1 : 1, vx = side * (0.8 + hash(i + 73) * 1.4), vy = 1.4 + hash(i + 74) * 1.6, vz = -0.6 - hash(i + 75);
        q.set(side * 0.3 + vx * tau, 0.35 + vy * tau - 4.9 * tau * tau, -3.3 + vz * tau); ship.localToWorld(q);
        sp[i * 3] = q.x; sp[i * 3 + 1] = q.y; sp[i * 3 + 2] = q.z; const a = 0.6 * (1 - tau / life); sc[i * 3] = a * 0.8; sc[i * 3 + 1] = a; sc[i * 3 + 2] = a * 1.1; }
      spray.geometry.attributes.position.needsUpdate = true; spray.geometry.attributes.color.needsUpdate = true; }
    // stove smoke curling up and drifting aft
    { const sp = smoke.geometry.attributes.position.array, sc = smoke.geometry.attributes.color.array, q = V();
      for (let i = 0; i < SMK; i++) { const tau = frac(t / 4 + i / SMK); q.set(-0.45 + Math.sin(tau * 5 + i) * 0.15 * tau, 2.35 + tau * 2.4, 1.7 + tau * tau * 2.2); ship.localToWorld(q);
        sp[i * 3] = q.x; sp[i * 3 + 1] = q.y; sp[i * 3 + 2] = q.z; sc[i * 4] = 0.35; sc[i * 4 + 1] = 0.33; sc[i * 4 + 2] = 0.45; sc[i * 4 + 3] = 0.35 * Math.sin(Math.PI * tau) * (1 - tau * 0.5); }
      smoke.geometry.attributes.position.needsUpdate = true; smoke.geometry.attributes.color.needsUpdate = true; smoke.material.size = 0.5; }
  }
  return { ship, sail, flag, lanternA, lanternB, hullShape, update };
}

// ---------- satellite + beam (beam colour/state is yours: update(t, { jam, on, satOn })) ----------
export function buildSatellite(sea, pos = V(-2.5, 15, -7), target = V(0, 6.8, -0.6)) {
  const sat = new THREE.Group(); sat.position.copy(pos); sea.add(sat);
  const satBody = new THREE.Group(); sat.add(satBody);
  add(rbox(0.9, 0.9, 1.1, 0.06), new THREE.MeshStandardMaterial({ map: foilTex, bumpMap: foilTex, bumpScale: 3, metalness: 1, roughness: 0.28, envMap: envTex, envMapIntensity: 1.8 }), 0, 0, 0, satBody);
  for (const x of [-1.6, 1.6]) { add(boxG(1.9, 0.05, 0.9), new THREE.MeshStandardMaterial({ map: panelTex, metalness: 0.6, roughness: 0.25, envMap: envTex, emissive: 0x0a2a80, emissiveIntensity: 0.5 }), x, 0, 0, satBody); add(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6), brass(0.4), x * 0.42, 0, 0, satBody).rotation.z = Math.PI / 2; }
  { const d = add(new THREE.SphereGeometry(0.35, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3), new THREE.MeshStandardMaterial({ color: 0xe8e8f0, metalness: 0.5, roughness: 0.3, side: THREE.DoubleSide, envMap: envTex }), 0, -0.75, 0, satBody); d.rotation.x = Math.PI; }
  const satBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), glow(4, 0.4, 0.3)); satBeacon.position.set(0, 0.52, 0); satBody.add(satBeacon);
  const satBeaconHalo = halo(3, 0.3, 0.2, 1.4, satBody, satBeacon.position);
  const beamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 2.2, 0.9), transparent: true, opacity: 0.55, fog: false, depthWrite: false, blending: THREE.AdditiveBlending });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 8, 1, true), beamMat); sea.add(beam);
  const BA = pos.clone().add(V(0, -0.5, 0)), BB = target;
  { const d = BB.clone().sub(BA); beam.position.copy(BA).lerp(BB, 0.5); beam.scale.y = d.length(); beam.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
  const pulseMat = beamMat.clone(); const pulses = []; for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 20), pulseMat); r.quaternion.copy(beam.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2)); sea.add(r); pulses.push(r); }
  const SPK = 70, sparks = pts(SPK, 0.18, true); sea.add(sparks);
  function update(t, { jam = false, on = true, satOn = true } = {}) {
    const flick = jam ? (Math.floor(t * 18) % 3 ? 1 : 0.25) : 1;
    beamMat.color.setRGB(jam ? 2.8 : 0.4, jam ? 0.3 : 2.4, jam ? 0.25 : 1.0); beamMat.opacity = on ? 0.6 * flick : 0;
    pulseMat.color.copy(beamMat.color); pulseMat.opacity = on ? 0.5 * flick : 0;
    pulses.forEach((r, i) => { const k = frac(t * (jam ? 1.6 : 0.9) + i / pulses.length); r.position.copy(BA).lerp(BB, k); r.scale.setScalar((0.7 + 0.6 * Math.sin(Math.PI * k)) * (jam ? 1 + 0.4 * hash(Math.floor(t * 20) + i) : 1)); });
    sat.scale.setScalar(satOn ? 1 : 0.001); satBody.rotation.set(0.15 * Math.sin(t * 0.6), t * 0.25, 0.1 * Math.sin(t * 0.8 + 1));
    { const bl = Math.pow(Math.max(0, Math.sin(t * Math.PI * (jam ? 4 : 1.2))), 8); satBeacon.material.color.setRGB(jam ? 4 * bl + 0.3 : 0.3, jam ? 0.3 : 3.5 * bl + 0.3, 0.3); satBeaconHalo.material.color.copy(satBeacon.material.color).multiplyScalar(0.8); }
    { const kp = sparks.geometry.attributes.position.array, kc = sparks.geometry.attributes.color.array, fr = Math.floor(t * 24);
      for (let i = 0; i < SPK; i++) { const k = hash(i + fr * 0.37), q = BA.clone().lerp(BB, k); kp[i * 3] = q.x + (hash(i * 3 + fr) - 0.5) * 0.9; kp[i * 3 + 1] = q.y + (hash(i * 5 + fr) - 0.5) * 0.9; kp[i * 3 + 2] = q.z + (hash(i * 7 + fr) - 0.5) * 0.9;
        const a = jam && on && hash(i * 11 + fr) < 0.45 ? 2.2 : 0; kc[i * 3] = a * 1.4; kc[i * 3 + 1] = a * 0.3; kc[i * 3 + 2] = a * 0.2; }
      sparks.geometry.attributes.position.needsUpdate = true; sparks.geometry.attributes.color.needsUpdate = true; }
  }
  return { sat, satBody, beam, beamMat, pulses, sparks, update, BA, BB };
}

// ---------- lighthouse on rocks with a sweeping beam ----------
export function buildLighthouse(sea, pos = V(-4, 0, -62)) {
  const home = new THREE.Group(); home.position.copy(pos); sea.add(home);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = 1.6 + hash(i + 50) * 1.4; const m = add(new THREE.IcosahedronGeometry(0.8 + hash(i + 60) * 0.9, 0), mat(0x2f3440, 0.95), Math.cos(a) * r, -0.1 + hash(i + 70) * 0.4, Math.sin(a) * r, home); m.rotation.set(hash(i) * 3, hash(i + 1) * 3, 0); }
  add(new THREE.CylinderGeometry(1.0, 1.6, 2.2, 8), mat(0x5a5a68, 0.9), 0, 0.6, 0, home);
  for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.7 - i * 0.07, 0.77 - i * 0.07, 1.6, 12), mat(i % 2 ? 0xd8322a : 0xf4efe4, 0.6), 0, 2.5 + i * 1.6, 0, home);
  for (let i = 0; i < 3; i++) { const w = new THREE.Mesh(boxG(0.18, 0.3, 0.05), glow(2.4, 1.4, 0.4)); w.position.set(0, 3.2 + i * 1.6, 0.74 - i * 0.07); home.add(w); }
  add(new THREE.CylinderGeometry(0.85, 0.85, 0.12, 16), mat(0x22252c, 0.5, 0.6), 0, 8.55, 0, home);
  add(new THREE.TorusGeometry(0.82, 0.03, 5, 24), mat(0x22252c, 0.5, 0.6), 0, 8.95, 0, home).rotation.x = Math.PI / 2;
  add(new THREE.ConeGeometry(0.62, 0.75, 12), mat(0xd8322a, 0.5), 0, 10.0, 0, home);
  const lampTop = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), glow(5, 3.4, 1.2)); lampTop.position.y = 9.3; home.add(lampTop);
  halo(3.5, 2.2, 0.8, 9, home, V(0, 9.3, 0)); const lhHalo = halo(4, 2.6, 1.0, 4, home, V(0, 9.3, 0), true);
  const lhBeam = new THREE.Group(); lhBeam.position.y = 9.3; home.add(lhBeam);
  { const bt = texOf(cv(4, 128, (c) => { const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 4, 128); }), { srgb: false });
    for (const s of [0, Math.PI]) { const cg = new THREE.ConeGeometry(4.5, 46, 20, 1, true); cg.translate(0, -23, 0); cg.rotateZ(-Math.PI / 2);
      const m = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: bt, color: new THREE.Color(0.55, 0.42, 0.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.rotation.y = s; lhBeam.add(m); } }
  function update(t) {
    lhBeam.rotation.y = t * 0.9; lhHalo.material.rotation = t * 0.2; lhHalo.scale.setScalar(4 * (1 + 0.5 * Math.pow(Math.max(0, Math.cos(t * 0.9 - 0.6)), 20)));
  }
  return { home, lampTop, lhBeam, lhHalo, update, top: () => home.localToWorld(V(0, 10, 0)) };
}

// ---------- clouds ----------
export function buildClouds(parent = scene) {
  const clouds = new THREE.Group(); parent.add(clouds);
  const cloudMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.05, 0.05, 0.11), roughness: 1, flatShading: true, fog: false, transparent: true, opacity: 0.88, emissive: new THREE.Color(0.006, 0.006, 0.018) });
  const CLOUDS = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + hash(i + 3) * 0.3, r = 120 + hash(i + 9) * 80, g = new THREE.Group(); g.position.set(Math.cos(a) * r, 6 + hash(i + 17) * 12, Math.sin(a) * r);
    const n = 4 + Math.floor(hash(i + 5) * 4); for (let k = 0; k < n; k++) { const s = 2.8 + hash(i * 10 + k) * 4; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), cloudMat); m.scale.set(s * 2.0, s * 0.42, s * 1.1); m.position.set((k - n / 2) * 5.5 + hash(i * 7 + k) * 3, hash(i * 3 + k) * 2.5, hash(i * 5 + k) * 4 - 2); g.add(m); }
    g.lookAt(0, g.position.y, 0); clouds.add(g); CLOUDS.push({ g, a, r, sp: 0.004 + hash(i + 33) * 0.004 }); }
  function update(t) {
    CLOUDS.forEach((c, i) => { const a = c.a + t * c.sp; c.g.position.set(Math.cos(a) * c.r, c.g.position.y, Math.sin(a) * c.r); c.g.lookAt(0, c.g.position.y, 0); });
  }
  return { clouds, CLOUDS, update };
}

// ---------- sky: dome (follows the camera) + Milky Way + stars + Polaris + star trails ----------
export function buildSky() {
  const domeMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { space: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float space; varying vec3 vD; ${NOISE}
      void main(){ vec3 d = normalize(vD); float h = d.y, a = max(h, 0.0);
        vec3 hor = vec3(${HOR.join(',')}), mid = vec3(0.005, 0.018, 0.062), zen = vec3(0.012, 0.004, 0.04);
        vec3 c = mix(hor * 1.15, mid, smoothstep(0.0, 0.2, a)); c = mix(c, zen, smoothstep(0.22, 0.9, a));
        vec3 dh = normalize(vec3(d.x, 0.0, d.z) + 1e-5);
        c += vec3(0.07, 0.025, 0.007) * pow(max(dot(dh, normalize(vec3(0.55, 0.0, -1.0))), 0.0), 5.0) * exp(-a * 10.0);
        c += vec3(0.012, 0.0, 0.02) * smoothstep(0.5, 0.8, fbm(d * 3.0 + 1.0)) * smoothstep(0.05, 0.4, a);
        if (h < 0.0) c = hor;
        vec3 sp = vec3(0.0015, 0.0015, 0.006);
        sp += vec3(0.035, 0.005, 0.045) * smoothstep(0.5, 0.85, fbm(d * 2.2 + 3.0)) + vec3(0.0, 0.022, 0.032) * smoothstep(0.52, 0.9, fbm(d * 3.4 - 7.0));
        gl_FragColor = vec4(mix(c, sp, space), 1.0); }` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(800, 48, 24), domeMat); dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
  const sky = new THREE.Group(); scene.add(sky);
  const skyInner = new THREE.Group(); sky.add(skyInner);              // spins about +Y (= toward Polaris)
  // Milky Way band (spins with the stars)
  const mwMat = new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { op: { value: 1 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float op; varying vec3 vP; ${NOISE}
      void main(){ vec3 d = normalize(vP); float x = dot(d, normalize(vec3(0.75, 0.2, 0.62)));
        float f = fbm(d * 5.0), lane = fbm(d * 9.0 + 4.0), band = exp(-x * x / 0.03), core = exp(-x * x / 0.006);
        float m = max(band * (0.35 + 1.0 * f) - core * smoothstep(0.42, 0.68, lane) * 0.9, 0.0);
        vec3 col = mix(vec3(0.05, 0.07, 0.2), vec3(0.16, 0.08, 0.24), f) + vec3(0.16, 0.09, 0.05) * core * f;
        gl_FragColor = vec4(col * m * op, 1.0); }` });
  const milky = new THREE.Mesh(new THREE.SphereGeometry(420, 48, 24), mwMat); milky.renderOrder = -9; milky.frustumCulled = false; skyInner.add(milky);
  const R_SKY = 300, NSTAR = 1700;
  const starPos = new Float32Array(NSTAR * 3), starCol = new Float32Array(NSTAR * 3), starSize = new Float32Array(NSTAR), starPh = new Float32Array(NSTAR), starDirs = [];
  for (let i = 0; i < NSTAR; i++) {
    const u = hash(i * 3 + 1), v = hash(i * 3 + 2), th = u * Math.PI * 2, z = 1 - 2 * v, r = Math.sqrt(1 - z * z);
    const d = V(r * Math.cos(th), z, r * Math.sin(th)); starDirs.push(d);
    starPos.set([d.x * R_SKY, d.y * R_SKY, d.z * R_SKY], i * 3);
    const big = i % 11 === 0 && i / 11 < 140, b = big ? 1.6 + hash(i + 5) : 0.35 + 1.6 * Math.pow(hash(i * 7 + 3), 6), warm = hash(i + 41);
    const tint = warm < 0.2 ? [1.25, 0.85, 0.6] : warm > 0.75 ? [0.7, 0.9, 1.35] : [1, 0.97, 1.05];
    starCol.set([b * tint[0], b * tint[1], b * tint[2]], i * 3);
    starSize[i] = big ? 7 + hash(i + 77) * 7 : 2.2 + 3.2 * Math.pow(hash(i * 5 + 1), 3); starPh[i] = hash(i * 9 + 2);
  }
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3)); starGeo.setAttribute('scol', new THREE.BufferAttribute(starCol, 3));
  starGeo.setAttribute('ssize', new THREE.BufferAttribute(starSize, 1)); starGeo.setAttribute('sph', new THREE.BufferAttribute(starPh, 1));
  const starMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { time: { value: 0 }, op: { value: 1 } },
    vertexShader: `attribute vec3 scol; attribute float ssize, sph; uniform float time, op; varying vec3 vC; varying float vS;
      void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        float tw = 0.72 + 0.28 * sin(time * (1.3 + sph * 3.5) + sph * 40.0) * sin(time * (0.7 + sph) + sph * 13.0);
        gl_PointSize = ssize * (0.85 + 0.25 * tw); vC = scol * tw * op; vS = ssize; }`,
    fragmentShader: `varying vec3 vC; varying float vS;
      void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float r = dot(p, p); float a = exp(-r * 7.0);
        if (vS > 6.5) a += (exp(-abs(p.x) * 22.0) * exp(-abs(p.y) * 2.2) + exp(-abs(p.y) * 22.0) * exp(-abs(p.x) * 2.2)) * 0.7;
        gl_FragColor = vec4(vC * a, 1.0); }` });
  const starPts = new THREE.Points(starGeo, starMat); starPts.frustumCulled = false; skyInner.add(starPts);
  const TR = 120, TSEG = 24, trailPos = new Float32Array(TR * TSEG * 2 * 3), trailCol = new Float32Array(TR * TSEG * 2 * 3);
  const trailGeo = new THREE.BufferGeometry(); trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3)); trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
  const trails = new THREE.LineSegments(trailGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); trails.frustumCulled = false; sky.add(trails);
  const trailStars = []; for (let i = 0; i < NSTAR && trailStars.length < TR; i++) { const d = starDirs[(i * 13) % NSTAR]; if (d.y > 0.3 && d.y < 0.97) trailStars.push(d); }
  // Polaris (does not spin): bright core, halo, cross glint
  const polaris = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 12), glow(4, 3.7, 3.0)); polaris.position.set(0, R_SKY * 0.97, 0); sky.add(polaris);
  const polHalo = halo(0.7, 0.85, 1.3, 26, sky, polaris.position), polGlint = halo(1.6, 1.6, 1.9, 44, sky, polaris.position, true);
  // call every frame. spin: radians the stars have turned; space 0..1: sea-night colours -> deep-space colours; trail 0..1: star trails
  function update(t, { spin = 0, space = 0, trail = 0, starOp = 1, mw = 0.38 } = {}) {
    skyInner.rotation.y = -spin; trails.visible = trail > 0;
    if (trail > 0) { const tl = trail; for (let s = 0; s < TR; s++) { const d = trailStars[s], hue = hash(s + 500);
      for (let k = 0; k < TSEG; k++) for (const e of [0, 1]) {
        const j = (k + e) / TSEG, a = -spin * (1 - j * 0.95 * tl), ca = Math.cos(a), sa = Math.sin(a), o3 = ((s * TSEG + k) * 2 + e) * 3;
        trailPos[o3] = (d.x * ca + d.z * sa) * R_SKY * 0.99; trailPos[o3 + 1] = d.y * R_SKY * 0.99; trailPos[o3 + 2] = (-d.x * sa + d.z * ca) * R_SKY * 0.99;
        const f = (1 - j) * tl * 1.1; trailCol[o3] = f * (hue < 0.5 ? 1.6 : 0.6); trailCol[o3 + 1] = f * 1.2; trailCol[o3 + 2] = f * (hue < 0.5 ? 0.6 : 1.8); } }
      trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.color.needsUpdate = true; }
    starMat.uniforms.time.value = t; starMat.uniforms.op.value = starOp; domeMat.uniforms.space.value = space; mwMat.uniforms.op.value = mw + 0.3 * space;
    const tw = 1 + 0.06 * Math.sin(t * 5.1) + 0.04 * Math.sin(t * 8.3);
    polHalo.scale.setScalar(26 * tw); polGlint.scale.setScalar(44 * tw); polGlint.material.rotation = 0.05 * Math.sin(t * 0.7);
  }
  // keep the dome and the star sphere centred on the camera (call after the camera moved)
  const follow = (camera) => { sky.position.copy(camera.position); sky.updateMatrixWorld(true); dome.position.copy(camera.position); dome.updateMatrixWorld(true); };
  return { dome, domeMat, sky, skyInner, milky, mwMat, starMat, starDirs, starPts, trails, polaris, polHalo, polGlint, R_SKY, NSTAR, update, follow };
}

// ---------- globe ----------
export function buildGlobe(G = V(0, 320, 0), R = 10) {

  const globeRoot = new THREE.Group(); globeRoot.position.copy(G); scene.add(globeRoot);
  const globe = new THREE.Group(); globeRoot.add(globe);
  const ll = (lat, lon, r = R) => V(r * Math.cos(lat * D2R) * Math.sin(lon * D2R), r * Math.sin(lat * D2R), r * Math.cos(lat * D2R) * Math.cos(lon * D2R));
  const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = smooth(x - xi), fy = smooth(y - yi), h2 = (a, b) => hash(a * 157 + b * 311);
    return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), fx), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), fx), fy); };
  { // low-poly Earth: continent blobs, shallow turquoise shelves, deserts, forests, low mountains, ice caps
    const LAND = [[5, 20, 30], [-20, 25, 20], [12, 5, 14], [50, 15, 15], [57, 30, 16], [54, -2.5, 4.5], [64, 15, 9], [45, 90, 33], [30, 75, 18], [62, 110, 30], [35, 105, 20], [20, 100, 10], [45, -100, 28], [60, -110, 22], [32, -95, 14], [18, -98, 8], [-12, -58, 20], [-33, -66, 12], [-25, 134, 15], [72, -40, 10], [25, 45, 12]];
    const landAt = (lat, lon) => { let land = lat < -70 ? 1 : 0;
      for (const [a, b, r] of LAND) { let dl = Math.abs(lon - b); if (dl > 180) dl = 360 - dl; const d = Math.hypot(lat - a, dl * Math.cos(lat * D2R)); land = Math.max(land, 1 - d / r); }
      return land + (vnoise(lat / 7, lon / 7) - 0.5) * 0.3 + (vnoise(lat / 2.5 + 9, lon / 2.5) - 0.5) * 0.12; };
    const geo = new THREE.IcosahedronGeometry(R, 20), p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), q = V();
    for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const lat = Math.asin(q.y / q.length()) / D2R, lon = Math.atan2(q.x, q.z) / D2R, land = landAt(lat, lon);
      const lift = land > 0.3 ? 1 + Math.min(0.012, (land - 0.3) * 0.02) + (land > 0.62 ? 0.006 * vnoise(lat / 2, lon / 2) : 0) : 1; q.multiplyScalar(lift); p.setXYZ(i, q.x, q.y, q.z); }
    for (let i = 0; i < p.count; i += 3) {
      const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      const lat = Math.asin(cy / Math.hypot(cx, cy, cz)) / D2R, lon = Math.atan2(cx, cz) / D2R, land = landAt(lat, lon), n = vnoise(lat / 3 + 4, lon / 3 - 2), dry = Math.abs(Math.abs(lat) - 24) < 9 && n > 0.45;
      if (Math.abs(lat) > 72 || (land > 0.3 && Math.abs(lat) > 64)) c.set(n > 0.5 ? 0xf6fbff : 0xdbe8f4);
      else if (land > 0.3) c.set(land > 0.68 ? (n > 0.55 ? 0x8a7a5c : 0x5e8f43) : dry ? (n > 0.6 ? 0xe2b863 : 0xd39e52) : (n > 0.5 ? 0x4f9a3e : 0x77b84f));
      else if (land > 0.2) c.set(0x2fc3c9); else if (land > 0.08) c.set(0x1d8fc4); else c.set(n > 0.5 ? 0x1460b4 : 0x1a54a6);
      for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    globe.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, flatShading: true, envMap: envTex, envMapIntensity: 0.08 })));
  }
  // atmosphere rim (fresnel), drawn on top additively
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.06, 64, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.FrontSide,
    vertexShader: 'varying vec3 vN, vV; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying vec3 vN, vV; void main(){ float f = 1.0 - max(dot(vN, vV), 0.0); float a = pow(f, 3.0) * smoothstep(1.0, 0.82, f); gl_FragColor = vec4(vec3(0.25, 0.85, 1.8) * a * 0.75, 1.0); }' }));
  globeRoot.add(atmo);
  const atmoOuter = halo(0.03, 0.09, 0.22, R * 2.7, globeRoot, V());
  // toy cloud puffs above the globe (turn a little faster than the Earth)
  const gClouds = new THREE.Group(); globeRoot.add(gClouds);
  { const cm = new THREE.MeshStandardMaterial({ color: 0xf4f7ff, roughness: 1, flatShading: true, emissive: 0x1a2440, emissiveIntensity: 0.6 });
    for (let i = 0; i < 26; i++) { const lat = -55 + hash(i + 200) * 120, lon = hash(i + 300) * 360; if (Math.abs(lat - 51.5) < 9 && Math.abs(((lon + 180) % 360) - 180) < 14) continue; if (Math.abs(lat) < 8 && Math.abs(((lon + 180) % 360) - 180) < 12) continue;
      const g = new THREE.Group(), p = ll(lat, lon, R * 1.055); g.position.copy(p); g.quaternion.setFromUnitVectors(V(0, 1, 0), p.clone().normalize()); gClouds.add(g);
      for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32 + hash(i * 4 + k) * 0.25, 0), cm); m.scale.set(1.5, 0.6, 1); m.position.set((k - 1) * 0.38, 0, hash(i * 9 + k) * 0.25); m.castShadow = false; g.add(m); } } }
  const gridMat = new THREE.LineBasicMaterial({ color: new THREE.Color(0.7, 0.95, 1.2), transparent: true, opacity: 0.16 });
  const circleLine = (pts2, m) => new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts2), m);
  for (let lat = -75; lat <= 75; lat += 15) { const p2 = []; for (let i = 0; i <= 96; i++) p2.push(ll(lat, i * 3.75, R * 1.016)); globe.add(circleLine(p2, gridMat)); }
  for (let lon = 0; lon < 360; lon += 15) { const p2 = []; for (let i = 0; i <= 64; i++) p2.push(ll(-90 + i * 180 / 64, lon, R * 1.016)); globe.add(circleLine(p2, gridMat)); }
  const tube = (p2, r, m) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p2), p2.length * 2, r, 6, false), m);
  const axisMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.45, 0.3), fog: false });
  const gAxis = add(new THREE.CylinderGeometry(0.09, 0.09, 30, 8), axisMat, 0, 0, 0, globeRoot);
  for (const y of [15, -15]) halo(2.2, 1.4, 0.3, 2.2, gAxis, V(0, y, 0));
  // pins with a little horizon plate, a sonar ping and an arrow that always points at Polaris (+Y)
  function pin(lat, lon) {
    const g = new THREE.Group(), p = ll(lat, lon, R * 1.01); g.position.copy(p); globe.add(g);
    const up = p.clone().normalize(); g.quaternion.setFromUnitVectors(V(0, 1, 0), up);
    const body = new THREE.Group(); g.add(body);
    add(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8), brass(0.3), 0, 0.45, 0, body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), glow(3.2, 2.0, 0.35)); head.position.y = 0.95; body.add(head);
    halo(2.6, 1.6, 0.3, 1.8, body, head.position);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.03, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 1.3, 1.6), transparent: true, opacity: 0.22, fog: false, depthWrite: false })); plate.position.y = 0.05; g.add(plate);
    const ping = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 2.0, 2.6), transparent: true, opacity: 0, fog: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); ping.rotation.x = -Math.PI / 2; ping.position.y = 0.08; g.add(ping);
    const arrow = new THREE.Group(), am = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 1.8, 0.4), fog: false });
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 8), am); sh.position.y = 1.6; arrow.add(sh);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 12), am); tip.position.y = 3.4; arrow.add(tip);
    const aw = new THREE.Group(); g.add(aw); aw.quaternion.copy(g.quaternion).invert(); aw.add(arrow);
    return { g, head, arrow, body, ping };
  }
  function placeOn(g, lat, lon) { const p = ll(lat, lon, R * 1.012); g.position.copy(p); g.quaternion.setFromUnitVectors(V(0, 1, 0), p.clone().normalize()); }
  return { globeRoot, globe, ll, vnoise, atmo, gClouds, gAxis, pin, placeOn, tube, G, R };
}

// ---------- brass chronometer; drawClock(hour, minute, redMinuteHand, secondsAngle) paints the face ----------
export function buildClock(pos = V(0, 300, 5), label = 'GREENWICH') {
  const clockCv = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }), cctx = clockCv.getContext('2d');
  const clockTex = new THREE.CanvasTexture(clockCv); clockTex.colorSpace = THREE.SRGBColorSpace; clockTex.anisotropy = 8;
  const clock = new THREE.Group(); clock.position.copy(pos); scene.add(clock);
  const clockSwing = new THREE.Group(); clock.add(clockSwing);
  add(new THREE.CylinderGeometry(3.2, 3.05, 0.7, 64), brass(0.38), 0, 0, 0, clockSwing).rotation.x = Math.PI / 2;
  add(new THREE.TorusGeometry(3.2, 0.25, 12, 96), brass(0.22), 0, 0, 0.36, clockSwing);
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; const m = add(boxG(0.06, 0.16, 0.5), brass(0.3), Math.cos(a) * 3.43, Math.sin(a) * 3.43, 0.15, clockSwing); m.rotation.z = a; m.castShadow = false; }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + 0.26; add(new THREE.SphereGeometry(0.07, 8, 6), brass(0.2), Math.cos(a) * 3.2, Math.sin(a) * 3.2, 0.6, clockSwing); }
  add(new THREE.CylinderGeometry(0.35, 0.35, 0.6, 16), brass(0.25), 0, 3.6, 0, clockSwing);
  add(new THREE.CylinderGeometry(0.46, 0.46, 0.34, 24), brass(0.35), 0, 4.0, 0, clockSwing);
  add(new THREE.TorusGeometry(0.55, 0.12, 10, 24), brass(0.2), 0, 4.65, 0, clockSwing);
  { const f = new THREE.Mesh(new THREE.CircleGeometry(2.95, 64), new THREE.MeshBasicMaterial({ map: clockTex, color: new THREE.Color(0.95, 0.92, 0.86), fog: false })); f.position.z = 0.37; clockSwing.add(f);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(2.98, 48, 12, 0, Math.PI * 2, 0, 0.35), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.04, metalness: 1, envMap: envTex, envMapIntensity: 2.2, depthWrite: false }));
    gl.rotation.x = Math.PI / 2; gl.position.z = 0.37 - 2.98 * Math.cos(0.35) + 0.02; clockSwing.add(gl); }
  const faceCv = cv(512, 512, () => {});
  function drawFace() { const c = faceCv.getContext('2d'); c.clearRect(0, 0, 512, 512); const g = c.createRadialGradient(230, 210, 20, 256, 256, 260); g.addColorStop(0, '#fff8e6'); g.addColorStop(1, '#e7d6ae'); c.fillStyle = g; c.beginPath(); c.arc(256, 256, 252, 0, 7); c.fill();
    for (let r = 40; r < 190; r += 6) { c.strokeStyle = `rgba(150,120,70,${0.07 + 0.05 * (r % 12 === 4)})`; c.lineWidth = 1.5; c.beginPath(); c.arc(256, 256, r, 0, 7); c.stroke(); }
    c.strokeStyle = '#2a2620'; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r0 = i % 5 ? 222 : 200; c.lineWidth = i % 5 ? 3 : 8; c.beginPath(); c.moveTo(256 + Math.sin(a) * r0, 256 - Math.cos(a) * r0); c.lineTo(256 + Math.sin(a) * 236, 256 - Math.cos(a) * 236); c.stroke(); }
    c.strokeStyle = 'rgba(42,38,32,0.6)'; c.lineWidth = 2; for (const r of [218, 240]) { c.beginPath(); c.arc(256, 256, r, 0, 7); c.stroke(); }
    c.fillStyle = '#2a2620'; c.font = '700 54px M7'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const [n, a] of [[12, 0], [3, 90], [6, 180], [9, 270]]) c.fillText(n, 256 + Math.sin(a * D2R) * 160, 256 - Math.cos(a * D2R) * 160);
    c.font = '700 26px M7'; c.fillStyle = '#7a5a2a'; c.fillText(label, 256, 120);
    c.strokeStyle = 'rgba(42,38,32,0.7)'; c.lineWidth = 2; c.beginPath(); c.arc(256, 345, 46, 0, 7); c.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.beginPath(); c.moveTo(256 + Math.sin(a) * 38, 345 - Math.cos(a) * 38); c.lineTo(256 + Math.sin(a) * 46, 345 - Math.cos(a) * 46); c.stroke(); } }
  function drawClock(h, m, redMin, sec) {
    const c = cctx; c.clearRect(0, 0, 512, 512); c.drawImage(faceCv, 0, 0);
    c.strokeStyle = '#b8322a'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(256, 345); c.lineTo(256 + Math.sin(sec) * 40, 345 - Math.cos(sec) * 40); c.stroke();
    const hand = (a, len, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(256 - Math.sin(a) * 24, 256 + Math.cos(a) * 24); c.lineTo(256 + Math.sin(a) * len, 256 - Math.cos(a) * len); c.stroke(); };
    c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 6; c.shadowOffsetX = 3; c.shadowOffsetY = 4;
    hand(((h % 12) + m / 60) / 12 * Math.PI * 2, 120, 16, '#1d3c8a'); hand(m / 60 * Math.PI * 2, 185, 10, redMin ? RED : '#1d3c8a');
    c.shadowColor = 'transparent'; c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(256, 256, 16, 0, 7); c.fill(); c.fillStyle = '#1d3c8a'; c.beginPath(); c.arc(256, 256, 7, 0, 7); c.fill(); clockTex.needsUpdate = true;
  }
  drawFace();
  return { clock, clockSwing, drawClock };
}
