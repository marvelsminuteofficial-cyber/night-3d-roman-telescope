// CAMERA RIG: one lens, a Catmull-Rom rail through keyed eye + look-at points, eased but never stopping, with a gentle bank into turns.
// keys = [[seconds, eyeVector, lookVector], ...]. Moves are Bezier-style curves: add keys, never keyframe x/y/z separately.
import { THREE, V } from './core.js';
import { W, H, clamp, lerp, seg, smooth, halton } from './lib.js';
export function makeRig(camera, keys, total, { fov = 52, bankAmount = 0.08 } = {}) {
  camera.fov = fov; camera.updateProjectionMatrix();
  const KEYS = keys;
  const eyeCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => k[1]), false, 'centripetal');
  const lookCurve = new THREE.CatmullRomCurve3(KEYS.map((k) => k[2]), false, 'centripetal');
  function railU(t) {
    let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
    const k = seg(t, KEYS[i][0], KEYS[i + 1][0]), e = lerp(k, smooth(k), 0.55);   // eased but never stops
    return (i + e) / (KEYS.length - 1);
  }
  const eye = V(), look = V(), _a = V(), _b = V(), _c = V(), _l = V(), _f = V(), _r = V();
  function bankAt(t) {   // average sideways acceleration over ~0.7 s -> a gentle roll into the turn (only matters on the long sweeps)
    let s = 0, wsum = 0;
    for (let i = -8; i <= 8; i++) { const tt = clamp(t + i * 0.08, 0.07, total - 0.07), h = 1 / 15, w = 1 - Math.abs(i) / 9;
      eyeCurve.getPoint(railU(tt - h), _a); eyeCurve.getPoint(railU(tt), _b); eyeCurve.getPoint(railU(tt + h), _c); lookCurve.getPoint(railU(tt), _l);
      _f.copy(_l).sub(_b).normalize(); _r.crossVectors(_f, V(0, 1, 0)).normalize();
      s += w * _a.add(_c).addScaledVector(_b, -2).divideScalar(h * h).dot(_r); wsum += w; }
    return bankAmount * Math.tanh((s / wsum) / 80);
  }
  // place the camera at time t. k / n = sub-frame index / count: each sub-frame gets a sub-pixel jitter (anti-aliasing).
  function shoot(t, k = 0, n = 1, follow = []) {
    const u = railU(t); eyeCurve.getPoint(u, eye); lookCurve.getPoint(u, look);
    camera.position.copy(eye); camera.up.set(0, 1, 0);
    const bank = bankAt(t); _f.copy(look).sub(eye).normalize(); camera.up.applyAxisAngle(_f, bank);
    camera.lookAt(look); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    for (const fn of follow) fn(camera);
    if (n === 1) return;
    const e = camera.projectionMatrix.elements, jx = halton(k + 1, 5) - 0.5, jy = halton(k + 1, 7) - 0.5;
    e[8] += 2 * jx / W; e[9] += 2 * jy / H; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  return { shoot, eyeCurve, lookCurve, railU, bankAt, KEYS };
}
