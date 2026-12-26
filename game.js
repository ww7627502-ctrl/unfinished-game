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
 s.add(new T.HemisphereLight(0xb6cefe,0xbf8364,1.01));
 const light=new T.DirectionalLight(0xffd79e,.61);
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
 const origin=new V(p.x,p.y+.076+jump*.87,p.z),angle=climb?T.MathUtils.lerp(climb.pitch,.27,ease(climb.time,0,.47)):perched?.81:pitch;
 const side=topFloor&&phase===4?1-ease(lampDist(p.x,p.z),.048,.11):0;
 const pivot=yaw+(action?.sideView||0)-side*.96;
 const arm=a=>new V(-Math.sin(pivot)*Math.cos(a),Math.sin(a),-Math.cos(pivot)*Math.cos(a));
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
function wasMoving(moving){return active&&!modal&&!action&&!film&&!art&&!haul&&!jump&&(climb||moving)}
function follow(dt,moving){
 avatar.visible=active;shadow.visible=active&&!climb&&!haul;
 camera.zoom=1;camera.near=.003;fadeDepth.value=0;
 camera.updateProjectionMatrix();
 if(!active){camera.fov=camera.aspect<1?70:55;camera.updateProjectionMatrix();camera.position.set(-.024,.591,.049);camera.rotation.set(-.15,Math.PI-.35,0,"YXZ");return}
 const climbing=!!(climb||haul),air=jump>.002;
 const busy=!!art||!!action;
 const target=climbing?1:air?0:moving?1:0;
 stride+=(target-stride)*(1-Math.exp(-dt*(target?14:11)));
 turn+=Math.atan2(Math.sin(travel-turn),Math.cos(travel-turn))*(1-Math.exp(-15*dt));
 if(climbing||busy||film)turn=0;
 if(!air&&wasAir){softLand=1;if(!film)foley('land')}
 wasAir=air;softLand*=Math.exp(-dt*11);
 restTime=(moving||air||climbing||busy||film||modal)?0:restTime+dt;
 const idle=ease(restTime,.2,1.15),beat=restTime%14.3;
 const gesture=(start,len)=>ease(beat,start,start+.48)*(1-ease(beat,start+len-.46,start+len));
 const glance=gesture(1.45,2.1)-.87*gesture(4.1,1.95),scratch=gesture(6.6,2.35),stretch=gesture(10.7,2.42);
 const breathe=Math.sin(elapsed*2.35),shift=idle*Math.sin(restTime*1.55);
 const crouch=galleryMode?inspectBend:art?.bend||action?.bend||(film?.t>=13.3?.65*(1-ease(film.t,13.5,14.91)):0),hold=art?.hold||0;
 const sprint=galleryMode?gait:0;
 walkPhase+=dt*(12.25+stride*.95+4.8*sprint)*(moving?1:stride);
 const pace=climb?Math.PI*(p.y-.129)/.043:haul?haul.time*9+(haul.rise||0)*92:walkPhase;
 const swing=Math.sin(pace)*stride,passing=Math.cos(pace)*stride;
 const lift=haul?Math.sin(Math.PI*haul.time)*.94:climb?clamp(Math.min(climb.time,2.5-climb.time)*4,0,1):0;
 const wave=Math.min(1,jump/.069)+(haul?.down?lift*.8:0);
 const squat=(haul?.down?0:haul?.52*Math.sin(Math.PI*ease(haul.time,.49,.94)):0)+.32*softLand+.1*idle*(1+breathe)*.16+1.00*crouch;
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
  if(galleryMode&&onStairs&&o.name.endsWith('UpperLeg'))angle-=.38*knee
  if(galleryMode&&onStairs&&o.name.endsWith('LowerLeg'))angle+=.35*knee
  if(o.name.endsWith('Foot'))angle=-.45*s-.29*knee-.18*lift-squat*.94;
  if(o.name.endsWith('UpperArm')){
   angle=T.MathUtils.lerp(-.65*s+.12*stride,-1.78-.69*s,lift)-.47*wave+.09*idle*breathe;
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
  if(art&&o.name==='Head'){spin+=.13*art.touch||0;roll+=.055*Math.sin(elapsed*6)*art.hold}if(o.name==='Chest'){angle=.17*crouch-.03*breathe;roll=.04*shift;spin=.065*swing}
  if(sprint){
   if(o.name.endsWith('UpperLeg'))angle+=sprint*(.27*s-.26*knee);
   if(o.name.endsWith('LowerLeg'))angle+=sprint*(.14+.38*knee);
   if(o.name.endsWith('UpperArm'))angle+=sprint*(.26-.26*s);
   if(o.name.endsWith('LowerArm'))angle-=sprint*.62;
   if(o.name==='Spine')angle+=sprint*.22;
   if(o.name==='Head')angle-=sprint*.17;
  }
  if(galleryMode&&haul){
   const stretch=ease(haul.time,.05,.28)*(1-ease(haul.time,.58,.95))
   const kick=Math.sin(elapsed*5)*side
   if(o.name.endsWith('UpperLeg'))angle+=stretch*(.28*kick-.13)
   if(o.name.endsWith('LowerLeg'))angle+=stretch*(.28-.22*kick)
   if(o.name==='Head')angle-=.21*stretch
   if(o.name==='Spine')angle+=.28*ease(haul.time,.48,.64)*(1-ease(haul.time,.68,.94))
  }
  o.quaternion.setFromAxisAngle(axis,angle).multiply(new T.Quaternion().setFromAxisAngle(rest,roll)).multiply(new T.Quaternion().setFromAxisAngle(twist,spin)).multiply(base)
 }
 avatar.rotation.y=yaw+turn;
 avatar.position.copy(p);
 avatar.position.y+=jump+.0027*passing*passing+.00075*breathe+.0026*stretch-.046*(1-Math.cos(squat))-.0017*softLand;
 const sway=.0028*swing+.0019*shift;
 avatar.position.x+=Math.cos(yaw)*sway;avatar.position.z-=Math.sin(yaw)*sway;
 shadow.position.copy(p);shadow.position.y+=.002;shadow.material.opacity=clamp(1-jump*9,0,1);
 if(galleryMode){
  avatar.position.y+=sprint*.002*passing*passing
  return
 }
 if(!art)orbit(dt);
 if(climb){
  const a=p.y+.083-.021*swing;
  const rung=.150+.043*clamp(Math.round((a-.15)/.043),0,7);
  reachFor(new V(railX-.029,rung,.15+(rung-.15)*.316),lift*.79)
 }
 const stepIndex=Math.floor(((climb?pace:walkPhase)+Math.PI*.5)/Math.PI);
 if(wasMoving(moving)&&stepIndex!==footBeat){footBeat=stepIndex;foley(climb?'rung':'step')}
}

