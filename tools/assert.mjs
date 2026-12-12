import fs from 'node:fs';
const film=fs.readFileSync('film.js','utf8');
const script=fs.readFileSync('script.txt','utf8');
const errors=[];
for(const w of ['three hundred million','Roman Space Telescope','one hundred times','ten billion',
  'Carina Nebula','one hundred thousand','dark energy','wider eye'])
  if(!script.includes(w)&&!film.includes(w))errors.push('missing phrase '+w);
for(const bad of ['Math.random','Date.now','TODO','lorem'])
  if(film.includes(bad))errors.push('forbidden '+bad);
const words=JSON.parse(fs.readFileSync('audio/words.json','utf8'));
if(words.length!==126)errors.push('word timings '+words.length);
let prev=0;for(const [a,b,w] of words){if(a<prev-0.01||b<=a)errors.push('word timing '+w);prev=b;}
const caps=words;
const labels=[...film.matchAll(/chip\(A\.\w+, '([^']+)', \{ sub: '([^']+)'/g)];
for(const m of labels)if(m[1].length>22||m[2].length>30)errors.push('label too wide '+m[1]);
console.log(JSON.stringify({words:caps.length,labels:labels.length,errors},null,1));
if(errors.length)process.exit(1);
