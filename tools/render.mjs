import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import puppeteer from 'puppeteer';

const mode=process.argv[2]||'stills'; // stills | final
const root=process.cwd();
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.mp3':'audio/mpeg'};
const server=http.createServer((req,res)=>{
  const p=path.join(root,decodeURIComponent(req.url.split('?')[0]==='/'?'/index.html':req.url.split('?')[0]));
  if(!p.startsWith(root)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){res.writeHead(404);return res.end();}
  res.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream'});
  fs.createReadStream(p).pipe(res);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const port=server.address().port;
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage',
  '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size=1080,1920']});
const page=await browser.newPage();
await page.setViewport({width:1080,height:1920,deviceScaleFactor:1});
page.on('console',m=>console.log('[page]',m.text()));
page.on('pageerror',e=>{console.error('[pageerror]',e.message);process.exitCode=1;});
await page.goto(`http://127.0.0.1:${port}/index.html`,{waitUntil:'networkidle0',timeout:120000});
await page.waitForFunction(()=>window.ready===true,{timeout:60000});
const total=await page.evaluate(()=>window.total);
fs.mkdirSync('out/frames',{recursive:true});
async function shot(t,file){
  await page.evaluate(tt=>window.renderAt(tt),t);
  await page.screenshot({path:file,type:'jpeg',quality:92});}
if(mode==='stills'){
  const times=[1.5,6,9,14.5,19,22.5,25.8,29,33,36.8,41,44.5,48.5,51.2];
  for(let i=0;i<times.length;i++){await shot(times[i],`out/frames/still-${String(i).padStart(2,'0')}.jpg`);
    console.log('still',times[i]);}
  const r=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','1',
    '-i','out/frames/still-%02d.jpg','-vf','scale=270:480,tile=4x4:margin=6:padding=6',
    '-frames:v','1','out/contact_stills.jpg'],{stdio:'inherit'});
  if(r.status)process.exit(r.status);
}else{
  const fps=30,frames=Math.round(total*fps);
  for(let f=0;f<frames;f++){
    await shot(f/fps,`out/frames/f-${String(f).padStart(5,'0')}.jpg`);
    if(f%60===0)console.log('frame',f,'/',frames);}
  const r=spawnSync('ffmpeg',['-hide_banner','-y','-framerate',String(fps),
    '-i','out/frames/f-%05d.jpg','-i','public/audio/roman.mp3',
    '-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-r',String(fps),
    '-c:a','aac','-b:a','192k','-ar','48000','-shortest','-movflags','+faststart',
    'out/roman-telescope-night-3d.mp4'],{stdio:'inherit'});
  if(r.status)process.exit(r.status);
}
await browser.close();server.close();
console.log('done',mode);