function resize(){
 const a=innerWidth/innerHeight;
 camera.aspect=a;
 camera.fov=a<1?70:55;
 camera.updateProjectionMatrix();
 r.setPixelRatio(Math.min(Math.max(devicePixelRatio,matchMedia("(pointer:coarse)").matches?1:1.5),1.6,Math.max(.85,Math.sqrt(1800000/(innerWidth*innerHeight)))));r.setSize(innerWidth,innerHeight);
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
  const peg=new T.Mesh(new T.CylinderGeometry(.003,.0035,.004,12),new T.MeshStandardMaterial({color:0xb78145,metalness:.27,roughness:.64,map:timber}));
  peg.rotation.x=1.876;peg.position.set(railX+dx,y,z-.009);scene.add(peg)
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
paperNote.rotation.y=Math.PI+.28;
paperNote.scale.set(.83,1,.83);
{
 const g=paperNote.material.map.image.getContext('2d');
 g.fillStyle='#554134';g.font='bold 38px KaiTi,serif';g.fillText('考试安排',115,59);
 g.font='31px KaiTi,serif';g.fillText('周一　 数学',85,123);g.fillText('周二　 英语',85,176);
 g.strokeStyle='#ad4b36';g.lineWidth=3;g.beginPath();g.ellipse(220,114,46,21,-.04,0,Math.PI*2);g.stroke()
}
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
let stamped=0,leftBlank=false,perched=false,haul=null,chosen="",yaw,pitch,phase,active=false,modal=false,ready=false,near,step=0,reach=0,guide=false,saveData,door,hinge,opening=0,muted=false,ac,topFloor,climb,jump,velocity,elapsed=0,seen,boxOpen;
const pts=[
 [bx,.30,bz,'看帆船画',.235],
 [bx,.30,bz,'翻开纸箱',.235],
 [railX,.268,.16,'爬上木梯',.182],
 [-.19,.505,.402,'翻开画本',.21],
 [-.580,.475,.580,'按下灯座开关',.044],
 [-.35,.455,.372,'拿起铅笔',.18],
 [railX,.462,.25,'沿木梯下去',.153],
 [-.225,.233,.64,'看看小门',.26],
 [.51,.16,.244,'展开纸团',.17],
 [-.222,.24,-.14,'看看木箱',.20],
 [.48,.26,.36,'翻翻纸箱',.21],
 [-.441,.475,.33,'查看颜料',.14],
 [-.017,.47,.45,'查看草稿',.144]
].map(([x,y,z,name,range],i)=>({x,y,z,name,range,up:[3,4,5,6,11,12].includes(i)}));
const tasks=['帆船画','绕过椅子，爬上纸箱','爬上木梯','翻开桌上的画本','走上灯座，按下开关','拿铅笔拓印','回画本给门票盖章','沿木梯下去','去小门使用门票','重看结局'];
function targetId(){
 if(topFloor&&phase>=7)return 6;
 if(!topFloor&&phase>=3&&phase<7)return 2;
 return [0,1,2,3,4,5,3,6,7,7][phase]
}
function goal(){if(perched)return phase===1?"翻找纸箱":"跳下纸箱";return targetId()===2?tasks[2]:targetId()===6?tasks[7]:tasks[phase]}
const W=401,H=201,unit=.004;
const low=new Float32Array(W*H),high=new Float32Array(W*H);
const cell=(x,z)=>Math.round((x+.8)/unit)+W*Math.round((z+.1)/unit);
function stamp(geo,name){
 const pos=geo.attributes.position.array,ind=geo.index.array;
 if(name==='1'||name==='paperball1'||name.includes('door'))return;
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
function lampDist(x,z){return Math.hypot(x+.605,z-.592)}
function height(x,z){return Math.max(topFloor?.445+.016*(1-ease(lampDist(x,z),.044,.063)):base(),(topFloor?high:low)[cell(x,z)]||0)}
function boundary(x,z){
 if(topFloor)return x>=-.628&&x<=.074&&z>=.267&&z<=.595&&Math.hypot(x+.616,z-.605)>.046;
 return x>=-.66&&x<=.605&&z>=-.024&&z<=.483&&!(x>-.169&&x<-.003&&z>.118&&z<.275)
}
function free(x,z,from){
 if(!boundary(x,z))return false;
 const h=height(x,z);
 if(topFloor&&lampDist(x,z)<.066&&h<=.463)return true;return h<=Math.min(base()+.091,Math.max(base()+.012,from+.002));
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
 if(topFloor&&lampDist(p.x,p.z)<.112)buffer=0;if(buffer>0&&grace>0){velocity=.64;buffer=grace=0;foley('step')}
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
 if(id===4)return topFloor&&jump<.001&&p.y>.457&&lampDist(p.x,p.z)<.049&&d<=.043;
 if(id===5)return Math.abs(p.x+.349)<.042&&p.z>.28&&p.z<.37;
 if(id===2)return p.z<.118&&Math.abs(p.x-railX)<.078&&d<.175;
 if(id===6)return Math.abs(p.x-railX)<.073&&p.z<.329;
 return d<=a.range
}
// Each step has a safe approach point on the correct side of the furniture.
const stops=[[-.306,.083],[.447,.277],[-.086,.07],[-.16,.274],[-.595,.557],[-.349,.308],[-.083,.28],[-.214,.461]];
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
function mount(){if(action||art)return;
 stopTalk();
 auto=guide=false;clearKeys();velocity=jump=buffer=grace=0;
 haul={from:p.clone(),to:perched?new V(.447,.129,.28):rim,time:0,down:perched,angle:yaw};
}
function route(){if(action||art)return;
 if(haul)return;
 if(perched&&active&&!modal&&!film)return phase===1?perform('search',.65,box):mount();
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
function reset(){stamped=0;leftBlank=false;stride=restTime=turn=travel=walkPhase=softLand=0;wasAir=false;perched=false;haul=null;chosen='';radius=.29;raised=0;extras=false;auto=guide=false;routeKey="";
 p.set(-.2,.129,-.012);yaw=1.55;pitch=.285;phase=1;buffer=grace=0;step=opening=jump=velocity=0;
 seen=[];boxOpen=guide=topFloor=climb=false;
}
reset();
try{saveData=JSON.parse(localStorage.getItem(slot))}catch{}
function save(checkpoint){
 if(art&&!checkpoint||action)return;
 if(climb||haul)return;
 saveData={x:checkpoint?.x??p.x,z:checkpoint?.z??p.z,yaw:checkpoint?art.startYaw:yaw,pitch:checkpoint?art.oldPitch:pitch,phase,topFloor,seen,boxOpen,perched,leftBlank,stamped};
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
 touchPaper();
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
  const gain=ac.createGain();gain.gain.value=1.15;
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
$('replayIntro').onclick=()=>{
 if(!ready||active||film||modal||!saveData)return;
 dock();reset();paperState();active=true;avatar.visible=false;
 $('cover').style.display='none';beginFilm();film.preview=true
};
function endFilm(skip){
 if(!film)return;dock();stopTalk();
 if(film.preview){
  film=null;active=false;clearKeys();drag=null;
  $('cinema').hidden=true;$('hud').style.display='none';$('cover').style.display='flex';return
 }
 if(skip){p.set(-.2,.129,-.012);yaw=1.55;pitch=.285}
 film=null;clearKeys();drag=null;routeKey='';$('cinema').hidden=true;$('hud').style.display='block';save();talk(14)
}
$('skip').onclick=()=>endFilm(true);
function sequence(dt){
 fadeDepth.value=0;const f=film;f.t+=dt;
 const t=f.t<2.4?f.t:2.4+(f.t-2.4)*.55;
 const shotTime=f.t<5.3?t:f.t-1.305,idx=shots.findLastIndex(s=>s[0]<=shotTime);
 if(idx!==f.shot){talk(idx);f.shot=idx;
 const root=[294,247,196,220,294][idx];
 for(const [i,n] of [1,1.5,2,2.5,3].entries())note(root*n,.024-i*.003,2.2,i*.36);$('subtitle').textContent=shots[idx][1]}
 const u=clamp((shotTime-shots[idx][0])/4,0,1);
 const part=shotTime%4;if(shotTime>=2.38)dock();
 const sheet=$('firstSketch');
 sheet.hidden=idx!==0||t<2.38;
 if(!idx)sheet.style.transform='translate(-50%,-50%) rotate('+(-3+u*3)+'deg) scale('+(1.5-.57*ease(t,2.32,4))+')';
 $('cut').style.background=t<3.5?'#fff3ce':shotTime>10?'#f1dec1':'#1b283e';
 const wash=shotTime<3.6?ease(t,1.79,2.38)*(1-ease(t,2.39,3.14)):shotTime<12.6?1-ease(Math.min(part,4-part),0,.50):0;
 $('cut').style.opacity=wash;
 $('line').style.width=Math.min(100,f.t/19.305*100)+'%';
 for(const m of crumbs)m.visible=false;
 token.visible=dino.visible=snap.visible=print.visible=paperNote.visible=true;hinge.rotation.y=1.04;glow.intensity=.116;
 avatar.visible=shadow.visible=false;
 if(shotTime<12){
  camera.fov=camera.aspect<1?70:55;camera.near=idx===1?.095:.006;camera.zoom=idx===1?Math.max(1.22,camera.aspect*.78):1;camera.updateProjectionMatrix();
  if(idx===0){camera.position.set(-.055-.095*u,.633-.048*u,.041);camera.lookAt(-.217,.518,.391)}
  if(idx===1){camera.position.set(.466+.045*u,.599-.016*u,.302);camera.lookAt(.505,.28,.481)}
  if(idx===2){camera.position.set(-.245+.045*u,.212+.018*u,.286+.102*u);camera.lookAt(-.234,.23,.68)}
 }else{
  const w=clamp((shotTime-14.6)/1.45,0,1);
  p.set(-.298+.098*w,.129,-.012);
  yaw=.42+1.13*clamp((shotTime-13.2)/1.5,0,1);pitch=.13+.285*clamp((shotTime-12)/4,0,1);
  if(w>0&&w<1)step=14*w;
  follow(dt,w>0&&w<1);
 }
 if(shotTime>=18)endFilm(false);
}
function start(resume){
 if(!ready)return;dock();reset();
 if(resume&&saveData){
  const s=saveData;leftBlank=!!s.leftBlank;stamped=clamp(s.stamped||0,0,2);topFloor=s.topFloor;phase=Math.max(1,s.phase);
  if(s.perched){perched=true;p.copy(rim);yaw=s.yaw;pitch=.6;seen=s.seen;boxOpen=true}
  else if(boundary(s.x,s.z)&&height(s.x,s.z)<=base()+.09){p.set(s.x,height(s.x,s.z),s.z);yaw=s.yaw;pitch=clamp(s.pitch,.18,.72);seen=s.seen;boxOpen=s.boxOpen;opening=phase===9?1:0}else reset()
 }
 active=true;$('cover').style.display='none';$('hud').style.display='block';
 say('');
 reach=.72;paperState();bag();save();if(!resume)beginFilm();else {tone(330);if(phase===1&&!perched)talk(14)}
}
function pause(){if(action||art)return;auto=false;
 if(!active||modal||haul||climb||film)return;
 stopTalk();save();clearKeys();active=false;$('hud').style.display='none';$('cover').style.display='flex';
 $('replayIntro').hidden=$('continue').hidden=false;$('start').textContent='重新开始';
}
function advance(i){stopTalk();chosen='';phase=i;paperState();bag();save();guide=true}
function ladder(){auto=false;
 clearKeys();guide=false;velocity=jump=buffer=grace=0;
 climb={from:p.clone(),time:0,yaw,pitch};talk(topFloor?7:15);
}
let looking=null,lightPanel;
function box(){
 if(!perched||looking)return;
 boxOpen=true;save();stopTalk();say('');clearKeys();modal=true;drag=null;auto=false;
 const ui=document.createElement('section');
 ui.id='inside';ui.innerHTML='<header>阁楼　/　旧纸箱</header><button class="back">返回　×</button><footer aria-live="polite">点一下箱里的东西，看看还留着什么。</footer>';
 document.body.append(ui);ui.querySelector('.back').onclick=leaveBox;
 $('hud').style.display='none';avatar.visible=shadow.visible=false;fadeDepth.value=0;
 const contents=[
  [10,'纸恐龙','尾巴还没粘好呢。上次找了半天，也没找到那截报纸。',[[dino,.54,.288,.51]],.032],
  [13,'帆船画',scriptLines[5],[[snap,.465,.294,.506],[print,.465,.296,.506]],0],
  [14,'考试安排表','周一数学，周二英语。背面还写着“考完就把海涂完”。',[[paperNote,.532,.292,.458]],0],
  [0,'拿起纸星星','',[[token,.47,.299,.441]],0]
 ];
 if(phase!==1)contents.pop();
 const l=looking={ui,contents,t:0,buttons:[],which:-1,old:camera.clone(),start:new Map()};
 for(const [i,[id,title,line,list]] of contents.entries()){
  for(const [m] of list)l.start.set(m,m.position.clone());
  const b=document.createElement('button');l.buttons.push(b);b.className='find'+(id?'':' gold');
  b.innerHTML='<span>'+title+'</span>';ui.append(b);
  b.onclick=()=>{
   if(!looking||l.t<.25)return;
   if(!id){leaveBox();perform('collect',.98,()=>{advance(2);talk(6)});return}
   if(!seen.includes(id))seen.push(id);save();l.which=i;
   stopTalk();if(id===13){talk(5);$('spoken').hidden=true}else foley('click');
   l.buttons.forEach(el=>el.classList.toggle('selected',el===b));
   ui.querySelector('footer').textContent=line;
  }
 }
 lookTick(0)
}
function lookTick(dt){
 const l=looking;l.t+=dt;const u=ease(l.t,0,.42);
 camera.position.lerpVectors(l.old.position,new V(.5,.601,.307),u);
 camera.lookAt(.505,.288,.478);camera.quaternion.slerp(l.old.quaternion,1-u);
 camera.fov=T.MathUtils.lerp(l.old.fov,2*Math.atan(Math.max(.395,.524/camera.aspect))*180/Math.PI,u);
 camera.near=.105;camera.zoom=1;camera.updateProjectionMatrix();camera.updateMatrixWorld();
 l.ui.style.opacity=ease(l.t,.19,.45);
 l.contents.forEach(([,title,line,list,dy],i)=>{
  for(const [m,x,y,z] of list){
   const lift=l.which===i?.012:0;
   m.position.lerpVectors(l.start.get(m),new V(x,y,z),u);
   m.position.y+=lift
  }
  const pt=list[0][0].position.clone();pt.y+=dy;pt.project(camera);
  const el=l.buttons[i];el.style.left=(1+pt.x)*50+'%';el.style.top=(1-pt.y)*50+'%';
 })
}
function leaveBox(){
 if(!looking)return;
 const l=looking;looking=null;l.ui.remove();stopTalk();
 for(const [m,pt] of l.start)m.position.copy(pt);
 const ratio=camera.aspect;camera.copy(l.old);camera.aspect=ratio;camera.updateProjectionMatrix();camera.updateMatrixWorld();
 modal=false;clearKeys();avatar.visible=shadow.visible=true;$('hud').style.display='block'
}
function boxKey(e){
 if(e.code==='Tab'||e.repeat)return;
 e.preventDefault();const a=looking.buttons,n=a.indexOf(document.activeElement);
 if(e.code==='Escape')leaveBox();
 else if(['Enter','Space','KeyE'].includes(e.code)){
  if(document.activeElement===looking.ui.querySelector('.back'))leaveBox();
  else if(n<0)a[0].focus();else a[n].click()
 }else if(/^(Arrow|Key[WASD])/.test(e.code)){
  const step=/Up|Down|Key[WS]/.test(e.code)?2:/Left|KeyA/.test(e.code)?-1:1;
  a[n<0?0:(n+a.length+step)%a.length].focus()
 }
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
 page.visible=phase===5||phase===6;page.position.copy(surface);page.rotation.z=0;page.scale.setScalar(1);cutStar.visible=leftBlank&&phase>=7;cutStar.position.copy(onPaper(-.202,.412,.002));cutStar.rotation.x=-Math.PI/2-.214;cutStar.scale.setScalar(1);
 const g=pageMap.image.getContext('2d');g.drawImage(phase>5?reveal:blankSheet,0,0);
 if(phase===6&&stamped){const width=238+224*(stamped-1);g.drawImage(ticket(stamped),0,0,width,268,0,0,width,268)}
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
    scatter(onPaper(surface.x+(224-224*n)*rw/700,surface.z,.004),.33);
    c.save();c.beginPath();c.arc(126+224*n,134,81,0,7);c.clip();c.drawImage(reveal,0,0);c.restore();tone([330,415,523][n])
   }
  }
 }
 c.restore();pageMap.needsUpdate=true;
 const got=d.points.filter(v=>v>=85).length;
 $('count').textContent=got+' / 3';
 if(got===3){
  sparkle(523);d.complete=d.time;d.down=false;pencilSound(0);talk(10);$('gesture').textContent='拓印收好了';
  pageMap.image.getContext('2d').drawImage(reveal,0,0);
 }
}
function readPointer(e){
 art.lastDrag=art.time;
 const rc=canvas.getBoundingClientRect();
 const screen=new T.Vector2(2*(e.clientX-rc.left)/rc.width-1,1-2*(e.clientY-rc.top)/rc.height);
 const ray=new T.Raycaster();ray.setFromCamera(screen,camera);
 const point=ray.ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(new V(0,1,-.218).normalize(),surface),new V());
 if(point)art.aim.set(clamp(350-(point.x-surface.x)*700/rw,34,666),clamp(134-(point.z-surface.z)*268/rh,48,220))
}
function leavePage(){
 if(!art||art.leaving)return;
 if(art.sealing){if(art.move)return;tools.replaceChildren();art.returnFrom=p.clone();art.leaving=art.time||.001;stopTalk();return}if(art.time<2.5&&!art.complete){finishPage();return}
 art.leaving=art.time;art.down=false;art.returnFrom=p.clone();pencilSound(0)
}
function finishPage(){
 const done=art.complete,issued=art.issued;tools.replaceChildren();$('pad').classList.remove('sealing');$('leavePage').textContent='放下笔';$('leavePage').hidden=false;
 if(art.pointer!==undefined&&canvas.hasPointerCapture(art.pointer))canvas.releasePointerCapture(art.pointer);
 p.copy(art.from);yaw=art.startYaw;pitch=art.oldPitch;jump=velocity=0;
 art=null;pencil.position.copy(tipRest);pencil.quaternion.identity();clearKeys();pencilSound(0);
 $('pad').hidden=true;$('hud').style.display='block';shadow.rotation.x=-Math.PI/2;
 if(issued){advance(7);say('收好门票，沿木梯下去。')}else if(done||phase===6){advance(6);say('拓印收好了。回画本可以继续盖章。')}
 else{stopTalk();say('再按 E 可以拿起笔。')}
 routeKey='';near=null;guide=true;paperState();save()
}
function work(dt){
 if(art.sealing)return sealTick(art,dt);
 const d=art;
 d.time+=dt;elapsed+=dt;
 const t=d.time;
 if(d.complete&&!d.leaving&&t-d.complete>2.55){beginSeals(d);return}
 const out=d.leaving?d.time-d.leaving:0;
 const clock=out?Math.max(0,2.55-out*1.42):Math.min(t,2.55);
 const approach=ease(clock,0,.65),take=ease(clock,1.22,1.81),leap=ease(clock,1.82,2.53);
 const down=ease(clock,.67,1.21)*(1-take),bound=Math.sin(leap*Math.PI);
 const writing=t>2.54&&!d.complete&&!out;
 if(writing){
  $('gesture').textContent=matchMedia('(pointer:coarse)').matches?'按住圆圈或来回涂':'按住圆圈来回涂　·　长按空格也可以';
  const keysDown=keys.space||keys.e;
  if(keysDown){
   const n=d.points.findIndex(v=>v<85);d.aim.set(126+n*224+Math.sin(t*11)*58,134+Math.cos(t*8)*42)
  }
  const was=d.tip.clone();const stroke=d.approaching?d.firstPoint:d.aim.clone();
  if(d.down&&!d.approaching&&t-d.lastDrag>.16){
   const beat=(t-d.lastDrag-.16)*14;
   stroke.x=clamp(stroke.x+Math.sin(beat)*48,34,666);stroke.y=clamp(stroke.y+Math.sin(beat*.68)*28,48,220)
  }
  const delta=stroke.clone().sub(was).clampLength(0,dt*880);d.tip.add(delta);
  if(d.approaching&&(keysDown||d.tip.distanceTo(d.firstPoint)<1)){d.approaching=false;was.copy(d.tip)}
  if((d.down||keysDown)&&!d.approaching){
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
 const press=writing&&!d.approaching&&(d.down||keys.space||keys.e);
 d.touch=(d.touch||0)+((press?1:0)-(d.touch||0))*(1-Math.exp(-dt*22));
 d.hold=take;d.bend=.042*d.touch*Math.sin(t*11)+1.26*down+leap*(.55+.11*d.touch-.47*end)+.2*Math.sin(Math.PI*take);
 follow(dt,clock<.58);
 shadow.rotation.x=-Math.PI/2-.215*leap;
 const axis=axisRest.clone().lerp(axisLift,take).normalize();
 const activeAxis=new V(-.125+(marker.x-surface.x)*.7+.065*d.touch*Math.sin(t*11),.98,-.012+.056*d.touch).normalize();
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
function releaseStroke(){if(art){art.down=art.approaching=false;pencilSound(0)}}
canvas.onpointercancel=releaseStroke;
canvas.onpointerup=e=>{
 if(art){releaseStroke();return}
 if(!tapOrigin||!active||film||action||modal||climb||haul||near==null)return;
 if(Math.hypot(tapOrigin.clientX-e.clientX,tapOrigin.clientY-e.clientY)>7)return;
 const target=pts[near===15?1:near];
 const point=new V(target.x,target.y,target.z).project(camera);
 const dx=e.clientX-(1+point.x)*innerWidth*.5,dy=e.clientY-(1-point.y)*innerHeight*.5;
 if(point.z>0&&point.z<1&&Math.hypot(dx,dy)<Math.max(70,.19*innerHeight))interact()
};


// The original page carries both graphite and colour. Keep the hand and tool in scene space.
const seal=new T.Group();scene.add(seal);seal.visible=false;
function turned(parent,profile,color,map,metal=.05){
 const m=new T.Mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),32),new T.MeshStandardMaterial({color,map,roughness:.69,metalness:metal}));
 parent.add(m);m.castShadow=true;m.receiveShadow=true;return m
}
turned(seal,[[0,.002],[.011,.002],[.012,.003],[.012,.007],[.011,.008],[.007,.009],[.004,.013],[.004,.02],[.005,.022],[.008,.026],[.008,.03],[.007,.032],[.004,.033],[0,.033]],0x874628,timber);
turned(seal,[[.004,.011],[.006,.011],[.005,.014],[.004,.014]],0xc99656,timber,.45);
const rubber=turned(seal,[[0,0],[.010,0],[.011,.001],[.011,.003],[0,.003]],0x385d57,null);
const cutStar=star(0,0,0,.008);cutStar.visible=false;
const tools=document.createElement('div');tools.id='sealTools';$('pad').append(tools);
function toolChoices(d){
 tools.replaceChildren();
 const texts=d.index===2?['贴上星星','留一格空白']:['铅笔','小船'];
 texts.forEach((text,i)=>{
  const b=document.createElement('button'),cv=document.createElement('canvas');cv.width=cv.height=144;
  const g=cv.getContext('2d');g.translate(72,72);g.scale(.94,.94);
  if(text==='留一格空白'){g.strokeStyle='#6a4b39';g.lineWidth=4;g.setLineDash([10,7]);g.beginPath();g.arc(0,0,51,0,7);g.stroke()}
  else motif(g,d.index===2?2:1-i);
  b.append(cv,document.createTextNode(text));b.title=(i+1)+'　'+text;b.onclick=()=>pressSeal(i);tools.append(b)
 });
 $('gesture').textContent=d.index===2?'最后一格，贴上去吗？':'照着铅笔印，从左往右盖';
}
function pressSeal(i){
 const d=art;if(!d?.sealing||d.move||d.leaving||d.issued||d.transition<.99)return;
 if(d.index<2&&1-i!==d.index){
  foley('step');$('gesture').textContent=d.index?'第二格是支铅笔。':'再看看，第一格有面帆。';return
 }
 d.move={time:0,blank:d.index===2&&i===1,from:p.clone()};tools.replaceChildren();
 $('gesture').textContent='';stopTalk()
}
function beginSeals(d){
 d.sealing=true;d.index=stamped;d.transition=0;d.start=p.clone();d.eye=camera.position.clone();d.rot=camera.quaternion.clone();d.fov=camera.fov;
 d.pen=pencil.position.clone();d.penRot=pencil.quaternion.clone();d.yaw=yaw;
 d.returning=phase===6;
 if(!d.returning){phase=6;bag();save(d.from)}
 $('pad').classList.add('sealing');$('leavePage').textContent='先放下';$('gesture').textContent='';$('count').textContent='';clearKeys();stopTalk();
 $('pad').hidden=false;$('hud').style.display='none';
}
function sealTick(d,dt){
 d.time+=dt;elapsed+=dt;
 const prev=d.transition;
 d.transition=clamp(d.transition+(d.leaving?-dt:dt)/(d.returning?1.18:1.05),0,1);
 const w=ease(d.transition);
 if(prev<1&&d.transition===1)toolChoices(d);
 const m=d.move;
 if(m)m.time+=dt;
 const u=m?Math.min(1,m.time/1.32):0;
 const idx=Math.min(2,d.index);
 const target=onPaper(surface.x+(224-idx*224)*rw/700,surface.z,.0017);
 const dest=m?.blank?onPaper(-.179,.383,.001):onPaper(target.x+.023,target.z-.029,.001);
 const lift=ease(u,.06,.36)*(1-ease(u,.46,.61));
 const contact=ease(u,.39,.61)*(1-ease(u,.68,.95));
 const foot=ease(u,0,.36);
 if(d.leaving){p.lerpVectors(d.from,d.returnFrom,w)}
 else if(m)p.lerpVectors(m.from,dest,foot);
 else if(prev<1)p.lerpVectors(d.start,dest,w);
 jump=(d.returning||d.leaving?.048:.004)*Math.sin(w*Math.PI);
 const angle=d.leaving?d.startYaw:d.yaw;
 yaw=angle+Math.atan2(Math.sin(-.63-angle),Math.cos(-.63-angle))*w;
 d.shuffle=Math.sin(Math.PI*(m?foot:w));if(d.issued&&!d.leaving){
  const back=ease(d.time-d.issued,0,.53);
  p.lerpVectors(d.last,onPaper(d.last.x+.006,d.last.z-.029,.001),back);d.shuffle=Math.sin(Math.PI*back)
 }
 d.phase=(d.phase||0)+dt*15;
 d.bend=w*(.22+.78*contact+.12*lift+.12*Math.sin(Math.PI*foot));
 d.hold=w*(.17+.52*lift);d.touch=contact;
 follow(dt,d.returning&&w<.4);shadow.rotation.x=-Math.PI/2-.215*w;
 const rest=d.leaving||d.returning?1:ease(w,0,.86);
 pencil.position.lerpVectors(d.pen,tipRest,rest);pencil.position.y+=.026*Math.sin(Math.PI*rest);
 pencil.quaternion.copy(d.penRot).slerp(new T.Quaternion(),rest);
 if(!d.leaving&&!d.returning&&w<.42)reachFor(gripRest.clone().applyQuaternion(pencil.quaternion).sub(tipRest.clone().applyQuaternion(pencil.quaternion)).add(pencil.position),1-ease(w,0,.36));
 if(m){
  const obj=idx===2?cutStar:seal;
  const a=ease(u,0,.2)*(1-ease(u,.72,.93));
  const hand=p.clone().add(new V(-.028,.046,.012));
  const at=target.clone();if(m.blank)at.copy(onPaper(-.202,.412,.002))
  obj.visible=true;obj.position.lerpVectors(hand,at,ease(u,.08,.52));obj.position.y+=lift*.029+(idx<2?.034*ease(u,.67,.93):0);
  obj.rotation.set((idx===2?-Math.PI/2:0)-.214,.05,.22*lift);obj.scale.setScalar(m.blank?ease(u,0,.2):a);
  rubber.material.color.setHex(idx?0x8a4126:0x305856);
  reachFor(obj.position.clone().add(new V(0,idx===2?.004:.022,0)),a);
  if(!m.hit&&u>=.59){
   m.hit=true;foley(idx===2?'leaf':'stamp');tone([330,415,523][idx]);scatter(at,.27);
   const g=pageMap.image.getContext('2d');g.save();g.beginPath();g.arc(126+idx*224,134,85,0,7);g.clip();
   g.drawImage(ticket(m.blank?2:idx+1),0,0);g.restore();pageMap.needsUpdate=true;
   if(idx===2)leftBlank=m.blank
  }
  if(u>=1){
   d.move=null;obj.visible=false;
   if(m.blank){cutStar.position.copy(at);cutStar.scale.setScalar(1);cutStar.visible=true}
   d.index++;
   if(d.index===3){d.issued=d.time;d.last=p.clone();talk(11);sparkle(392);$('leavePage').hidden=true}
   else {stamped=d.index;save(d.from);toolChoices(d)}
  }
 }
 const focus=surface.clone().add(new V(.01,.032,-.009));
 const eye=focus.clone().add(new V(-.087,.163,-.097));
 camera.position.lerpVectors(d.leaving?d.oldCamera:d.eye,eye,w);
 camera.lookAt(focus);camera.quaternion.slerp(d.leaving?d.oldRot:d.rot,1-w);
 camera.fov=T.MathUtils.lerp(d.leaving?d.oldFov:d.fov,Math.max(40,2*Math.atan(.41/camera.aspect)*180/Math.PI),w);
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
 if(d.issued){
  const st=ease(d.time-d.issued,1.18,1.91);
  page.scale.setScalar(1-.99*st);page.position.copy(surface).lerp(p.clone().add(new V(-.018,.05,.015)),st);page.position.y+=.015*Math.sin(Math.PI*st);page.rotation.z=-st*.32;
 }
 if(d.issued&&!d.leaving&&d.time-d.issued>2.04)leavePage();
 if(d.leaving&&w===0)finishPage()
}

