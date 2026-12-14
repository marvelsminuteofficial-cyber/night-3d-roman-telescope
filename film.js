// G20 truce — Night 3D Explainer Style: Miami summit at night. Deep navy sky, Milky Way,
// moon key + warm amber lanterns + cyan rim, bloom, film grade (post.js). No likenesses/logos.
import { THREE, V, scene, halo, mat, add, boxG, rbox, cv, texOf, glow, pts, brass, envTex, deckTex, darkWoodTex, staveTex, foilTex } from './engine/core.js';
import { W, H, clamp, lerp, seg, smooth, easeOut, easeInOut, hash } from './engine/lib.js';
import { makeOverlay, loadFonts } from './engine/overlay.js';
import { makeRig } from './engine/camera.js';
import { makePost } from './engine/post.js';
const WORDS=await (await fetch('./audio/words.json')).json();
const CFG=await (await fetch('./config.json')).json();
export const total=WORDS[WORDS.length-1][1]+0.7;
// --- Night sky / fog per STYLE.md: teal-navy horizon = fog colour, FogExp2 0.0085 ---
scene.background=new THREE.Color(0x020612);
scene.fog=new THREE.FogExp2(0x000000,0.0085); scene.fog.color.setRGB(0.011,0.045,0.07);
function tex(w,h,fn){return texOf(cv(w,h,fn));}
// Miami-at-night backdrop: violet zenith -> teal-navy horizon, Milky Way band, moon,
// violet cloud patches, warm horizon glow, dark skyline with amber windows, dark sea.
const skyTex=tex(1024,512,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);
 g.addColorStop(0,'#0a0620');g.addColorStop(.38,'#061233');g.addColorStop(.72,'#07304a');g.addColorStop(.92,'#0a4453');g.addColorStop(1,'#0d4a55');
 c.fillStyle=g;c.fillRect(0,0,w,h);
 // Milky Way: soft diagonal band of clustered faint stars + violet nebula wash
 c.save();c.translate(w*.52,h*.30);c.rotate(-.42);
 for(let i=0;i<90;i++){const x=(hash(i*3.1)-.5)*w*1.15,y=(hash(i*7.7)-.5)*86,r=26+hash(i*5)*70;
  const rg=c.createRadialGradient(x,y,0,x,y,r);const tint=i%3?'rgba(150,140,255,':'rgba(190,220,255,';
  rg.addColorStop(0,tint+(0.05+hash(i)*0.07)+')');rg.addColorStop(1,tint+'0)');c.fillStyle=rg;c.fillRect(x-r,y-r,r*2,r*2);}
 for(let i=0;i<1500;i++){const x=(hash(i*1.37)-.5)*w*1.2,y=(hash(i*2.91)-.5)*110*(0.35+hash(i*4.3));
  c.fillStyle=`rgba(230,238,255,${0.25+hash(i*6.1)*0.7})`;c.fillRect(x,y,hash(i*8)>0.92?2.2:1.2,1.2);}
 c.restore();
 // field stars + violet cloud patches
 for(let i=0;i<900;i++){const x=hash(i*3.7)*w,y=hash(i*9.3)*h*.78;c.fillStyle=`rgba(215,228,255,${0.2+hash(i*4.9)*0.75})`;
  c.fillRect(x,y,hash(i*6.3)>0.94?2.4:1.3,1.3);}
 for(let i=0;i<22;i++){const x=hash(i*11)*w,y=40+hash(i*13)*190,r=50+hash(i*17)*110;
  const rg=c.createRadialGradient(x,y,0,x,y,r);rg.addColorStop(0,'rgba(96,64,180,0.13)');rg.addColorStop(1,'rgba(96,64,180,0)');
  c.fillStyle=rg;c.fillRect(x-r,y-r,r*2,r*2);}
 // moon with halo, upper left
 const mg=c.createRadialGradient(150,86,4,150,86,150);mg.addColorStop(0,'rgba(220,232,255,.85)');mg.addColorStop(.18,'rgba(170,200,255,.28)');mg.addColorStop(1,'rgba(170,200,255,0)');
 c.fillStyle=mg;c.fillRect(0,0,420,320);c.fillStyle='#eef3ff';c.beginPath();c.arc(150,86,27,0,7);c.fill();
 c.fillStyle='rgba(190,205,235,.55)';for(const [mx,my,mr] of [[140,78,6],[160,96,4.5],[152,70,3.4]]){c.beginPath();c.arc(mx,my,mr,0,7);c.fill();}
 // warm amber glow hugging the horizon (city light)
 const wg=c.createLinearGradient(0,h-210,0,h-80);wg.addColorStop(0,'rgba(255,150,60,0)');wg.addColorStop(1,'rgba(255,150,60,.20)');
 c.fillStyle=wg;c.fillRect(0,h-210,w,130);
 // dark skyline silhouettes, amber lit windows
 for(let i=0;i<34;i++){const bw=34+(i*29)%54,bh=70+((i*83)%170),x=i*31-8;
  c.fillStyle=i%3?'rgba(4,10,28,.96)':'rgba(7,16,38,.96)';c.fillRect(x,h-92-bh,bw,bh);
  for(let r=0;r<bh/26;r++)for(let q=0;q<bw/15;q++)if((i*7+r*3+q)%3){c.fillStyle=(r+q)%4?'rgba(255,176,84,.92)':'rgba(150,220,255,.8)';
   c.fillRect(x+6+q*15,h-82-bh+r*26,6,9);}}
 // dark sea band with cyan-white glints
 c.fillStyle='#03182b';c.fillRect(0,h-92,w,92);
 for(let i=0;i<110;i++){c.fillStyle=i%4?'rgba(140,220,255,.35)':'rgba(255,190,110,.4)';
  c.fillRect((i*149)%w,h-84+(i*37)%76,18+(i%4)*12,2.4);}});
