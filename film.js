// G20 truce — original Miami summit world, countdown/reveal structure. No likenesses/logos.
import { THREE, V, scene, halo, mat, add, boxG, rbox, cv, texOf } from './engine/core.js';
import { W, H, clamp, lerp, seg, smooth, easeOut, easeInOut, hash } from './engine/lib.js';
import { makeOverlay, loadFonts } from './engine/overlay.js';
import { makeRig } from './engine/camera.js';
import { makePost } from './engine/post.js';
const WORDS=await (await fetch('./audio/words.json')).json();
const CFG=await (await fetch('./config.json')).json();
export const total=WORDS[WORDS.length-1][1]+0.7;
scene.background=new THREE.Color(0x12a8cf); scene.fog=new THREE.Fog(0xbdf3ff,110,300);
halo(1.3,1.1,0.55,52,scene,V(-55,44,-110));
function tex(w,h,fn){return texOf(cv(w,h,fn));}
// Miami sky backdrop: gradient sky, sun glow, skyline silhouettes, sea band — fills every frame's background
const skyTex=tex(1024,512,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0e7fc4');g.addColorStop(.55,'#19b8d6');g.addColorStop(.82,'#8fe8f2');g.addColorStop(1,'#d8fbff');c.fillStyle=g;c.fillRect(0,0,w,h);
 const sg=c.createRadialGradient(150,90,8,150,90,190);sg.addColorStop(0,'rgba(255,250,210,.95)');sg.addColorStop(1,'rgba(255,250,210,0)');c.fillStyle=sg;c.fillRect(0,0,w,h);
 c.fillStyle='rgba(255,255,255,.75)';for(let i=0;i<26;i++){const x=(i*173)%w,y=36+(i*67)%150;c.beginPath();c.ellipse(x,y,44+(i%4)*16,13+(i%3)*5,0,0,7);c.fill();}
 for(let i=0;i<34;i++){const bw=34+(i*29)%54,bh=70+((i*83)%170),x=i*31-8;c.fillStyle=i%3?'rgba(23,64,105,.88)':'rgba(38,96,138,.9)';c.fillRect(x,h-92-bh,bw,bh);
  c.fillStyle='rgba(255,224,130,.85)';for(let r=0;r<bh/26;r++)for(let q=0;q<bw/15;q++)if((i+r+q)%3)c.fillRect(x+6+q*15,h-82-bh+r*26,6,9);}
 c.fillStyle='#0b8fb8';c.fillRect(0,h-92,w,92);c.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<70;i++)c.fillRect((i*149)%w,h-84+(i*37)%76,26+(i%4)*12,3);});
const sky=add(new THREE.PlaneGeometry(420,120),new THREE.MeshBasicMaterial({map:skyTex,fog:false}),15,38,-95); sky.castShadow=false; sky.receiveShadow=false;
// textured plaza ground (paving grid) + lawn edges, so the foreground is never a flat green void
const plazaTex=tex(512,512,(c,w,h)=>{c.fillStyle='#c9ae7d';c.fillRect(0,0,w,h);c.strokeStyle='rgba(150,125,85,.55)';c.lineWidth=5;
 for(let i=0;i<=4;i++){c.beginPath();c.moveTo(i*128,0);c.lineTo(i*128,h);c.stroke();c.beginPath();c.moveTo(0,i*128);c.lineTo(w,i*128);c.stroke();}
 c.fillStyle='rgba(140,105,60,.45)';for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2)c.fillRect(i*128,j*128,128,128);});