function interact(handled=false){if(action||art)return;
 if(!active||modal||haul||climb||film||phase===9&&opening<1)return;if(near==null){route();return}
 if(handled!==true&&near>=8&&near<=12){
  const prop=near;return perform('inspect',.6,()=>{near=prop;interact(true)},prop)
 }
 reach=1;guide=false;
 if(!seen.includes(near))seen.push(near);save();
 switch(near){
 case 15:return mount();
 case 1:return perched?perform('search',.65,box):mount();
 case 2:if(phase<2)return message('模型梯','上面是我的画本。先去纸箱找找。','看看附近',()=>guide=true);
 if(phase===2)advance(3);return ladder();
 case 3:if(phase===3)return perform('leaf',.89,()=>{advance(4);talk(8)});
 if(phase===6){rub();beginSeals(art);return}
 return message('摊开的画本',phase>=7?'票收好了。去桌子底下试试吧。':phase===4?'有点暗。绕过水彩盒，走上台灯底座。':'顺着纸面轻轻涂一遍，应该能看清了。');
 case 4:if(!closeTo(4))return say('先走上台灯底座。');if(phase===4)return perform('lamp',.79,()=>{advance(5);talk(9)});
 return message('台灯',phase<4?'灯下摊着我的画本。':'灯罩上还粘着一小块双面胶。');
 case 5:if(phase===5)return rub();
 return message('短铅笔','上面两排小牙印。小时候一想不出来画什么，我就咬笔头。');
 case 6:return ladder();
 case 7:if(phase<8)return message('门上的小缝','缝刚好能塞进一张纸。旁边写着“凭票入场”。','继续找',()=>guide=true);
 if(phase===9)return finish();
 if(chosen!=='门票')return say('点物品栏的门票，再按 E');
 return perform('send',1.03,()=>advance(9));
 case 8:return message('揉皱的纸团','“今天做恐龙。胶水挤多了，报纸一直粘手。尾巴明天再做。”');
 case 9:return message('旧木箱','侧面写着“我的东西，别扔”。底下又加了两个感叹号。');
 case 10:return message('纸箱里的半只恐龙','尾巴没装，肚子上还露着一块旧报纸。尾巴那截我一直没粘上去。');
 case 11:return message('蓝颜料','这瓶蓝偏绿。我又兑了点白，才调出画上那个颜色。');
 case 12:return message('几张草稿','画到一半的船，没寄的信，还有一张去青海的路线图。车次都查好了，实习排班一出，又没去成。');
 }
}
function finish(){
 const arrival=leftBlank?'票上空着一格，门还是开了。':'检票口咔哒一响，门开了。';
 message('第一件展品',arrival+'\n门后是一座大厅。正中间的木船还没装帆。\n\n我还记得，调出第三种蓝的时候，我高兴了好半天。','进入博物馆',()=>location.assign('?museum'));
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
 ['台灯','绕过水彩盒，走上灯座，按下小开关。','M48 20L76 13 81 19 61 66 M56 65L74 21 54 27 M39 21Q31 13 21 29L13 38 48 54 49 31Z M14 39Q21 47 47 54 M21 44Q19 57 35 49 M42 66Q59 60 78 67L82 74Q59 81 38 73Z M24 56L19 65 M10 47L4 50 M36 61L36 69'],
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
   if(action||art||!active||modal||haul||film||climb)return;
   chosen=chosen===name?'':name;bag();tone(432);
   say(!chosen?'已放回':phase===6?'回到画本，按 E 使用'+name:phase===8?'靠近小门，按 E 使用门票':phase===7?'带着门票下木梯':'画本里原来夹着这颗星星。')
  };
  $('bag').append(b);if(name&&!chosen)rustle(b,[{opacity:.35,transform:'translateY(-10px) scale(.73)'},{opacity:1,transform:'none'}],320)
 }
}
function journal(){if(action||art)return;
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
function leap(){if(action||art)return;if(haul)return;if(active&&!film&&!modal&&!climb&&(perched||closeTo(1)))return mount();if(!active||film||modal||climb)return;if(near===2||near===6){interact();return}buffer=.19}
$('jump').onclick=leap;
onkeydown=e=>{
 if(looking)return boxKey(e);if(e.repeat||action)return;if(art?.sealing){if(e.code==='Escape')leavePage();else if(/^Digit[12]$/.test(e.code))pressSeal(+e.key-1);return}if(art){e.preventDefault();if(e.code==='Escape')leavePage();else if(e.code==='Space')keys.space=true;else if(e.code==='KeyE')keys.e=true;return}if(e.code==='KeyJ'&&modal&&$('dialog').classList.contains('spread')){$('next').click();return}if(film){if(['Space','Escape','Enter'].includes(e.code)){e.preventDefault();endFilm(true)}return}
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
let drag,tapOrigin;
$('pin').onclick=()=>route();
canvas.onpointerdown=e=>{if(art){if(art.sealing||art.time<2.54||art.complete||art.leaving)return;canvas.setPointerCapture(e.pointerId);art.down=true;art.pointer=e.pointerId;readPointer(e);art.approaching=true;art.firstPoint=art.aim.clone();return}canvas.setPointerCapture(e.pointerId);drag=e;tapOrigin=e};
canvas.onlostpointercapture=()=>{tapOrigin=drag=null;releaseStroke()};
canvas.onpointermove=e=>{if(art){if(art.down&&e.pointerId===art.pointer)readPointer(e);return}
 if(action||film||haul||climb||!drag||!active||modal)return;
 auto=guide=false;yaw-=(e.clientX-drag.clientX)*4.4/innerWidth;
 pitch=clamp(pitch+(e.clientY-drag.clientY)*1.8/innerHeight,.12,.88);drag=e;
};
let action=null,footBeat=-1,ambientBeat=-1;
const quietMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const wand=new T.Mesh(new T.PlaneGeometry(.072,.028),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:1}));
wand.visible=false;scene.add(wand);
const stampMap=new T.CanvasTexture(ticket(3));stampMap.colorSpace=T.SRGBColorSpace;wand.material.map=stampMap;
const leafG=new T.PlaneGeometry(.115,.137,14,1);
const leaf=new T.Mesh(leafG,new T.MeshStandardMaterial({map:stationery(),side:T.DoubleSide,color:0xffe7b9,roughness:1}));
scene.add(leaf);leaf.visible=false;
function turnLeaf(u){
 const a=leafG.attributes.position;
 for(let i=0;i<a.count;i++){
  const l=(i%15)/14,z=i<15?.118:0,angle=Math.PI*ease(u,.04,.95)-Math.sin(u*Math.PI)*.58*l;
  a.setXYZ(i,-.188-.116*l*Math.cos(angle),.502+(z-.06)*.218+.105*l*Math.sin(angle)+.004,.356+z)
 }
 a.needsUpdate=true;leafG.computeVertexNormals();leaf.frustumCulled=false;
 leaf.visible=u>.07&&u<.93
}
function note(freq,gain=.035,len=.61,delay=0,type='sine',drop=1){
 if(muted||!ac||ac.state==='closed')return;
 const at=ac.currentTime+delay,osc=ac.createOscillator(),g=ac.createGain();
 osc.type=type;osc.frequency.setValueAtTime(freq,at);osc.frequency.exponentialRampToValueAtTime(freq*drop,at+len);
 g.gain.setValueAtTime(.00001,at);g.gain.exponentialRampToValueAtTime(gain,at+Math.min(.03,len*.18));g.gain.exponentialRampToValueAtTime(.00001,at+len);
 osc.connect(g).connect(ac.destination);osc.start(at);osc.stop(at+len+.03)
}
function foley(kind){
 if(!ac||muted)return;
 const isStep=kind==='step',page=kind==='leaf',stamp=kind==='stamp';
 const len=page?.31:isStep?.078:.14,n=Math.floor(ac.sampleRate*len);
 const buffer=ac.createBuffer(1,n,ac.sampleRate),d=buffer.getChannelData(0);
 for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2)*Math.min(1,i/89);
 const node=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter();
 node.buffer=buffer;f.type='bandpass';f.frequency.setValueAtTime(page?1900:stamp?840:440,ac.currentTime);
 f.frequency.exponentialRampToValueAtTime(page?6400:165,ac.currentTime+len);
 g.gain.value=page?.125:isStep?.075:.18;
 node.connect(f).connect(g).connect(ac.destination);node.start();
 if(!page)note(isStep?128:stamp?190:232,isStep?.022:.055,len*1.4,0,'sine',.43)
}
function sparkle(base){
 [1,1.25,1.5,2].forEach((a,i)=>note(base*a,.029-i*.004,1.53,i*.093))
}
function rustle(el,frames,duration=390){
 if(!quietMotion)el.animate(frames,{duration,easing:'cubic-bezier(.23,.76,.28,1)'})
}
function touchPaper(){
 foley('leaf');
 rustle(document.querySelector('article'),[{opacity:.42,transform:'perspective(750px) translateY(8px) rotateX(-8deg) rotateZ(-1.5deg)'},{opacity:1,transform:'none'}],325)
}