const sky=add(new THREE.PlaneGeometry(420,120),new THREE.MeshBasicMaterial({map:skyTex,fog:false}),15,38,-95); sky.castShadow=false; sky.receiveShadow=false;
// 3D twinkling stars + moon halo in front of the backdrop
const starPts=pts(1700,0.55,true);
{const pos=starPts.geometry.attributes.position,col=starPts.geometry.attributes.color;
 for(let i=0;i<1700;i++){pos.setXYZ(i,-190+hash(i*3.3)*400,16+hash(i*7.1)*95,-88+hash(i*5.9)*10);
  const b=0.35+hash(i*9.7)*0.85,tint=i%5;col.setXYZ(i,b*(tint?0.85:1),b*0.9,b*(tint?1.15:0.8));}}
scene.add(starPts);
halo(0.18,0.24,0.42,30,scene,V(-72,72,-88));            // moon glow
halo(0.30,0.15,0.05,36,scene,V(15,6,-90));             // warm city glow on horizon
// --- Reflective wet plaza (dark stone, env-mapped sheen) + dark lawn edge ---
const plazaTex=tex(512,512,(c,w,h)=>{c.fillStyle='#16233d';c.fillRect(0,0,w,h);c.strokeStyle='rgba(70,110,160,.5)';c.lineWidth=5;
 for(let i=0;i<=4;i++){c.beginPath();c.moveTo(i*128,0);c.lineTo(i*128,h);c.stroke();c.beginPath();c.moveTo(0,i*128);c.lineTo(w,i*128);c.stroke();}
 c.fillStyle='rgba(30,52,88,.5)';for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2)c.fillRect(i*128,j*128,128,128);
 for(let i=0;i<500;i++){c.fillStyle=`rgba(150,200,255,${hash(i*3)*0.14})`;c.fillRect(hash(i*7)*w,hash(i*11)*h,2,2);}});
plazaTex.wrapS=plazaTex.wrapT=THREE.RepeatWrapping; plazaTex.repeat.set(16,7);
const ground=add(new THREE.PlaneGeometry(380,170),
 new THREE.MeshStandardMaterial({map:plazaTex,color:0x5f7896,roughness:.32,metalness:.3,envMap:envTex,envMapIntensity:.4}),15,0,-32);
