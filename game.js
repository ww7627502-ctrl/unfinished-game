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
solid(0,.15,.88,1.8,.50,.02,0x394655);
const hands=new T.Scene(),eye=new T.PerspectiveCamera(58,1,.005,2),arms=[];
lit(hands);
function sleeves(h){
 let mesh;h.traverse(o=>{if(o.isSkinnedMesh)mesh=o});
 const g=mesh.geometry,ix=g.index.array,pos=g.attributes.position;
 for(const side of [1,-1]){
  const ids=[];
  for(let i=0;i<ix.length;i+=3){
   const j=ix[i];
   if(side*pos.getX(j)>.151 && pos.getY(j)<.56 && pos.getY(j)>.34)
    ids.push(ix[i],ix[i+1],ix[i+2]);
  }
  const geo=new T.BufferGeometry();
  for(const k of ['position','normal','uv'])geo.setAttribute(k,g.attributes[k].clone());
  geo.setIndex(ids);geo.translate(-side*.212,-.469,.014);
  const f=new V(.64*side,-.77,-.05).normalize(),right=f.clone().cross(new V(0,0,1)).normalize();
  const from=new T.Matrix4().makeBasis(right,right.clone().cross(f),f.clone().negate());
  const hand=new T.Mesh(geo,mesh.material);
  const q=new T.Matrix4().lookAt(new V(),new V(side*.57,.36,-1),new V(0,1,0));
  hand.quaternion.setFromRotationMatrix(q.multiply(from.invert()));
  hands.add(hand);arms.push({hand,side});
 }
}
function resize(){
 const a=innerWidth/innerHeight;
 camera.aspect=eye.aspect=a;
 camera.fov=a<1?82:68;
 camera.updateProjectionMatrix();eye.updateProjectionMatrix();
 r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.setSize(innerWidth,innerHeight);
}
onresize=resize;resize();
const sheet=document.createElement('canvas');sheet.width=768;sheet.height=550;
const ctx=sheet.getContext('2d');
ctx.fillStyle='#f1dfba';ctx.fillRect(0,0,768,550);
ctx.strokeStyle='#85664c';ctx.lineWidth=5;
function line(...p){ctx.beginPath();for(let i=0;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.stroke()}
line(40,454,717,448);line(88,450,86,183,660,187,665,448);line(97,453,100,206,649,207,653,449);
line(54,181,53,144,695,148,695,184,54,181);
line(232,137,232,78,365,94,502,73,506,139);line(365,91,366,143);
ctx.beginPath();ctx.arc(375,341,80,Math.PI,2*Math.PI);ctx.lineTo(455,450);ctx.lineTo(296,450);ctx.closePath();ctx.fillStyle='#ae603c';ctx.fill();ctx.stroke();
ctx.beginPath();ctx.arc(422,376,11,0,Math.PI*2);ctx.stroke();
ctx.fillStyle='#634e39';ctx.font='32px KaiTi,serif';ctx.fillText('这里有个门',493,301);
line(590,320,478,377,493,356);line(478,377,506,379);
const tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace;
const page=new T.Mesh(new T.PlaneGeometry(.168,.12),new T.MeshStandardMaterial({map:tex,side:T.DoubleSide}));
page.position.set(-.392,.188,.215);page.rotation.set(-.31,Math.PI,0,'YXZ');scene.add(page);
$('picture').src=sheet.toDataURL();
const p=new V(),keys={},slot='attic-eyes-1';
let yaw=0,pitch=0,phase=0,active=false,modal=false,ready=false,near,step=0,reach=0,guide=false,saveData,door,hinge,opening=0,muted=false,ac;
const pts=[
 {x:-.392,z:.215,y:.19,name:'捡起画纸',range:.205},
 {x:-.21,z:.605,y:.225,name:'看看小门',range:.216},
 {x:-.22,z:-.13,y:.25,name:'看看木箱',range:.19},
 {x:.509,z:.245,y:.16,name:'展开纸团',range:.16}
];
const blocks=[[-.75,-.5,.02,.28],[.035,.35,.002,.29],[.32,.72,.30,.68],[-.49,-.30,.17,.254],[-.7,-.54,.25,.71],[0,.16,.25,.71],[-.31,-.12,.55,.75]];
function free(x,z){return x>=-.69&&x<=.58&&z>=-.031&&z<=.472&&!blocks.some(([a,b,c,d],i)=>(i!==3||!phase)&&x>a&&x<b&&z>c&&z<d)}
function reset(){p.set(-.135,.129,-.024);yaw=innerWidth<innerHeight?-.66:-.55;pitch=.085;phase=0;guide=false;opening=0}
reset();
try{saveData=JSON.parse(localStorage.getItem(slot))}catch{}
function save(){
 saveData={x:p.x,z:p.z,yaw,pitch,phase};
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
function message(title,body,label,done,pic=false){
 clearKeys();$('prompt').style.display='none';modal=true;$('dialog').style.display='grid';$('picture').hidden=!pic;
 $('title').textContent=title;$('body').innerText=body;$('next').textContent=label;
 $('next').onclick=()=>{modal=false;$('dialog').style.display='none';done?.()};
}
function start(resume){
 if(!ready)return;reset();step=0;
 if(resume&&saveData&&free(saveData.x,saveData.z)){
  const s=saveData;p.x=s.x;p.z=s.z;yaw=s.yaw;pitch=s.pitch;phase=s.phase;opening=phase===2?1:0;
 }
 active=true;$('cover').style.display='none';$('hud').style.display='block';
 $('intro').textContent=resume?'':'我怎么连凳子都爬不上去了？';
 reach=1;clearTimeout(start.timer);start.timer=setTimeout(()=>$('intro').textContent='',4500);tone(330);save();
}
function pause(){
 if(!active||modal)return;
 save();clearKeys();active=false;$('hud').style.display='none';$('cover').style.display='flex';
 $('continue').hidden=false;$('start').textContent='重新开始';
}
function interact(){
 if(!active||modal||near==null)return;
 reach=1;guide=false;tone(440);
 if(near===0){
  phase=Math.max(phase,1);save();
  message('这张是我画的','我记得这张桌子。画到一半，妈妈叫我吃饭去了。\n咦，桌子底下怎么还画了扇门？','收好画纸',()=>{guide=true},true);
 }else if(near===1){
  if(!phase)message('门推不动','门上有个小小的铅笔印。先找找那张画。','回去找画',()=>guide=true);
  else if(phase===1)message('还真有一扇门','连门环的位置都跟画上一样。','推开小门',()=>{phase=2;opening=0;guide=true;save();tone(494)});
  else finish();
 }else if(near===2)message('旧木箱','这个箱子我认得。上次搬家，找了半天的画纸全压在里面。','合上');
 else message('揉皱的纸团','“星期六，先把恐龙的尾巴粘上。”\n下面又补了一行，“胶水用完了。”','放回去');
}
function finish(){message('序章完成','门后传来剪纸的声音。\n我想起来了，那只恐龙还少一条尾巴。','回到标题',pause)}
$('start').onclick=()=>start(false);$('continue').onclick=()=>start(true);
$('pause').onclick=pause;$('use').onclick=interact;$('prompt').onclick=interact;
$('goal').onclick=()=>{if(phase===2)finish();else guide=true};
$('settings').onclick=()=>message('声音与操作','按住鼠标或手指拖动视角，WASD 或方向键移动。靠近后按 E，或点画面上的提示。点击左上角目标可以转向它。Esc 暂停。',muted?'打开音效':'关闭音效',()=>{muted=!muted;tone(392)});
onkeydown=e=>{
 if(e.repeat)return;
 if(modal){if(['Enter','KeyE','Space'].includes(e.code)){e.preventDefault();$('next').click()}return}
 if(!active)return;
 if(e.code==='Escape')pause();
 else if(e.code==='KeyE')interact();
 else if(e.code==='KeyF')guide=true;
 else keys[e.key.toLowerCase()]=true;
};
onkeyup=e=>keys[e.key.toLowerCase()]=false;onblur=clearKeys;
onpagehide=()=>{if(active)save()};
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true};
 b.onlostpointercapture=()=>keys[b.dataset.key]=false;
}
let drag;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e};
canvas.onlostpointercapture=()=>drag=null;
canvas.onpointermove=e=>{
 if(!drag||!active||modal)return;
 guide=false;yaw-=(e.clientX-drag.clientX)*4.4/innerWidth;
 pitch=clamp(pitch-(e.clientY-drag.clientY)*3/innerHeight,-1.36,1.34);drag=e;
};
function update(dt){
 const walking=active&&!modal;
 const dx=Number(!!(keys.d||keys.arrowright))-Number(!!(keys.a||keys.arrowleft));
 const dz=Number(!!(keys.w||keys.arrowup))-Number(!!(keys.s||keys.arrowdown));
 const dist=Math.hypot(dx,dz),speed=.215*dt/(dist||1);
 if(walking&&dist){
  const x=p.x+(Math.sin(yaw)*dz-Math.cos(yaw)*dx)*speed,z=p.z+(Math.cos(yaw)*dz+Math.sin(yaw)*dx)*speed;
  if(free(x,p.z))p.x=x;if(free(p.x,z))p.z=z;step+=dt*10;
 }
 const target=pts[phase?1:0];
 if(guide&&walking){
  const diff=Math.atan2(target.x-p.x,target.z-p.z)-yaw;
  const da=Math.atan2(Math.sin(diff),Math.cos(diff));
  yaw+=da*Math.min(1,dt*6);pitch+=(-.085-pitch)*dt*6;
  if(Math.abs(da)<.014)guide=false;
 }
 page.visible=phase===0||!active;
 if(phase===2&&opening<1&&walking){
  opening=Math.min(1,opening+dt*.64);
  if(opening===1)finish();
 }
 hinge.rotation.y= .87-opening*1.31;portal.intensity=.002+opening*.067;
 const bob=walking&&dist?Math.sin(step)*.002:0;
 camera.position.set(p.x,p.y+.099+bob,p.z);
 camera.rotation.set(pitch,Math.PI+yaw,0,'YXZ');
 camera.updateMatrixWorld();
 if(!active){camera.position.set(-.035,.256,-.035);camera.rotation.set(.215,Math.PI-.24,0,"YXZ")}
 const k=Math.min(1,eye.aspect/1.24);
 reach=Math.max(0,reach-dt*.75);
 for(const {hand,side} of arms){
  hand.position.set(-side*.147*k*k,-.096*k+bob*1.4+reach*.02*k,-.177*k-reach*.017*k);
  hand.scale.setScalar(k*k*.97);
 }
 near=null;
 if(walking){
  let best=9;
  pts.forEach((t,i)=>{
   if(i===0&&phase>0)return;
   const x=t.x-p.x,z=t.z-p.z,d=Math.hypot(x,z);
   if(d<t.range&&d<best&&(x*Math.sin(yaw)+z*Math.cos(yaw)>d*.34||d<.057)){near=i;best=d}
  });
  $('goal').textContent=['找桌边的画纸','去桌下找小门','序章完成'][phase]+'  ›';
  $('prompt').style.display=near==null?'none':'block';
  if(near!=null)$('prompt').textContent='E  ·  '+(near===1&&phase===2?'走进小门':pts[near].name);
  const loc=new V(target.x,target.y,target.z).project(camera);
  $('pin').hidden=phase===2||loc.z>1||loc.z<0||Math.abs(loc.x)>.97||Math.abs(loc.y)>.94;
  $('pin').style.left=(50+loc.x*50)+'%';$('pin').style.top=(50-loc.y*50)+'%';
 }
}
function render(){
 r.clear();r.render(scene,camera);if(active){r.clearDepth();r.render(hands,eye)}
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
Promise.all([load('attic'),load('hero')]).then(([a,h])=>{
 scene.add(a.scene);a.scene.updateMatrixWorld(true);
 sleeves(h.scene);
 a.scene.traverse(o=>{if(/small.?door/i.test(o.name))door=o});
 hinge=new T.Group();scene.add(hinge);hinge.position.set(-.17,.132,.712);
 if(door)hinge.attach(door);
 const lightPanel=solid(-.21,.24,.812,.27,.29,.01,0xffdda0);
 lightPanel.material.emissive.set(0xffbc61);lightPanel.material.emissiveIntensity=2;
 
 $('start').disabled=false;$('start').textContent='进入阁楼';$('status').textContent='';
 $('continue').hidden=!saveData;ready=true;loop();
}).catch(err=>{$('status').textContent='加载中断 · '+err.message;$('start').disabled=false;$('start').textContent='重新载入';$('start').onclick=()=>location.reload()});

