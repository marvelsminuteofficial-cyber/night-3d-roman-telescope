import fs from 'node:fs';
const film=fs.readFileSync('film.js','utf8');
const script=fs.readFileSync('script.txt','utf8');
const errors=[];
for(const w of ['supermassive black holes','five hundred seventy','five million suns','two billion years','gravitational waves','cosmic crash'])
  if(!script.includes(w))errors.push('missing phrase '+w);
for(const bad of ['Math.random','Date.now','TODO','lorem','props.js','buildShip','buildGlobe','buildLighthouse','buildOcean','buildSatellite'])
  if(film.includes(bad))errors.push('forbidden '+bad);
const words=JSON.parse(fs.readFileSync('audio/words.json','utf8'));
if(words.length!==104)errors.push('word timings '+words.length);
let prev=0;for(const [a,b,w] of words){if(a<prev-0.01||b<=a)errors.push('word timing '+w);prev=b;}
const labels=[...film.matchAll(/chip\(A\.\w+, '([^']+)', \{ sub: '([^']+)'/g)];
for(const m of labels)if(m[1].length>24||m[2].length>30)errors.push('label too wide '+m[1]);
console.log(JSON.stringify({words:words.length,labels:labels.length,errors},null,1));
if(errors.length)process.exit(1);