ground.rotation.x=-Math.PI/2; ground.castShadow=false;
const lawn=add(boxG(380,0.14,26),mat(0x0a3d2c,0.95),15,0.07,-52); lawn.castShadow=false;
// deep-red summit carpet, brass-edged
const carpet=add(boxG(230,0.18,8),mat(0x6e0f22,0.8),15,0.1,-1); carpet.castShadow=false;
for(const dz of[-4.4,2.4]){const edge=add(boxG(230,0.2,0.55),brass(.35),15,0.11,dz);edge.castShadow=false;}
// --- Light rig per STYLE.md: moon key (only shadow caster), warm fill, cyan rim, hemisphere ---
scene.add(new THREE.HemisphereLight(new THREE.Color(0.42,0.42,0.95),new THREE.Color(0.05,0.05,0.14),0.35));
const moon=new THREE.DirectionalLight(new THREE.Color(0.62,0.74,1.0),1.9); moon.position.set(-45,60,35); moon.castShadow=true;
moon.shadow.mapSize.set(2048,2048); Object.assign(moon.shadow.camera,{left:-70,right:70,top:70,bottom:-70,far:220}); scene.add(moon,moon.target);
const fill=new THREE.DirectionalLight(new THREE.Color(1.0,0.6,0.28),0.85); fill.position.set(55,24,55); scene.add(fill);
const rim=new THREE.DirectionalLight(new THREE.Color(0.3,0.92,1.0),0.7); rim.position.set(0,42,-75); scene.add(rim);
// 3D Miami towers at night: near-black silhouettes, amber windows
const winTex=tex(256,512,(c,w,h)=>{c.fillStyle='#050d22';c.fillRect(0,0,w,h);
 for(let r=0;r<18;r++)for(let q=0;q<6;q++){const lit=(r*3+q*7)%4;c.fillStyle=lit?(lit===3?'rgba(140,215,255,.9)':'rgba(255,176,84,.95)'):'rgba(16,32,64,.9)';
  c.fillRect(16+q*40,16+r*27,24,16);}});
for(let i=0;i<22;i++){const x=-105+i*11.5+hash(i*3)*4,bh=16+hash(i*7)*26,bw=6+hash(i*5)*4;
 const b=add(boxG(bw,bh,6),new THREE.MeshBasicMaterial({map:winTex}),x,bh/2,-62-hash(i)*10);b.castShadow=false;b.receiveShadow=false;}
// palms as dark teal silhouettes against the sky
for(let i=0;i<26;i++){const x=-92+i*8.6+(i%2)*3,z=i%2?-34-hash(i)*6:-44-hash(i)*8,s=0.85+hash(i*11)*0.5;
 const tr=add(new THREE.CylinderGeometry(.26*s,.48*s,12*s,8),new THREE.MeshStandardMaterial({map:darkWoodTex,color:0x8a7a68,roughness:.9}),x,6*s,z);tr.rotation.z=.1-hash(i)*.2;
 for(let j=0;j<9;j++){const a=j/9*Math.PI*2,leaf=add(boxG(6*s,.15,.85*s),mat(j%2?0x075e3c:0x0a7a4a,.75),x+Math.cos(a)*2.5*s,12.2*s,z+Math.sin(a)*2.5*s);leaf.rotation.y=-a;leaf.rotation.z=.42;}
 for(let j=0;j<3;j++)add(new THREE.SphereGeometry(.42*s,10,8),mat(0x3d2812,.85),x+(j-1)*.55,11.5*s,z+.3);}