const origins={search:new V(.508,.29,.473),collect:new V(.508,.29,.473),leaf:new V(-.19,.502,.38),lamp:new V(-.580,.475,.580),send:new V(-.217,.226,.632)};
function perform(kind,duration,done,prop){
 if(action)return;stopTalk();say('');
 const target=origins[kind]||new V(...[pts[prop].x,pts[prop].y,pts[prop].z]);
 const look=Math.atan2(target.x-p.x,target.z-p.z);
 action={kind,duration:quietMotion?.28:duration,done,t:0,look:yaw+Math.atan2(Math.sin(look-yaw),Math.cos(look-yaw)),target,yaw,turn,pitch,at:p.clone()};
 auto=guide=false;clearKeys();drag=null;near=null;
 $('pin').hidden=true;$('prompt').style.display='none';$('help').textContent='';
 for(const c of crumbs)c.visible=false;
 if(kind==='send'){stampMap.image=ticket(leftBlank?2:3);stampMap.needsUpdate=true}
}
function handAct(dt){
 const a=action,k=a.kind,u=Math.min(1,(a.t+=dt)/a.duration);
 elapsed+=dt;
 const lean=ease(u,.05,.49)*(1-ease(u,.57,.99));
 const stretch=ease(u,.08,.4)*(1-ease(u,.66,1));
 a.bend=lean*({collect:1.1,search:.86,leaf:.44,lamp:.86,send:.28}[k]||.52);
 a.sideView=quietMotion?0:k==='lamp'?0:k==='leaf'?.31*lean:0;
 yaw=T.MathUtils.lerp(a.yaw,a.look,ease(u,0,.36));turn=0;
 pitch=T.MathUtils.lerp(a.pitch,k==='send'?.18:k==='lamp'?.57:.55,lean*.55);
 follow(dt,false);
 const wrist=avatar.localToWorld(new V(-.023,.073-.036*a.bend,.04));
 const dest=wrist.clone().lerp(a.target,lean*.6);
 if(k==='leaf')turnLeaf(u);if(k==='lamp')dest.copy(a.target);
 if(k==='collect'){
  const take=ease(u,.36,.81),tuck=ease(u,.76,.99);
  token.position.copy(a.target).lerp(wrist,take);
  token.position.y+=.085*Math.sin(take*Math.PI);token.position.x-=.034*Math.sin(take*Math.PI);
  token.scale.setScalar(1-.88*tuck);token.rotation.x=-Math.PI*.5-take*1.36;token.rotation.z=take*2.3;
  dest.copy(token.position)
 }
 if(k==='send'){
  const slot=ease(u,.36,.96);
  wand.visible=u<.949;wand.position.copy(wrist).lerp(a.target,slot);
  wand.position.y+=.048*Math.sin(slot*Math.PI);
  wand.rotation.set(-1.42*ease(slot,.6,1),Math.PI+.18*(1-slot),-.18*(1-slot));
  wand.scale.setScalar(ease(u,0,.24)*(1-ease(u,.84,.96)));dest.copy(wand.position)
 }
 reachFor(dest,stretch);
 if(!a.fired&&u>=(k==='send'?.83:.42)){
  a.fired=true;
  if(k==='lamp'){glow.intensity=.264;foley('click');sparkle(294);scatter(switchPoint,.61)}
  else if(k==='collect'){sparkle(523);scatter(a.target)}
  else if(k==='send'){foley('stamp');sparkle(329);scatter(a.target,1.25)}
  else foley('leaf')
 }
 if(k==='lamp'&&a.fired)glow.intensity+=(.235-glow.intensity)*.09;
 if(!quietMotion){camera.fov-=(k==='lamp'?10:5)*lean;camera.updateProjectionMatrix()}
 if(u>=1){
  action=null;wand.visible=leaf.visible=false;
  token.position.set(.508,.286,.473);token.scale.setScalar(1);token.rotation.x=-Math.PI/2;token.rotation.z=0;
  if(k==='lamp')yaw-=.96; a.done();token.visible=phase<2
 }
}

