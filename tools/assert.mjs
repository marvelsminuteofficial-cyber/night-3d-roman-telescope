import fs from 'node:fs';
const film=fs.readFileSync('film.js','utf8');
const script=fs.readFileSync('script.txt','utf8');
const errors=[];
for(const w of ['supermassive black holes','five hundred seventy','ten million suns','two billion years','gravitational waves','cosmic crash'])
  if(!script.includes(w))errors.push('missing phrase '+w);
for(const bad of ['Math.random','Date.now','TODO','lorem','props.js','buildShip','buildGlobe','buildLighthouse','buildOcean','buildSatellite'])
  if(film.includes(bad))errors.push('forbidden '+bad);
const words=JSON.parse(fs.readFileSync('audio/words.json','utf8'));
if(words.length!==105)errors.push('word timings '+words.length);
let prev=0;for(const [a,b,w] of words){if(a<prev-0.01||b<=a)errors.push('word timing '+w);prev=b;}
const labels=[...film.matchAll(/chip\(A\.\w+, '([^']+)', \{ sub: '([^']+)'/g)];
for(const m of labels)if(m[1].length>24||m[2].length>30)errors.push('label too wide '+m[1]);
console.log(JSON.stringify({words:words.length,labels:labels.length,errors},null,1));
if(errors.length)process.exit(1);
// ---- Zero-Slop gates ----
const lock=JSON.parse(fs.readFileSync('FACT-LOCK.json','utf8'));
for(const c of lock.claims){ if(!c.claim||!c.match)errors.push('fact-lock incomplete '+c.id); }
for(const s of ['570','LIGHT-YEARS APART','SUNS EACH','YEARS OLD UNIVERSE','MG B2016+112','CHANDRA X-RAY','CONFIRMED THE PAIR','GRAVITATIONAL WAVES','A COSMIC CRASH'])
  if(!film.includes(s))errors.push('overlay missing fact-lock string '+s);
if(film.includes('SAW THEM FIRST'))errors.push('unverified chip sub');
if(/chandra\s*\./i.test(film)||film.includes('A.tel'))errors.push('stray Chandra prop remains');
const capY=film.match(/makeCaptions\(WORDS,[^)]*y:\s*(\d+)/);
if(!capY||+capY[1]<1330||+capY[1]>1420)errors.push('caption zone '+(capY&&capY[1]));
const stampY=film.match(/stamp\('A COSMIC CRASH', W \/ 2, (\d+)/);
if(!stampY||+stampY[1]>1250)errors.push('stamp collides caption zone');
const overlayJs=fs.readFileSync('engine/overlay.js','utf8');
if(!overlayJs.includes('rgba(4,5,14,0.74)'))errors.push('caption backing missing');
const cues=JSON.parse(fs.readFileSync('cues.json','utf8'));
if(cues.sfx.filter(e=>e.name==='whoosh').length>3)errors.push('whoosh count >3');
// overlay timing overlaps (chips/numerals/stamp windows must not overlap)
const wins=[...film.matchAll(/O\.(?:chip|numeral)\([^;]*?a0: ([\d.]+), a1: ([\d.]+)|O\.numeral\([^;]*?, ([\d.]+), ([\d.]+), t,/g)]
  .map(m=>[+(m[1]||m[3]),+(m[2]||m[4])]).sort((a,b)=>a[0]-b[0]);
for(let i=1;i<wins.length;i++) if(wins[i][0]<wins[i-1][1])errors.push('overlay overlap '+wins[i-1]+' vs '+wins[i]);
console.log(JSON.stringify({factLockClaims:lock.claims.length,captionY:capY&&+capY[1],overlayWindows:wins,zeroSlopErrors:errors},null,1));
if(errors.length)process.exit(1);