// crowd silhouettes flanking the carpet (instanced), dark evening dress
{const N=150,heads=new THREE.InstancedMesh(new THREE.SphereGeometry(.42,10,8),new THREE.MeshStandardMaterial({roughness:.85}),N),
 bodies=new THREE.InstancedMesh(rbox(.95,1.5,.6,.2),new THREE.MeshStandardMaterial({roughness:.85}),N),m=new THREE.Matrix4(),col=new THREE.Color();
 const skin=[0xd8a87e,0xa86f44,0x6e4526,0xe8c49c],cloth=[0x0d1526,0x4a0f1c,0x54400f,0x1c2739,0x083f38,0x2c1245];
 for(let i=0;i<N;i++){const setX=[-60,-30,0,30,60,90][i%6],x=setX-13+hash(i*13)*26,z=3.6+hash(i*17)*2.6,s=1.05+hash(i*19)*.4;
  m.makeScale(s,s,s);m.setPosition(x,1.55*s,z);bodies.setMatrixAt(i,m);bodies.setColorAt(i,col.setHex(cloth[i%6]));
  m.makeScale(s,s,s);m.setPosition(x,2.62*s,z);heads.setMatrixAt(i,m);heads.setColorAt(i,col.setHex(skin[i%4]));}
 heads.castShadow=bodies.castShadow=false;scene.add(heads,bodies);}
// --- Per-set stage: dark wood deck, steps, brass pillars topped with glowing lanterns,
//     string lights sagging between pillars, one warm point light per set (flickers) ---
const lanternLights=[],bulbMat=glow(1.25,0.72,0.24);
const SETX=[-60,-30,0,30,60,90];
for(const sx of SETX){
 add(rbox(26,1.1,17,.3),new THREE.MeshStandardMaterial({map:deckTex,color:0x9a7c5c,roughness:.7}),sx,.55,-18);
 add(boxG(18,.55,3.4),new THREE.MeshStandardMaterial({map:darkWoodTex,color:0xa8896a,roughness:.8}),sx,.28,-7.6);
 add(boxG(12,.55,2.4),new THREE.MeshStandardMaterial({map:darkWoodTex,color:0x96795c,roughness:.8}),sx,.82,-8.6);
 for(const px of[-12.4,12.4]){add(new THREE.CylinderGeometry(.55,.7,15,12),brass(.32),sx+px,7.5,-24);
  const orb=add(new THREE.SphereGeometry(.95,16,12),glow(1.35,0.78,0.26),sx+px,15.4,-24);orb.castShadow=false;
  halo(0.38,0.20,0.07,7,scene,V(sx+px,15.4,-23.4));}
 // string lights: catenary of amber bulbs pillar-to-pillar + drops to stage corners
 for(let i=0;i<=16;i++){const k=i/16,x=sx-12.4+k*24.8,y=15.4-Math.sin(k*Math.PI)*2.6;
  const b=add(new THREE.SphereGeometry(.3,10,8),bulbMat,x,y,-23.6);b.castShadow=false;}
 for(const px of[-12.4,12.4])for(let i=1;i<=6;i++){const k=i/6;
  const b=add(new THREE.SphereGeometry(.26,10,8),bulbMat,sx+px*(1-k*.55),15.4-k*12.4,-24+k*14.5);b.castShadow=false;}
 const pl=new THREE.PointLight(0xff9a3c,70,55,2);pl.position.set(sx,13,-12);scene.add(pl);lanternLights.push(pl);
 halo(0.26,0.13,0.045,16,scene,V(sx,11,-16)); // warm pool of light behind each hero
}
for(const sx of SETX){const run=add(boxG(5.4,.22,30),mat(0x5c0d1e,.85),sx,.12,-4);run.castShadow=false;
 for(const ex of[-2.95,2.95]){const e=add(boxG(.45,.24,30),brass(.35),sx+ex,.13,-4);e.castShadow=false;}}
function panel(x,y,z,w,h,texture,emissive=.12){return add(rbox(w,h,.45,.18),
 new THREE.MeshStandardMaterial({map:texture,roughness:.5,emissive:0xffffff,emissiveMap:texture,emissiveIntensity:emissive}),x,y,z);}