const switchPoint=origins.lamp;
function addSlot(){
 if(!door)return;
 const angle=hinge.rotation.y;hinge.rotation.y=1.04;hinge.updateMatrixWorld(true);
 const at=new V(-.219,.259,.49),hits=new T.Raycaster(at,new V(0,0,1),.02,.31).intersectObject(door,true);
 const z=hits.length?hits[0].point.z-.003:.685;
 const part=(dx,dy,dz,w,h,d,color)=>{
  const bit=solid(at.x+dx,at.y+dy,z+dz,w,h,d,color);bit.material.map=timber;
  bit.material.metalness=.21;bit.material.roughness=.49;hinge.attach(bit);return bit
 };
 part(0,0,0,.079,.019,.005,0xb1773c);
 part(0,0,-.003,.066,.007,.002,0x241518);
 part(0,.006,-.005,.074,.003,.006,0xe4b75c);
 for(const side of [-1,1]){
  const rivet=new T.Mesh(new T.SphereGeometry(.00165,12,8),new T.MeshStandardMaterial({color:0xd2a46f,roughness:.52,metalness:.36}));
  rivet.position.set(at.x+side*.036,at.y,z-.003);scene.add(rivet);hinge.attach(rivet)
 }
 origins.send.set(at.x,at.y,z-.004);
 hinge.rotation.y=angle;hinge.updateMatrixWorld(true);
}


