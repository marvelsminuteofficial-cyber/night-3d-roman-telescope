// G20 truce — original Miami summit world, countdown/reveal structure. No likenesses/logos.
import { THREE, V, scene, halo, mat, add, boxG, rbox, cv, texOf } from './engine/core.js';
import { W, H, clamp, lerp, seg, smooth, easeOut, easeInOut, hash } from './engine/lib.js';
import { makeOverlay, loadFonts } from './engine/overlay.js';
import { makeRig } from './engine/camera.js';
import { makePost } from './engine/post.js';
const WORDS=await (await fetch('./audio/words.json')).json();
const CFG=await (await fetch('./config.json')).json();
export const total=WORDS[WORDS.length-1][1]+0.7;
scene.background=new THREE.Color(0x19b8d6); scene.fog=new THREE.Fog(0xbdf3ff,80,240);
halo(1.25,1.05,0.5,46,scene,V(-55,42,-100));
const ground=add(new THREE.PlaneGeometry(340,150),mat(0x22b573,0.95),15,0,-35); ground.rotation.x=-Math.PI/2; ground.castShadow=false;
const sand=add(boxG(340,0.12,18),mat(0xffe3a3,0.9),15,0.06,18); sand.castShadow=false;
scene.add(new THREE.HemisphereLight(new THREE.Color(0.85,0.95,1.1),new THREE.Color(0.3,0.65,0.4),1.25));
const sun=new THREE.DirectionalLight(new THREE.Color(1.3,1.15,0.9),2.7); sun.position.set(-30,55,45); sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,far:180}); scene.add(sun,sun.target);
// palms sparse backdrop
for(let i=0;i<10;i++){const x=-78+i*20,z=-42-hash(i)*10;const tr=add(new THREE.CylinderGeometry(.28,.45,11,8),mat(0x8a5a33,.8),x,5.5,z);tr.rotation.z=.12;
 for(let j=0;j<6;j++){const leaf=add(boxG(5.2,.16,.7),mat(0x0da65a,.7),x+Math.cos(j)*2.2,11.2,z+Math.sin(j)*2.2);leaf.rotation.y=-j;leaf.rotation.z=.35;}}
function tex(w,h,fn){return texOf(cv(w,h,fn));}
function panel(x,y,z,w,h,texture){const m=add(rbox(w,h,.45,.18),new THREE.MeshStandardMaterial({map:texture,roughness:.55}),x,y,z);return m;}
// SET 1 calendar hero
const calTex=tex(512,640,(c,w,h)=>{c.fillStyle='#ffffff';c.fillRect(0,0,w,h);c.fillStyle='#e63946';c.fillRect(0,0,w,130);c.fillStyle='#fff';c.font='900 82px Arial';c.textAlign='center';c.fillText('JANUARY',w/2,92);c.fillStyle='#14213d';c.font='900 330px Arial';c.fillText('10',w/2,455);c.fillStyle='#fca311';c.fillRect(55,520,w-110,42);});
const calendar=panel(-60,9,-18,15,18.75,calTex);
// SET 2 summit table + two flags (abstract stripes/stars, red/gold)
const table=new THREE.Group();table.position.set(-30,0,-18);scene.add(table);
add(rbox(18,1,6,.25),mat(0xffffff,.45),0,4.2,0,table); add(boxG(16,4,.5),mat(0x14213d,.6),0,2,2.6,table);
const flagTexUS=tex(256,160,(c,w,h)=>{for(let i=0;i<7;i++){c.fillStyle=i%2?'#fff':'#d62828';c.fillRect(0,i*h/7,w,h/7);}c.fillStyle='#1d3557';c.fillRect(0,0,105,80);c.fillStyle='#fff';for(let r=0;r<4;r++)for(let q=0;q<5;q++){c.beginPath();c.arc(12+q*20,12+r*18,4,0,7);c.fill();}});
const flagTexCN=tex(256,160,(c,w,h)=>{c.fillStyle='#de2910';c.fillRect(0,0,w,h);c.fillStyle='#ffde00';c.font='900 72px Arial';c.fillText('★',22,82);c.font='900 34px Arial';c.fillText('★ ★',105,55);c.fillText('★ ★',105,105);});
for(const [x,t] of [[-6,flagTexUS],[6,flagTexCN]]){add(new THREE.CylinderGeometry(.14,.14,13,8),mat(0xd9d9d9,.35,.6),x,8.5,-2.4,table);
 const f=add(new THREE.PlaneGeometry(7.5,4.7),new THREE.MeshStandardMaterial({map:t,side:THREE.DoubleSide,roughness:.7}),x+(x<0?3.8:-3.8),12.2,-2.4,table);f.name=x<0?'flagL':'flagR';}