// SET 1 calendar hero — warm-lit cream paper, brass frame and plinth (calendar carries JANUARY 10)
const calTex=tex(512,640,(c,w,h)=>{c.fillStyle='#fdf6e3';c.fillRect(0,0,w,h);c.fillStyle='#c81e2b';c.fillRect(0,0,w,130);c.fillStyle='#fff';c.font='900 82px Arial';c.textAlign='center';c.fillText('JANUARY',w/2,92);c.fillStyle='#101c38';c.font='900 330px Arial';c.fillText('10',w/2,455);c.fillStyle='#f59e0b';c.fillRect(55,520,w-110,42);});
add(rbox(16.7,20.6,.5,.2),brass(.3),-60,10.4,-18.45);
const calendar=panel(-60,10.4,-18,15.5,19.4,calTex,.14);
add(rbox(17,1.2,2.4,.3),new THREE.MeshStandardMaterial({map:darkWoodTex,color:0x8a6f52,roughness:.7}),-60,1.6,-17.4);
halo(0.30,0.16,0.06,18,scene,V(-60,11,-15));
// SET 2 summit table + two flags (abstract stripes/stars), brass poles, table lanterns
const table=new THREE.Group();table.position.set(-30,1.1,-18);scene.add(table);
add(rbox(18,1,6,.25),new THREE.MeshStandardMaterial({map:deckTex,color:0xb08c64,roughness:.55}),0,4.2,0,table);
add(boxG(16,4,.5),mat(0x0d1830,.65),0,2,2.6,table);
const flagTexUS=tex(256,160,(c,w,h)=>{for(let i=0;i<7;i++){c.fillStyle=i%2?'#f4ead8':'#b81f2a';c.fillRect(0,i*h/7,w,h/7);}c.fillStyle='#16294f';c.fillRect(0,0,105,80);c.fillStyle='#fff';for(let r=0;r<4;r++)for(let q=0;q<5;q++){c.beginPath();c.arc(12+q*20,12+r*18,4,0,7);c.fill();}});
const flagTexCN=tex(256,160,(c,w,h)=>{c.fillStyle='#c22010';c.fillRect(0,0,w,h);c.fillStyle='#ffde00';c.font='900 72px Arial';c.fillText('★',22,82);c.font='900 34px Arial';c.fillText('★ ★',105,55);c.fillText('★ ★',105,105);});
for(const [x,t] of [[-6,flagTexUS],[6,flagTexCN]]){add(new THREE.CylinderGeometry(.14,.14,13,8),brass(.3),x,8.5,-2.4,table);
 const fin=add(new THREE.SphereGeometry(.42,12,10),glow(1.3,0.75,0.25),x,15.2,-2.4,table);fin.castShadow=false;
 const f=add(new THREE.PlaneGeometry(7.5,4.7),new THREE.MeshStandardMaterial({map:t,side:THREE.DoubleSide,roughness:.7,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.12}),x+(x<0?3.8:-3.8),12.2,-2.4,table);f.name=x<0?'flagL':'flagR';}
for(const x of [-5,5])add(rbox(3.4,4.6,.7,.2),mat(x<0?0x16294f:0x8c1220,.6),x,2.3,4.2,table);
for(const x of [-3.4,0,3.4]){const l=add(new THREE.SphereGeometry(.55,14,10),glow(1.4,0.8,0.26),x,5.5,0,table);l.castShadow=false;
 add(new THREE.CylinderGeometry(.3,.42,.7,10),brass(.35),x,4.95,0,table);}
