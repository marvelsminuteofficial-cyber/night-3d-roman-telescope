import fs from 'node:fs';
const film=fs.readFileSync('src/film.js','utf8');
const script=fs.readFileSync('script.txt','utf8');
const errors=[];
for(const w of ['three hundred million','Roman Space Telescope','one hundred times','ten billion',
  'Carina Nebula','one hundred thousand','dark energy','wider eye'])
  if(!script.includes(w)&&!film.includes(w))errors.push('missing phrase '+w);
for(const bad of ['Math.random','Date.now','TODO','lorem'])
  if(film.includes(bad))errors.push('forbidden '+bad);
const caps=[...film.matchAll(/\[(\d+\.\d+),(\d+\.\d+),'([^']+)'\]/g)];
if(caps.length!==11)errors.push('caption sentences '+caps.length);
let prev=0;for(const m of caps){const a=+m[1],b=+m[2];
  if(a<prev||b<=a)errors.push('caption timing '+m[3]);prev=b;
  if(m[3].split(' ').length>16)errors.push('sentence too long '+m[3]);}
const labels=[...film.matchAll(/chip\('([^']+)','([^']+)'/g)];
for(const m of labels)if(m[1].length>22||m[2].length>30)errors.push('label too wide '+m[1]);
console.log(JSON.stringify({sentences:caps.length,labels:labels.length,errors},null,1));
if(errors.length)process.exit(1);