for(const x of [-5,5]){add(rbox(3.4,4.6,.7,.2),mat(x<0?0x1d3557:0xb5172e,.55),x,2.3,4.2,table);}
// SET 3 giant AI chip hero
const chipG=new THREE.Group();chipG.position.set(0,8,-18);scene.add(chipG);
const chipTex=tex(512,512,(c,w,h)=>{c.fillStyle='#111827';c.fillRect(0,0,w,h);c.strokeStyle='#22d3ee';c.lineWidth=10;for(let i=0;i<7;i++){c.beginPath();c.moveTo(70+i*62,50);c.lineTo(70+i*62,462);c.stroke();c.beginPath();c.moveTo(50,70+i*62);c.lineTo(462,70+i*62);c.stroke();}c.fillStyle='#facc15';c.fillRect(150,150,212,212);c.fillStyle='#111827';c.font='900 118px Arial';c.textAlign='center';c.fillText('AI',256,300);});
const chipBody=new THREE.Mesh(rbox(14,14,1,.5),new THREE.MeshStandardMaterial({map:chipTex,roughness:.4,emissive:0x083344,emissiveIntensity:.5}));chipG.add(chipBody);
for(let i=0;i<8;i++){const p=-6.1+i*1.75;for(const [x,y] of [[p,8],[p,-8],[-8,p],[8,p]])add(boxG(x===p?.55:2.2,y===p?.55:2.2,.5),mat(0xfacc15,.3,.7),x,y,0,chipG);}
halo(.25,.85,1,26,chipG,V(0,0,2));
// SET 4 blocked gate / restrictions
const gate=new THREE.Group();gate.position.set(30,0,-18);scene.add(gate);
for(const x of [-7,7])add(rbox(1.4,15,1.4,.2),mat(0x334155,.5),x,7.5,0,gate);
const barrier=add(rbox(15,1.5,.7,.2),mat(0xe63946,.45),0,8,0,gate);barrier.rotation.z=-.18;
for(let i=0;i<5;i++){const s=add(boxG(1.5,1.6,.8),mat(0xffffff,.5),-5.6+i*2.8,8+(i-2)*-.5,.05,gate);s.rotation.z=-.18;}
const lock=add(rbox(4.6,5.4,.8,.4),mat(0xfacc15,.35,.5),0,3.4,1,gate);
const shackle=add(new THREE.TorusGeometry(1.7,.32,10,24,Math.PI),mat(0x475569,.35,.7),0,6.1,1,gate);
// SET 5 two chairs move closer (test)
const chairs=new THREE.Group();chairs.position.set(60,0,-18);scene.add(chairs);
add(new THREE.CylinderGeometry(9,9,.5,40),mat(0xffffff,.55),0,.25,0,chairs);
const chairL=add(rbox(4,6.5,1,.3),mat(0x1d6fe0,.5),-6,4,0,chairs),chairR=add(rbox(4,6.5,1,.3),mat(0xe63946,.5),6,4,0,chairs);
const bridge=add(boxG(1,.7,2.2),mat(0xfacc15,.35,.5),0,4.6,0,chairs);
// SET 6 price tags / family basket
const basket=new THREE.Group();basket.position.set(90,0,-18);scene.add(basket);
add(rbox(13,7,6,.4),mat(0xff8c42,.6),0,3.5,0,basket);
for(let i=0;i<5;i++)add(boxG(.35,6.5,.2),mat(0xffffff,.5),-5+i*2.5,3.5,3.1,basket);
const tags=[];
for(let i=0;i<3;i++){const tt=tex(256,160,(c,w,h)=>{c.fillStyle=i?'#ffffff':'#facc15';c.fillRect(0,0,w,h);c.fillStyle='#14213d';c.font='900 92px Arial';c.textAlign='center';c.fillText('$',w/2,112);});
 const tag=panel(84+i*6,11.5,-15,5,3.1,tt);tags.push(tag);}