plazaTex.wrapS=plazaTex.wrapT=THREE.RepeatWrapping; plazaTex.repeat.set(16,7);
const ground=add(new THREE.PlaneGeometry(380,170),new THREE.MeshStandardMaterial({map:plazaTex,color:0xcbb489,roughness:.95}),15,0,-32); ground.rotation.x=-Math.PI/2; ground.castShadow=false;
const lawn=add(boxG(380,0.14,26),mat(0x1fae62,0.95),15,0.07,-52); lawn.castShadow=false;
// red summit carpet running through the foreground of every set, gold-edged
const carpet=add(boxG(230,0.18,8),mat(0xb5172e,0.75),15,0.1,-1); carpet.castShadow=false;
for(const dz of[-4.4,2.4]){const edge=add(boxG(230,0.2,0.55),mat(0xfacc15,0.4,0.5),15,0.11,dz);edge.castShadow=false;}
scene.add(new THREE.HemisphereLight(new THREE.Color(0.9,0.98,1.15),new THREE.Color(0.35,0.6,0.42),1.05));
const sun=new THREE.DirectionalLight(new THREE.Color(1.35,1.18,0.92),2.45); sun.position.set(-30,55,45); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,far:200}); scene.add(sun,sun.target);
const fill=new THREE.DirectionalLight(new THREE.Color(1.0,0.75,0.5),0.85); fill.position.set(60,28,60); scene.add(fill);
const rim=new THREE.DirectionalLight(new THREE.Color(0.45,0.9,1.0),0.7); rim.position.set(0,40,-70); scene.add(rim);
// 3D Miami building silhouettes with lit windows behind the sets
const winTex=tex(256,512,(c,w,h)=>{c.fillStyle='#ffffff';c.fillRect(0,0,w,h);for(let r=0;r<18;r++)for(let q=0;q<6;q++){c.fillStyle=(r+q)%3?'rgba(255,214,110,.95)':'rgba(30,70,110,.8)';c.fillRect(16+q*40,16+r*27,24,16);}});
for(let i=0;i<22;i++){const x=-105+i*11.5+hash(i*3)*4,bh=16+hash(i*7)*26,bw=6+hash(i*5)*4;
 const b=add(boxG(bw,bh,6),new THREE.MeshStandardMaterial({map:winTex,color:[0x9fd4e8,0xf2c9a0,0xb8e0d0,0xe8b8c8][i%4],roughness:.8}),x,bh/2,-62-hash(i)*10);b.castShadow=false;}
// dense palms, two rows, fuller fronds + coconuts
for(let i=0;i<26;i++){const x=-92+i*8.6+(i%2)*3,z=i%2?-34-hash(i)*6:-44-hash(i)*8,s=0.85+hash(i*11)*0.5;
 const tr=add(new THREE.CylinderGeometry(.26*s,.48*s,12*s,8),mat(0x8a5a33,.85),x,6*s,z);tr.rotation.z=.1-hash(i)*.2;
 for(let j=0;j<9;j++){const a=j/9*Math.PI*2,leaf=add(boxG(6*s,.15,.85*s),mat(j%2?0x0da65a:0x14c46e,.7),x+Math.cos(a)*2.5*s,12.2*s,z+Math.sin(a)*2.5*s);leaf.rotation.y=-a;leaf.rotation.z=.42;}
 for(let j=0;j<3;j++)add(new THREE.SphereGeometry(.42*s,10,8),mat(0x6b4423,.8),x+(j-1)*.55,11.5*s,z+.3);}
// crowd dots flanking the carpet (instanced heads + bodies) — summit audience in every foreground
{const N=150,heads=new THREE.InstancedMesh(new THREE.SphereGeometry(.42,10,8),new THREE.MeshStandardMaterial({roughness:.8}),N),
 bodies=new THREE.InstancedMesh(rbox(.95,1.5,.6,.2),new THREE.MeshStandardMaterial({roughness:.8}),N),m=new THREE.Matrix4(),col=new THREE.Color();
 const skin=[0xf2c9a0,0xc98a5a,0x8a5a3a,0xffe0bd],cloth=[0x14213d,0x7f1d2d,0x8a6d1f,0x334155,0x0f766e,0x4c1d95];
 for(let i=0;i<N;i++){const setX=[-60,-30,0,30,60,90][i%6],x=setX-13+hash(i*13)*26,z=3.6+hash(i*17)*2.6,s=1.05+hash(i*19)*.4;
  m.makeScale(s,s,s);m.setPosition(x,1.55*s,z);bodies.setMatrixAt(i,m);bodies.setColorAt(i,col.setHex(cloth[i%6]));
  m.makeScale(s,s,s);m.setPosition(x,2.62*s,z);heads.setMatrixAt(i,m);heads.setColorAt(i,col.setHex(skin[i%4]));}
 heads.castShadow=bodies.castShadow=false;scene.add(heads,bodies);}
// per-set stage platform + steps + gold pillars, so each hero sits on a summit stage
for(const sx of[-60,-30,0,30,60,90]){add(rbox(26,1.1,17,.3),mat(0xd9c69c,.7),sx,.55,-18);
 add(boxG(18,.55,3.4),mat(0xe2d2ac,.7),sx,.28,-7.6); add(boxG(12,.55,2.4),mat(0xd6c294,.7),sx,.82,-8.6);
 for(const px of[-12.4,12.4]){add(new THREE.CylinderGeometry(.55,.7,15,12),mat(0xfacc15,.32,.65),sx+px,7.5,-24);
  add(new THREE.SphereGeometry(.95,14,10),mat(0xffe873,.25,.6),sx+px,15.4,-24);}}