function update(dt){
 if(looking){lookTick(dt);return}
 if(action){handAct(dt);return}
 if(art){work(dt);return}
 if(haul){
  elapsed+=dt;const u=Math.min(1,haul.time+=dt*1.18),v=u*u*(3-2*u);
  const a=haul.down?Math.PI:0;
  yaw=haul.angle+Math.atan2(Math.sin(a-haul.angle),Math.cos(a-haul.angle))*Math.min(1,u*3);
  p.lerpVectors(haul.from,haul.to,haul.down?Math.min(1,v*1.65):v*v);
  p.y=T.MathUtils.lerp(haul.from.y,haul.to.y,v);
  p.y+=Math.sin(v*Math.PI)*(haul.down?.087:.048);step+=dt*9;
  pitch=.44;follow(dt,true);if(!haul.down)reachFor(new V(.432,.294,.383),ease(u,.07,.4)*(1-ease(u,.64,.91)));near=null;$('prompt').style.display='none';$('pin').hidden=true;
  if(u===1){softLand=1;foley('land');perched=!haul.down;haul=null;routeKey='';clearKeys();save()}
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
  const t=Math.min(1,climb.time/2.5),a=topFloor?1-t:t,s=clamp((a-.16)/.65,0,1),u=s-.007*Math.sin(s*14*Math.PI);
  const approach=ease(t,0,.165);
  p.lerpVectors(climb.from,new V(railX-(topFloor?.119*(1-clamp(a/.19,0,1)):0),.129+.316*u,.106+.112*u+.061*clamp((a-.81)/.19,0,1)),approach);
  const aim=0;
  yaw=climb.yaw+Math.atan2(Math.sin(aim-climb.yaw),Math.cos(aim-climb.yaw))*approach;
  pitch=T.MathUtils.lerp(climb.pitch,topFloor?-.69:.52-.85*clamp((a-.64)/.36,0,1),approach);
  if(t===1){softLand=1;pitch=.32;climb=null;topFloor=!topFloor;if(!topFloor&&phase===7)advance(8);guide=true;save();tone(396)}
 }

 token.visible=phase<2;dino.visible=snap.visible=print.visible=paperNote.visible=!topFloor;
 glow.intensity+=((active&&phase<5?.061:.237)-glow.intensity)*(1-Math.exp(-dt*7));
 if(phase===9&&opening<1&&active&&!modal){
  if(!opening){note(128,.049,1.23,0,'triangle',.68);scatter(new V(-.216,.215,.598),1.62)}opening=Math.min(1,opening+dt*.48);if(opening===1)finish()
 }
 hinge.rotation.y=1.04-ease(opening)*1.50;portal.intensity=.002+ease(opening)*.111;
 const moved=Math.hypot(p.x-before.x,p.z-before.z)>.00001;
 travel=moved?Math.atan2(p.x-before.x,p.z-before.z)-yaw:0;
 follow(dt,!perched&&walking&&moved);
 if(active&&phase===9&&opening>0&&!quietMotion){
  camera.fov-=11*ease(opening);camera.updateProjectionMatrix();
  const goal=camera.quaternion.clone();camera.lookAt(-.21,.221,.66);camera.quaternion.slerp(goal,1-ease(opening));camera.updateMatrixWorld()
 }
 near=null;if(climb)$('help').textContent=topFloor?'正在下梯…':'正在上梯…';if(!walking){$('pin').hidden=true;$('prompt').style.display='none'}
 if(walking){
  const id=targetId(),arrived=closeTo(id);
  if(arrived&&[14,7,15].includes(lastCue)&&!voiceNode)stopTalk();
  if(perched)near=1;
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
  if(near!=null)$('prompt').textContent=near===15?'空格　跳下纸箱':near===1?(perched?'E　翻找纸箱':'空格　攀上纸箱'):(near===id?'E　':'额外发现 · E　')+(near===7?(chosen==='门票'?'把票塞进门缝':'选择门票'):near===3&&phase===6?'继续盖章':pts[near].name);
  if(near!=null&&matchMedia('(pointer:coarse),(max-width:700px)').matches){
   $('prompt').textContent=$('prompt').textContent.replace(/^(空格|E)　/,'');
   $('help').textContent='点击右下角提示'
  }
  const loc=new V(target.x,target.y,target.z).project(camera);
  $('pin').hidden=perched||phase===9||id===4&&arrived||loc.z>1||loc.z<0||Math.abs(loc.x)>.97||Math.abs(loc.y)>.94;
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
const washUniforms={mood:{value:new V()},baseMap:{value:washTarget.texture},depthMap:{value:washTarget.depthTexture},texel:{value:new T.Vector2()},planes:{value:new T.Vector2()}};
const washMaterial=new T.ShaderMaterial({
 uniforms:washUniforms,depthTest:false,depthWrite:false,toneMapped:false,
 vertexShader:`varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 st;
 uniform sampler2D baseMap,depthMap;
 uniform vec2 texel,planes;uniform vec3 mood;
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
  vec2 drift=texel*vec2(4.1,3.4);
  vec3 halo=vec3(0.);
  for(int k=0;k<4;k++){
   float n=float(k)*1.570796;
   vec2 offset=vec2(sin(n+.4),cos(n+.4))*drift;
   vec3 hi=texture2D(baseMap,st+offset).rgb;
   halo+=max(vec3(0.),hi-.65)+.52*max(vec3(0.),texture2D(baseMap,st+offset*3.).rgb-.67);
  }
  col+=halo*(.073+.1*mood.x);
  float border=dot((st-.5)*vec2(1.,1.1),(st-.5)*vec2(1.,1.1));
  col*=1.-.49*border;
  if(mood.y>.5){
   // Cool shadows, warm lamplight. Distance modulates the haze behind the player.
   float fog=smoothstep(.23,1.58,z);
   col*=mix(vec3(.81,.89,1.085),vec3(1.046,1.016,.946),smoothstep(.055,.37,L));
   col+=vec3(.007,.014,.032)*(1.-smoothstep(.05,.27,L));
   col=mix(col,vec3(.27,.40,.53),fog*(.24+.15*mood.x));
   col+=vec3(.82,.51,.19)*mood.z*smoothstep(.28,.75,L)*.24;
  }
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`
});
flatScene.add(new T.Mesh(new T.PlaneGeometry(2,2),washMaterial));
// Moonlit sea. Screen coordinates are measured in units of viewport height.
const sea=new T.Scene(),seaCam=new T.PerspectiveCamera(38,1,.01,9);
const skyTime={value:0},skyRatio={value:1},voyage={value:0};
const noisePixels=new Uint8Array(256*256);
{const {rnd}=ink(null,1972);for(let i=0;i<noisePixels.length;i++)noisePixels[i]=rnd()*256}
const noiseTile=new T.DataTexture(noisePixels,256,256,T.RedFormat);
noiseTile.wrapS=noiseTile.wrapT=T.RepeatWrapping;
noiseTile.magFilter=noiseTile.minFilter=T.LinearFilter;noiseTile.needsUpdate=true;
const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 depthTest:false,depthWrite:false,toneMapped:false,
 uniforms:{t:skyTime,ratio:skyRatio,sail:voyage,tile:{value:noiseTile}},
 vertexShader:`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,1.,1.);}`,
 fragmentShader:`varying vec2 uv0;uniform float t,ratio,sail;uniform sampler2D tile;
 float noise(vec2 q){return texture2D(tile,q/256.).r;}
 float cloud(vec2 q){
  return .5*noise(q)+.26*noise(q*2.13)+.14*noise(q*4.41)+.07*noise(q*9.2)+.03*noise(q*19.);
 }
 float stars(vec2 p,float scale){
  vec2 id=floor(p*scale);
  vec2 h=vec2(noise(id+.5),noise(id.yx+86.5));
  vec2 q=(fract(p*scale)-.15-.7*h);
  float k=.58+.42*cos(t*(.6+h.y)+h.x*64.);
  float f=length(q);
  float core=1.-smoothstep(.008,.023,f);
  float arms=exp(-35.*sqrt(abs(q.x*q.y))-12.*f);
  return step(.72,h.x)*k*(core+step(.93,h.x)*(2.*arms+exp(-11.*f)));
 }
 void main(){
  vec2 p=uv0;
  float wide=smoothstep(.69,1.38,ratio);
  float horizon=mix(.365,.425,wide)-.055*sail;
  vec2 moon=vec2(mix(.72,.53,wide)-.17*sail,.712+.038*sail);
  vec2 q=(p-moon)*vec2(ratio,1.);
  float v=p.y-horizon;
  float radius=mix(.099,.143,wide)+.049*sail;
  float width=abs(q.x);
  float d=length(q)/radius;
  float paper=noise(p*vec2(ratio,1.)*620.);
  float time=t*.034;
  vec2 a=vec2(q.x+time*.18,p.y);
  float haze=cloud(a*vec2(4.,9.));
  vec3 gold=vec3(1.,.709,.363);
  vec3 col=mix(vec3(.97,.611,.419),vec3(.171,.397,.510),smoothstep(.0,.23,v+.06*haze));
  col=mix(col,vec3(.025,.066,.163),smoothstep(.08,.61,v+.06*haze));
  col+=vec3(.04,.13,.105)*smoothstep(.38,.81,haze);
  col+=vec3(.94,.55,.235)*exp(-1.38*d);
  col+=vec3(.33,.16,.074)*exp(-8.*abs(d-1.));
  float craters=cloud(q*28.+18.);
  vec3 lunar=mix(vec3(.96,.704,.39),vec3(1.,.98,.797),smoothstep(.03,.75,craters+.16*q.y/radius));
  col=mix(col,lunar,1.-smoothstep(.993,1.006,d));
  col+=vec3(1.,.92,.68)*smoothstep(1.,1.4,d)*(stars(a,14.)+stars(a,36.)*.53)*smoothstep(.067,.27,v);
  for(int i=0;i<3;i++){
   float f=float(i);
   vec2 b=vec2(a.x*4.+f*48.+time*(.2+f*.15),p.y*(10.+f*3.));
   float band=cloud(b);
   float curve=v-(.07+.092*f)-.08*sin(4.*q.x+f*3.)-.15*(band-.5);
   float w=(.067+.04*band)*smoothstep(.36,.64,cloud(b*.4));
   float edge=abs(curve)-w;
   vec3 vapor=mix(vec3(.24,.317,.449),vec3(.991,.711,.50),clamp(.34+.28*band+.32*exp(-2.*width)-.15*f+.26*curve/.07,0.,1.));
   col=mix(col,vapor,(1.-smoothstep(-.02,.016,edge))*.84*smoothstep(.0,.027,w));
   col+=vec3(.22,.154,.092)*exp(-140.*abs(edge))*smoothstep(.008,.04,w);
  }
  for(int i=0;i<3;i++){
   float f=float(i),x=q.x+f*53.-sail*.05*(1.+f);
   float hill=(.1+.13*cloud(vec2(x*7.,22.))-.064*f)*smoothstep(.02,.49,abs(q.x-.065))+.019;
   hill*=.38+.81*cloud(vec2(x*12.,1.));
   vec3 ridge=mix(vec3(.40,.417,.521),vec3(.048,.165,.236),f*.47);
   ridge+=gold*(.48-.145*f)*exp(-width*3.);
   col=mix(col,ridge,1.-smoothstep(hill-.003,hill+.001,v));
  }
  if(v<0.){
   float z=-v;
   vec2 r=vec2(q.x*6./(.4+z),7./(.16+z)+time*3.);
   float waves=cloud(r*vec2(1.,2.8)+vec2(time,0.));
   float streak=noise(r*vec2(3.,5.)+vec2(-time*2.,0.));
   float wx=abs(q.x+(waves-.51)*(.28+1.25*z));
   float path=exp(-wx*8.);
   col=mix(vec3(.108,.35,.417),vec3(.019,.071,.16),smoothstep(.0,.48,z));
   col+=vec3(.10,.29,.30)*(waves-.42)*1.34;
   col+=vec3(.58,.37,.22)*exp(-z*15.-width*3.);
   col+=gold*path*(.16+smoothstep(.39,.63,waves+.13*streak)*.84)*exp(-3.*z);
   col+=vec3(.32,.73,.81)*smoothstep(.64,.77,waves*.6+streak*.4)*.42;
   col+=vec3(1.,.88,.55)*smoothstep(.55,.65,waves*.48+streak*.52)*exp(-wx*11.-z*2.7);
   vec2 wake=vec2((q.x-.17*ratio+.06*sail)*.64,(p.y-(.246-.08*sail))*2.7);
   float ring=length(wake)+.015*(streak-.5);
   col*=1.-.55*exp(-ring*11.);
   col+=vec3(.41,.829,.829)*pow(max(0.,cos(157.*ring-t*2.3)),9.)*exp(-7.*ring)*waves;
  }
  col+=.042*(paper-.5);
  gl_FragColor=vec4(pow(max(col,vec3(0.)),vec3(2.2)),.79);
 }`
}));
sky.renderOrder=-120;sky.frustumCulled=false;sea.add(sky);
const ship=new T.Group(),lantern=new T.PointLight(0xff972e,.083,.7);
sea.add(ship,new T.HemisphereLight(0xbad9ff,0x73647d,1.38));
const bounceLight=new T.DirectionalLight(0xffe8c4,1.11);bounceLight.position.set(-2,1,4);sea.add(bounceLight);
const moonLight=new T.DirectionalLight(0xffe7ae,2.6);
moonLight.position.set(1,3,-2);sea.add(moonLight);
const paperHull=document.createElement('canvas');paperHull.width=paperHull.height=512;
{
 const c=paperHull.getContext('2d');c.fillStyle='#fff1d3';c.fillRect(0,0,512,512);
 for(let i=0;i<512;i+=30){c.fillStyle='#54737350';c.fillRect(0,i,512,1.6)}
 c.fillStyle='#ba554962';c.fillRect(75,0,2,512);
 c.save();c.translate(352,258);c.scale(.28,.28);motif(c,2);c.restore();flecks(c,512,512)
}
const leafMap=new T.CanvasTexture(paperHull);leafMap.colorSpace=T.SRGBColorSpace;
function fold(points,color,printed=false){
 const g=new T.BufferGeometry().setFromPoints(points.map(a=>new V(...a)));
 g.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap(([x,y])=>[x*1.4+.52,y*1.8+.2]),2));
 g.setIndex(points.length===4?[0,1,2,0,2,3]:[0,1,2]);g.computeVertexNormals();
 const sheet=new T.Mesh(g,new T.MeshStandardMaterial({color,map:printed?leafMap:null,roughness:1,side:T.DoubleSide}));
 ship.add(sheet);
 const edge=new T.LineLoop(g,new T.LineBasicMaterial({color:0x663721,transparent:true,opacity:.54}));
 ship.add(edge);return sheet
}
const bow=[-.363,.175,0],stern=[.383,.146,0];
for(const s of [-1,1]){
 const l=[-.201,.005,s*.051],r=[.209,.005,s*.051],m=[.024,.084,s*.094];
 fold([bow,l,m],0xffd9a0,true);fold([l,r,m],0xffedcc,true);fold([m,r,stern],0xdbc8b3,true);
 fold([bow,m,[.04,.056,0]],0xffde9a);fold([m,stern,[.04,.056,0]],0xffcd89)
}
fold([[-.25,.06,-.065],[.25,.06,-.065],[.25,.06,.065],[-.25,.06,.065]],0x815237);
const mast=new T.Mesh(new T.CylinderGeometry(.003,.005,.457,8),new T.MeshStandardMaterial({color:0x814730}));
mast.position.set(.055,.29,-.023);ship.add(mast);
{const high=[.063,.485,-.023],low=[.064,.121,-.023],corner=[.288,.104,0],mid=[.126,.196,.06];
fold([high,low,mid],0xffedbb,true);fold([high,mid,corner],0xffdf94,true);fold([mid,low,corner],0xffb56a);
fold([[.04,.425,-.028],[-.080,.303,-.06],[.04,.228,-.033]],0xffce78,true);
fold([[.052,.503,-.014],[-.084,.526,-.024],[-.046,.488,-.01],[.051,.458,-.02]],0xe35436);
}
const haloTex=document.createElement('canvas');haloTex.width=haloTex.height=128;
{
 const c=haloTex.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);
 for(const [x,a] of [[0,1],[.06,.84],[.22,.34],[.52,.10],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+a+')');
 c.fillStyle=g;c.fillRect(0,0,128,128)
}
const auraTexture=new T.CanvasTexture(haloTex);
function aura(parent,color,size,x,y,z){
 const sprite=new T.Sprite(new T.SpriteMaterial({map:auraTexture,color,depthWrite:false,blending:T.AdditiveBlending,transparent:true}));
 sprite.position.set(x,y,z);sprite.scale.setScalar(size);parent.add(sprite);return sprite
}
lantern.position.set(-.245,.192,.028);ship.add(lantern);
const beacon=aura(ship,0xffb33f,.236,-.26,.208,.055);
const lucky=new T.Mesh(new T.ExtrudeGeometry(new T.Shape(silhouette.map(([x,y])=>new T.Vector2(x*.0005,-y*.0005))),{depth:.003,bevelEnabled:false}),new T.MeshBasicMaterial({color:0xffec9b}));
ship.add(lucky);
const motes=[];
{const {rnd}=ink(null,548);for(let i=0;i<72;i++){
 const s=aura(sea,i%4?0xffcf67:0xbbffff,.011+.031*rnd(),0,0,.10+.6*rnd());
 motes.push({s,x:rnd()*2.4-1.2,y:rnd()-.5,ph:rnd()*7})
}}
function dreamFrame(t,f){
 const a=camera.aspect,portrait=1-ease(a,.68,1.35);
 const k=Math.min(.99,a*1.13)*(1+f*.34);
 const center=(.201*(1-portrait)+portrait*.042)*a*(1-f);
 ship.scale.setScalar(k);ship.position.set(center+.009*Math.sin(t*.69),-.242-.08*f-.086*portrait+.009*Math.sin(t*1.42),0);
 ship.rotation.set(.034*Math.sin(t*.79),.196+.108*Math.sin(t*.37)+f*.45,.028*Math.sin(t*1.22));
 skyTime.value=t;skyRatio.value=a;voyage.value=f;
 seaCam.position.set(0,.125,1.449);seaCam.lookAt(0,0,0);seaCam.aspect=a;seaCam.updateProjectionMatrix();
 for(const {s,x,y,ph} of motes){
  s.position.x=x+.12*Math.sin(t*.33+ph);
  s.position.y=y+.043*Math.sin(t*.84+ph*3.7);
  s.material.opacity=.58+.41*Math.sin(ph+t*1.23)
 }
 if(avatar.parent!==ship)ship.add(avatar);
 avatar.visible=true;avatar.scale.setScalar(1.73);
 avatar.position.set(-.127,.064,.007);avatar.rotation.set(.012,-1.91+.097*Math.cos(t*.84),-.021*Math.sin(t*1.22));
 for(const {o,rest,axis,base,side,twist} of bones){
  let roll=0,tilt=0,spin=0;
  if(o.name.endsWith('UpperArm')){roll=-side*(.42+.05*Math.sin(t*1.27));tilt=side===-1?-.98-.94*f:.11}
  if(o.name.endsWith('LowerArm'))tilt=side===-1?-.58:-.21;
  if(o.name==='Head'){tilt=.067+.15*Math.sin(.92*t)-.43*f;spin=.17*Math.sin(t*.7)}
  if(o.name==='Spine')tilt=.048+.026*Math.cos(t*2.1);
  o.quaternion.setFromAxisAngle(axis,tilt).multiply(new T.Quaternion().setFromAxisAngle(rest,roll)).multiply(new T.Quaternion().setFromAxisAngle(twist,spin)).multiply(base)
 }
 lucky.position.set(-.23+.139*f,.208+.015*Math.sin(t*1.6)+.324*f,.047);
 lucky.rotation.z=t*.49+f*3.2;beacon.position.copy(lucky.position);beacon.position.z+=.01;lantern.position.copy(beacon.position);
 lantern.intensity=.062+.009*Math.sin(t*2.4)+.04*f;
}
function dock(){
 if(avatar.parent!==ship)return;
 scene.add(avatar);avatar.scale.setScalar(1);avatar.rotation.set(0,yaw,0);avatar.visible=false
}