// SET 3 giant AI chip hero — cyan circuit glow, brass pins
const chipG=new THREE.Group();chipG.position.set(0,9.2,-18);scene.add(chipG);
const chipTex=tex(512,512,(c,w,h)=>{c.fillStyle='#0a1226';c.fillRect(0,0,w,h);c.strokeStyle='#22d3ee';c.lineWidth=10;for(let i=0;i<7;i++){c.beginPath();c.moveTo(70+i*62,50);c.lineTo(70+i*62,462);c.stroke();c.beginPath();c.moveTo(50,70+i*62);c.lineTo(462,70+i*62);c.stroke();}c.fillStyle='#f6b91e';c.fillRect(150,150,212,212);c.fillStyle='#101c38';c.font='900 118px Arial';c.textAlign='center';c.fillText('AI',256,300);});
const chipBody=new THREE.Mesh(rbox(15.5,15.5,1,.5),new THREE.MeshStandardMaterial({map:chipTex,roughness:.35,metalness:.3,emissive:0xffffff,emissiveMap:chipTex,emissiveIntensity:.18,envMap:envTex,envMapIntensity:.35}));chipG.add(chipBody);
for(let i=0;i<8;i++){const p=-6.8+i*1.95;for(const [x,y] of [[p,8.9],[p,-8.9],[-8.9,p],[8.9,p]])add(boxG(x===p?.55:2.2,y===p?.55:2.2,.5),brass(.28),x,y,0,chipG);}
halo(.05,.22,.3,18,chipG,V(0,0,2));
// SET 4 blocked gate / restrictions — dark steel, red warning orbs, gold-foil lock
const gate=new THREE.Group();gate.position.set(30,1.1,-18);scene.add(gate);
for(const x of [-8.5,8.5]){add(rbox(1.7,17,1.7,.2),mat(0x1b2740,.45,.55),x,8.5,0,gate);
 const warn=add(new THREE.SphereGeometry(1.15,14,10),glow(1.35,0.22,0.18),x,17.6,0,gate);warn.castShadow=false;
 halo(0.45,0.10,0.08,7,gate,V(x,17.6,1));}
const barrier=add(rbox(18,1.7,.7,.2),new THREE.MeshStandardMaterial({color:0xc81e2b,roughness:.45,emissive:0x5c0a12,emissiveIntensity:.25}),0,8,0,gate);barrier.rotation.z=-.18;
for(let i=0;i<5;i++){const s=add(boxG(1.5,1.6,.8),new THREE.MeshStandardMaterial({color:0xf4ead8,roughness:.5,emissive:0x8a7a5c,emissiveIntensity:.12}),-5.6+i*2.8,8+(i-2)*-.5,.05,gate);s.rotation.z=-.18;}
const lock=add(rbox(4.6,5.4,.8,.4),new THREE.MeshStandardMaterial({map:foilTex,color:0xf2c14e,roughness:.32,metalness:.85,envMap:envTex,envMapIntensity:.75,emissive:0x6e4a08,emissiveIntensity:.18}),0,3.4,1,gate);
const shackle=add(new THREE.TorusGeometry(1.7,.32,10,24,Math.PI),mat(0x5b6b85,.3,.8),0,6.1,1,gate);
halo(0.34,0.19,0.06,10,gate,V(0,4.5,2.5));
// SET 5 two chairs move closer (test) — velvet + brass, on a dark reflective disc with gold ring
const chairs=new THREE.Group();chairs.position.set(60,1.1,-18);scene.add(chairs);
add(new THREE.CylinderGeometry(10.5,10.5,.5,40),new THREE.MeshStandardMaterial({color:0x14213d,roughness:.25,metalness:.4,envMap:envTex,envMapIntensity:.9}),0,.25,0,chairs);
const ring=add(new THREE.TorusGeometry(10.5,.22,10,64),brass(.3),0,.52,0,chairs);ring.rotation.x=Math.PI/2;
function makeChair(color,x){const g=new THREE.Group();g.position.set(x,.5,0);chairs.add(g);
 add(rbox(4.6,6.8,.9,.35),mat(color,.92),0,5.6,-1.9,g); // tall velvet backrest
 add(rbox(4.9,.7,1.1,.25),brass(.3),0,9.1,-1.9,g); // brass top rail
 add(rbox(3.7,5.2,.35,.25),mat(0xf2e6cf,.85),0,5.4,-1.35,g); // cream back cushion
 add(rbox(4.6,.75,4.2,.25),mat(color,.92),0,2.35,.1,g); // seat
 add(rbox(4.0,.45,3.6,.2),new THREE.MeshStandardMaterial({map:foilTex,color:0xe8b84b,roughness:.5,metalness:.5,envMap:envTex,envMapIntensity:1.1}),0,2.9,.1,g); // gold seat cushion
 for(const lx of[-1.9,1.9])for(const lz of[-1.6,1.7])add(new THREE.CylinderGeometry(.22,.28,2.1,10),brass(.35),lx,1.05,lz,g); // brass legs
 for(const ax of[-2.55,2.55]){add(rbox(.55,.5,3.6,.2),brass(.3),ax,4.1,.1,g);add(boxG(.45,1.6,.45),brass(.35),ax,3.1,1.6,g);} // armrests
 return g;}
