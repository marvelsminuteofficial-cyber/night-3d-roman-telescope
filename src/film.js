import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const W=1080,H=1920,TOTAL=52.0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,k)=>a+(b-a)*k;
const seg=(t,a,b)=>clamp((t-a)/(b-a),0,1);
const smooth=k=>k*k*(3-2*k);
const easeIO=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
const backOut=k=>{const c=1.70158;return 1+(c+1)*Math.pow(k-1,3)+c*Math.pow(k-1,2)};
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

const canvas=document.getElementById('gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setSize(W,H,false);renderer.setPixelRatio(1);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
const scene=new THREE.Scene();
scene.fog=new THREE.FogExp2(0x07182b,0.0038);
const camera=new THREE.PerspectiveCamera(52,W/H,0.1,900);

// ---------- procedural canvas textures (clean-room, drawn in code) ----------
function cv(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
function woodTex(base,dark,planks=8){return cv(512,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);
  for(let i=0;i<planks;i++){const y=i*h/planks;g.fillStyle=`rgba(0,0,0,${.12+hash(i)*.15})`;g.fillRect(0,y,w,3);
    for(let j=0;j<46;j++){g.strokeStyle=`rgba(${dark},${.08+hash(i*99+j)*.18})`;g.lineWidth=1+hash(j)*2;g.beginPath();
      const yy=y+hash(i*7+j)*h/planks;g.moveTo(0,yy);g.bezierCurveTo(w*.3,yy+6*(hash(j+3)-.5),w*.7,yy+6*(hash(j+9)-.5),w,yy);g.stroke();}}});}
const deckTex=woodTex('#8a5a33','40,20,8');deckTex.repeat.set(3,3);
const hullTex=woodTex('#5d3a20','20,10,4',10);hullTex.repeat.set(4,1);
const cabinTex=woodTex('#7c4f2b','35,18,6',6);
const sailTex=cv(512,512,(g,w,h)=>{g.fillStyle='#e8dcc0';g.fillRect(0,0,w,h);
  for(let i=0;i<9;i++){g.fillStyle='rgba(120,95,60,.25)';g.fillRect(i*w/9,0,2,h);}
  for(let i=0;i<2600;i++){g.fillStyle=`rgba(110,90,60,${hash(i)*.12})`;g.fillRect(hash(i+1)*w,hash(i+2)*h,2,2);}
  g.strokeStyle='rgba(90,60,30,.8)';g.lineWidth=5;g.beginPath();g.arc(w/2,h/2,86,0,7);g.stroke();
  g.fillStyle='rgba(150,40,30,.85)';for(let i=0;i<4;i++){g.save();g.translate(w/2,h/2);g.rotate(i*Math.PI/2);
    g.beginPath();g.moveTo(0,-120);g.lineTo(20,0);g.lineTo(-20,0);g.fill();g.restore();}});
const foilTex=cv(256,256,(g,w,h)=>{g.fillStyle='#c98a1e';g.fillRect(0,0,w,h);
  for(let i=0;i<900;i++){g.fillStyle=`rgba(${200+hash(i)*55|0},${130+hash(i+4)*70|0},20,${.25+hash(i+8)*.4})`;
    g.beginPath();const x=hash(i+1)*w,y=hash(i+2)*h,r=6+hash(i+3)*26;
    g.moveTo(x,y);g.lineTo(x+r,y+r*.4);g.lineTo(x+r*.3,y+r);g.fill();}});
const panelTex=cv(512,256,(g,w,h)=>{g.fillStyle='#0d2a5e';g.fillRect(0,0,w,h);
  for(let x=0;x<16;x++)for(let y=0;y<8;y++){const gr=g.createLinearGradient(x*32,y*32,x*32+32,y*32+32);
    gr.addColorStop(0,'#1c4f9e');gr.addColorStop(1,'#0a2150');g.fillStyle=gr;g.fillRect(x*32+2,y*32+2,28,28);}
  g.strokeStyle='rgba(160,210,255,.5)';for(let x=0;x<=16;x++){g.beginPath();g.moveTo(x*32,0);g.lineTo(x*32,h);g.stroke();}});
