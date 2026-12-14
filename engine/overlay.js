// OVERLAY: the 2D layer drawn on top of the 3D picture: labels with leader lines that pop in (chip), big numbers (numeral),
// stamps, top captions (grey -> white, yellow box on the keyword) and the comment card (cta). All are pure functions of t.
import { THREE } from './core.js';
import { W, H, clamp, lerp, seg, smooth, easeOut, easeInOut, backOut, spring } from './lib.js';
import { YEL, ORG, RED, CYAN, frac } from './core.js';
// Needs the fonts "IB" (Inter Bold, labels) and "M7" (Manrope Bold, captions) from fonts/ (loadFonts() below).
export async function loadFonts() {
  await Promise.all([['M7', 'm700'], ['M5', 'm500'], ['IB', 'ib']].map(async ([n, f]) => { const ff = new FontFace(n, `url(./fonts/${f}.ttf)`); await ff.load(); document.fonts.add(ff); }));
}
export function makeOverlay(camera) {
  const ov = Object.assign(document.createElement('canvas'), { width: W, height: H }), o = ov.getContext('2d');
  const ovTex = new THREE.CanvasTexture(ov); ovTex.colorSpace = THREE.NoColorSpace;
  const toScreen = (p) => { const v = p.clone().project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z < 1 && v.z > -1]; };
  const rr = (x, y, w, h, r) => { o.beginPath(); o.roundRect(x, y, w, h, r); };
  const cham = (x, y, w, h, c) => { o.beginPath(); o.moveTo(x + c, y); o.lineTo(x + w, y); o.lineTo(x + w, y + h - c); o.lineTo(x + w - c, y + h); o.lineTo(x, y + h); o.lineTo(x, y + c); o.closePath(); };
  const accentOf = (color) => (color === RED ? ['#FF6A5A', '#C8202A', '#FFB0A8'] : [YEL, ORG, CYAN]);
  function chip(anchor, text, { sub = '', dx = 120, dy = -140, color = YEL, a0 = 0, a1 = 999, big = false, variant = 'classic' } = {}, t) {
    if (t < a0 || t > a1 + 0.3 || !anchor) return;
    const [ax, ay, vis] = toScreen(anchor); if (!vis) return;
    const ed = variant === 'editorial'; const [c1, c2, cSub] = ed ? ['#22D3EE', '#E8F6FF', '#7DD3FC'] : accentOf(color);
    const out = 1 - smooth(seg(t, a1, a1 + 0.25));                         // exit: shrink + fade
    const lineK = easeOut(seg(t, a0, a0 + 0.16)) * (1 - easeInOut(seg(t, a1 + 0.05, a1 + 0.25)));
    const boxK = seg(t, a0, a0 + 0.22), fade = smooth(seg(t, a0, a0 + 0.14)), subK = 1, txtK = 1; // container + text appear together: zero blank-badge flash
    const fs = big ? 58 : 36; o.font = `800 ${fs}px IB`; const tw = o.measureText(text).width; o.font = `700 ${big ? 28 : 22}px IB`; const sw = sub ? o.measureText(sub).width + 4 : 0;
    const w = Math.max(tw, sw) + 64, h = (big ? 84 : 58) + (sub ? (big ? 36 : 28) : 0);
    const cx = clamp(ax + dx, w / 2 + 36, W - w / 2 - 36), cy = clamp(ay + dy, 470, 1180); // safe-zone: chips stay above caption band
    const sc = (boxK > 0 ? 0.55 + 0.45 * backOut(boxK, 2.4) : 0) * (0.9 + 0.1 * out);
    const ex = cx, ey = cy + (cy > ay ? -h / 2 : h / 2) * sc;
    o.save(); o.globalAlpha = out * fade;
    // leader line draws out from the anchor, with a glow and a pulsing anchor dot
    o.shadowColor = c1; o.shadowBlur = 10; o.strokeStyle = c1; o.lineWidth = 3.5; o.lineCap = 'round';
    o.beginPath(); o.moveTo(ax, ay); o.lineTo(lerp(ax, ex, lineK), lerp(ay, ey, lineK)); o.stroke();
    o.fillStyle = c1; o.beginPath(); o.arc(ax, ay, 7 * Math.min(1, lineK * 3), 0, 7); o.fill(); o.shadowBlur = 0;
    const pr = frac((t - a0) / 1.1); o.globalAlpha = out * fade * (1 - pr) * 0.8; o.lineWidth = 2.5; o.beginPath(); o.arc(ax, ay, 8 + pr * 22, 0, 7); o.stroke(); o.globalAlpha = out * fade;
    if (sc > 0) {
      o.translate(cx, cy); o.scale(sc, sc);
      o.shadowColor = c1; o.shadowBlur = ed ? 8 : 22; if (ed) cham(-w / 2, -h / 2, w, h, 26); else rr(-w / 2, -h / 2, w, h, 12);
      const bg = o.createLinearGradient(0, -h / 2, 0, h / 2); bg.addColorStop(0, 'rgba(30,32,58,0.95)'); bg.addColorStop(1, 'rgba(11,12,24,0.95)'); o.fillStyle = bg; o.fill(); o.shadowBlur = 0;
      const bd = o.createLinearGradient(-w / 2, 0, w / 2, 0); bd.addColorStop(0, c1); bd.addColorStop(1, c2); o.lineWidth = 3.5; o.strokeStyle = bd; o.stroke();
      o.save(); if (ed) cham(-w / 2, -h / 2, w, h, 26); else rr(-w / 2, -h / 2, w, h, 12); o.clip(); o.fillStyle = bd; if (ed) o.fillRect(-w / 2, -h / 2, w, 6); else o.fillRect(-w / 2, -h / 2, 9, h); o.fillStyle = 'rgba(255,255,255,0.06)'; o.fillRect(-w / 2, -h / 2, w, h * 0.42); o.restore();
      o.textAlign = 'center'; o.textBaseline = 'middle';
      if (sub) { o.globalAlpha = out * fade * subK; o.font = `700 ${big ? 28 : 22}px IB`; o.fillStyle = cSub; o.fillText(sub, 4, -h / 2 + (big ? 30 : 24) + (1 - subK) * 8); }
      o.globalAlpha = out * fade * txtK; o.font = `800 ${fs}px IB`; const tg = o.createLinearGradient(0, -fs / 2, 0, fs / 2); tg.addColorStop(0, ed ? '#FFFFFF' : color === RED ? '#FF8A7A' : '#FFD84A'); tg.addColorStop(1, ed ? '#A5E8FF' : color === RED ? '#E8443A' : '#FF9F1F');
      o.fillStyle = tg; o.fillText(text, 4, sub ? (big ? 18 : 14) : 2);
    }
    o.restore();
  }
  function numeral(anchor, text, sub, a0, a1, t, dx = 0, dy = -200) {
    const k = smooth(seg(t, a0, a0 + 0.2)) * (1 - smooth(seg(t, a1, a1 + 0.25))); if (k <= 0) return;
    const [ax, ay, vis] = anchor ? toScreen(anchor) : [W / 2, H / 2, true]; if (!vis) return;
    const x = clamp(ax + dx, 300, W - 300), y = clamp(ay + dy, 520, 1160); // safe-zone: numeral+sub stay above caption band
    const pop = seg(t, a0, a0 + 0.32), s = (0.5 + 0.5 * backOut(pop, 2.6)) * (1 + 0.04 * spring(t, a0 + 0.32, 2.5, 6)), rot = -0.06 * (1 - easeOut(pop)) + 0.012 * spring(t, a0 + 0.3, 2, 5);
    o.save(); o.globalAlpha = k; o.translate(x, y); o.rotate(rot); o.scale(s, s); o.textAlign = 'center'; o.textBaseline = 'middle';
    o.font = '800 168px IB'; o.shadowColor = 'rgba(255,140,20,0.65)'; o.shadowBlur = 40; o.lineWidth = 10; o.strokeStyle = 'rgba(20,12,30,0.85)'; o.lineJoin = 'round'; o.strokeText(text, 0, 0); o.shadowBlur = 0;
    const gr = o.createLinearGradient(0, -70, 0, 70); gr.addColorStop(0, '#FFE873'); gr.addColorStop(0.55, YEL); gr.addColorStop(1, '#FF7A1A'); o.fillStyle = gr; o.fillText(text, 0, 0);
    o.globalAlpha = k * smooth(seg(t, a0 + 0.12, a0 + 0.32)); o.shadowColor = 'rgba(0,0,0,0.8)'; o.shadowBlur = 14; o.font = '800 34px IB'; o.fillStyle = CYAN; o.fillText(sub, 0, 112 + 10 * (1 - easeOut(seg(t, a0 + 0.12, a0 + 0.32)))); o.restore();
  }
  function stamp(text, x, y, a0, a1, t, color = YEL, rot = -0.07, variant = 'classic') { const ed = variant === 'editorial';
    const k = smooth(seg(t, a0, a0 + 0.12)) * (1 - smooth(seg(t, a1, a1 + 0.25))); if (k <= 0) return;
    const s = lerp(1.6, 1, easeOut(seg(t, a0, a0 + 0.16))) * (1 - 0.06 * spring(t, a0 + 0.16, 3, 7));
    o.save(); o.globalAlpha = k; o.translate(x, y); o.rotate(rot + 0.05 * spring(t, a0 + 0.16, 2.2, 6)); o.scale(s, s); o.font = '800 52px IB';
    const w = o.measureText(text).width + 64; if (ed) cham(-w / 2, -46, w, 92, 24); else rr(-w / 2, -46, w, 92, 12); o.shadowColor = ed ? '#22D3EE' : ORG; o.shadowBlur = ed ? 10 : 28;
    const bg = o.createLinearGradient(0, -46, 0, 46); bg.addColorStop(0, 'rgba(34,30,58,0.95)'); bg.addColorStop(1, 'rgba(12,12,24,0.95)'); o.fillStyle = bg; o.fill(); o.shadowBlur = 0;
    const bd = o.createLinearGradient(-w / 2, 0, w / 2, 0); bd.addColorStop(0, ed ? '#22D3EE' : color); bd.addColorStop(1, ed ? '#E8F6FF' : ORG); o.lineWidth = ed ? 4 : 6; o.strokeStyle = bd; o.stroke();
    const tg = o.createLinearGradient(0, -26, 0, 26); tg.addColorStop(0, ed ? '#FFFFFF' : '#FFE070'); tg.addColorStop(1, ed ? '#A5E8FF' : ORG); o.fillStyle = tg; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillText(text, 0, 3); o.restore();
  }

  // ---- captions: [[start, end, word], ...] -> groups of up to 5 words, 2 lines max. The word being spoken is white, earlier words grey,
  // the keyword of each group sits in a yellow box. keywords = lower-case words to box (numbers are boxed automatically). fix = { 'raw': ['Shown'] } or two parts.
  function makeCaptions(WORDS, { fix = {}, keywords = [], y = 300, size = 64, maxW = 840, perGroup = 5 } = {}) {
    const KEY = new Set(keywords.map((k) => k.toLowerCase())), CW = [];
    for (const [s, , w0] of WORDS) { const f = fix[w0]; if (f && f.length === 2) { CW.push([f[0], s]); CW.push([f[1], s + 0.18]); } else CW.push([f ? f[0] : w0, s]); }
    const GROUPS = []; let gq = [];
    for (let i = 0; i < CW.length; i++) { gq.push(i); const w = CW[i][0]; const end = /[.?!]$/.test(w) || (/,$/.test(w) && gq.length >= 3) || gq.length >= perGroup; if (end || i === CW.length - 1) { GROUPS.push(gq); gq = []; } }
    const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');
    const keyOf = (grp) => { for (const i of grp) { const b = norm(CW[i][0]); if (KEY.has(b) || /\d/.test(b)) return i; } return -1; };
    return function draw(t) {
      let gi = -1; for (let i = 0; i < GROUPS.length; i++) if (t >= CW[GROUPS[i][0]][1] - 0.03) gi = i;
      if (gi < 0) return; const grp = GROUPS[gi];
      const ki = keyOf(grp), shown = grp.filter((i) => t >= CW[i][1] - 0.03), cur = shown[shown.length - 1];
      o.font = `700 ${size}px M7`; const sp = o.measureText(' ').width, lines = [[]]; let lw = 0;
      for (const i of grp) { const w = o.measureText(CW[i][0]).width + (i === ki ? 24 : 0); if (lw + w > maxW && lines[lines.length - 1].length) { lines.push([]); lw = 0; } lines[lines.length - 1].push([i, w]); lw += w + sp; }
      o.textBaseline = 'middle'; o.textAlign = 'left';
      lines.forEach((ln, li) => {
        const full = ln.reduce((a, [, w]) => a + w + sp, -sp); let x = W / 2 - full / 2; const yy = y + li * (size + 16);
        const pos = ln.map(([i, w]) => { const px = x; x += w + sp; return [i, w, px]; });
        const vis = pos.filter(([i]) => shown.includes(i));
        if (vis.length) { // high-contrast backing pill behind shown words (safe-zone contract)
          const x0 = vis[0][2] - 22, x1 = vis[vis.length - 1][2] + vis[vis.length - 1][1] + 22;
          o.fillStyle = 'rgba(4,5,14,0.74)'; rr(x0, yy - 46, x1 - x0, 92, 18); o.fill();
          o.strokeStyle = 'rgba(255,255,255,0.16)'; o.lineWidth = 2; o.stroke();
        }
        for (const [i, w, px] of pos) {
          if (shown.includes(i)) {
            if (i === ki) { o.fillStyle = YEL; rr(px - 2, yy - 38, w + 4, 76, 10); o.fill(); o.fillStyle = '#111'; o.fillText(CW[i][0], px + 12, yy + 2); }
            else { o.lineWidth = 7; o.strokeStyle = 'rgba(0,0,0,0.85)'; o.lineJoin = 'round'; o.strokeText(CW[i][0], px, yy + 2);
                   o.fillStyle = i === cur ? '#ffffff' : 'rgba(228,231,238,0.82)'; o.fillText(CW[i][0], px, yy + 2); }
          }
        }
      });
    };
  }

  // ---- the comment card at the end: a card slides up at time `at`, the word is typed letter by letter. text = placeholder line.
  function cta(t, word, at, { y: y0 = 1240, text = 'Add a comment…' } = {}) {
    const k = smooth(seg(t, at, at + 0.3)); if (k <= 0) return;
    const y = y0 + 40 * (1 - easeOut(seg(t, at, at + 0.4))), typed = word.slice(0, Math.floor(seg(t, at + 0.35, at + 0.9) * word.length + 1e-6));
    const s = 0.9 + 0.1 * backOut(seg(t, at, at + 0.35), 2);
    o.save(); o.globalAlpha = k; const w = 800, h = 160, x = (W - w) / 2;
    o.translate(W / 2, y + h / 2); o.scale(s, s); o.translate(-W / 2, -(y + h / 2));
    o.shadowColor = ORG; o.shadowBlur = 36; rr(x, y, w, h, 24); const bg = o.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, 'rgba(32,32,60,0.95)'); bg.addColorStop(1, 'rgba(12,12,24,0.95)'); o.fillStyle = bg; o.fill(); o.shadowBlur = 0;
    const bd = o.createLinearGradient(x, 0, x + w, 0); bd.addColorStop(0, YEL); bd.addColorStop(1, ORG); o.lineWidth = 5; o.strokeStyle = bd; o.stroke();
    o.fillStyle = '#2b2d48'; o.beginPath(); o.arc(x + 84, y + h / 2, 44, 0, 7); o.fill();
    o.save(); o.translate(x + 84, y + h / 2); o.rotate(t * 0.8); o.fillStyle = YEL; o.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = i % 2 ? 9 : 26; o.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } o.closePath(); o.fill(); o.restore();
    o.textAlign = 'left'; o.textBaseline = 'middle'; o.font = '700 30px IB'; o.fillStyle = 'rgba(160,220,240,0.75)'; o.fillText(text, x + 156, y + 46);
    o.font = '800 58px IB'; const tw = o.measureText(typed).width;
    if (typed) { o.fillStyle = YEL; rr(x + 150, y + 74, tw + 30, 66, 10); o.fill(); o.fillStyle = '#111'; o.fillText(typed, x + 165, y + 109); }
    if (Math.floor(t * 3) % 2 === 0) { o.fillStyle = '#fff'; o.fillRect(x + 165 + tw + (typed ? 26 : 0), y + 80, 6, 56); }
    o.restore();
  }
  const clear = () => o.clearRect(0, 0, W, H);
  return { ov, o, ovTex, toScreen, chip, numeral, stamp, makeCaptions, cta, clear, rr };
}