const chairL=makeChair(0x1a4f9e,-6),chairR=makeChair(0xa31624,6);
const bridge=add(boxG(1,.7,2.2),brass(.3),0,3.4,.1,chairs);
halo(0.28,0.15,0.055,16,chairs,V(0,7,2));
// SET 6 price tags / family basket — dark stave wood, brass rim, warm-lit tags
const basket=new THREE.Group();basket.position.set(90,1.1,-18);scene.add(basket);
add(rbox(15,8,6.5,.4),new THREE.MeshStandardMaterial({map:staveTex,color:0xc08a52,roughness:.65}),0,4,0,basket);
add(rbox(15.6,1,7,.3),brass(.32),0,8.3,0,basket);
for(let i=0;i<5;i++)add(boxG(.35,6.5,.2),brass(.35),-5+i*2.5,3.5,3.1,basket);
const tags=[];
for(let i=0;i<3;i++){const tt=tex(256,160,(c,w,h)=>{c.fillStyle=i?'#fdf6e3':'#f6b91e';c.fillRect(0,0,w,h);c.fillStyle='#101c38';c.font='900 92px Arial';c.textAlign='center';c.fillText('$',w/2,112);});
 const tag=panel(83.5+i*6.5,12.8,-15,5.8,3.6,tt,.15);tags.push(tag);
 add(new THREE.CylinderGeometry(.09,.09,3.4,8),brass(.35),83.5+i*6.5,10.2,-15.4);}
halo(0.28,0.16,0.06,16,scene,V(90,9,-15));
const camera=new THREE.PerspectiveCamera(52,W/H,.05,600);
// Flying rail (STYLE.md: 52° lens, never cuts, banks into turns): held centred beats,
// fast whips between sets, gentle height drift so the camera always feels airborne.
const KEYS=[[0,V(-60,8.5,17),V(-60,9.5,-18)],[3.6,V(-57.5,10.5,14),V(-60,9.5,-18)],[4.4,V(-30,8,14),V(-30,8.5,-18)],
[8.6,V(-27,10.5,12),V(-30,8.5,-18)],[9.4,V(0,8.5,14),V(0,9,-18)],[19.8,V(2.5,10,12),V(0,9,-18)],[23.2,V(-2,10.5,13),V(0,9,-18)],
[24.0,V(30,8,14),V(30,8,-18)],[27.4,V(27,10.5,12),V(30,8,-18)],[28.2,V(60,8,14),V(60,6.5,-18)],[37.6,V(63,10.5,12),V(60,6.5,-18)],
[38.4,V(90,8.5,14),V(90,7.5,-18)],[total,V(90,12,18),V(90,7.5,-18)]];
const rig=makeRig(camera,KEYS,total,{fov:52,bankAmount:.08});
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
 // lantern flicker: three sines per STYLE.md, phase-offset per set; bulbs breathe with them
 lanternLights.forEach((pl,i)=>{pl.intensity=70*(1+0.10*Math.sin(t*7.3+i*2.1)+0.07*Math.sin(t*13.7+i*4.7)+0.05*Math.sin(t*2.9+i));});
 const tw=1+0.08*Math.sin(t*9.1)+0.05*Math.sin(t*15.3); bulbMat.color.setRGB(1.25*tw,0.72*tw,0.24*tw);
 starPts.material.size=0.55*(1+0.18*Math.sin(t*2.4));
 scene.updateMatrixWorld(true);}
function shoot(t,k=0,n=1){rig.shoot(t,k,n);}
// Bloom tamed 0.18/0.35/1.1 after stills3 washout (flaw 8) — glows around lanterns, moon, chip, warning orbs only.
const renderAt=makePost(O.ovTex,{bloomStrength:.18,bloomRadius:.35,bloomThreshold:1.1})(camera,{pose,shoot,overlay});
window.renderAt=renderAt;window.total=total;export{renderAt};
