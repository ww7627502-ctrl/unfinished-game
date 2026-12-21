import * as T from 'three';
import {GLTFLoader} from './assets/GLTFLoader.js';
const $=s=>document.querySelector('#'+s), V=T.Vector3, clamp=T.MathUtils.clamp;
const r=new T.WebGLRenderer({antialias:true}), canvas=r.domElement;
document.body.prepend(canvas);
r.autoClear=false;
r.toneMapping=T.ACESFilmicToneMapping;
r.toneMappingExposure=1.12;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.002,6);
scene.background=new T.Color(0xabbfce);
function lit(s){
 s.add(new T.HemisphereLight(0xfff1da,0xdca882,1.45));
 const light=new T.DirectionalLight(0xffe2b0,1.45);
 light.position.set(-2,4,3);s.add(light);
}
lit(scene);
const glow=new T.PointLight(0xffbe68,.23,1.15);
glow.position.set(-.45,.57,.36);scene.add(glow);
const portal=new T.PointLight(0xffc471,0,.42);
portal.position.set(-.21,.22,.54);scene.add(portal);
function solid(x,y,z,w,h,d,c){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c}));
 m.position.set(x,y,z);scene.add(m);return m;
}
solid(0,.52,-.51,1.8,1.2,.02,0x465666);
for(let i=-3;i<=3;i++)solid(i*.25,.52,-.485,.025,1.2,.025,0x67402a);
solid(0,.34,-.49,1.8,.03,.03,0x67402a);
solid(0,.45,.88,1.8,1.2,.02,0x394655);
// Sample the static triangle surfaces once, including the house and all furniture.
const field=new Uint8Array(240*165*240);
const voxel=(x,y,z)=>Math.round(x*125+120)+240*(Math.round(z*125+120)+240*Math.round(y*125));
function bake(g){
 const v=g.attributes.position.array,I=g.index.array;
 for(let i=0;i<I.length;i+=3){
  const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,x=v[a],y=v[a+1],z=v[a+2];
  const dx=v[b]-x,dy=v[b+1]-y,dz=v[b+2]-z,ex=v[c]-x,ey=v[c+1]-y,ez=v[c+2]-z;
  const n=Math.max(1,Math.ceil(220*Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz),Math.abs(ex),Math.abs(ey),Math.abs(ez))));
  for(let j=0;j<=n;j++)for(let k=0;k<=n-j;k++)field[voxel(x+(dx*j+ex*k)/n,y+(dy*j+ey*k)/n,z+(dz*j+ez*k)/n)]=1
 }
}
const offsets=[];
for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)offsets.push(x+y*57600+z*240);
function clearance(o,dir){
 for(let d=.012;d<.31;d+=.004){
  const i=voxel(o.x+dir.x*d,o.y+dir.y*d,o.z+dir.z*d);
  for(const off of offsets)if(field[i+off])return Math.max(.006,d-.009)
 }
 return .29
}
let radius=.29,raised=0;
const fadeDepth={value:0};
function cutaway(m){
 m.onBeforeCompile=s=>{
  s.uniforms.cutDepth=fadeDepth;
  s.fragmentShader='uniform float cutDepth;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
   if(cutDepth>0.0){
    float v=smoothstep(cutDepth-.036,cutDepth,1.0/gl_FragCoord.w);
    if(v<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;
   }`)
 }
}
function orbit(dt){
 const origin=new V(p.x,p.y+.076+jump*.87,p.z),angle=climb?.22:perched?.81:pitch;
 const arm=a=>new V(-Math.sin(yaw)*Math.cos(a),Math.sin(a),-Math.cos(yaw)*Math.cos(a));
 const need=clamp((.17-clearance(origin,arm(angle)))/.14,0,1);
 raised+=(need-raised)*(1-Math.exp(-dt*10));
 const dir=arm(angle+(1.22-angle)*raised),safe=clearance(origin,dir);
 radius+=(safe-radius)*(1-Math.exp(-dt*(safe<radius?26:5)));
 const d=Math.max(.137,radius);
 // Against very close props, dissolve the foreground before it obscures the avatar.
 fadeDepth.value=safe<d-.001?d-Math.max(.018,safe-.035):0;
 camera.position.copy(origin).addScaledVector(dir,d);
 camera.lookAt(origin);
 camera.fov=Math.max(camera.aspect<1?70:55,2*Math.atan(.121/d)*180/Math.PI);
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
const avatar=new T.Group(),bones=[];
scene.add(avatar);
const shade=document.createElement('canvas');shade.width=shade.height=96;
const sc=shade.getContext('2d'),grad=sc.createRadialGradient(48,48,0,48,48,48);
grad.addColorStop(0,'#1e0d05cc');grad.addColorStop(1,'#18080000');sc.fillStyle=grad;sc.fillRect(0,0,96,96);
const shadow=new T.Mesh(new T.PlaneGeometry(.104,.074),new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}));
shadow.rotation.x=-Math.PI/2;scene.add(shadow);
function character(h){
 h.scale.setScalar(.121);avatar.add(h);h.updateMatrixWorld(true);
 h.traverse(o=>{
  if(o.isSkinnedMesh){
   // Keep stray hand weights from pulling the loose hem up with the sleeves.
   const {position,skinIndex,skinWeight}=o.geometry.attributes;
   const limb=o.skeleton.bones.map(b=>/Arm|Hand|Thumb|Index|Middle|Pinky|Ring/.test(b.name));
   const hips=o.skeleton.bones.findIndex(b=>b.name==='Hips');
   if(hips!==-1)for(let i=0;i<position.count;i++){
    const x=Math.abs(position.getX(i)),y=position.getY(i);
    if(y<.42&&x<.175||y<.49&&x<.107){
     for(let q=0;q<4;q++)if(limb[skinIndex.getComponent(i,q)]&&skinWeight.getComponent(i,q)>0)skinIndex.setComponent(i,q,hips)
    }
   }
   skinIndex.needsUpdate=true
  }
  if(!o.isBone||!/(UpperLeg|LowerLeg|UpperArm|LowerArm|Foot|Head|Spine|Chest)$/.test(o.name))return;
  const axis=new V(1,0,0).applyQuaternion(o.parent.getWorldQuaternion(new T.Quaternion()).invert());
  const rest=new V(0,0,1).applyQuaternion(o.parent.getWorldQuaternion(new T.Quaternion()).invert());bones.push({o,rest,axis,twist:new V(0,1,0).applyQuaternion(o.parent.getWorldQuaternion(new T.Quaternion()).invert()),base:o.quaternion.clone(),side:o.name.startsWith('Left')?1:-1})
 });
}
let stride=0,restTime=0,turn=0,travel=0,wasAir=false,softLand=0,walkPhase=0;
const ease=(v,a=0,b=1)=>{const u=clamp((v-a)/(b-a),0,1);return u*u*(3-2*u)};
const upAxis=new V(0,1,0);
function follow(dt,moving){
 avatar.visible=active;shadow.visible=active&&!climb&&!haul;
 camera.zoom=1;camera.near=.003;fadeDepth.value=0;
 camera.updateProjectionMatrix();
 if(!active){camera.fov=camera.aspect<1?70:55;camera.updateProjectionMatrix();camera.position.set(-.024,.591,.049);camera.rotation.set(-.15,Math.PI-.35,0,"YXZ");return}
 const climbing=!!(climb||haul),air=jump>.002;
 const busy=!!art;
 const target=climbing?1:air?0:moving?1:0;
 stride+=(target-stride)*(1-Math.exp(-dt*(target?14:11)));
 turn+=Math.atan2(Math.sin(travel-turn),Math.cos(travel-turn))*(1-Math.exp(-15*dt));
 if(climbing||busy||film)turn=0;
 if(!air&&wasAir)softLand=1;
 wasAir=air;softLand*=Math.exp(-dt*11);
 restTime=(moving||air||climbing||busy||film||modal)?0:restTime+dt;
 const idle=ease(restTime,.2,1.15),beat=restTime%14.3;
 const gesture=(start,len)=>ease(beat,start,start+.48)*(1-ease(beat,start+len-.46,start+len));
 const glance=gesture(1.45,2.1)-.87*gesture(4.1,1.95),scratch=gesture(6.6,2.35),stretch=gesture(10.7,2.42);
 const breathe=Math.sin(elapsed*2.35),shift=idle*Math.sin(restTime*1.55);
 const crouch=art?.bend||0,hold=art?.hold||0;
 walkPhase+=dt*(12.25+stride*.95)*(moving?1:stride);
 const pace=climb?Math.PI*(p.y-.129)/.043:haul?haul.time*9:walkPhase;
 const swing=Math.sin(pace)*stride,passing=Math.cos(pace)*stride;
 const lift=haul?Math.sin(Math.PI*haul.time)*.94:climb?clamp(Math.min(climb.time,2.5-climb.time)*4,0,1):0;
 const wave=Math.min(1,jump/.069);
 const squat=.26*softLand+.1*idle*(1+breathe)*.16+1.00*crouch;
 const hips= .105*shift+.08*swing;
 for(const {o,rest,axis,base,side,twist} of bones){
  const s=swing*side,knee=Math.max(0,-passing*side);
  let angle=0,roll=0,spin=0;
  const shuffle=art?.shuffle?Math.max(0,side*Math.sin(art.phase))*art.shuffle:0;
  if(o.name.endsWith('UpperLeg')){
   angle=T.MathUtils.lerp(.61*s-.46*knee-.035*stride,-.75+.61*s,lift)-wave*(side===1?.83:.27)-squat;
   angle-=shuffle*.23;roll=-side*.052*crouch+shuffle*side*.095;
  }
  if(o.name.endsWith('LowerLeg'))angle=T.MathUtils.lerp(.085*stride+.86*knee,.92-.43*s,lift)+wave*.68+1.94*squat+.42*shuffle;
  if(o.name.endsWith('Foot'))angle=-.45*s-.29*knee-.18*lift-squat*.94;
  if(o.name.endsWith('UpperArm')){
   angle=T.MathUtils.lerp(-.65*s+.12*stride,-1.72-.58*s,lift)-.47*wave+.09*idle*breathe;
   roll=-side*(.51-.37*wave-.12*lift+.034*breathe-.065*stride-.21*crouch);
   if(side===-1){roll+=(-.94+.24*Math.sin(13*restTime))*scratch;angle-=(.99+.1*Math.sin(13*restTime))*scratch}
   roll+=side*2.12*stretch;angle-=.36*stretch;
   if(side===1){angle-=.48*crouch+.22*hold;roll+=.4*hold}
  }
  if(o.name.endsWith('LowerArm'))angle=-.15-.45*stride-.26*lift-.22*s-.17*wave-(side<0?(1.51+.25*Math.sin(12*restTime))*scratch:.15*crouch)-stretch*.45;
  if(o.name==='Head'){
   angle=.04*breathe+.14*hold-lift*.21+(film&&film.t<15?-.24:0)-.13*idle+.17*glance-.26*stretch+.15*crouch-.06*stride;
   roll=swing*.058+.13*shift+.16*scratch+.12*glance;spin=-.12*hold+.57*glance-.19*scratch+.09*swing;
  }
  if(o.name==='Spine'){angle=.13*stride+.12*lift+.025*breathe+.47*crouch+.08*hold+.17*softLand-.2*stretch;roll=hips*.55;spin=.18*swing+.12*glance}
  if(o.name==='Chest'){angle=.17*crouch-.03*breathe;roll=.04*shift;spin=.065*swing}
  o.quaternion.setFromAxisAngle(axis,angle).multiply(new T.Quaternion().setFromAxisAngle(rest,roll)).multiply(new T.Quaternion().setFromAxisAngle(twist,spin)).multiply(base)
 }
 avatar.rotation.y=yaw+turn;
 avatar.position.copy(p);
 avatar.position.y+=jump+.0027*passing*passing+.00075*breathe+.0026*stretch-.046*(1-Math.cos(squat))-.0017*softLand;
 const sway=.0028*swing+.0019*shift;
 avatar.position.x+=Math.cos(yaw)*sway;avatar.position.z-=Math.sin(yaw)*sway;
 shadow.position.copy(p);shadow.position.y+=.002;shadow.material.opacity=clamp(1-jump*9,0,1);
 if(!art)orbit(dt);
}

function resize(){
 const a=innerWidth/innerHeight;
 camera.aspect=a;
 camera.fov=a<1?70:55;
 camera.updateProjectionMatrix();
 r.setPixelRatio(Math.min(Math.max(devicePixelRatio,matchMedia("(pointer:coarse)").matches?1:1.5),1.6,Math.max(.85,Math.sqrt(2200000/(innerWidth*innerHeight)))));r.setSize(innerWidth,innerHeight);
}
onresize=resize;resize();
const grain=document.createElement('canvas');grain.width=512;grain.height=128;
const gc=grain.getContext('2d');gc.fillStyle='#efd9bb';gc.fillRect(0,0,512,128);
for(let i=0;i<450;i++){
 const x=Math.random()*512,y=Math.random()*128;
 gc.strokeStyle=i%3?'#68341424':'#fff7d062';gc.lineWidth=Math.random()*2;
 gc.beginPath();gc.moveTo(x,y);gc.quadraticCurveTo(x+75,y+Math.sin(y)*4,x+170,y+1);gc.stroke()
}
const timber=new T.CanvasTexture(grain);timber.colorSpace=T.SRGBColorSpace;
const vertical=timber.clone();vertical.center.set(.5,.5);vertical.rotation=Math.PI/2;
const railX=-.086;
for(const dx of [-.053,.053]){
 const rail=solid(railX+dx,.304,.199,.013,.367,.016,0x895c41);rail.rotation.x=.305;rail.material.map=vertical;
 for(let i=0;i<8;i++){
  const y=.15+.043*i,z=.15+.0136*i;
  if(dx<0)solid(railX,y,z,.11,.01,.015,0xb0845a).material.map=timber;
  solid(railX+dx,y,z-.01,.006,.006,.004,0x93673f);
 }
}
const bx=.505,bz=.478;
// Dry pencil: repeated imperfect outlines, slanted broken hatching, paper flecks.
function ink(c,seed){
 let s=seed;const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
 function draw(points,color,fill='',width=2){
  const path=new Path2D();
  for(const [x,y] of points)path.lineTo(x,y);
  c.save();c.lineCap=c.lineJoin='round';
  if(fill){
   path.closePath();c.fillStyle=fill;c.globalAlpha=.48;c.fill(path);c.save();c.clip();
   for(let i=0;i<155;i++){
    const x=rnd()*180-90,y=rnd()*180-90;
    c.strokeStyle=i%7?fill:color;c.globalAlpha=i%7?.72:.18;c.lineWidth=1+rnd()*4;
    c.beginPath();c.moveTo(x-29,y+18);c.quadraticCurveTo(x,y+2,x+24,y-18-rnd()*7);c.stroke()
   }
   c.restore()
  }
  for(let n=0;n<3;n++){
   c.beginPath();c.strokeStyle=color;c.lineWidth=width*(n?.49:1);c.globalAlpha=n?.45:.89;
   for(let k=0;k<points.length;k++){
    const [x,y]=points[k],a=points[k-1]||points[0];
    if(!k)c.moveTo(x,y);else c.quadraticCurveTo((a[0]+x)/2+rnd()*4-2,(a[1]+y)/2+rnd()*4-2,x+rnd()*2-1,y+rnd()*2-1)
   }c.stroke()
  }c.restore()
 }
 return {draw,rnd}
}
const silhouette=[[2,-56],[17,-18],[56,-14],[26,12],[36,53],[-2,31],[-40,49],[-29,9],[-58,-18],[-16,-19],[2,-56]];
function motif(c,i,gray=false){
 const {draw}=ink(c,212+i),outline=gray?'#695740':'#654028',tint=a=>gray?'#a29680':a;
 if(i===2){
  draw(silhouette,outline,tint('#efb238'),2.6);
  for(let j=0;j<10;j+=2)draw([silhouette[j],[0,4],silhouette[j+1]],tint('#b26a29'),tint('#f9da75'),.92);
  draw([[-47,-14],[-15,-15],[-6,-33]],'#fff0b1','',2)
 }else if(i===0){
  draw([[-49,11],[47,8],[28,32],[-30,34],[-49,11]],outline,tint('#397f87'));
  draw([[-5,6],[-5,-51],[-41,5],[-5,6]],outline,tint('#e8ab54'));
  draw([[3,3],[4,-37],[35,2],[3,3]],outline,tint('#c36a4c'));
  for(const y of [39,45])draw([[-45,y],[-26,y-3],[-6,y+1],[16,y-4],[39,y]],tint('#407681'))
 }else{
  c.save();c.rotate(.76);
  draw([[-14,34],[-14,-49],[13,-49],[14,34],[0,57],[-14,34]],outline,tint('#df8b50'));
  draw([[-14,34],[-4,31],[3,35],[14,34],[0,57],[-14,34]],outline,tint('#ffe1a9'));
  draw([[-4,50],[0,57],[5,49],[-4,50]],outline,outline);
  draw([[-14,-32],[14,-33],[13,-48],[-14,-49],[-14,-32]],outline,tint('#a04c42'));
  draw([[-6,29],[-5,-30],[6,-31],[6,31]],outline,tint('#f9cf6d'),1.3);c.restore()
 }
}
function flecks(c,w,h){
 const {rnd}=ink(c,322);
 for(let k=0;k<w*h*.17;k++){c.fillStyle=k%3?'#fff4cd55':'#69381129';c.fillRect(rnd()*w,rnd()*h,rnd()*3,.4+rnd())}
}
function star(x,y,z,size){
 const el=document.createElement('canvas');el.width=el.height=384;const c=el.getContext('2d');
 c.save();c.translate(192,192);c.scale(3,3);motif(c,2);c.restore();c.globalCompositeOperation='source-atop';flecks(c,384,384);
 const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;
 const shape=new T.Shape(silhouette.map(([u,v])=>new T.Vector2(u*size/58,-v*size/58)));
 const m=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.0014,bevelEnabled:false}),new T.MeshStandardMaterial({color:0xd39a49,roughness:.98}));
 const top=new T.Mesh(new T.PlaneGeometry(size*128/58,size*128/58),new T.MeshStandardMaterial({map,alphaTest:.22,roughness:1}));
 top.position.z=.00155;m.add(top);m.position.set(x,y,z);m.rotation.x=-Math.PI/2;scene.add(m);return m
}
const token=star(.508,.286,.473,.035);
const paperNote=solid(.514,.276,.488,.109,.003,.078,0xf1dcb2);paperNote.rotation.y=.28;
const snap=solid(.466,.281,.492,.074,.003,.058,0xfff2dc);snap.rotation.y=-.16;
// The same half-coloured sheet is in the box, the opening shot and the collection.
const sketch=document.createElement('canvas');sketch.width=840;sketch.height=476;
{
 const c=sketch.getContext('2d'),{draw,rnd}=ink(c,647);
 c.fillStyle='#f8edcf';c.fillRect(0,0,840,476);
 const line=(pts,color='#544c40',w=2)=>draw(pts,color,'',w);
 // Loose strokes clipped to each patch of colour, with gaps in the sails and water.
 function shade(pts,color,tilt=0){
  c.save();c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.closePath();c.clip();
  c.fillStyle=color+'33';c.fill();
  c.strokeStyle=color;c.lineCap='round';
  for(let i=0;i<2600;i++){
   const x=rnd()*880-30,y=rnd()*510-20,d=15+65*rnd();
   c.globalAlpha=.1+.38*rnd();c.lineWidth=.6+5*rnd();
   c.beginPath();c.moveTo(x,y);c.lineTo(x+d,y+tilt*d+rnd()*6);c.stroke()
  }
  c.restore()
 }
 const hills=[[44,291],[103,249],[167,275],[244,215],[327,267],[412,224],[535,275],[599,245],[634,265],[722,207],[795,257]];
 shade([...hills.slice(0,6),[466,300],[45,299]],'#779a93',-.32);line(hills,'#726952a0');
 line([[39,300],[417,296],[802,300]],'#80755e',1.4);
 for(let i=0;i<54;i++){
  const x=55+rnd()*654,y=314+rnd()*124;
  line([[x,y],[x+28,y-3],[x+48+rnd()*23,y]],x<435?'#367b90a0':'#94857076',1+rnd()*3)
 }
 shade([[63,303],[394,307],[520,350],[355,359],[485,384],[342,430],[57,422]],'#4a8b9b',-.02);
 const hull=[[224,309],[463,302],[589,291],[553,349],[485,367],[312,368],[264,354],[224,309]];
 shade(hull,'#246788',-.09);line(hull,'#4f4236',3);
 line([[245,323],[468,319],[574,306]],'#f8db9d',5);
 line([[404,301],[398,66],[407,76],[411,298]],'#664a36',3);
 const sail=[[386,90],[350,124],[301,188],[273,240],[260,286],[393,281],[386,90]];
 shade(sail,'#da9240',-.59);line(sail);
 line([[385,79],[315,139],[257,226],[242,284]],'#91836f66',1.7);
 line([[399,81],[280,285],[399,282]],'#99847788',1.4);
 line([[419,107],[424,278],[545,275],[476,183],[419,107]]);
 line([[424,93],[562,275],[418,279]],'#91836f99',1.6);
 shade([[423,125],[458,175],[422,208]],'#c16b4a',-.4);
 const flag=[[400,68],[330,51],[356,74],[334,91],[402,82],[400,68]];
 shade(flag,'#b0442e');line(flag);
 for(const [x,y] of [[180,123],[227,90],[667,154]])line([[x-22,y-6],[x-6,y],[x,y+9],[x+7,y-1],[x+23,y-7]],'#574834ae',2.5);
 for(let i=0;i<4;i++){const x=634+i*37;shade([[x,49],[x+30,53],[x+23,89],[x-7,85]],['#8bb7c1','#4c8999','#25657f','#32526d'][i],-.7)}
 c.font='24px KaiTi,serif';c.fillStyle='#655b48';c.fillText('用这个',655,127);line([[710,106],[720,92],[721,100]],'#72634d');
 flecks(c,840,476)
}
const sketchURL=sketch.toDataURL();
$('firstSketch').src=sketchURL;
function showSketch(){
 $('picture').src=sketchURL;$('picture').hidden=false
}
const memory=new T.CanvasTexture(sketch);memory.colorSpace=T.SRGBColorSpace;


paperNote.material.map=snap.material.map=timber;
function stationery(){
 const c=document.createElement('canvas');c.width=384;c.height=256;
 const g=c.getContext('2d');g.fillStyle='#ffedca';g.fillRect(0,0,384,256);
 for(let i=0;i<14000;i++){g.fillStyle=i%2?'#8d5a3423':'#fff9de80';g.fillRect(Math.random()*384,Math.random()*256,Math.random()*4,1)}
 g.strokeStyle='#aa644980';g.lineWidth=2;g.strokeRect(10,10,364,236);
 for(let i=45;i<235;i+=27){g.fillStyle='#81939766';g.fillRect(15,i,350,2)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
paperNote.material.map=stationery();
const dino=new T.Group();scene.add(dino);dino.position.set(.539,.281,.505);dino.rotation.y=-.48;
function clay(x,y,z,w,h,d,c){
 const m=new T.Mesh(new T.DodecahedronGeometry(1,1),new T.MeshStandardMaterial({map:timber,color:c,flatShading:true,roughness:1}));
 m.scale.set(w,h,d);m.position.set(x,y,z);dino.add(m);return m
}
clay(0,.02,0,.031,.021,.018,0x65999a);
clay(.022,.036,0,.011,.025,.011,0x72a7a8).rotation.z=-.28;
clay(.031,.057,0,.017,.013,.013,0x82b2a6);
for(const s of [-1,1]){
 clay(.027,.06,s*.011,.003,.003,.002,0x30251e);
 for(const x of [-.016,.014])clay(x,.008,s*.01,.007,.013,.007,0xe1b785)
}
for(let i=0;i<3;i++)clay(-.021+i*.012,.038-i*.0002,0,.006,.008,.005,0xedbc64);
for(const [x,y] of [[-.014,.02],[.002,.026],[.013,.018]])clay(x,y,-.016,.004,.004,.002,0xb4c47d);

const print=solid(.466,.283,.492,.065,.001,.044,0xffffff);print.material.map=memory;print.rotation.y=Math.PI-.16;

const dust=new T.BufferGeometry(),dots=[];
for(let i=0;i<280;i++)dots.push(Math.random()*1.3-.65,Math.random()*.8+.15,Math.random()*.95-.25);
dust.setAttribute('position',new T.Float32BufferAttribute(dots,3));
const dusts=new T.Points(dust,new T.PointsMaterial({color:0xffdf9e,size:.0016,transparent:true,opacity:.45,depthWrite:false}));scene.add(dusts);
const p=new V(),keys={},slot='attic-invite-2';
let leftBlank=false,perched=false,haul=null,chosen="",yaw,pitch,phase,active=false,modal=false,ready=false,near,step=0,reach=0,guide=false,saveData,door,hinge,opening=0,muted=false,ac,topFloor,climb,jump,velocity,elapsed=0,seen,boxOpen;
const pts=[
 [bx,.30,bz,'看帆船画',.235],
 [bx,.30,bz,'翻开纸箱',.235],
 [railX,.268,.16,'爬上木梯',.182],
 [-.19,.505,.402,'翻开画本',.21],
 [-.535,.55,.495,'拨动台灯',.252],
 [-.35,.455,.372,'拿起铅笔',.18],
 [railX,.462,.25,'沿木梯下去',.153],
 [-.225,.233,.64,'看看小门',.26],
 [.51,.16,.244,'展开纸团',.17],
 [-.222,.24,-.14,'看看木箱',.20],
 [.48,.26,.36,'翻翻纸箱',.21],
 [-.441,.475,.33,'查看颜料',.14],
 [-.017,.47,.45,'查看草稿',.144]
].map(([x,y,z,name,range],i)=>({x,y,z,name,range,up:[3,4,5,6,11,12].includes(i)}));
const tasks=['帆船画','绕过椅子，爬上纸箱','爬上木梯','翻开桌上的画本','打开台灯','拿铅笔拓印','选中拓印，回到画本','沿木梯下去','去小门使用门票','重看结局'];
function targetId(){
 if(topFloor&&phase>=7)return 6;
 if(!topFloor&&phase>=3&&phase<7)return 2;
 return [0,1,2,3,4,5,3,6,7,7][phase]
}
function goal(){if(perched)return phase===1?"找画里的纸星星":"跳下纸箱";return targetId()===2?tasks[2]:targetId()===6?tasks[7]:tasks[phase]}
const W=401,H=201,unit=.004;
const low=new Float32Array(W*H),high=new Float32Array(W*H);
const cell=(x,z)=>Math.round((x+.8)/unit)+W*Math.round((z+.1)/unit);
function stamp(geo,name){
 const pos=geo.attributes.position.array,ind=geo.index.array;
 if(name==='1'||name.includes('door'))return;
 for(let n=0;n<ind.length;n+=3){
  const a=ind[n]*3,b=ind[n+1]*3,c=ind[n+2]*3;
  const ymin=Math.min(pos[a+1],pos[b+1],pos[c+1]),y=Math.max(pos[a+1],pos[b+1],pos[c+1]);
  if(y<.131||ymin>.71)continue;
  const ground=ymin<.36,table=y>.449;
  if(!ground&&!table)continue;
  const x0=Math.max(0,Math.round((.8+Math.min(pos[a],pos[b],pos[c]))/unit)),x1=Math.min(W-1,Math.round((.8+Math.max(pos[a],pos[b],pos[c]))/unit));
  const z0=Math.max(0,Math.round((.1+Math.min(pos[a+2],pos[b+2],pos[c+2]))/unit)),z1=Math.min(H-1,Math.round((.1+Math.max(pos[a+2],pos[b+2],pos[c+2]))/unit));
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
   const i=z*W+x;
   if(ground)low[i]=Math.max(low[i],y);
   if(table)high[i]=Math.max(high[i],y)
  }
 }
}
function pad(src){
 const out=src.slice();
 for(let i=0;i<src.length;i++)if(src[i]){
  for(let j=-6;j<=6;j++)for(let k=-6;k<=6;k++){
   if(k*k+j*j>36)continue;
   const m=i+j*W+k;
   if(out[m]<src[i])out[m]=src[i]
  }
 }
 src.set(out)
}

function obstacles(root){
 root.traverse(o=>{
  if(!o.isMesh)return;
  const g=o.geometry.clone().applyMatrix4(o.matrixWorld);
  if(!o.name.includes('door'))bake(g);cutaway(o.material);stamp(g,o.name);g.dispose()
 });
 pad(low);pad(high)
}
const base=()=>topFloor?.445:.129;
function height(x,z){return Math.max(base(),(topFloor?high:low)[cell(x,z)]||0)}
function boundary(x,z){
 if(topFloor)return x>=-.628&&x<=.074&&z>=.267&&z<=.595&&!(x<-.466&&z>.442);
 return x>=-.66&&x<=.605&&z>=-.024&&z<=.483&&!(x>-.169&&x<-.003&&z>.118&&z<.275)
}
function free(x,z,from){
 if(!boundary(x,z))return false;
 const h=height(x,z);
 return h<=Math.min(base()+.091,Math.max(base()+.012,from+.002));
}
function walkable(x,z){
 return boundary(x,z)&&height(x,z)<=Math.min(base()+.091,p.y+jump+.015)
}
function slide(dx,dz){
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.003));
 for(let k=0;k<n;k++){
  if(walkable(p.x+dx/n,p.z))p.x+=dx/n;
  if(walkable(p.x,p.z+dz/n))p.z+=dz/n
 }
}
let buffer=0,grace=0;
function land(dt){
 const foot=p.y+jump;
 p.y=height(p.x,p.z);
 jump=Math.max(0,foot-p.y);
 if(jump<.001&&velocity<=0)grace=.11;else grace=Math.max(0,grace-dt);
 if(buffer>0&&grace>0){velocity=.64;buffer=grace=0}
 buffer=Math.max(0,buffer-dt);
 velocity-=2.03*dt;
 jump=Math.max(0,jump+velocity*dt);
 if(!topFloor&&p.z>.186&&p.x<.17&&p.y+jump>.245){jump=Math.max(0,.245-p.y);velocity=Math.min(0,velocity)}
 if(!jump)velocity=0
}
function closeTo(id){
 if(id===1)return perched||(!topFloor&&p.x>.395&&p.x<.558&&p.z>.265&&p.z<.33);
 if(perched)return false;
 const a=pts[id],d=Math.hypot(a.x-p.x,a.z-p.z);
 if(id===5)return Math.abs(p.x+.349)<.042&&p.z>.28&&p.z<.37;
 if(id===2)return p.z<.118&&Math.abs(p.x-railX)<.078&&d<.175;
 if(id===6)return Math.abs(p.x-railX)<.073&&p.z<.329;
 return d<=a.range
}
// Each step has a safe approach point on the correct side of the furniture.
const stops=[[-.306,.083],[.447,.277],[-.086,.07],[-.16,.274],[-.395,.31],[-.349,.308],[-.083,.28],[-.214,.461]];
let extras=false,auto=false,path=[],routeKey='',lastRoute='',corner=0;
function solve(id){
 const [tx,tz]=stops[id],q=[{x:p.x,z:p.z}],used=new Set();
 let end=q[0],best=Infinity;
 for(let i=0;i<q.length;i++){
  const a=q[i],d=Math.hypot(a.x-tx,a.z-tz);
  if(d<best){best=d;end=a}
  if(d<.011)break;
  for(const [x,z] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
   const u=a.x+x*.012,v=a.z+z*.012,key=Math.round(u*1000)*2000+Math.round(v*1000);
   const prev=height(a.x,a.z);if(used.has(key)||!free(u,v,prev)||!free(a.x,v,prev)||!free(u,a.z,prev))continue;
   used.add(key);q.push({x:u,z:v,prev:a})
  }
 }
 const list=[];
 for(let t=end;t.prev;t=t.prev)list.unshift(t);
 const out=[];
 for(let a=q[0],i=0;i<list.length;){
  let j=list.length-1;
  for(;j>i;j--){
   const b=list[j],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.004);
   let ok=true,prev=height(a.x,a.z);
   for(let k=1;k<=n;k++){
    const u=a.x+(b.x-a.x)*k/n,v=a.z+(b.z-a.z)*k/n;
    if(!free(u,v,prev)){ok=false;break}
    prev=height(u,v)
   }
   if(ok)break;
  }
  a=list[j];out.push({x:a.x,z:a.z});i=j+1
 }
 return out
}
const crumbs=Array.from({length:24},()=>{
 const m=new T.Mesh(new T.OctahedronGeometry(.004),new T.MeshBasicMaterial({color:0xffdd83}));m.visible=false;scene.add(m);return m
});
const rim=new V(.457,.286,.39);
function mount(){
 stopTalk();
 auto=guide=false;clearKeys();velocity=jump=buffer=grace=0;
 haul={from:p.clone(),to:perched?new V(.447,.129,.28):rim,time:0,down:perched,angle:yaw};
}
function route(){
 if(haul)return;
 if(perched&&active&&!modal&&!film)return phase===1?box():mount();
 if(!active||modal||haul||climb||film)return;if(phase===9){if(opening===1)finish();return}
 if(near===targetId()){interact();return}
 auto=!auto;routeKey='';guide=false;clearKeys()
}
function direct(dt,walking,dist){
 const id=targetId(),target=pts[id],key=id+'-'+topFloor;
 if(dist)auto=guide=false;
 const here=closeTo(id);
 if(walking&&(key!==routeKey||(!auto&&Math.hypot(p.x-lastRoute.x,p.z-lastRoute.z)>.038))){
  routeKey=key;lastRoute=p.clone();path=here?[]:solve(id)
 }
 if(walking&&auto&&path.length){
  const a=path[0],dx=a.x-p.x,dz=a.z-p.z,d=Math.hypot(dx,dz);
  const t=Math.min(1,dt*.206/Math.max(.00001,d));
  const ox=p.x,oz=p.z;
  slide(dx*t,dz*t);step+=dt*12;
  if(d>.001&&p.x===ox&&p.z===oz){auto=false;routeKey='';return}
  if(t===1)path.shift();
 }
 if(walking&&(auto||guide)){
  const a=path[0]||target;
  const ang=Math.atan2(a.x-p.x,a.z-p.z)-yaw;
  const da=Math.atan2(Math.sin(ang),Math.cos(ang));
  const desired=topFloor?.57:id===1&&!path.length?.52:.285;
  yaw+=da*Math.min(1,dt*9);pitch+=(desired-pitch)*dt*7;
  if(Math.abs(da)<.025&&Math.abs(desired-pitch)<.024){guide=false;if(!path.length)auto=false}
 }
 for(const m of crumbs)m.visible=false;
 if(!walking||phase===9||here)return;
 let n=0,a=p;
 for(const b of path){
  const count=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.04);
  for(let j=1;j<=count&&n<crumbs.length;j++){
   const m=crumbs[n++];m.visible=true;m.position.set(a.x+(b.x-a.x)*j/count,p.y+.007,a.z+(b.z-a.z)*j/count);m.scale.setScalar(1+.22*Math.sin(elapsed*5-n))
  }
  a=b
 }
}
function reset(){leftBlank=false;stride=restTime=turn=travel=walkPhase=softLand=0;wasAir=false;perched=false;haul=null;chosen='';radius=.29;raised=0;extras=false;auto=guide=false;routeKey="";
 p.set(-.2,.129,-.012);yaw=1.55;pitch=.285;phase=1;buffer=grace=0;step=opening=jump=velocity=0;
 seen=[];boxOpen=guide=topFloor=climb=false;
}
reset();
try{saveData=JSON.parse(localStorage.getItem(slot))}catch{}
function save(){
 if(art)return;
 if(climb||haul)return;
 saveData={x:p.x,z:p.z,yaw,pitch,phase,topFloor,seen,boxOpen,perched,leftBlank};
 try{localStorage.setItem(slot,JSON.stringify(saveData))}catch{}
}
function clearKeys(){for(const k in keys)keys[k]=false}
function tone(n){
 if(muted||!window.AudioContext)return;
 ac??=new AudioContext();ac.resume();
 const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=n;
 g.gain.setValueAtTime(.055,ac.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+1.3);
 o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+1.4);
}
function say(text){
 clearTimeout(say.timer);$('intro').textContent=text;say.timer=setTimeout(()=>$('intro').textContent='',3800);
}
function message(title,body,label='收起',done,pic=false,opts={}){
 auto=false;clearKeys();say('');stopTalk();if(title in dialogue)talk(dialogue[title]);$('prompt').style.display='none';modal=true;$('dialog').style.display='grid';$('picture').hidden=!pic;
 $('kind').textContent=active?(perched?'阁楼　／　纸箱上':topFloor?'阁楼　／　书桌上':'阁楼　／　地板上'):'未完成　／　序章';
 $('title').textContent=title;$('body').textContent=body;$('next').textContent=label;
 $('choices').replaceChildren();document.querySelector('article').scrollTop=0;
 const close=()=>{stopTalk();$('dialog').classList.remove('spread');modal=false;$('dialog').style.display='none'};
 $('next').onclick=()=>{close();done?.()};
 for(const [name,fn] of Object.entries(opts)){
  const b=document.createElement('button');b.textContent=name;b.onclick=()=>{close();fn()};$('choices').append(b)
 }
}
let film=null;
const scriptLines=["这张画啊，我当时还挺喜欢的。","那会儿忙着考试，想着考完了再画。","未完成博物馆？我还给它画了扇门。","哎？我怎么变这么小了？","那是我的旧纸箱！","这艘船的帆，我改了好多遍。","这颗星星，是我夹在画本里的书签。","慢点，别踩空了。","我还给自己画了张门票？","拿铅笔蹭一蹭试试。","小船，铅笔，还有星星！","就拿这张票去试试吧。","原来入口在桌子底下。","我想把这张画，就这么挂起来。","我去看看那个纸箱。","还好有架小梯子。","等一下，我再看看那几个印子。"];
let voiceOn=true,voiceNode=null;
try{voiceOn=localStorage.getItem('attic-voice')!=='off'}catch{}
let lastCue=-1;
function stopTalk(clear=true){
 if(voiceNode){voiceNode.onended=null;voiceNode.stop();voiceNode=null}
 if(clear){$('spoken').hidden=true;lastCue=-1}
}
function talk(i){
 stopTalk();lastCue=i;
 if(!film){$('spoken').textContent=scriptLines[i];$('spoken').hidden=false}
 if(!voiceOn||!window.atticSpeech||!window.AudioContext)return;
 try{
  ac??=new AudioContext();ac.resume();
  const raw=atob(window.atticSpeech[i]),buf=ac.createBuffer(1,raw.length/2,24000);
  const out=buf.getChannelData(0);
  for(let k=0;k<out.length;k++)out[k]=((raw.charCodeAt(2*k)|(raw.charCodeAt(2*k+1)<<8))<<16)/2147483648;
  const node=ac.createBufferSource();node.buffer=buf;
  const gain=ac.createGain();gain.gain.value=1.23;
  node.connect(gain);gain.connect(ac.destination);
  voiceNode=node;node.onended=()=>{if(voiceNode===node)voiceNode=null};node.start()
 }catch{voiceNode=null}
}
function switchVoice(){
 voiceOn=!voiceOn;try{localStorage.setItem('attic-voice',voiceOn?'on':'off')}catch{}
 stopTalk(false);$('sound').textContent=voiceOn?'声':'静';$('sound').title=voiceOn?'关闭对白':'开启对白';
 if(voiceOn&&lastCue>=0)talk(lastCue)
}
$('spoken').onclick=()=>{if(lastCue>=0){if(!voiceOn)switchVoice();else talk(lastCue)}};
$('sound').onclick=switchVoice;$('sound').textContent=voiceOn?'声':'静';
const dialogue={'椅子旁的纸箱':5,'画里的纸星星':6,'画本的最后一页':8,'灯亮了':9,'拓出来了':10,'第一张门票':11,'桌下的检票口':12,'第一件展品':13,'顺序不太对':16};
const shots=[0,4,8,12,15].map((t,i)=>[t,scriptLines[i],330+i*30]);
function beginFilm(){if(window.AudioContext){ac??=new AudioContext();ac.resume()}
 film={t:0,shot:-1};$('cinema').hidden=false;$('hud').style.display='none';clearKeys();
}
function endFilm(skip){
 if(!film)return;stopTalk();
 if(skip){p.set(-.2,.129,-.012);yaw=1.55;pitch=.285}
 film=null;clearKeys();drag=null;routeKey='';$('cinema').hidden=true;$('hud').style.display='block';save();talk(14)
}
$('skip').onclick=()=>endFilm(true);
function sequence(dt){
 fadeDepth.value=0;const f=film;f.t+=dt;
 const t=f.t,idx=shots.findLastIndex(s=>s[0]<=t);
 if(idx!==f.shot){talk(idx);f.shot=idx;tone(shots[idx][2]);$('subtitle').textContent=shots[idx][1]}
 const u=clamp((t-shots[idx][0])/4,0,1);
 const part=t%4;
 const sheet=$('firstSketch');
 sheet.hidden=idx!==0;
 if(!idx)sheet.style.transform='translate(-50%,-50%) rotate('+(-5+u*3)+'deg) scale('+(1.06-.12*u)+')';
 $('cut').style.opacity=t<12.5?String(Math.max(0,1-Math.min(part,4-part)*3.3)):0;
 $('line').style.width=Math.min(100,t/18*100)+'%';
 for(const m of crumbs)m.visible=false;
 token.visible=dino.visible=snap.visible=print.visible=paperNote.visible=true;hinge.rotation.y=.87;glow.intensity=.26;
 avatar.visible=shadow.visible=false;
 if(t<12){
  camera.fov=camera.aspect<1?70:55;camera.near=idx===1?.31:.006;camera.zoom=idx===1&&camera.aspect>1.2?1.27:1;camera.updateProjectionMatrix();
  if(idx===0){camera.position.set(-.055-.095*u,.633-.048*u,.041);camera.lookAt(-.217,.518,.391)}
  if(idx===1){camera.position.set(.45+.105*u,.684-.045*u,.235);camera.lookAt(.505,.25,.49)}
  if(idx===2){camera.position.set(-.245+.045*u,.212+.018*u,.286+.102*u);camera.lookAt(-.234,.23,.68)}
 }else{
  const w=clamp((t-14.6)/1.45,0,1);
  p.set(-.298+.098*w,.129,-.012);
  yaw=.42+1.13*clamp((t-13.2)/1.5,0,1);pitch=.13+.285*clamp((t-12)/4,0,1);
  if(w>0&&w<1)step=14*w;
  follow(dt,w>0&&w<1);
 }
 if(t>=18)endFilm(false);
}
function start(resume){
 if(!ready)return;reset();
 if(resume&&saveData){
  const s=saveData;leftBlank=!!s.leftBlank;topFloor=s.topFloor;phase=Math.max(1,s.phase);
  if(s.perched){perched=true;p.copy(rim);yaw=s.yaw;pitch=.6;seen=s.seen;boxOpen=true}
  else if(boundary(s.x,s.z)&&height(s.x,s.z)<=base()+.09){p.set(s.x,height(s.x,s.z),s.z);yaw=s.yaw;pitch=clamp(s.pitch,.18,.72);seen=s.seen;boxOpen=s.boxOpen;opening=phase===9?1:0}else reset()
 }
 active=true;$('cover').style.display='none';$('hud').style.display='block';
 say('');
 reach=.72;paperState();bag();save();if(!resume)beginFilm();else {tone(330);if(phase===1&&!perched)talk(14)}
}
function pause(){auto=false;
 if(!active||modal||haul||climb||film)return;
 stopTalk();save();clearKeys();active=false;$('hud').style.display='none';$('cover').style.display='flex';
 $('continue').hidden=false;$('start').textContent='重新开始';
}
function advance(i){stopTalk();chosen='';phase=i;paperState();bag();save();tone(520);guide=true}
function ladder(){auto=false;
 clearKeys();guide=false;velocity=jump=buffer=grace=0;
 climb={from:p.clone(),time:0,yaw,pitch};talk(topFloor?7:15);
}
function previewBox(){
 fadeDepth.value=0;const lens=new T.PerspectiveCamera(39,1.6,.31,2);
 lens.position.set(.502,.668,.235);lens.lookAt(.505,.245,.487);
 const pic=document.createElement('canvas');pic.width=720;pic.height=450;
 const w=Math.min(canvas.width,canvas.height*1.6),h=w/1.6;
 const old=avatar.visible;avatar.visible=false;
 r.setViewport(0,0,w/r.getPixelRatio(),h/r.getPixelRatio());illustrate(lens,w,h);
 pic.getContext('2d').drawImage(canvas,0,canvas.height-h,w,h,0,0,720,450);
 r.setViewport(0,0,innerWidth,innerHeight);avatar.visible=old;
 $('picture').hidden=false;$('picture').src=pic.toDataURL()
}
function box(){
 if(!perched)return;
 boxOpen=true;save();
 const opts={
 '看看半只恐龙':()=>{if(!seen.includes(10))seen.push(10);save();message('纸箱里的半只恐龙','肚子上还露着一块报纸。尾巴那截我一直没粘上去。','再翻翻',box)},
  '看看帆船画':()=>{if(!seen.includes(13))seen.push(13);save();message('改了好几遍的帆','帆原来画得太小了。橡皮擦得太使劲，纸都快破了。\n\n右上角这几块蓝，是我拿来试海水颜色的。','再翻翻',box);showSketch()},
  '翻过考试安排表':()=>{if(!seen.includes(14))seen.push(14);save();message('考试安排表','周一考数学，周二考英语。背面是我写的。\n\n“考完就把海涂完。”\n\n后来放暑假，我跑去做船模了。','再翻翻',box)},
  '拿起纸星星':()=>{advance(2);message('画里的纸星星','这颗星星原来夹在我画船的那一页。那天要复习，我把笔一搁，就没再翻开过。\n\n画本还在桌上。跳下纸箱，顺着木梯上去看看。','收好书签');showSketch()}
 };
 if(phase===1){const first=opts["拿起纸星星"];delete opts["拿起纸星星"];message("椅子旁的纸箱","一张没涂完的帆船画压在考试安排表底下。纸角露出半颗黄星星。","先放下",null,false,{"拿起纸星星":first,...opts});previewBox();return}
 if(phase===0)delete opts['拿起纸星星'];if(phase>=2)delete opts['拿起纸星星'];
 message('椅子旁的纸箱','帆船画、考试安排表，还有那只没做完的纸恐龙。','先放下',null,false,opts);previewBox()
}
function ticket(n,rubbing=false){
 const el=document.createElement('canvas');el.width=700;el.height=268;const c=el.getContext('2d');
 const {draw,rnd}=ink(c,408);
 const g=c.createRadialGradient(335,126,55,335,126,389);g.addColorStop(0,'#fff1cb');g.addColorStop(1,'#dab378');c.fillStyle=g;c.fillRect(0,0,700,268);
 for(let j=0;j<2;j++){const t=9+j*6;draw([[t+8,t],[685,t+2],[690-t/2,252],[t,258-j*5],[t+2,t+4]],'#995433','',j?1:2)}
 c.save();c.translate(350,46);c.fillStyle='#763c27';c.textAlign='center';c.font='bold 31px KaiTi,serif';
 [...'未完成博物馆'].forEach((v,i)=>{c.save();c.translate((i-2.5)*37,rnd()*3);c.rotate((rnd()-.5)*.12);c.fillText(v,0,0);c.restore()});c.restore();
 c.fillStyle='#905632';c.font='21px KaiTi,serif';c.fillText('入 场 券',39,47);c.fillText('№ 001',578,47);
 for(let j=0;j<3;j++){
  c.save();c.translate(126+224*j,134);c.rotate([-.09,.04,.09][j]);
  const ring=[];
  for(let k=0;k<=60;k++){const a=k*Math.PI/30;ring.push([Math.cos(a)*(74+rnd()*2),Math.sin(a)*(74+rnd()*2)])}
  draw(ring,j>=n?'#bb9868':rubbing?'#7c7669':['#3b7979','#b56a49','#ac772d'][j],'',2);
  if(j<n)motif(c,j,rubbing);
  c.restore()
 }
 for(const x of [238,462])for(let y=67;y<220;y+=13)draw([[x,y],[x+1,y+6]],'#b78955','',1.6);
 draw([[33,229],[78,224],[102,228],[170,224],[227,229],[270,224],[371,229],[466,223],[559,229],[667,224]],'#477575','',2.5);
 for(let i=0;i<26;i++){const x=42+i*24;draw([[x,241],[x+7,238],[x+15,242]],'#b37049','',1.4)}
 flecks(c,700,268);return el
}
function thumbnail(i){
 const cv=document.createElement('canvas');cv.width=200;cv.height=180;const c=cv.getContext('2d');
 c.translate(100,90);c.rotate(-.12);
 if(i===7){c.scale(1.38,1.38);motif(c,2)}
 else{
 const {draw}=ink(c,97);draw([[-90,-53],[89,-53],[89,56],[-90,56],[-90,-53]],'#624028',i===6?'#efc784':'#fff2d7',5);
 if(i===6){draw([[-65,-36],[64,-36],[63,36],[-66,36],[-65,-36]],'#a85432','',4);c.scale(.59,.59);if(!leftBlank)motif(c,2);else draw(silhouette,'#976c43','',3)}
 else for(let j=0;j<3;j++){c.save();c.translate((j-1)*55,0);c.scale(.42,.42);motif(c,j,true);c.restore()}
 }
 return '<img width="100%" height="100%" alt="" src="'+cv.toDataURL()+'">'
}
function showTicket(n){
 $('picture').hidden=false;$('picture').src=ticket(n).toDataURL()
}
// Binding the original attic pencil. Coordinates are in scene space.
let art=null, pencil, gripBones, page, pageMap, reveal, blankSheet, pencilNoise, rubGain;
const tipRest=new V(-.394,.452,.390),axisRest=new V(.081,-.004,-.022).normalize();
const gripLength=.043,gripRest=tipRest.clone().addScaledVector(axisRest,gripLength);
const onPaper=(x,z,extra=0)=>new V(x,.505+(z-.41)*.218+extra,z);
const surface=onPaper(-.252,.417,.0012),rw=.087,rh=.0333;
const landing=new V(-.346,.445,.354);
const axisLift=new V(-.49,.84,.23).normalize();
function bindPen(root){
 pencil=new T.Group();scene.add(pencil);pencil.position.copy(tipRest);
 pencil.attach(root.getObjectByName('pen'));
 const at=n=>avatar.getObjectByName('Right_'+n);
 gripBones=[at('UpperArm'),at('LowerArm'),at('Hand')];
 const geo=new T.PlaneGeometry(rw,rh);
 const xy=geo.attributes.position;
 for(let i=0;i<xy.count;i++)xy.setXYZ(i,-xy.getX(i),xy.getY(i)*.218,xy.getY(i));
 geo.computeVertexNormals();
 blankSheet=ticket(0);reveal=ticket(3,true);
 const sheet=document.createElement('canvas');sheet.width=700;sheet.height=268;
 pageMap=new T.CanvasTexture(sheet);pageMap.colorSpace=T.SRGBColorSpace;
 pageMap.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy());
 page=new T.Mesh(geo,new T.MeshStandardMaterial({map:pageMap,roughness:.98}));
 page.position.copy(surface);scene.add(page);page.visible=false;
}
function paperState(){
 if(!page)return;
 page.visible=phase>=5;
 pageMap.image.getContext('2d').drawImage(phase>5?reveal:blankSheet,0,0);
 pageMap.needsUpdate=true;
}
function aimBone(bone,from,to,strength){
 const parent=bone.parent.getWorldQuaternion(new T.Quaternion());
 const q=new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize());
 const end=parent.clone().invert().multiply(q).multiply(parent).multiply(bone.quaternion);
 bone.quaternion.slerp(end,strength);bone.updateWorldMatrix(false,true)
}
const where=o=>o.getWorldPosition(new V());
function reachFor(target,mix){
 if(mix<=0)return;
 const [arm,fore,wrist]=gripBones;
 arm.updateWorldMatrix(true,true);
 const a=where(arm),b=where(fore),c=where(wrist);
 const l=a.distanceTo(b),m=b.distanceTo(c)+.0054;
 const ray=target.clone().sub(a),d=clamp(ray.length(),Math.abs(l-m)+.00001,l+m-.00001);
 ray.normalize();
 const span=(l*l-m*m+d*d)/(2*d);
 const pole=new V(-1,-.48,-.82).applyAxisAngle(upAxis,yaw);
 pole.addScaledVector(ray,-pole.dot(ray)).normalize();
 const elbow=ray.clone().multiplyScalar(span).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-span*span)));
 aimBone(arm,b.sub(a),elbow,mix);
 const joint=where(fore);
 aimBone(fore,where(wrist).sub(joint),target.clone().sub(joint),mix)
}
function placePen(tip,axis,weight){
 pencil.position.copy(tip);pencil.quaternion.setFromUnitVectors(axisRest,axis);
 reachFor(tip.clone().addScaledVector(axis,gripLength).add(new V(-.002,.001,-.006)),weight)
}
function pencilSound(value){
 if(!ac||muted)value=0;
 if(!pencilNoise&&value>0){
  const b=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),data=b.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  pencilNoise=ac.createBufferSource();pencilNoise.buffer=b;pencilNoise.loop=true;
  const filter=ac.createBiquadFilter();filter.type='bandpass';filter.frequency.value=2500;filter.Q.value=.8;
  rubGain=ac.createGain();rubGain.gain.value=0;pencilNoise.connect(filter).connect(rubGain).connect(ac.destination);pencilNoise.start()
 }
 if(rubGain){const t=ac.currentTime;rubGain.gain.cancelScheduledValues(t);rubGain.gain.setTargetAtTime(value*.045,t,.018);rubGain.gain.setTargetAtTime(0,t+.07,.026)}
}
function rub(){
 if(art)return;
 auto=guide=false;clearKeys();drag=null;near=null;buffer=jump=velocity=0;
 stopTalk();say('');save();paperState();clearTimeout(say.timer);
 art={time:0,from:p.clone(),startYaw:yaw,oldPitch:pitch,oldCamera:camera.position.clone(),oldRot:camera.quaternion.clone(),oldFov:camera.fov,
  aim:new T.Vector2(126,134),tip:new T.Vector2(126,134),points:[0,0,0],complete:0,bend:0,hold:0,leaving:0,down:false};
 for(const m of crumbs)m.visible=false;
 $('hud').style.display='none';$('pad').hidden=false;
 $('gesture').textContent='拿起铅笔…';$('count').textContent='0 / 3';
}
function showStroke(d,a,b){
 if(a.distanceTo(b)<.35||d.complete)return;
 const c=pageMap.image.getContext('2d');
 c.save();c.lineCap='round';c.lineWidth=49;c.strokeStyle='#66544624';
 c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
 const steps=Math.ceil(a.distanceTo(b)/11);
 for(let i=1;i<=steps;i++){
  const q=a.clone().lerp(b,i/steps);
  c.save();c.beginPath();c.ellipse(q.x,q.y,30,21,-.3,0,7);c.clip();c.drawImage(reveal,0,0);
  c.lineWidth=1;c.strokeStyle='#6554423a';
  for(let n=0;n<7;n++){const y=q.y+(Math.random()-.5)*44;c.beginPath();c.moveTo(q.x-28,y+7);c.lineTo(q.x+28,y-8);c.stroke()}
  c.restore();
  for(let n=0;n<3;n++){
   if(d.points[n]>=85||Math.hypot(q.x-126-n*224,q.y-134)>82)continue;
   d.points[n]+=a.distanceTo(b)/steps;
   if(d.points[n]>=85){
    c.save();c.beginPath();c.arc(126+224*n,134,81,0,7);c.clip();c.drawImage(reveal,0,0);c.restore();tone([330,415,523][n])
   }
  }
 }
 c.restore();pageMap.needsUpdate=true;
 const got=d.points.filter(v=>v>=85).length;
 $('count').textContent=got+' / 3';
 if(got===3){
  d.complete=d.time;d.down=false;pencilSound(0);talk(10);$('gesture').textContent='拓印收好了';
  pageMap.image.getContext('2d').drawImage(reveal,0,0);
 }
}
function readPointer(e){
 const rc=canvas.getBoundingClientRect();
 const screen=new T.Vector2(2*(e.clientX-rc.left)/rc.width-1,1-2*(e.clientY-rc.top)/rc.height);
 const ray=new T.Raycaster();ray.setFromCamera(screen,camera);
 const point=ray.ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(new V(0,1,-.218).normalize(),surface),new V());
 if(point)art.aim.set(clamp(350-(point.x-surface.x)*700/rw,34,666),clamp(134-(point.z-surface.z)*268/rh,48,220))
}
function leavePage(){
 if(!art||art.leaving)return;
 if(art.time<2.5&&!art.complete){finishPage();return}
 art.leaving=art.time;art.down=false;art.returnFrom=p.clone();pencilSound(0)
}
function finishPage(){
 const done=art.complete;
 if(art.pointer!==undefined&&canvas.hasPointerCapture(art.pointer))canvas.releasePointerCapture(art.pointer);
 p.copy(art.from);yaw=art.startYaw;pitch=art.oldPitch;jump=velocity=0;
 art=null;pencil.position.copy(tipRest);pencil.quaternion.identity();clearKeys();pencilSound(0);
 $('pad').hidden=true;$('hud').style.display='block';shadow.rotation.x=-Math.PI/2;
 if(done){advance(6);say('选中拓印，回画本看看那张票。')}
 else{stopTalk();say('再按 E 可以拿起笔。')}
 routeKey='';near=null;guide=true;paperState();save()
}
function work(dt){
 const d=art;
 d.time+=dt;elapsed+=dt;
 const t=d.time;
 if(d.complete&&!d.leaving&&t-d.complete>2.55)leavePage();
 const out=d.leaving?d.time-d.leaving:0;
 const clock=out?Math.max(0,2.55-out*1.42):Math.min(t,2.55);
 const approach=ease(clock,0,.65),take=ease(clock,1.22,1.81),leap=ease(clock,1.82,2.53);
 const down=ease(clock,.67,1.21)*(1-take),bound=Math.sin(leap*Math.PI);
 const writing=t>2.54&&!d.complete&&!out;
 if(writing){
  $('gesture').textContent=matchMedia('(pointer:coarse)').matches?'在三个圆圈上来回涂':'按住拖动，涂出三个图案　·　也可按住空格';
  const keysDown=keys.space||keys.e;
  if(keysDown){
   const n=d.points.findIndex(v=>v<85);d.aim.set(126+n*224+Math.sin(t*11)*58,134+Math.cos(t*8)*42)
  }
  const was=d.tip.clone();const delta=d.aim.clone().sub(was).clampLength(0,dt*880);d.tip.add(delta);
  if(d.down||keysDown){
   showStroke(d,was,d.tip);
   if(delta.length()>1.2)pencilSound(Math.min(1,delta.length()/(dt*420)))
  }
 }
 const marker=onPaper(surface.x+(350-d.tip.x)*rw/700,surface.z+(134-d.tip.y)*rh/268,.0017);
 const stance=onPaper(clamp(marker.x+.020,-.275,-.195),marker.z-.030,.001);
 if(out)stance.copy(d.returnFrom);
 const end=d.complete?ease(t-d.complete,.19,.91)*(1-ease(t-d.complete,2.16,2.54)):0;

 const motion=stance.x-p.x;
 d.shuffle=writing?Math.min(1,Math.abs(motion)/(dt*.068)):0;
 d.phase=(d.phase||0)+Math.abs(motion)*205*d.shuffle;
 stance.z-=end*.011;stance.y-=end*.002;

 p.lerpVectors(d.from,landing,approach).lerp(stance,leap);
 jump=.046*bound;
 yaw=d.startYaw+Math.atan2(Math.sin(-d.startYaw),Math.cos(d.startYaw))*approach;
 yaw-=.56*leap;
 pitch=.62;
 if(!writing&&!d.complete)$('gesture').textContent=out?'放回铅笔…':clock>1.78?'跳上画本…':'拿起铅笔…';
 const press=writing&&(d.down||keys.space||keys.e);
 d.touch=(d.touch||0)+((press?1:0)-(d.touch||0))*(1-Math.exp(-dt*22));
 d.hold=take;d.bend=1.26*down+leap*(.55+.11*d.touch-.47*end)+.2*Math.sin(Math.PI*take);
 follow(dt,clock<.58);
 shadow.rotation.x=-Math.PI/2-.215*leap;
 const axis=axisRest.clone().lerp(axisLift,take).normalize();
 const activeAxis=new V(-.125+(marker.x-surface.x)*.7,.98,-.012+.056*d.touch).normalize();
 axis.lerp(activeAxis,leap).normalize();
 const readyGrip=p.clone().add(new V(-.020,.057+jump,.020));
 const tip=gripRest.clone().lerp(readyGrip,take).addScaledVector(axis,-gripLength);
 marker.y+=.003*(1-d.touch)+end*.012;
 tip.lerp(marker,leap);tip.y+=jump*leap;
 placePen(tip,axis,ease(clock,.7,1.18));
 const camMix=ease(clock,0,.88);

 const center=new V(-.353,.489,.365).lerp(surface.clone().add(new V(.008,.023,-.008)),leap);
 center.y+=.054*bound;
 const eye=new V(-.095,.084,-.113).lerp(new V(-.074,.14,-.092),leap);
 const coverFov=2*Math.atan(.072/(.172*Math.min(1.15,camera.aspect)))*180/Math.PI;
 const fov=T.MathUtils.lerp(Math.max(49,coverFov),Math.max(42,coverFov),leap)+bound*13;
 camera.position.copy(center).add(eye);camera.lookAt(center);
 camera.position.lerp(d.oldCamera,1-camMix);
 camera.quaternion.slerp(d.oldRot,1-camMix);
 camera.fov=T.MathUtils.lerp(d.oldFov,fov,camMix);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 if(out>1.8){jump=0;finishPage()}
}
$('leavePage').onclick=leavePage;
function releaseStroke(){if(art){art.down=false;pencilSound(0)}}
canvas.onpointerup=canvas.onpointercancel=releaseStroke;


function puzzle(sequence=[]){
 const answer=['小船','铅笔'];
 function issue(blank){
  leftBlank=blank;advance(7);
  message('第一张门票',blank?'最后一格我没贴。星星还夹在画本里，下次一翻就能找到这页。\n\n去桌下那扇小门试试。':'最后一格正好贴下这颗星星。帆船画还差半片海，先照原样收着吧。\n\n去桌下那扇小门试试。','收好门票');
  showTicket(blank?2:3)
 }
 function pick(item){
  if(item!==answer[sequence.length]){tone(151);message('顺序不太对','纸上从左往右，先是小船，接着是铅笔。','再试一次',()=>puzzle(sequence));return}
  tone(392+sequence.length*90);puzzle([...sequence,item])
 }
 if(sequence.length===2){
  message('最后一格','星星还在我手里。要不，留一格空着？','再想想',null,false,{'留白，把星星夹回画本':()=>issue(true),'贴上纸星星':()=>issue(false)});
 }else{
  message('画本里的门票','拓印上有三个图案。先试试左边两个，从左往右盖。','再看看',null,false,Object.fromEntries(['铅笔','小船'].map(s=>[s,()=>pick(s)])))
 }
 showTicket(sequence.length)
}
function interact(){
 if(!active||modal||haul||climb||film||phase===9&&opening<1)return;if(near==null){route();return}
 reach=1;guide=false;tone(370);
 if(!seen.includes(near))seen.push(near);save();
 switch(near){
 case 15:return mount();
 case 1:return perched?box():mount();
 case 2:if(phase<2)return message('模型梯','上面是我的画本。先去纸箱找找。','看看附近',()=>guide=true);
 if(phase===2)advance(3);return ladder();
 case 3:if(phase===3){advance(4);return message('画本的最后一页','“未完成博物馆”\n下面画了几间屋子。第一间挂着我那张船，海也只涂了一半。\n\n旁边夹着张空门票。纸上好像有印子，开灯看看。','去开灯')}
 if(phase===6){
 if(!chosen)return say('点物品栏的拓印或纸星星，再按 E');
 return message('未完成博物馆','小船、铅笔、星星。原来当时我想把画到一半的东西都摆进来，连画画用的铅笔也算。','先收好',null,false,{'对照拓印盖章':()=>puzzle()})
 }
 return message('摊开的画本',phase>=7?'票收好了。去桌子底下试试吧。':phase===4?'有点暗。台灯开关在窗边。':'顺着纸面轻轻涂一遍，应该能看清了。');
 case 4:if(phase===4){advance(5);talk(9);return}
 return message('台灯',phase<4?'灯下摊着我的画本。':'灯罩上还粘着一小块双面胶。');
 case 5:if(phase===5)return rub();
 return message('短铅笔','上面两排小牙印。小时候一想不出来画什么，我就咬笔头。');
 case 6:return ladder();
 case 7:if(phase<8)return message('门上的小缝','缝刚好能塞进一张纸。旁边写着“凭票入场”。','继续找',()=>guide=true);
 if(phase===9)return finish();
 if(chosen!=='门票')return say('点物品栏的门票，再按 E');
 return message('桌下的检票口','门上有个小口，刚好这么宽。我把票往里送了一点，里面咔哒响了一声。','投入门票',()=>advance(9));
 case 8:return message('揉皱的纸团','“今天做恐龙。胶水挤多了，报纸一直粘手。尾巴明天再做。”');
 case 9:return message('旧木箱','侧面写着“我的东西，别扔”。底下又加了两个感叹号。');
 case 10:return message('纸箱里的半只恐龙','尾巴没装，肚子上还露着一块旧报纸。尾巴那截我一直没粘上去。');
 case 11:return message('蓝颜料','这瓶蓝偏绿。我又兑了点白，才调出画上那个颜色。');
 case 12:return message('几张草稿','画到一半的船，没寄的信，还有一张去青海的路线图。车次都查好了，实习排班一出，又没去成。');
 }
}
function finish(){
 const arrival=leftBlank?'票上空着一格，门还是开了。':'检票口咔哒一响，门开了。';
 message('第一件展品',arrival+'\n门口挂着我的画，海还只涂了一半。\n\n我还记得，调出第三种蓝的时候，我高兴了好半天。','回到标题',pause);
 $('kind').textContent='未完成博物馆　／　序章结束';showSketch()
}
const paper=document.createElement('canvas');paper.width=paper.height=380;
const pc=paper.getContext('2d');
for(let i=0;i<85000;i++){
 pc.fillStyle=Math.random()<.6?'#582f0c0a':'#fffef629';pc.fillRect(Math.random()*380,Math.random()*380,Math.random()*2,.9);
}
for(let i=0;i<370;i++){pc.fillStyle='#602b1419';pc.fillRect(Math.random()*380,Math.random()*380,Math.random()*5,.9)}
document.documentElement.style.setProperty('--fiber','url('+paper.toDataURL()+')');
const objects=[
 ['帆船画','考完试再画。那张画后来放哪儿了？','M10 22L83 11 91 65 18 78Z M19 30L78 21 83 55 24 64Z M27 60L41 40 53 50 64 36 80 55'],
 ['旧纸箱','绕过高背椅，在箱沿按空格爬上去，再按 E 找纸星星。','M18 34L56 22 85 32 47 49Z M18 34L7 46 34 62 47 49 58 60 95 45 85 32 M18 53L19 69 48 84 83 69 85 50 M48 53V84 M20 34L14 23 30 20 M72 26L85 19 85 31 M34 39L26 14 34 11 44 36 M46 37L51 13 72 17 68 36 M58 27L63 23 68 30'],
 ['木梯','回到书桌前，爬上靠在桌边的小木梯。','M14 72L44 7 49 9 19 75Z M54 80L76 14 81 16 59 83Z M43 17L74 23 73 27 41 21Z M36 32L69 38 68 42 34 36Z M30 45L64 51 63 55 28 49Z M23 60L59 66 58 70 21 64Z'],
 ['画本','翻开桌上摊着的画本，看看那页凹印。','M8 25Q31 13 50 28Q66 16 89 20L94 66Q69 63 51 75Q29 64 6 72Z M50 28L51 75 M10 66Q25 60 46 68 M55 68Q70 57 89 61 M16 34Q28 27 43 34 M17 42L34 41 M59 52L70 34 82 50Z'],
 ['台灯','去水彩盒后面，拨动台灯的开关。','M48 20L76 13 81 19 61 66 M56 65L74 21 54 27 M39 21Q31 13 21 29L13 38 48 54 49 31Z M14 39Q21 47 47 54 M21 44Q19 57 35 49 M42 66Q59 60 78 67L82 74Q59 81 38 73Z M24 56L19 65 M10 47L4 50 M36 61L36 69'],
 ['铅笔','拿笔跳上书页，按住拖动涂出三个图案。也可以按住空格。','M11 76L21 54 76 9 89 23 32 68Z M21 54L32 68 M26 60L81 15 M16 66L21 72 M70 14L83 28 M38 73Q57 61 77 60 M49 78L80 68'],
 ['门票','先盖小船和铅笔。最后一格，可以贴星星，也可以留白。','M8 28L87 18 93 66 14 75Z M8 28L52 52 87 18 M14 75L41 45 M93 66L63 43 M52 40L55 46 63 46 57 51 59 59 52 55 46 59 47 51 41 46 49 46Z'],
 ['纸星星','收好票，从刚才的木梯下去。','M49 6L61 33 92 35 68 55 74 82 49 67 22 81 29 53 7 32 38 31Z M49 6L49 47 92 35 M22 81L49 47 74 82 M7 32L49 47'],
 ['小门','在小门前选中门票，按 E 投入检票口。','M21 80L21 34Q24 5 51 7Q78 8 80 36L80 80Z M28 79V37Q29 15 50 14Q73 16 73 37V79 M41 17V79 M55 15V79 M27 41H45L42 46H27 M27 63H45L42 68H27 M65 45C53 45 58 63 65 59C72 56 72 45 65 45Z']
];
function drawing(i){
 if(i===0)return '<img alt="只涂了半片海的帆船画" src="'+sketchURL+'">';
 if(i===6||i===7)return thumbnail(i);
 const d=objects[i][2];
 return '<svg viewBox="0 0 100 90" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="M12 79Q53 72 90 79M20 82L72 80" opacity=".32"/><path d="'+d+'" fill="currentColor" fill-opacity=".09"/><path d="'+d+'" transform="translate(1.3 -1) rotate(1 50 45)" opacity=".35" stroke-width=".8"/></svg>'
}
function items(){
 return phase===6?['纸星星','拓印']:phase>=2&&phase<6?['纸星星']:phase===7||phase===8?['门票']:[]
}
function bag(){
 const set=items();
 $('bag').replaceChildren();
 for(let k=0;k<3;k++){
  const name=set[k],b=document.createElement('button');
  b.disabled=!name;b.classList.toggle('held',!!name&&chosen===name);
  b.innerHTML=name?thumbnail({'纸星星':7,'拓印':3,'门票':6}[name])+'<span>'+name+'</span>':'<span>·</span>';
  b.title=name?'选择'+name:'空格位';
  b.onclick=()=>{
   if(!active||modal||haul||film||climb)return;
   chosen=chosen===name?'':name;bag();tone(432);
   say(!chosen?'已放回':phase===6?'回到画本，按 E 使用'+name:phase===8?'靠近小门，按 E 使用门票':phase===7?'带着门票下木梯':'画本里原来夹着这颗星星。')
  };
  $('bag').append(b)
 }
}
function journal(){
 if(!active||haul||climb||film||modal)return;
 const current=Math.min(8,phase);
 message('','','合上');$('dialog').classList.add('spread');
 const left=$('album');left.replaceChildren();
 function select(i){
  const [title,tip]=objects[i];
  $('kind').textContent=i<phase?'已完成　✓':'第 '+i+' 步　／　共八步';
  $('sketch').innerHTML=drawing(i);$('title').textContent=title;
  $('body').textContent=i<phase?['那学期忙着考试。再翻到这张画，已经过了好几年。','我把纸星星从箱子里拿了出来。','木梯正好能搭到桌边。','我在画本里画了座博物馆，专门收那些没做完的东西。','灯一开，纸上的凹印就看清了。','拓出了小船、铅笔和星星。',leftBlank?'我的门票空了一格。星星留在画本里。':'我把纸星星贴在了门票上。','我把票带下了桌。','门开了。我那幅没画完的船就挂在门口。'][i]:tip;
  for(const [n,b] of [...left.children].entries())b.classList.toggle('selected',n===i);
  $('choices').replaceChildren();
  const add=(name,fn)=>{const b=document.createElement('button');b.textContent=name;b.onclick=fn;$('choices').append(b)};
  add(i===current?(phase===9?'重看结局':near===targetId()?'立即互动':'带我过去'):'回到当前任务',()=>{if(i!==current)return select(current);$('next').click();route()});
  if(i===0)add('看帆船画',()=>{$('next').click();message('那年期末','考试前我把画收到纸箱里，打算考完再画。后来我做起了船模，没再给这片海上色。','收好');showSketch()});
  if(i===6&&phase>=7)add('看门票',()=>{$('next').click();message('未完成博物馆',leftBlank?'星星留在画本里了。':'那颗纸星星，现在是票上的最后一枚印章。','收好');showTicket(leftBlank?2:3)});
 }
 objects.forEach(([name],i)=>{
  const b=document.createElement('button');b.disabled=i>current;b.setAttribute('aria-label',b.disabled?'尚未发现':name);
  b.innerHTML=drawing(i)+'<span>'+(b.disabled?'？':name)+'</span>';b.onclick=()=>{tone(392);select(i)};left.append(b)
 });
 $('more').textContent=(extras?'关闭额外探索':'开启额外探索')+'　'+[8,9,10,11,12,13,14].filter(i=>seen.includes(i)).length+' / 7';
 $('more').onclick=()=>{extras=!extras;$('next').click();say(extras?'转向纸团、木箱、颜料或草稿，按 E 查看。':'只显示当前任务。')};
 select(current)
}
$('fold').onclick=()=>$('next').click();
$('journal').onclick=journal;$('start').onclick=()=>start(false);$('continue').onclick=()=>start(true);
$('pause').onclick=pause;$('prompt').onclick=interact;$('goal').onclick=$('help').onclick=route;
$('settings').onclick=()=>message('声音与操作','拖动画面转头，WASD 或方向键移动，空格跳跃，在纸箱前按空格攀爬或跳下，数字键 1 到 3 选择物品。靠近木梯时按空格直接攀爬，靠近物品按 E。F 自动带路，再按一次停止，J 查看随身本，Esc 暂停。\n\n点字幕可以重听，静音时点字幕会恢复声音。','返回',null,false,{[voiceOn?'关闭对白':'开启对白']:switchVoice,[muted?'开启音效':'关闭音效']:()=>{muted=!muted;tone(440)}});
function leap(){if(haul)return;if(active&&!film&&!modal&&!climb&&(perched||closeTo(1)))return mount();if(!active||film||modal||climb)return;if(near===2||near===6){interact();return}buffer=.19}
$('jump').onclick=leap;
onkeydown=e=>{
 if(e.repeat)return;if(art){e.preventDefault();if(e.code==='Escape')leavePage();else if(e.code==='Space')keys.space=true;else if(e.code==='KeyE')keys.e=true;return}if(e.code==='KeyJ'&&modal&&$('dialog').classList.contains('spread')){$('next').click();return}if(film){if(['Space','Escape','Enter'].includes(e.code)){e.preventDefault();endFilm(true)}return}
 if(e.code==='Escape'&&modal){$('next').click();return}
 if(climb)return;
 if(modal){if(e.target.tagName==='BUTTON'&&e.code==='Enter')return;if(['Enter','KeyE','Space'].includes(e.code)){e.preventDefault();$('next').click()}return}
 if(!active)return;
 if(/^Digit[123]$/.test(e.code))$('bag').children[+e.key-1]?.click();
 else if(e.code==='Space'){e.preventDefault();leap()}else if(e.code==='KeyJ')journal();else if(e.code==='Escape')pause();
 else if(e.code==='KeyE')interact();
 else if(e.code==='KeyF')route();
 else keys[e.key.toLowerCase()]=true;
};
onkeyup=e=>{keys[e.key.toLowerCase()]=false;if(e.code==='Space')keys.space=false};onblur=()=>{clearKeys();releaseStroke()};
onpagehide=()=>{if(active&&!film)save()};
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true};
 b.onlostpointercapture=()=>keys[b.dataset.key]=false;
}
let drag;
canvas.onpointerdown=e=>{if(art){if(art.time<2.54||art.complete||art.leaving)return;canvas.setPointerCapture(e.pointerId);art.down=true;art.pointer=e.pointerId;readPointer(e);return}canvas.setPointerCapture(e.pointerId);drag=e};
canvas.onlostpointercapture=()=>{drag=null;releaseStroke()};
canvas.onpointermove=e=>{if(art){if(art.down&&e.pointerId===art.pointer)readPointer(e);return}
 if(film||haul||climb||!drag||!active||modal)return;
 auto=guide=false;yaw-=(e.clientX-drag.clientX)*4.4/innerWidth;
 pitch=clamp(pitch+(e.clientY-drag.clientY)*1.8/innerHeight,.12,.88);drag=e;
};
function update(dt){
 if(art){work(dt);return}
 if(haul){
  const u=Math.min(1,haul.time+=dt*1.18),v=u*u*(3-2*u);
  const a=haul.down?Math.PI:0;
  yaw=haul.angle+Math.atan2(Math.sin(a-haul.angle),Math.cos(a-haul.angle))*Math.min(1,u*3);
  p.lerpVectors(haul.from,haul.to,haul.down?Math.min(1,v*1.65):v*v);
  p.y=T.MathUtils.lerp(haul.from.y,haul.to.y,v);
  p.y+=Math.sin(v*Math.PI)*.066;step+=dt*9;
  pitch=.44;follow(dt,true);near=null;$('prompt').style.display='none';$('pin').hidden=true;
  if(u===1){perched=!haul.down;haul=null;routeKey='';clearKeys();save()}
  return
 }
 if(film){elapsed+=dt;sequence(dt);return}
 const walking=active&&!modal&&!climb&&!(phase===9&&opening<1);
 const dx=Number(!!(keys.d||keys.arrowright))-Number(!!(keys.a||keys.arrowleft));
 const dz=Number(!!(keys.w||keys.arrowup))-Number(!!(keys.s||keys.arrowdown));
 const before=p.clone();
 const dist=Math.hypot(dx,dz),speed=.215*dt/(dist||1);
 if(walking&&dist&&!perched){
  const x=p.x+(Math.sin(yaw)*dz-Math.cos(yaw)*dx)*speed,z=p.z+(Math.cos(yaw)*dz+Math.sin(yaw)*dx)*speed;
  slide(x-p.x,z-p.z);step+=dt*12;
 }
 elapsed+=dt;dusts.position.y=Math.sin(elapsed*.39)*.028;
 const target=pts[targetId()];
 direct(dt,walking&&!perched,dist);
 if(walking&&!perched)land(dt);
 if(climb){
  climb.time+=dt;
  const t=Math.min(1,climb.time/2.5),a=topFloor?1-t:t,u=clamp((a-.16)/.65,0,1);
  const approach=Math.min(1,t*6);
  p.lerpVectors(climb.from,new V(railX-(topFloor?.119*(1-clamp(a/.19,0,1)):0),.129+.316*u,.106+.112*u+.061*clamp((a-.81)/.19,0,1)),approach);
  const aim=0;
  yaw=climb.yaw+Math.atan2(Math.sin(aim-climb.yaw),Math.cos(aim-climb.yaw))*approach;
  pitch=T.MathUtils.lerp(climb.pitch,topFloor?-.69:.52-.85*clamp((a-.64)/.36,0,1),approach);
  if(t===1){pitch=.32;climb=null;topFloor=!topFloor;if(!topFloor&&phase===7)advance(8);guide=true;save();tone(396)}
 }

 token.visible=phase<2;dino.visible=snap.visible=print.visible=paperNote.visible=!topFloor;
 glow.intensity+=((active&&phase<5?.084:.28)-glow.intensity)*(1-Math.exp(-dt*7));
 if(phase===9&&opening<1&&active&&!modal){
  opening=Math.min(1,opening+dt*.57);if(opening===1)finish()
 }
 hinge.rotation.y= .87-opening*1.31;portal.intensity=.002+opening*.067;
 const moved=Math.hypot(p.x-before.x,p.z-before.z)>.00001;
 travel=moved?Math.atan2(p.x-before.x,p.z-before.z)-yaw:0;
 follow(dt,!perched&&walking&&moved);
 near=null;if(climb)$('help').textContent=topFloor?'正在下梯…':'正在上梯…';if(!walking){$('pin').hidden=true;$('prompt').style.display='none'}
 if(walking){
  const id=targetId(),arrived=closeTo(id);
  if(arrived&&[14,7,15].includes(lastCue)&&!voiceNode)stopTalk();
  if(perched)near=phase===1?1:15;
  else if(arrived&&!auto)near=id;
  else if(!auto&&extras){
   for(const i of [8,9,11,12,1]){
    const a=pts[i],x=a.x-p.x,z=a.z-p.z,d=Math.hypot(x,z);
    if(a.up===topFloor&&(i!==1||phase>=2)&&d<a.range&&(i!==1||closeTo(1))&&x*Math.sin(yaw)+z*Math.cos(yaw)>d*.87){near=i;break}
   }
  }
  $('chapter').textContent=(topFloor?'书桌':'阁楼')+'　·　第 '+Math.min(phase,8)+' / 8 步';
  $('goal').textContent=goal();
  $('help').textContent=perched?'空格跳下箱子':auto?'带路中 · 点击停止':arrived?'按 E 或点下方提示':'点这里带路  /  F';
  $('prompt').style.display=near==null?'none':'block';
  if(near!=null)$('prompt').textContent=near===15?'空格　跳下纸箱':near===1?(perched?'E　翻找纸箱':'空格　攀上纸箱'):(near===id?'E　':'额外发现 · E　')+(near===7?(chosen==='门票'?'把票塞进门缝':'选择门票'):near===3&&phase===6?(chosen?'使用'+chosen:'选择物品'):pts[near].name);
  if(near!=null&&matchMedia('(pointer:coarse),(max-width:700px)').matches){
   $('prompt').textContent=$('prompt').textContent.replace(/^(空格|E)　/,'');
   $('help').textContent='点击右下角提示'
  }
  const loc=new V(target.x,target.y,target.z).project(camera);
  $('pin').hidden=perched||phase===9||loc.z>1||loc.z<0||Math.abs(loc.x)>.97||Math.abs(loc.y)>.94;
  $('pin').style.left=(50+loc.x*50)+'%';$('pin').style.top=(50-loc.y*50)+'%';
 }
}
// Cel shading is applied to the lit meshes. Preserve albedo, glTF skinning and the cutaway.
function brushMaterials(){
 // Airborne flecks should mix into the picture without punching holes in the outline mask.
 Object.assign(dusts.material,{depthWrite:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor});
 const lead=new Set(),done=new Set();
 avatar.traverse(o=>{if(o.isMesh)lead.add(o)});
 scene.traverse(o=>{
  if(!o.isMesh)return;
  for(const m of [].concat(o.material)){
   if(!m.isMeshStandardMaterial||done.has(m))continue;
   done.add(m);
   const actor=lead.has(o),prior=m.onBeforeCompile;
   const key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'-wash-'+Number(actor);
   m.onBeforeCompile=(shader,renderer)=>{
    prior.call(m,shader,renderer);
    shader.uniforms.toneMappingExposure={value:1.12};
    shader.fragmentShader='#ifndef TONE_MAPPING\n#include <tonemapping_pars_fragment>\n#endif\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 paperNormal=normalize(normal);
     float lightSide=dot(paperNormal,normalize(mat3(viewMatrix)*vec3(-2.,4.,3.)));
     float wash=.72+.24*smoothstep(-.07,.00,lightSide)+.17*smoothstep(.49,.56,lightSide)+.08*smoothstep(.83,.88,lightSide);
     vec3 flatLight=mix(vec3(.86,.80,.93),vec3(1.06,1.025,.975),smoothstep(-.11,.04,lightSide))*wash;
     outgoingLight*=mix(vec3(1.),flatLight,${actor?'1.0':'.72'});
     ${actor?`
     float rim=pow(1.-clamp(dot(paperNormal,normalize(vViewPosition)),0.,1.),2.);
     outgoingLight+=diffuseColor.rgb*vec3(.23,.19,.18)*smoothstep(.0,.5,1.-lightSide);
     outgoingLight+=vec3(.20,.11,.043)*smoothstep(.26,.54,rim)*smoothstep(-.2,.55,paperNormal.y-.5*paperNormal.x);`:''}
     #ifndef TONE_MAPPING
      outgoingLight=ACESFilmicToneMapping(outgoingLight);
     #endif
     #include <opaque_fragment>
     #ifndef TONE_MAPPING
      gl_FragColor.a=${actor?'.21':'.79'}+.179*dot(paperNormal,vec3(.45,.79,.41));
     #endif
    `);
   };
   m.needsUpdate=true;
  }
 })
}
const washTarget=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),minFilter:T.LinearFilter,magFilter:T.LinearFilter});
const flatScene=new T.Scene(),quadCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
const washUniforms={baseMap:{value:washTarget.texture},depthMap:{value:washTarget.depthTexture},texel:{value:new T.Vector2()},planes:{value:new T.Vector2()}};
const washMaterial=new T.ShaderMaterial({
 uniforms:washUniforms,depthTest:false,depthWrite:false,toneMapped:false,
 vertexShader:`varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 st;
 uniform sampler2D baseMap,depthMap;
 uniform vec2 texel,planes;
 float depthAt(vec2 p){
  float d=texture2D(depthMap,p).r;
  return planes.x/(1.-d*(1.-planes.x/planes.y));
 }
 vec3 edge(vec2 off,vec4 mid,float z){
  vec4 a=texture2D(baseMap,st+off),b=texture2D(baseMap,st-off);
  float za=depthAt(st+off),zb=depthAt(st-off);
  float diff=abs(za+zb-2.*z)/max(.01,min(z,min(za,zb)));
  float silhouette=smoothstep(.014,.055,diff);
  float bend=abs(a.a+b.a-2.*mid.a);
  float crease=smoothstep(.078,.19,bend);
  float hero=1.-step(.5,min(mid.a,min(a.a,b.a)));
  float inside=step(.5,mid.a)+step(.5,a.a)+step(.5,b.a);
  float contour=hero*step(.5,inside);
  return vec3(silhouette,crease,contour);
 }
 void main(){
  vec4 mid=texture2D(baseMap,st);float z=depthAt(st);
  vec2 t=texel;
  vec3 x=edge(vec2(t.x,0.),mid,z),y=edge(vec2(0.,t.y),mid,z);
  vec3 diag=max(edge(t*.75,mid,z),edge(vec2(t.x,-t.y)*.75,mid,z));
  vec3 e=max(x,y)*.63+diag*.37;
  float lead=1.-step(.5,mid.a);
  float line=max(e.x*.84,e.y*.72);
  line=max(line,e.z*.99);
  vec3 col=mid.rgb;
  float L=dot(col,vec3(.299,.587,.114));
  col=mix(vec3(L),col,1.06);
  col=col*vec3(1.02,1.01,.99)+vec3(.009,.005,.007);
  vec3 ink=mix(vec3(.044,.017,.012),vec3(.028,.009,.007),max(lead,e.z));
  col=mix(col,min(col*.52,ink),line);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`
});
flatScene.add(new T.Mesh(new T.PlaneGeometry(2,2),washMaterial));
function illustrate(lens,w,h){
 w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));
 washTarget.setSize(w,h);
 washUniforms.planes.value.set(lens.near,lens.far);
 const weight=clamp(h/718,.93,1.87);
 washUniforms.texel.value.set(weight/w,weight/h);
 r.setRenderTarget(washTarget);r.clear();r.render(scene,lens);
 r.setRenderTarget(null);r.clear();r.render(flatScene,quadCam)
}
function render(){illustrate(camera,canvas.width,canvas.height)}