const moonbeam=new T.DirectionalLight(0xaccdff,1.9);
moonbeam.position.set(-.54,1.28,1.33);moonbeam.target.position.set(.02,.115,.1);scene.add(moonbeam,moonbeam.target);
moonbeam.castShadow=true;moonbeam.shadow.mapSize.set(1024,1024);
Object.assign(moonbeam.shadow.camera,{near:.05,far:3.5,left:-.91,right:.91,bottom:-.78,top:.78});
moonbeam.shadow.camera.updateProjectionMatrix();
moonbeam.shadow.bias=-.00022;moonbeam.shadow.normalBias=.00135;moonbeam.shadow.radius=2;
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
const deskLight=new T.SpotLight(0xffbd66,.013,.61,.82,.74,1.65);
deskLight.position.set(-.472,.686,.462);deskLight.target.position.set(-.303,.448,.375);
scene.add(deskLight,deskLight.target);
const doorAura=aura(scene,0xffc486,.38,-.219,.226,.631);
const lampAura=aura(scene,0xffbd69,.164,-.482,.619,.47);
const sparks=[];
function placeLight(){
 scene.traverse(o=>{
  if(o.isMesh&&o.material.isMeshStandardMaterial){
   o.receiveShadow=true;
   o.castShadow=o.name!=='1'&&o.name!=='2'&&o.position.z!==.88&&o.position.z!==-.51
  }
 });
 for(let i=0;i<25;i++){
  const s=aura(scene,i%3?0xffe08c:0xffba51,.009,0,0,0);
  s.visible=false;sparks.push(s)
 }
}
let embers=null;
function scatter(pos,strength=1){embers={pos:pos.clone(),power:strength,start:elapsed}}
function illuminate(){

 const shine=clamp((glow.intensity-.061)/.176,0,1);
 deskLight.intensity=.009+shine*.145;
 lampAura.material.opacity=.03+shine*.46;
 doorAura.material.opacity=opening*.95;
 dusts.rotation.y=.11*Math.sin(elapsed*.15);
 const u=embers?(elapsed-embers.start)/1.13:2;
 for(let i=0;i<sparks.length;i++){
  const s=sparks[i];s.visible=u>=0&&u<1;
  if(!s.visible)continue;
  const theta=i*2.4+u*.66,amp=embers.power*.093*(.4+i%5*.17);
  s.position.copy(embers.pos).addScaledVector(new V(Math.cos(theta)*.69,.46+i%7*.18,Math.sin(theta)*.6),amp*(1-(1-u)**2));
  s.position.y+=u*.055;
  s.scale.setScalar((.007+i%4*.004)*(1-u*u));s.material.opacity=1-u*u
 }
}