for(const sx of[-60,-30,0,30,60,90]){const run=add(boxG(5.4,.22,30),mat(0xa8122a,.8),sx,.12,-4);run.castShadow=false;
 for(const ex of[-2.95,2.95]){const e=add(boxG(.45,.24,30),mat(0xfacc15,.4,.5),sx+ex,.13,-4);e.castShadow=false;}}
function panel(x,y,z,w,h,texture){const m=add(rbox(w,h,.45,.18),new THREE.MeshStandardMaterial({map:texture,roughness:.55}),x,y,z);return m;}
// SET 1 calendar hero
const calTex=tex(512,640,(c,w,h)=>{c.fillStyle='#ffffff';c.fillRect(0,0,w,h);c.fillStyle='#e63946';c.fillRect(0,0,w,130);c.fillStyle='#fff';c.font='900 82px Arial';c.textAlign='center';c.fillText('JANUARY',w/2,92);c.fillStyle='#14213d';c.font='900 330px Arial';c.fillText('10',w/2,455);c.fillStyle='#fca311';c.fillRect(55,520,w-110,42);});
const calendar=panel(-60,10.4,-18,15.5,19.4,calTex);
add(rbox(17,1.2,2.4,.3),mat(0x14213d,.5),-60,1.6,-17.4);
// SET 2 summit table + two flags (abstract stripes/stars, red/gold)
const table=new THREE.Group();table.position.set(-30,1.1,-18);scene.add(table);
add(rbox(18,1,6,.25),mat(0xffffff,.45),0,4.2,0,table); add(boxG(16,4,.5),mat(0x14213d,.6),0,2,2.6,table);
const flagTexUS=tex(256,160,(c,w,h)=>{for(let i=0;i<7;i++){c.fillStyle=i%2?'#fff':'#d62828';c.fillRect(0,i*h/7,w,h/7);}c.fillStyle='#1d3557';c.fillRect(0,0,105,80);c.fillStyle='#fff';for(let r=0;r<4;r++)for(let q=0;q<5;q++){c.beginPath();c.arc(12+q*20,12+r*18,4,0,7);c.fill();}});
const flagTexCN=tex(256,160,(c,w,h)=>{c.fillStyle='#de2910';c.fillRect(0,0,w,h);c.fillStyle='#ffde00';c.font='900 72px Arial';c.fillText('★',22,82);c.font='900 34px Arial';c.fillText('★ ★',105,55);c.fillText('★ ★',105,105);});
for(const [x,t] of [[-6,flagTexUS],[6,flagTexCN]]){add(new THREE.CylinderGeometry(.14,.14,13,8),mat(0xd9d9d9,.35,.6),x,8.5,-2.4,table);
 const f=add(new THREE.PlaneGeometry(7.5,4.7),new THREE.MeshStandardMaterial({map:t,side:THREE.DoubleSide,roughness:.7}),x+(x<0?3.8:-3.8),12.2,-2.4,table);f.name=x<0?'flagL':'flagR';}