const clock=new T.Clock();
function loop(){update(Math.min(.05,clock.getDelta()));render();requestAnimationFrame(loop)}
const loader=new GLTFLoader(),progress={};
function load(name){
 if(window.models)return loader.parseAsync(window.models[name],'');
 return loader.loadAsync('./assets/'+name+'.glb',e=>{
  progress[name]=e.loaded;$('status').textContent='正在打开阁楼  '+Math.min(99,Math.floor(((progress.attic||0)+(progress.hero||0))/24104512*100))+'%';
 });
}
Promise.all([load('attic'),load('hero')]).then(([a,h])=>{
 scene.add(a.scene);a.scene.updateMatrixWorld(true);
 for(const name of ['book','paperball2']){
  const prop=a.scene.getObjectByName(name);
  if(prop){const pos=prop.getWorldPosition(new V());pos.z+=.052;prop.position.copy(prop.parent.worldToLocal(pos))}
 }
 a.scene.updateMatrixWorld(true);obstacles(a.scene);character(h.scene);bindPen(a.scene);scene.children.filter(m=>m.isMesh&&m.geometry.type==='BoxGeometry').forEach(m=>{cutaway(m.material);if(Math.abs(m.position.x-railX)<.06&&m.position.z>.135&&m.position.z<.27){m.updateMatrixWorld();const g=m.geometry.clone().applyMatrix4(m.matrixWorld);bake(g);g.dispose()}});
 a.scene.traverse(o=>{if(/small.?door/i.test(o.name))door=o});
 hinge=new T.Group();scene.add(hinge);hinge.position.set(-.17,.132,.712);
 if(door)hinge.attach(door);
 const lightPanel=solid(-.21,.24,.812,.27,.29,.01,0xffdda0);
 lightPanel.material.emissive.set(0xffbc61);lightPanel.material.emissiveIntensity=2;

 $('start').disabled=false;$('start').textContent=saveData?'重新开始':'进入阁楼';$('status').textContent='';
 $('continue').hidden=!saveData;brushMaterials();ready=true;loop();
}).catch(err=>{$('status').textContent='加载中断 · '+err.message;$('start').disabled=false;$('start').textContent='重新载入';$('start').onclick=()=>location.reload()});