function illustrate(lens,w,h,world=scene){
 w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));
 washUniforms.mood.value.set(film||world===sea?1:0,world===scene?1:0,opening);if(world===scene)illuminate();
 washTarget.setSize(w,h);
 washUniforms.planes.value.set(lens.near,lens.far);
 const weight=clamp(h/718,.93,1.87);
 washUniforms.texel.value.set(weight/w,weight/h);
 r.setRenderTarget(washTarget);r.clear();r.render(world,lens);
 r.setRenderTarget(null);r.clear();r.render(flatScene,quadCam)
}
// Live title shot. The book, light, actor and desk all belong to the playable attic.
function titleShot(){
 const t=quietMotion?0:elapsed,a=camera.aspect,portrait=a<.93
 const breath=Math.sin(t*1.74)
 avatar.visible=shadow.visible=true
 avatar.position.set(-.222,.446+breath*.0008,.282)
 shadow.position.set(-.222,.447,.282);shadow.material.opacity=.8
 avatar.rotation.y=-1.37+.036*Math.sin(.54*t)
 for(const {o,base,axis,side,rest} of bones){
  const arm=o.name.endsWith('UpperArm')
  o.quaternion.setFromAxisAngle(axis,o.name==='Head'?-.08+.06*breath:arm?.065*side+.023*breath:o.name.endsWith('LowerArm')?-.21:0)
    .multiply(new T.Quaternion().setFromAxisAngle(rest,arm?-side*.48:0)).multiply(base)
 }
 camera.position.set(-.097+.009*Math.sin(.37*t),.635+.004*Math.sin(.5*t),-.045)
 camera.fov=portrait?68:42
 camera.lookAt(-.245,.503,.41)
 camera.updateProjectionMatrix()
 camera.projectionMatrix.elements[8]=portrait?-.16:-.28
 camera.projectionMatrix.elements[9]=portrait?-.08:0
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
 camera.updateMatrixWorld()
 illustrate(camera,canvas.width,canvas.height)
}
function render(){
 if(lightPanel)lightPanel.material.emissiveIntensity=active&&!film?2*ease(opening,0,.32):0;
 if(!active&&!film){titleShot();return}
 const isDream=film&&film.t<2.38;
 if(isDream){
  dreamFrame(elapsed,film?ease(film.t,0,2.4):0);
  illustrate(seaCam,canvas.width,canvas.height,sea);
 }else illustrate(camera,canvas.width,canvas.height)
}

const clock=new T.Clock();
function loop(){update(Math.min(.05,clock.getDelta()));render();requestAnimationFrame(loop)}
const loader=new GLTFLoader(),progress={};
function load(name){
 if(window.models)return loader.parseAsync(window.models[name],'');
 return loader.loadAsync('./assets/'+name+'.glb',e=>{
  progress[name]=e.loaded;$('status').textContent='正在打开阁楼  '+Math.min(99,Math.floor(((progress.attic||0)+(progress.hero||0))/24104512*100))+'%';
 });
}
let onStairs=false,gait=0,inspectBend=0;
function galleryHands({grip,beam,reachTo,amount}){
 for(const [sign,side] of [[-1,'Right'],[1,'Left']]){
  if(!grip&&(!(beam||reachTo)||sign===1))continue
  const [arm,fore,wrist]=['UpperArm','LowerArm','Hand'].map(n=>avatar.getObjectByName(side+'_'+n))
  const shoulder=where(arm)
  const alternating=grip && haul?.rise ? .009*sign*Math.sin(haul.rise*92) : 0
  const target=reachTo?reachTo.clone():grip?grip.clone().add(new V(sign*.009,alternating,0).applyAxisAngle(upAxis,yaw)):
    shoulder.clone().addScaledVector(beam,.012).add(new V(-.005,-.002,0).applyAxisAngle(upAxis,yaw))
  const weight=reachTo?amount:grip?ease(haul.time,0,.26)*(1-ease(haul.time,.56,.88)):1
  const elbow=target.clone().sub(shoulder).multiplyScalar(.5).add(new V(sign*.003,-.005,-.002).applyAxisAngle(upAxis,yaw))
  aimBone(arm,where(fore).sub(shoulder),elbow,weight)
  aimBone(fore,where(wrist).sub(where(fore)),target.sub(where(fore)),weight)
 }
}
const galleryMode=new URLSearchParams(location.search).has('museum');
const visit=document.createElement('button');
visit.textContent='参观博物馆';visit.onclick=()=>location.assign('?museum');
$('settings').before(visit);
if(galleryMode){
 $('cover').style.display='none';$('hud').style.display='none';
 const style=document.createElement('link');style.rel='stylesheet';style.href='./story.css?v=memory25';document.head.append(style)
 Promise.all([import('./museum.js?v=memory25'),load('hero')]).then(async ([module,h])=>{
  character(h.scene);active=true;jump=0;turn=travel=0;
  const tick=await module.museum(avatar,shadow,camera,canvas,(dt,moving,point,face,air,pull,onSteps,motion)=>{
   gait+=((motion.run&&moving&&!pull&&!air?1:0)-gait)*(1-Math.exp(-dt*12))
   onStairs=onSteps&&!pull&&!air
   inspectBend=motion.bend||0
   jump=air;haul=pull?{time:pull,rise:motion.climbing}:null
   elapsed+=dt;p.copy(point);yaw=face;follow(dt,moving);galleryHands(motion)
  },{sketch,tone,foley,paperStar:token.clone(),star:saveData?.phase>=7&&!saveData.leftBlank});
  function draw(){const world=tick(Math.min(.05,clock.getDelta()));illustrate(camera,canvas.width,canvas.height,world);requestAnimationFrame(draw)}
  draw()
 }).catch(e=>{console.error(e);$('cover').style.display='flex';$('status').textContent='博物馆加载中断，点击参观重试　'+e.message});
}else Promise.all([load('attic'),load('hero')]).then(([a,h])=>{
 scene.add(a.scene);a.scene.updateMatrixWorld(true);
 for(const name of ['book','paperball2']){
  const prop=a.scene.getObjectByName(name);
  if(prop){const pos=prop.getWorldPosition(new V());pos.z+=.052;prop.position.copy(prop.parent.worldToLocal(pos))}
 }
 a.scene.updateMatrixWorld(true);obstacles(a.scene);character(h.scene);bindPen(a.scene);scene.children.filter(m=>m.isMesh&&m.geometry.type==='BoxGeometry').forEach(m=>{cutaway(m.material);if(Math.abs(m.position.x-railX)<.06&&m.position.z>.135&&m.position.z<.27){m.updateMatrixWorld();const g=m.geometry.clone().applyMatrix4(m.matrixWorld);bake(g);g.dispose()}});
 a.scene.traverse(o=>{if(/small.?door/i.test(o.name))door=o});
 hinge=new T.Group();scene.add(hinge);hinge.position.set(-.17,.132,.712);
 if(door)hinge.attach(door);hinge.rotation.y=1.04;addSlot();
 lightPanel=solid(-.21,.24,.812,.27,.29,.01,0xffdda0);
 lightPanel.material.emissive.set(0xffbc61);lightPanel.material.color.set(0x170e0b);lightPanel.material.emissiveIntensity=0;

 $('start').disabled=false;$('start').textContent=saveData?'重新开始':'进入阁楼';$('status').textContent='';
 $('replayIntro').hidden=$('continue').hidden=!saveData;placeLight();brushMaterials();ready=true;loop();
}).catch(err=>{$('status').textContent='加载中断 · '+err.message;$('start').disabled=false;$('start').textContent='重新载入';$('start').onclick=()=>location.reload()});