for(const x of [-5,5]){add(rbox(3.4,4.6,.7,.2),mat(x<0?0x1d3557:0xb5172e,.55),x,2.3,4.2,table);}
// SET 3 giant AI chip hero
const chipG=new THREE.Group();chipG.position.set(0,9.2,-18);scene.add(chipG);
const chipTex=tex(512,512,(c,w,h)=>{c.fillStyle='#111827';c.fillRect(0,0,w,h);c.strokeStyle='#22d3ee';c.lineWidth=10;for(let i=0;i<7;i++){c.beginPath();c.moveTo(70+i*62,50);c.lineTo(70+i*62,462);c.stroke();c.beginPath();c.moveTo(50,70+i*62);c.lineTo(462,70+i*62);c.stroke();}c.fillStyle='#facc15';c.fillRect(150,150,212,212);c.fillStyle='#111827';c.font='900 118px Arial';c.textAlign='center';c.fillText('AI',256,300);});
const chipBody=new THREE.Mesh(rbox(15.5,15.5,1,.5),new THREE.MeshStandardMaterial({map:chipTex,roughness:.4,emissive:0x083344,emissiveIntensity:.5}));chipG.add(chipBody);
for(let i=0;i<8;i++){const p=-6.8+i*1.95;for(const [x,y] of [[p,8.9],[p,-8.9],[-8.9,p],[8.9,p]])add(boxG(x===p?.55:2.2,y===p?.55:2.2,.5),mat(0xfacc15,.3,.7),x,y,0,chipG);}
halo(.25,.85,1,26,chipG,V(0,0,2));
// SET 4 blocked gate / restrictions
const gate=new THREE.Group();gate.position.set(30,1.1,-18);scene.add(gate);
for(const x of [-8.5,8.5]){add(rbox(1.7,17,1.7,.2),mat(0x334155,.5),x,8.5,0,gate);add(new THREE.SphereGeometry(1.15,14,10),mat(0xe63946,.4),x,17.6,0,gate);}
const barrier=add(rbox(18,1.7,.7,.2),mat(0xe63946,.45),0,8,0,gate);barrier.rotation.z=-.18;
for(let i=0;i<5;i++){const s=add(boxG(1.5,1.6,.8),mat(0xffffff,.5),-5.6+i*2.8,8+(i-2)*-.5,.05,gate);s.rotation.z=-.18;}
const lock=add(rbox(4.6,5.4,.8,.4),mat(0xfacc15,.35,.5),0,3.4,1,gate);
const shackle=add(new THREE.TorusGeometry(1.7,.32,10,24,Math.PI),mat(0x475569,.35,.7),0,6.1,1,gate);
// SET 5 two chairs move closer (test)
const chairs=new THREE.Group();chairs.position.set(60,1.1,-18);scene.add(chairs);
add(new THREE.CylinderGeometry(10.5,10.5,.5,40),mat(0xffffff,.55),0,.25,0,chairs);
function makeChair(color,x){const g=new THREE.Group();g.position.set(x,.5,0);chairs.add(g);
 add(rbox(4.6,6.8,.9,.35),mat(color,.5),0,5.6,-1.9,g); // tall backrest
 add(rbox(4.9,.7,1.1,.25),mat(0xfacc15,.3,.6),0,9.1,-1.9,g); // gold top rail
 add(rbox(3.7,5.2,.35,.25),mat(0xffffff,.6),0,5.4,-1.35,g); // back cushion
 add(rbox(4.6,.75,4.2,.25),mat(color,.5),0,2.35,.1,g); // seat
 add(rbox(4.0,.45,3.6,.2),mat(0xfacc15,.45,.35),0,2.9,.1,g); // gold seat cushion
 for(const lx of[-1.9,1.9])for(const lz of[-1.6,1.7])add(new THREE.CylinderGeometry(.22,.28,2.1,10),mat(0x475569,.35,.7),lx,1.05,lz,g); // legs
 for(const ax of[-2.55,2.55]){add(rbox(.55,.5,3.6,.2),mat(0xfacc15,.3,.6),ax,4.1,.1,g);add(boxG(.45,1.6,.45),mat(0x475569,.35,.7),ax,3.1,1.6,g);} // armrests
 return g;}
const chairL=makeChair(0x1d6fe0,-6),chairR=makeChair(0xe63946,6);
const bridge=add(boxG(1,.7,2.2),mat(0xfacc15,.35,.5),0,3.4,.1,chairs);
// SET 6 price tags / family basket
const basket=new THREE.Group();basket.position.set(90,1.1,-18);scene.add(basket);
add(rbox(15,8,6.5,.4),mat(0xff8c42,.6),0,4,0,basket);add(rbox(15.6,1,7,.3),mat(0xb5172e,.55),0,8.3,0,basket);
for(let i=0;i<5;i++)add(boxG(.35,6.5,.2),mat(0xffffff,.5),-5+i*2.5,3.5,3.1,basket);
const tags=[];
for(let i=0;i<3;i++){const tt=tex(256,160,(c,w,h)=>{c.fillStyle=i?'#ffffff':'#facc15';c.fillRect(0,0,w,h);c.fillStyle='#14213d';c.font='900 92px Arial';c.textAlign='center';c.fillText('$',w/2,112);});
 const tag=panel(83.5+i*6.5,12.8,-15,5.8,3.6,tt);tags.push(tag);}