const globeTex=cv(1024,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);
  gr.addColorStop(0,'#123a6e');gr.addColorStop(.5,'#0d5a7a');gr.addColorStop(1,'#123a6e');g.fillStyle=gr;g.fillRect(0,0,w,h);
  const land=['#2e7d4f','#8a9a4b','#c2a15c','#3f8f5f'];
  for(let c=0;c<26;c++){const cx=hash(c*3+1)*w,cy=h*.18+hash(c*3+2)*h*.64;g.fillStyle=land[c%4];
    for(let i=0;i<26;i++){const a=hash(c*50+i)*6.28,r=hash(c*50+i+9)*70;
      g.beginPath();g.ellipse(cx+Math.cos(a)*r,cy+Math.sin(a)*r*.55,14+hash(i+c)*34,10+hash(i)*22,a,0,7);g.fill();}}
  g.fillStyle='rgba(240,248,255,.9)';g.fillRect(0,0,w,26);g.fillRect(0,h-30,w,30);
  for(let i=0;i<160;i++){g.fillStyle=`rgba(255,255,255,${.05+hash(i)*.16})`;
    g.beginPath();g.ellipse(hash(i+5)*w,hash(i+6)*h,30+hash(i)*90,6+hash(i+2)*12,0,0,7);g.fill();}});
function glowSprite(color,size,opacity=1){const t=cv(128,128,(g)=>{const gr=g.createRadialGradient(64,64,2,64,64,64);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,color);gr.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=gr;g.fillRect(0,0,128,128);});
  const m=new THREE.SpriteMaterial({map:t,transparent:true,opacity,blending:THREE.AdditiveBlending,depthWrite:false});
  const s=new THREE.Sprite(m);s.scale.set(size,size,1);return s;}
const mat=(color,rough=.75,metal=0,map=null)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,map});
function add(geo,material,x=0,y=0,z=0,parent=scene){const m=new THREE.Mesh(geo,material);
  m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0x6a6ae0,0x0a1428,0.85));
const moon=new THREE.DirectionalLight(0x9fc0ff,2.6);moon.position.set(-40,70,30);moon.castShadow=true;
moon.shadow.mapSize.set(2048,2048);moon.shadow.camera.left=-60;moon.shadow.camera.right=60;
moon.shadow.camera.top=80;moon.shadow.camera.bottom=-40;scene.add(moon);
const warm=new THREE.DirectionalLight(0xff9a48,1.15);warm.position.set(35,18,45);scene.add(warm);
const rim=new THREE.DirectionalLight(0x4deaff,1.5);rim.position.set(10,30,-80);scene.add(rim);