const camera=new THREE.PerspectiveCamera(55,W/H,.05,600);
const KEYS=[[0,V(-52,11,8),V(-60,9,-18)],[4.5,V(-38,10,10),V(-30,7,-18)],[9.2,V(-22,12,9),V(-30,8,-18)],[12,V(-8,11,10),V(0,8,-18)],[20.5,V(8,10,11),V(0,8,-18)],[23.6,V(22,10,10),V(30,7,-18)],[27.7,V(38,11,9),V(30,7,-18)],[30.3,V(52,10,10),V(60,5,-18)],[35,V(68,11,10),V(60,5,-18)],[38.4,V(82,10,10),V(90,6,-18)],[total,V(90,12,16),V(90,6,-18)]];
const rig=makeRig(camera,KEYS,total,{fov:55,bankAmount:.04});
const A={cal:V(-60,15,-18),summit:V(-30,14,-18),chip:V(0,15,-18),gate:V(30,14,-18),chairs:V(60,11,-18),basket:V(90,14,-18)};
const O=makeOverlay(camera);await loadFonts();
const captions=O.makeCaptions(WORDS,{keywords:CFG.keywords||[],y:1360,size:60});
function overlay(t){O.clear();
 O.numeral(A.cal,'JAN 10','TRUCE EXPIRES',0.25,4.2,t,0,-330);
 O.chip(A.summit,'TRUMP - XI IN MIAMI',{sub:'FOURTH MEETING THIS YEAR',dx:0,dy:-340,a0:4.7,a1:8.8,big:true},t);
 O.chip(A.chip,'A CHIP SCANDAL',{sub:'SITTING AT THE TABLE',dx:0,dy:-340,a0:9.4,a1:11.4,big:true},t);
 O.chip(A.chip,'NVIDIA UNDER SCRUTINY',{sub:'SOURCE: REUTERS',dx:0,dy:-340,a0:12.2,a1:19.8,big:true},t);
 O.chip(A.chip,'NVIDIA: WE COMPLIED',{sub:'WITH EXPORT CONTROLS',dx:0,dy:-340,a0:20.8,a1:23.2,big:true},t);
 O.chip(A.gate,'CHIP ACCESS RESTRICTED',{sub:'BEIJING THREATENS RESPONSE',dx:0,dy:-340,a0:23.9,a1:27.4,big:true},t);
 O.chip(A.chairs,'NOT JUST A HANDSHAKE',{sub:'A TEST OF THE TRUCE',dx:0,dy:-340,a0:28.0,a1:32.5,big:true},t);
 O.chip(A.chairs,'TRUCE OR CHIP FIGHT?',{sub:'BOTH AT ONCE',dx:0,dy:-340,a0:33.0,a1:37.6,big:true},t);
 O.stamp('PRICES HANG ON IT',W/2,1120,38.7,total-0.25,t);
 captions(t);O.ovTex.needsUpdate=true;}
function pose(t){
 calendar.rotation.y=Math.sin(t*.7)*.08; calendar.position.y=9+Math.sin(t*1.4)*.35;
 table.children.forEach(c=>{if(c.name.startsWith('flag'))c.rotation.y=Math.sin(t*2.2+(c.name==='flagL'?0:1.4))*.14;});
 chipG.rotation.y=Math.sin(t*.55)*.22; chipG.position.y=8+Math.sin(t*1.2)*.4;
 barrier.position.y=8-Math.sin(Math.min(1,Math.max(0,(t-23.6)/2))*Math.PI)*.4; lock.rotation.z=Math.sin(t*2)*.04;
 const close=smooth(seg(t,30.3,35)); chairL.position.x=lerp(-6,-3.4,close);chairR.position.x=lerp(6,3.4,close);bridge.scale.x=lerp(.2,5.8,close);
 tags.forEach((tag,i)=>{tag.position.y=11.5+Math.sin(t*1.7+i*2)*.45;tag.rotation.z=Math.sin(t+i)*.08;});
 scene.updateMatrixWorld(true);}
function shoot(t,k=0,n=1){rig.shoot(t,k,n);}
const renderAt=makePost(O.ovTex,{bloomStrength:.08,bloomRadius:.35,bloomThreshold:1.25})(camera,{pose,shoot,overlay});
window.renderAt=renderAt;window.total=total;export{renderAt};