const camera=new THREE.PerspectiveCamera(55,W/H,.05,600);
// Held, centred beats with fast whips between sets — hero large and centred every beat, no empty transit frames.
const KEYS=[[0,V(-60,10.5,17),V(-60,9.5,-18)],[3.6,V(-57.5,10,14),V(-60,9.5,-18)],[4.4,V(-30,9.5,14),V(-30,8.5,-18)],
[8.6,V(-27,10,12),V(-30,8.5,-18)],[9.4,V(0,10,14),V(0,9,-18)],[19.8,V(2.5,9.5,12),V(0,9,-18)],[23.2,V(-2,10,13),V(0,9,-18)],
[24.0,V(30,9.5,14),V(30,8,-18)],[27.4,V(27,10,12),V(30,8,-18)],[28.2,V(60,9.5,14),V(60,6.5,-18)],[37.6,V(63,10,12),V(60,6.5,-18)],
[38.4,V(90,10,14),V(90,7.5,-18)],[total,V(90,11,18),V(90,7.5,-18)]];
const rig=makeRig(camera,KEYS,total,{fov:55,bankAmount:.04});
const A={cal:V(-60,15,-18),summit:V(-30,14,-18),chip:V(0,15,-18),gate:V(30,14,-18),chairs:V(60,11,-18),basket:V(90,14,-18)};
const O=makeOverlay(camera);await loadFonts();
const captions=O.makeCaptions(WORDS,{keywords:CFG.keywords||[],y:1360,size:60});
function overlay(t){O.clear();
 O.chip(A.cal,'TRUCE EXPIRES',{sub:'TRADE DEADLINE',dx:0,dy:-320,a0:0.25,a1:3.9,big:true},t); // calendar itself carries JANUARY 10
 O.chip(A.summit,'TRUMP - XI IN MIAMI',{sub:'FOURTH MEETING THIS YEAR',dx:0,dy:-300,a0:4.7,a1:8.8,big:true},t);
 O.chip(A.chip,'A CHIP SCANDAL',{sub:'SITTING AT THE TABLE',dx:0,dy:-300,a0:9.4,a1:11.4,big:true},t);
 O.chip(A.chip,'NVIDIA UNDER SCRUTINY',{sub:'SOURCE: REUTERS',dx:0,dy:-300,a0:12.2,a1:19.8,big:true},t);
 O.chip(A.chip,'NVIDIA: WE COMPLIED',{sub:'WITH EXPORT CONTROLS',dx:0,dy:-300,a0:20.8,a1:23.2,big:true},t);
 O.chip(A.gate,'CHIP ACCESS RESTRICTED',{sub:'BEIJING THREATENS RESPONSE',dx:0,dy:-300,a0:23.9,a1:27.4,big:true},t);
 O.chip(A.chairs,'NOT JUST A HANDSHAKE',{sub:'A TEST OF THE TRUCE',dx:0,dy:-300,a0:28.0,a1:32.5,big:true},t);
 O.chip(A.chairs,'TRUCE OR CHIP FIGHT?',{sub:'BOTH AT ONCE',dx:0,dy:-300,a0:33.0,a1:37.6,big:true},t);
 O.stamp('PRICES HANG ON IT',W/2,1120,38.7,total-0.25,t);
 captions(t);O.ovTex.needsUpdate=true;}
function pose(t){
 calendar.rotation.y=Math.sin(t*.7)*.08; calendar.position.y=10.4+Math.sin(t*1.4)*.3;
 table.children.forEach(c=>{if(c.name.startsWith('flag'))c.rotation.y=Math.sin(t*2.2+(c.name==='flagL'?0:1.4))*.14;});
 chipG.rotation.y=Math.sin(t*.55)*.22; chipG.position.y=9.2+Math.sin(t*1.2)*.35;
 barrier.position.y=8-Math.sin(Math.min(1,Math.max(0,(t-23.6)/2))*Math.PI)*.4; lock.rotation.z=Math.sin(t*2)*.04;
 const close=smooth(seg(t,30.3,35)); chairL.position.x=lerp(-6,-3.4,close);chairR.position.x=lerp(6,3.4,close);bridge.scale.x=lerp(.2,5.8,close);
 tags.forEach((tag,i)=>{tag.position.y=12.8+Math.sin(t*1.7+i*2)*.45;tag.rotation.z=Math.sin(t+i)*.08;});
 scene.updateMatrixWorld(true);}
function shoot(t,k=0,n=1){rig.shoot(t,k,n);}
const renderAt=makePost(O.ovTex,{bloomStrength:.08,bloomRadius:.35,bloomThreshold:1.25})(camera,{pose,shoot,overlay});
window.renderAt=renderAt;window.total=total;export{renderAt};