// ---------- sky, stars, milky way ----------
const sky=add(new THREE.SphereGeometry(420,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,
  uniforms:{},vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vP;void main(){float h=normalize(vP).y;
    vec3 hor=vec3(.015,.09,.13),mid=vec3(.008,.03,.10),zen=vec3(.03,.012,.09);
    vec3 c=mix(hor,mid,smoothstep(-.05,.35,h));c=mix(c,zen,smoothstep(.3,.85,h));
    c+=vec3(.10,.045,.01)*pow(max(0.,1.-abs(h+.02)*3.),3.);
    gl_FragColor=vec4(c,1.);}`}),0,0,0);
sky.castShadow=sky.receiveShadow=false;
function starField(n,rMin,rMax,size,band=false){const pos=new Float32Array(n*3),col=new Float32Array(n*3);
  for(let i=0;i<n;i++){let v;if(band){const a=hash(i*3)*Math.PI*2,off=(hash(i*3+1)+hash(i*3+2)-1)*.16;
      v=V(Math.cos(a),off+.42,Math.sin(a)).normalize();}
    else{const a=hash(i*3)*Math.PI*2,e=Math.asin(hash(i*3+1)*1.7-.72);v=V(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e));}
    const r=rMin+hash(i*7)*(rMax-rMin);pos.set([v.x*r,v.y*r+30,v.z*r],i*3);
    const warmStar=hash(i*11)>.72,b=.55+hash(i*13)*.45;
    col.set(warmStar?[b,b*.78,b*.5]:[b*.75,b*.85,b],i*3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  const p=new THREE.Points(g,new THREE.PointsMaterial({size,vertexColors:true,transparent:true,opacity:.95,
    blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:false}));
  scene.add(p);return p;}
const stars=starField(1700,330,400,2.4);
const milky=starField(5200,320,395,1.7,true);milky.rotation.z=.5;
const moonSprite=glowSprite('rgba(190,215,255,.85)',90,.95);moonSprite.position.set(-150,175,-300);scene.add(moonSprite);
const moonDisc=add(new THREE.CircleGeometry(17,40),new THREE.MeshBasicMaterial({color:0xe8f1ff}),-150,175,-305);
moonDisc.castShadow=false;

// ---------- sea ----------
const seaGeo=new THREE.PlaneGeometry(520,520,90,90);seaGeo.rotateX(-Math.PI/2);
const seaBase=seaGeo.attributes.position.array.slice();
const seaCols=new Float32Array(seaGeo.attributes.position.count*3);
seaGeo.setAttribute('color',new THREE.BufferAttribute(seaCols,3));
const sea=new THREE.Mesh(seaGeo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.1,flatShading:true}));
sea.receiveShadow=true;scene.add(sea);
const waveH=(x,z,t)=>Math.sin(x*.16+t*1.15)*.42+Math.sin(z*.21-t*.9)*.36+Math.sin((x+z)*.07+t*.55)*.5;
function updateSea(t){const p=seaGeo.attributes.position;
  for(let i=0;i<p.count;i++){const x=seaBase[i*3],z=seaBase[i*3+2],h=waveH(x,z,t);p.setY(i,h);
    const k=clamp((h+1.25)/2.5,0,1),foam=k>.86?(k-.86)*5:0;
    seaCols.set([lerp(.004,.03,k)+foam*.25,lerp(.03,.17,k)+foam*.3,lerp(.09,.24,k)+foam*.3],i*3);}
  p.needsUpdate=true;seaGeo.attributes.color.needsUpdate=true;seaGeo.computeVertexNormals();}

// ---------- ship ----------
const ship=new THREE.Group();scene.add(ship);
{const hullShape=new THREE.Shape();
 hullShape.moveTo(-7.5,2.6);hullShape.lineTo(7.5,2.6);hullShape.lineTo(5.4,-1.7);hullShape.lineTo(-5.2,-1.7);hullShape.closePath();
 const hullGeo=new THREE.ExtrudeGeometry(hullShape,{depth:4.6,bevelEnabled:true,bevelThickness:.5,bevelSize:.5,bevelSegments:2});
 hullGeo.translate(0,0,-2.3);hullGeo.rotateY(Math.PI/2);
 add(hullGeo,mat(0xffffff,.8,0,hullTex),0,1.4,0,ship);
 const deck=add(new THREE.BoxGeometry(4.9,.35,14.6),mat(0xffffff,.85,0,deckTex),0,4.15,0,ship);
 add(new THREE.BoxGeometry(3.7,2.1,3.6),mat(0xffffff,.85,0,cabinTex),0,5.3,4.6,ship);
 const roof=add(new THREE.ConeGeometry(3.1,1.5,4),mat(0x4a2c16,.9),0,7.1,4.6,ship);roof.rotation.y=Math.PI/4;roof.scale.z=1.25;
 for(const sx of[-1,1])for(let i=0;i<3;i++){const win=add(new THREE.PlaneGeometry(.72,.72),
   new THREE.MeshBasicMaterial({color:0xffc46a}),sx*1.87,5.45,3.6+i*1.05,ship);win.rotation.y=sx*Math.PI/2;win.castShadow=false;}
 const bow=add(new THREE.CylinderGeometry(.16,.3,6.5,8),mat(0x5d3a20,.85),0,4.9,-9.2,ship);bow.rotation.x=1.15;
 for(const [bx,bz] of[[-1.5,1.8],[1.5,2.6],[-1.4,-3.4]]){
   const barrel=add(new THREE.CylinderGeometry(.62,.62,1.25,12),mat(0x7c4f2b,.9,0,cabinTex),bx,4.95,bz,ship);
   for(const ry of[-.4,.4]){const ring=add(new THREE.TorusGeometry(.64,.05,6,20),mat(0x2c2c34,.5,.7),bx,4.95+ry,bz,ship);ring.rotation.x=Math.PI/2;}}
 add(new THREE.BoxGeometry(1.2,1.2,1.2),mat(0x8a5a33,.9,0,deckTex),1.4,4.9,-1.6,ship).rotation.y=.4;
}
const sails=[];
function mast(z,hgt,sailW,sailH){const g=new THREE.Group();g.position.set(0,4.3,z);ship.add(g);
  add(new THREE.CylinderGeometry(.17,.26,hgt,10),mat(0x5d3a20,.85),0,hgt/2,0,g);
  const yard=add(new THREE.CylinderGeometry(.09,.09,sailW+1.2,8),mat(0x4a2c16,.85),0,hgt-.6,0,g);yard.rotation.z=Math.PI/2;
  const yard2=add(new THREE.CylinderGeometry(.08,.08,sailW*.82,8),mat(0x4a2c16,.85),0,hgt-sailH-.4,0,g);yard2.rotation.z=Math.PI/2;
  const sg=new THREE.PlaneGeometry(sailW,sailH,14,10);const base=sg.attributes.position.array.slice();
  const sail=new THREE.Mesh(sg,new THREE.MeshStandardMaterial({map:sailTex,side:THREE.DoubleSide,roughness:.9}));
  sail.position.set(0,hgt-.7-sailH/2,.25);sail.castShadow=true;g.add(sail);sails.push({sg,base,sailW,sailH});
  const flagGeo=new THREE.PlaneGeometry(2.1,.85,10,3);const flagBase=flagGeo.attributes.position.array.slice();
  const flag=new THREE.Mesh(flagGeo,new THREE.MeshStandardMaterial({color:0xb03030,side:THREE.DoubleSide,roughness:.85}));
  flag.position.set(1.15,hgt+.15,0);g.add(flag);sails.push({sg:flagGeo,base:flagBase,sailW:2.1,sailH:.85,flag:true});
  return g;}
mast(-3.6,13.5,7.6,7.4);mast(1.6,11,6.4,6);
const lanterns=[];
function lantern(x,y,z,parent=ship){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);
  add(new THREE.CylinderGeometry(.3,.38,.75,8),mat(0xb8862e,.35,.9),0,0,0,g);
  const bulb=add(new THREE.SphereGeometry(.27,14,12),new THREE.MeshBasicMaterial({color:0xffd9a0}),0,0,0,g);bulb.castShadow=false;
  const halo=glowSprite('rgba(255,154,60,.75)',4.6,.9);g.add(halo);
  const light=new THREE.PointLight(0xff9a3c,55,34,2);g.add(light);
  lanterns.push({light,halo,phase:hash(x*10+z)*9});return g;}
lantern(-2.2,6.4,-6.6);lantern(2.2,6.4,-6.6);lantern(0,8.6,6.9);
{const ropeMat=new THREE.LineBasicMaterial({color:0xd8c9a8,transparent:true,opacity:.65});
 const pts=[];for(const [a,b] of[[V(0,17.4,-3.6),V(0,6.4,-11.5)],[V(0,17.4,-3.6),V(-2.4,4.3,3)],[V(0,17.4,-3.6),V(2.4,4.3,3)],
   [V(0,15,1.6),V(0,17.4,-3.6)],[V(0,15,1.6),V(-2.2,7,6.8)],[V(0,15,1.6),V(2.2,7,6.8)]])pts.push(a,b);
 ship.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),ropeMat));}

// ---------- lighthouse ----------
const lighthouse=new THREE.Group();lighthouse.position.set(-30,0,-46);scene.add(lighthouse);
{add(new THREE.CylinderGeometry(7,10,4,9),mat(0x3a4356,.95),0,1,0,lighthouse);
 for(let i=0;i<5;i++)add(new THREE.CylinderGeometry(2.5-i*.22,2.75-i*.22,3.4,14),
   mat(i%2?0xe8e2d4:0xb03030,.8),0,4.5+i*3.4,0,lighthouse);
 add(new THREE.CylinderGeometry(1.7,1.7,2.1,12),mat(0x22242e,.6,.4),0,22.4,0,lighthouse);
 const lamp=add(new THREE.SphereGeometry(1.05,16,12),new THREE.MeshBasicMaterial({color:0xffe2a0}),0,22.4,0,lighthouse);lamp.castShadow=false;
 add(new THREE.ConeGeometry(2.3,1.8,12),mat(0x22242e,.7),0,24.3,0,lighthouse);
 const halo=glowSprite('rgba(255,190,90,.8)',17,.95);halo.position.y=22.4;lighthouse.add(halo);}
const beam=new THREE.Mesh(new THREE.ConeGeometry(7,64,24,1,true),
  new THREE.MeshBasicMaterial({color:0xffd9a0,transparent:true,opacity:.13,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
beam.position.set(-30,22.4,-46);scene.add(beam);

// ---------- clouds ----------
const clouds=[];
for(let i=0;i<16;i++){const g=new THREE.Group();
  const a=hash(i*3)*6.28,r=55+hash(i*3+1)*95;g.position.set(Math.cos(a)*r,26+hash(i*3+2)*46,Math.sin(a)*r-40);
  const cm=mat(0x2c3a5e,.95);cm.flatShading=true;
  for(let j=0;j<6;j++){const s=add(new THREE.IcosahedronGeometry(2.6+hash(i*20+j)*3.6,0),cm,
    (hash(i*20+j+3)-.5)*11,(hash(i*20+j+4)-.5)*2.4,(hash(i*20+j+5)-.5)*5,g);s.scale.y=.55;s.castShadow=false;}
  scene.add(g);clouds.push({g,speed:.25+hash(i)*.5,phase:hash(i+9)*6.28});}

// ---------- globe high above the sea ----------
const globeRoot=new THREE.Group();globeRoot.position.set(-6,96,-150);scene.add(globeRoot);
const globe=add(new THREE.SphereGeometry(15,48,32),
  new THREE.MeshStandardMaterial({map:globeTex,roughness:.55,metalness:.05}),0,0,0,globeRoot);
const atmo=glowSprite('rgba(80,180,255,.55)',42,.8);globeRoot.add(atmo);
const globeRing=add(new THREE.TorusGeometry(19.5,.16,8,90),mat(0xd9a441,.3,.9),0,0,0,globeRoot);
globeRing.rotation.x=1.25;globeRing.castShadow=false;
const pins=[];
for(let i=0;i<7;i++){const lat=(hash(i*3)-.5)*1.7,lon=hash(i*3+1)*6.28;
  const p=V(Math.cos(lat)*Math.sin(lon),Math.sin(lat),Math.cos(lat)*Math.cos(lon)).multiplyScalar(15.4);
  const pin=add(new THREE.SphereGeometry(.55,12,10),new THREE.MeshBasicMaterial({color:0xffd21f}),p.x,p.y,p.z,globe);
  pin.castShadow=false;pins.push(pin);}

// ---------- Roman telescope satellite ----------
const sat=new THREE.Group();sat.position.set(30,58,-105);scene.add(sat);
{const body=add(new THREE.CylinderGeometry(3.1,3.1,10.5,24),mat(0xffffff,.32,.85,foilTex),0,0,0,sat);
 body.rotation.z=Math.PI/2.6;
 const aperture=add(new THREE.CylinderGeometry(3.35,3.35,1.1,24),mat(0x2a2e3a,.35,.8),-4.6,3.4,0,sat);
 aperture.rotation.z=Math.PI/2.6;
 const lens=add(new THREE.CircleGeometry(2.8,28),new THREE.MeshBasicMaterial({color:0x9feaff}),-5.25,3.95,0,sat);
 lens.rotation.y=-Math.PI/2.35;lens.castShadow=false;
 const lensGlow=glowSprite('rgba(120,230,255,.8)',13,.9);lensGlow.position.set(-5.4,4,0);sat.add(lensGlow);
 add(new THREE.CylinderGeometry(.35,.35,7,10),mat(0xb8862e,.3,.9),3.4,-2.4,0,sat).rotation.z=1.1;
 for(const s of[-1,1]){const panel=add(new THREE.BoxGeometry(11,.22,4.6),
   mat(0xffffff,.4,.35,panelTex),s*8.6,-3.4,0,sat);panel.rotation.z=s*.18;}
 const dish=add(new THREE.SphereGeometry(2.7,24,12,0,6.3,0,1.05),
   new THREE.MeshStandardMaterial({color:0xe8e2d4,roughness:.5,side:THREE.DoubleSide}),4.9,2.6,2.4,sat);
 dish.rotation.set(2.2,0,-.7);
 lantern(0,5.4,0,sat);}
const satBeam=new THREE.Mesh(new THREE.ConeGeometry(10,95,26,1,true),
  new THREE.MeshBasicMaterial({color:0x7ee7ff,transparent:true,opacity:.10,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
satBeam.position.set(14,80,-128);satBeam.rotation.z=.62;scene.add(satBeam);

// ---------- galactic core + nebula + planets + galaxies ----------
function spiralPoints(n,radius,arms,colors,size,spread=.16){const pos=new Float32Array(n*3),col=new Float32Array(n*3);
  for(let i=0;i<n;i++){const r=Math.pow(hash(i*3),.62)*radius,a=(i%arms)/arms*6.283+r*.16+(hash(i*3+1)-.5)*spread*3;
    const y=(hash(i*3+2)-.5)*radius*.16*(1-r/radius);
    pos.set([Math.cos(a)*r,y,Math.sin(a)*r],i*3);
    const c=colors[Math.min(colors.length-1,Math.floor(r/radius*colors.length))],b=.65+hash(i*7)*.6;
    col.set([c[0]*b,c[1]*b,c[2]*b],i*3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  return new THREE.Points(g,new THREE.PointsMaterial({size,vertexColors:true,transparent:true,opacity:.95,
    blending:THREE.AdditiveBlending,depthWrite:false}));}
const core=new THREE.Group();core.position.set(4,118,-215);core.rotation.x=1.12;scene.add(core);
core.add(spiralPoints(9000,46,3,[[1,.82,.5],[1,.62,.34],[.75,.5,.95],[.45,.6,1]],.85));
const coreGlow=glowSprite('rgba(255,190,110,.9)',66,.95);core.add(coreGlow);
const nebula=new THREE.Group();nebula.position.set(-52,88,-190);scene.add(nebula);
for(let i=0;i<26;i++){const cols=['rgba(255,110,160,.5)','rgba(120,90,255,.5)','rgba(80,200,255,.45)','rgba(255,170,90,.45)'];
  const s=glowSprite(cols[i%4],16+hash(i*3)*30,.5);
  s.position.set((hash(i*3+1)-.5)*52,(hash(i*3+2)-.5)*34,(hash(i*3+3)-.5)*16);nebula.add(s);}
nebula.add(spiralPoints(2600,30,2,[[1,.7,.85],[.8,.55,1],[.5,.75,1]],.6,.3));
const planets=[];
const planetCols=[0xe0a458,0x7ec8e3,0xd97b6c,0xa8d8a8,0xc9a8e8,0xf0d8a0];
for(let i=0;i<6;i++){const g=new THREE.Group();const r=1.5+hash(i*3)*1.7;
  add(new THREE.SphereGeometry(r,26,18),mat(planetCols[i],.6),0,0,0,g);
  if(i%2===0){const ring=add(new THREE.TorusGeometry(r*1.65,r*.14,8,44),mat(0xd9c9a8,.5,.3),0,0,0,g);
    ring.rotation.x=1.35;ring.castShadow=false;}
  const halo=glowSprite('rgba(255,220,170,.5)',r*5,.55);g.add(halo);
  scene.add(g);planets.push({g,orbit:26+i*6.5,speed:.14+hash(i)*.12,phase:hash(i+4)*6.28,y:96+(hash(i+8)-.5)*22});}
const galaxies=[];
for(let i=0;i<5;i++){const g=new THREE.Group();
  g.position.set(-90+i*46,140+hash(i*3)*36,-275-hash(i)*30);g.rotation.set(1+hash(i)*.5,0,hash(i+2)*3);
  g.add(spiralPoints(1500,15+hash(i)*8,2,[[1,.85,.6],[.8,.65,1],[.5,.7,1]],.55));
  const halo=glowSprite('rgba(200,180,255,.55)',30,.6);g.add(halo);
  scene.add(g);galaxies.push(g);}

// ---------- captions (voice starts at 0.8s) ----------
const SENTENCES=[
 [0.8,4.66,'This one photo contains three hundred million stars.'],
 [5.07,6.89,'And NASA captured it in less than a day.'],
 [7.43,12.21,'Meet the Nancy Grace Roman Space Telescope, now watching from a million miles away.'],
 [12.77,17.64,'Its eye sees one hundred times more sky than Hubble, in a single shot.'],
 [17.84,20.83,'One mosaic holds more than ten billion pixels.'],
 [21.39,27.43,'Zoom into the heart of the Milky Way, and three hundred million suns explode into light.'],
 [27.43,31.41,'Another image reveals two and a half million stars in the Carina Nebula.'],
 [31.94,35.29,'Soon, Roman will hunt one hundred thousand new planets.'],
 [35.64,40.59,'It will map billions of galaxies, and chase the dark energy stretching our universe.'],
 [40.98,45.66,'And remember, this is only its first look, before the real mission even begins.'],
 [46.14,48.54,'The universe just opened a wider eye.']];
const KEYWORDS=new Set(['three','hundred','million','stars.','nasa','day.','roman','telescope,','hundred','hubble,','ten','billion','pixels.','milky','way,','carina','nebula.','planets.','galaxies,','dark','energy','first','wider','eye.']);
const capEl=document.getElementById('captions');
const capGroups=[];
for(const [a,b,text] of SENTENCES){const words=text.split(' ');
  for(let i=0;i<words.length;i+=5){const slice=words.slice(i,i+5);
    const ga=lerp(a,b,i/words.length),gb=lerp(a,b,Math.min(words.length,i+5)/words.length);
    capGroups.push({a:ga,b:gb,words:slice.map((w,j)=>({w,
      at:lerp(ga,gb,j/slice.length),key:KEYWORDS.has(w.toLowerCase())||/\d/.test(w)}))});}}
let capCache='';
function drawCaptions(t){const g=capGroups.find(g=>t>=g.a&&t<g.b+.25);
  const html=g?g.words.map(({w,at,key})=>
    `<span class="w${t>=at?' on':''}${key?' key':''}">${w}</span>`).join(' '):'';
  if(html!==capCache){capEl.innerHTML=html;capCache=html;}}

// ---------- labels ----------
const overlay=document.getElementById('overlay');
const chips=[];
function chip(text,sub,anchor,a0,a1,dx,dy,red=false){const el=document.createElement('div');
  el.className='chip'+(red?' red':'');el.innerHTML=text+(sub?`<small>${sub}</small>`:'');
  const leader=document.createElement('div');leader.className='leader';
  overlay.appendChild(leader);overlay.appendChild(el);
  chips.push({el,leader,anchor,a0,a1,dx,dy});}
chip('FIRST IMAGES','7 DECEMBER 2026',()=>V(-30,22.4,-46),5.0,7.3,210,-90);
chip('ROMAN TELESCOPE','1 MILLION MILES AWAY',()=>sat.position.clone(),12.9,16.9,-215,-150);
chip('100× HUBBLE','WIDER FIELD OF VIEW',()=>sat.position.clone(),17.3,20.3,205,-130);
chip('CARINA NEBULA','2.5 MILLION STARS',()=>nebula.position.clone(),31.7,34.7,215,-110);
chip('DARK ENERGY','STRETCHING THE UNIVERSE',()=>V(0,148,-280),39.2,42.9,-205,-120);
const numEl=document.getElementById('numeral'),numB=numEl.querySelector('b'),numS=numEl.querySelector('span');
const NUMERALS=[[1.0,4.5,v=>Math.round(300*v)+'M','STARS IN ONE PHOTO'],
 [20.9,24.1,v=>Math.round(10*v)+'B','PIXELS IN ONE MOSAIC'],
 [24.4,27.2,v=>Math.round(300*v)+'M','SUNS IN THE GALACTIC HEART'],
 [35.1,38.6,v=>Math.round(100*v)+',000','NEW PLANETS TO HUNT']];
const stampEl=document.getElementById('stamp');stampEl.textContent='A WIDER EYE';
function project(v){const p=v.clone().project(camera);
  return{x:(p.x*.5+.5)*W,y:(-p.y*.5+.5)*H,behind:p.z>1};}
function drawLabels(t){for(const c of chips){const k=seg(t,c.a0,c.a0+.32)*(1-seg(t,c.a1-.28,c.a1));
    if(k<=0){c.el.style.opacity=0;c.leader.style.opacity=0;continue;}
    const a=project(c.anchor());if(a.behind){c.el.style.opacity=0;c.leader.style.opacity=0;continue;}
    const x=clamp(a.x+c.dx,240,W-240),y=clamp(a.y+c.dy,560,H-430);
    const s=.7+.3*backOut(clamp(k,0,1));
    c.el.style.opacity=k;c.el.style.left=x+'px';c.el.style.top=y+'px';
    c.el.style.transform=`translate(-50%,-50%) scale(${s})`;
    const dx=x-a.x,dy=y-a.y,len=Math.hypot(dx,dy);
    c.leader.style.opacity=k*.9;c.leader.style.left=a.x+'px';c.leader.style.top=a.y+'px';
    c.leader.style.width=(len*seg(t,c.a0,c.a0+.18))+'px';
    c.leader.style.transform=`rotate(${Math.atan2(dy,dx)}rad)`;}
  let shown=false;
  for(const [a,b,fmt,sub] of NUMERALS){if(t>=a&&t<b){shown=true;
    const k=seg(t,a,a+.35)*(1-seg(t,b-.3,b)),count=easeIO(seg(t,a,a+1.15));
    numB.textContent=fmt(count);numS.textContent=sub;
    numEl.style.opacity=k;numEl.style.transform=`scale(${.82+.18*backOut(clamp(seg(t,a,a+.4),0,1))})`;}}
  if(!shown)numEl.style.opacity=0;
  const sk=seg(t,46.9,47.35)*(1-seg(t,51.2,51.9));
  stampEl.style.opacity=sk;
  stampEl.style.transform=`translate(-50%,-50%) scale(${lerp(1.55,1,easeIO(seg(t,46.9,47.4)))})`;}

// ---------- camera rail (never cuts, never stops) ----------
const KEYS=[
 [0,V(11,3.4,20),V(0,10,-5)],[4.6,V(-13,8,22),V(-14,14,-28)],
 [7.4,V(-8,17,-6),V(-30,20,-46)],[12,V(0,30,-34),V(28,56,-102)],
 [16.6,V(13,47,-64),V(30,58,-105)],[20.2,V(4,68,-88),V(-6,94,-148)],
 [23.6,V(-24,84,-104),V(-6,96,-150)],[27.2,V(-2,104,-142),V(4,118,-215)],
 [31,V(-18,98,-140),V(-52,88,-190)],[35,V(-34,100,-104),V(-6,96,-150)],
 [39,V(16,106,-116),V(-6,140,-272)],[43,V(8,84,-92),V(10,76,-140)],
 [47,V(-16,36,-26),V(0,12,-20)],[52,V(18,9.5,31),V(0,11,-12)]];
function shoot(t){let i=0;while(i<KEYS.length-2&&t>KEYS[i+1][0])i++;
  const [t0,e0,l0]=KEYS[i],[t1,e1,l1]=KEYS[i+1];
  const raw=seg(t,t0,t1),k=lerp(raw,smooth(raw),.55);
  camera.position.lerpVectors(e0,e1,k);
  camera.position.y+=Math.sin(t*.7)*.35;
  const look=new THREE.Vector3().lerpVectors(l0,l1,k);
  camera.lookAt(look);
  camera.rotation.z+=Math.sin(t*.45)*.018;
  sky.position.copy(camera.position);stars.position.copy(camera.position);
  milky.position.copy(camera.position).add(V(0,10,0));}

// ---------- pose: pure function of t ----------
function pose(t){updateSea(t);
  ship.position.y=waveH(0,0,t)*.55+1.1;
  ship.rotation.z=Math.sin(t*.62)*.028;ship.rotation.x=Math.sin(t*.48+1)*.02;
  ship.rotation.y=Math.sin(t*.1)*.05;
  for(const s of sails){const p=s.sg.attributes.position;
    for(let i=0;i<p.count;i++){const x=s.base[i*3],y=s.base[i*3+1];
      const u=(x/s.sailW+.5),v=(y/s.sailH+.5);
      p.setZ(i,s.flag?Math.sin(u*7-t*7)*.22*u:Math.sin(u*Math.PI)*Math.sin(v*Math.PI)*1.15+Math.sin(t*2.2+u*4)*.08);}
    p.needsUpdate=true;s.sg.computeVertexNormals();}
  for(const l of lanterns){const f=.82+.18*Math.sin(t*11+l.phase)*Math.sin(t*5.3+l.phase*2);
    l.light.intensity=55*f;l.halo.material.opacity=.78+.2*f;}
  const ba=t*.55;beam.rotation.set(0,0,Math.PI/2.25);
  beam.position.set(-30+Math.cos(ba)*31,20.5,-46+Math.sin(ba)*31);
  beam.lookAt(-30,22.4,-46);beam.rotateX(Math.PI/2);
  for(const c of clouds){c.g.position.x+=0;c.g.rotation.y=t*.004*c.speed;
    c.g.position.y+=Math.sin(t*.3+c.phase)*.002;}
  globe.rotation.y=t*.055;globeRing.rotation.z=t*.12;
  sat.position.y=58+Math.sin(t*.5)*1.1;sat.rotation.y=Math.sin(t*.22)*.16;sat.rotation.z=Math.sin(t*.3)*.05;
  satBeam.material.opacity=.06+.07*seg(t,17,19)*(1-seg(t,42,45));
  core.rotation.z=t*.02;nebula.rotation.z=Math.sin(t*.08)*.05;
  for(const p of planets){const a=p.phase+t*p.speed;
    p.g.position.set(-6+Math.cos(a)*p.orbit,p.y+Math.sin(t*.4+p.phase)*2.2,-150+Math.sin(a)*p.orbit*.55);
    p.g.rotation.y=t*.4;}
  for(let i=0;i<galaxies.length;i++)galaxies[i].rotation.z=t*.015*(i%2?1:-1);
  stars.material.opacity=.82+.18*Math.sin(t*2.7);
  shoot(t);drawCaptions(t);drawLabels(t);}

// ---------- post: bloom + grade ----------
const composer=new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(W,H),.42,.55,.82);
composer.addPass(bloom);composer.addPass(new OutputPass());
window.total=TOTAL;window.ready=true;
window.renderAt=t=>{pose(clamp(t,0,TOTAL));composer.render();};
pose(0);composer.render();
