// POST: sub-frame accumulation (motion blur + anti-aliasing), bloom, then one grade: ACES tone map, richer colour, teal shadows / warm highlights,
// a little chromatic fringe, vignette, film grain, and the 2D overlay on top. Exposes renderAt(t, n) = the frame contract of the whole kit.
import { THREE, renderer, rt, accum, scene } from './core.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { W, H } from './lib.js';
const SHUTTER = 0.5 / 30;   // 180-degree shutter at 30 fps
export function makePost(ovTex, { bloomStrength = 0.3, bloomRadius = 0.45, bloomThreshold = 1.0 } = {}) {
  const vert = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const addPass = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tex: { value: null }, w: { value: 1 } }, vertexShader: vert,
    fragmentShader: 'uniform sampler2D tex; uniform float w; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(tex, vUv).rgb * w, 1.0); }',
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, depthTest: false, depthWrite: false, transparent: true }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), bloomStrength, bloomRadius, bloomThreshold);
  const grade = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tex: { value: accum.texture }, cap: { value: ovTex }, seed: { value: 0 } }, vertexShader: vert,
    fragmentShader: `uniform sampler2D tex, cap; uniform float seed; varying vec2 vUv;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
      vec3 aces(vec3 x) { return clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
      vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
      void main() {
        vec2 d = vUv - 0.5; float ca = 0.0035 * dot(d, d);
        vec3 c = vec3(texture2D(tex, vUv - d * ca).r, texture2D(tex, vUv).g, texture2D(tex, vUv + d * ca).b) * 1.0;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(l), c, 1.28), 0.0);          // richer colour
        c = aces(c);
        c = mix(c, c * c * (3.0 - 2.0 * c), 0.22);                                                       // contrast
        float L = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c += vec3(-0.008, 0.01, 0.024) * (1.0 - smoothstep(0.0, 0.3, L)) + vec3(0.018, 0.006, -0.012) * smoothstep(0.45, 1.0, L);   // teal shadows, warm highlights
        c *= mix(1.0, 0.6, smoothstep(0.35, 0.95, length(d * vec2(1.6, 1.0)) * 1.3));
        c = srgb(max(c, 0.0)); c += (h(vUv * 1000.0) - 0.5) * 0.022 * (1.0 - 0.6 * L);
        vec4 k = texture2D(cap, vUv); c = c * (1.0 - k.a) + k.rgb * k.a;
        gl_FragColor = vec4(c, 1.0); }`, depthTest: false, depthWrite: false }));

  // camera = the THREE.PerspectiveCamera; hooks = { pose(t), shoot(t, k, n), lights(t), overlay(t) }. n = sub-frames: 1 live, 4 preview, 16 stills, 48 final.
  return function makeRenderAt(camera, { pose, shoot, lights = () => {}, overlay = () => {} }) {
    return function renderAt(t, n = 1) {
      pose(t); shoot(t, 0, 1); lights(t); overlay(t);
      renderer.setRenderTarget(accum); renderer.setClearColor(0x000000, 1); renderer.clear();
      for (let k = 0; k < n; k++) {
        const ts = n === 1 ? t : t + ((k + 0.5) / n - 0.5) * SHUTTER;
        if (n > 1) pose(ts); shoot(ts, k, n);
        renderer.setRenderTarget(rt); renderer.render(scene, camera);
        addPass.material.uniforms.tex.value = rt.texture; addPass.material.uniforms.w.value = 1 / n;
        renderer.setRenderTarget(accum); renderer.autoClear = false; addPass.render(renderer); renderer.autoClear = true;
      }
      bloom.render(renderer, accum, accum, 0, false);
      grade.material.uniforms.seed.value = (t * 30) % 97;
      renderer.setRenderTarget(null); grade.render(renderer);
    };
  };
}
