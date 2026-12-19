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
// 书桌前的木梯和装旧物的铁盒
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
 const rail=solid(railX+dx,.304,.199,.013,.367,.016,0x99562d);rail.rotation.x=.305;rail.material.map=vertical;
 for(let i=0;i<8;i++){
  const y=.15+.043*i,z=.15+.0136*i;
  if(dx<0)solid(railX,y,z,.11,.01,.015,0xd7a465).material.map=timber;
  solid(railX+dx,y,z-.01,.006,.006,.004,0xe3bf7d);
 }
}
const bx=-.401,bz=-.022;
function boxPart(x,y,z,w,h,d,c){return solid(bx+x,.13+y,bz+z,w,h,d,c)}
boxPart(0,.004,0,.183,.008,.108,0x633a25);
for(const s of [-1,1]){
 boxPart(s*.088,.032,0,.007,.064,.11,0x23505b);
 boxPart(0,.032,s*.052,.18,.064,.006,0x27565c);
 boxPart(0,.059,s*.052,.18,.004,.008,0xd29c54)
}
boxPart(0,.058,.057,.024,.02,.005,0xdcb575);
const lid=new T.Group();scene.add(lid);lid.position.set(bx,.195,bz-.055);
lid.attach(boxPart(0,.069,0,.187,.01,.113,0x2a5258));
lid.attach(boxPart(0,.075,0,.166,.002,.094,0xbd914b));
lid.attach(boxPart(0,.077,0,.162,.002,.09,0x234955));
for(let i=0;i<5;i++)boxPart(.045,.018+i*.007,.005,.055,.006,.072,i%2?0xc69961:0xffebbd).rotation.y=i*.13;
boxPart(-.028,.04,0,.081,.004,.066,0xffefcf).rotation.y=.12;
boxPart(-.028,.043,0,.068,.003,.05,0x719398).rotation.y=.12;
function star(x,y,z,size){
 const shape=new T.Shape();
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5,r=size*(i%2?.46:1);
  shape[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);
 }
 shape.closePath();
 const m=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.002,bevelThickness:.001,bevelSize:.001,bevelSegments:1}),new T.MeshStandardMaterial({color:0xffc44a,metalness:.28,roughness:.45}));
 m.position.set(x,y,z);m.rotation.x=-Math.PI/2;scene.add(m);return m
}
const token=star(bx-.03,.18,bz,.023);
lid.attach(star(bx,.208,bz,.027));
const dust=new T.BufferGeometry(),dots=[];
for(let i=0;i<280;i++)dots.push(Math.random()*1.3-.65,Math.random()*.8+.15,Math.random()*.95-.25);
dust.setAttribute('position',new T.Float32BufferAttribute(dots,3));
const dusts=new T.Points(dust,new T.PointsMaterial({color:0xffdf9e,size:.0016,transparent:true,opacity:.45,depthWrite:false}));scene.add(dusts);
const p=new V(),keys={},slot='attic-invite-2';
let yaw,pitch,phase,active=false,modal=false,ready=false,near,step=0,reach=0,guide=false,saveData,door,hinge,opening=0,muted=false,ac,topFloor,climb,jump,velocity,elapsed=0,seen,boxOpen;
const pts=[
 [-.392,.19,.215,'捡起画纸',.211],
 [bx,.21,bz,'打开星星盒',.171],
 [railX,.268,.16,'爬上木梯',.182],
 [-.19,.505,.35,'翻开画本',.21],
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
const tasks=['捡起桌边的画纸','找带星星的铁盒','爬上木梯','翻开桌上的画本','打开台灯','拿铅笔拓印','补完邀请函','沿木梯下去','把邀请函送到小门','重看结局'];
function targetId(){
 if(topFloor&&phase>=7)return 6;
 if(!topFloor&&phase>=3&&phase<7)return 2;
 return [0,1,2,3,4,5,3,6,7,7][phase]
}
function goal(){return targetId()===2?tasks[2]:targetId()===6?tasks[7]:tasks[phase]}
const blocks=[[-.75,-.5,.02,.28],[.035,.35,.002,.29],[.32,.72,.30,.68],[-.49,-.30,.17,.254],[-.7,-.54,.25,.71],[.013,.16,.25,.71],[-.51,-.294,-.15,.059],[-.148,-.024,.134,.266]];
function free(x,z){
 if(topFloor)return x>=-.646&&x<=.095&&z>=.263&&z<=.622&&!(x<-.455&&z>.416)&&!(x>-.32&&x<-.069&&z>.299&&z<.424);
 return x>=-.69&&x<=.58&&z>=-.031&&z<=.475&&!blocks.some(([a,b,c,d],i)=>(i!==3||!phase)&&x>a&&x<b&&z>c&&z<d)
}
function reset(){
 p.set(-.215,.129,-.021);yaw=-.67;pitch=.035;phase=0;step=opening=jump=velocity=0;
 seen=[];boxOpen=guide=topFloor=climb=false;lid.rotation.x=0;
}
reset();
try{saveData=JSON.parse(localStorage.getItem(slot))}catch{}
function save(){
 if(climb)return;
 saveData={x:p.x,z:p.z,yaw,pitch,phase,topFloor,seen,boxOpen};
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
 clearKeys();say('');$('prompt').style.display='none';modal=true;$('dialog').style.display='grid';$('picture').hidden=!pic;
 $('kind').textContent=active?(topFloor?'阁楼　／　书桌上':'阁楼　／　地板上'):'未完成　／　序章';
 $('title').textContent=title;$('body').textContent=body;$('next').textContent=label;
 $('choices').replaceChildren();document.querySelector('article').scrollTop=0;
 const close=()=>{modal=false;$('dialog').style.display='none'};
 $('next').onclick=()=>{close();done?.()};
 for(const [name,fn] of Object.entries(opts)){
  const b=document.createElement('button');b.textContent=name;b.onclick=()=>{close();fn()};$('choices').append(b)
 }
}
function start(resume){
 if(!ready)return;reset();
 if(resume&&saveData){
  const s=saveData;topFloor=s.topFloor;phase=s.phase;
  if(free(s.x,s.z)){p.set(s.x,topFloor?.445:.129,s.z);yaw=s.yaw;pitch=s.pitch;seen=s.seen;boxOpen=s.boxOpen;opening=phase===9?1:0}else reset()
 }
 active=true;$('cover').style.display='none';$('hud').style.display='block';
 say(resume?'接着找吧。':'刚才还在收拾阁楼……怎么连凳子都够不着了？');
 reach=.72;tone(330);save();
}
function pause(){
 if(!active||modal||climb)return;
 save();clearKeys();active=false;$('hud').style.display='none';$('cover').style.display='flex';
 $('continue').hidden=false;$('start').textContent='重新开始';
}
function advance(i){phase=i;save();tone(520);guide=true}
function ladder(){
 clearKeys();guide=false;velocity=jump=0;
 climb={from:p.clone(),time:0,yaw,pitch};say(topFloor?'扶稳，慢慢下。':'一格、两格……还好没把这架模型梯扔掉。');
}
function box(){
 boxOpen=true;save();
 const opts={
 '翻过合照':()=>{if(!seen.includes(13))seen.push(13);save();message('春游那天','小宇把眼睛闭上了。背面还有他写的字。\n“这张不要贴！我再去问老师要一张。”','再翻翻',box)},
 '拆开小纸条':()=>{if(!seen.includes(14))seen.push(14);save();message('折了四次的纸条','“你说你房间有个博物馆，我怎么没看见？下次让我第一个进去。”\n\n落款是小宇。','再翻翻',box)},
 '拿起纸星星':()=>{if(phase===1){advance(2);message('一张没写完的票','星星背面写着“给小宇，第一张”。\n我想起来了。那天把画本往桌上一搁，就跟着妈妈去搬家了。\n\n桌边那架小木梯，应该能爬。','去找木梯')}else message('纸星星','背面写着“给小宇，第一张”。我好像还画了张图。')}
 };
 if(phase===0)delete opts['拿起纸星星'];if(phase>=2)delete opts['拿起纸星星'];
 message('我的零碎盒','以前装饼干的。难怪找不到，这些东西我全塞一块儿了。','先放下',null,false,opts)
}
function stamps(c,count,sketch=false){
 c.lineWidth=5;c.lineJoin='round';c.lineCap='round';
 for(let i=0;i<3;i++){
  c.save();c.translate(126+i*224,134);c.rotate([-.1,.05,.12][i]);
  c.strokeStyle=i>=count?'#b49566':sketch?'#574e45':['#276573','#9a442e','#97641c'][i];
  c.beginPath();c.arc(0,0,75,0,7);c.stroke();
  if(i<count){
   c.beginPath();c.arc(0,0,66,0,7);c.stroke();
   if(i===0){c.stroke(new Path2D('M-44 17H44L25 36H-24Z M-5 6V-44L-36 6Z M6 5V-31L32 5Z'))}
   if(i===1){c.stroke(new Path2D('M-36 36L-30 11 20 -39 39 -20 -11 30Z M-30 11L-11 30 M10 -29L29 -10 M-21 20L18 -19'))}
   if(i===2){c.beginPath();for(let j=0;j<10;j++){let a=j*Math.PI/5,b=j%2?21:46;c.lineTo(Math.sin(a)*b,-Math.cos(a)*b)}c.closePath();c.stroke()}
  }
  c.restore();
 }
}
function ticket(n,rubbing=false){
 const el=document.createElement('canvas');el.width=700;el.height=268;const c=el.getContext('2d');
 c.fillStyle='#efdab0';c.fillRect(0,0,700,268);c.strokeStyle='#ab8153';c.lineWidth=3;c.strokeRect(10,10,680,248);c.setLineDash([4,8]);c.beginPath();for(let x of [238,462]){c.moveTo(x,12);c.lineTo(x,255)}c.stroke();c.setLineDash([]);
 stamps(c,n,rubbing);return el
}
function showTicket(n){
 $('picture').hidden=false;$('picture').src=ticket(n).toDataURL()
}
function rub(){
 message('轻轻涂一遍','按住纸面来回擦，找出三个图案。','先放下',()=>el.remove());
 const el=ticket(0),c=el.getContext('2d'),image=ticket(3,true),found=new Set();
 $('picture').after(el);el.style='width:100%;touch-action:none;cursor:crosshair';
 function move(e){
  if(!el.hasPointerCapture(e.pointerId))return;
  const b=el.getBoundingClientRect(),x=(e.clientX-b.left)*700/b.width,y=(e.clientY-b.top)*268/b.height;
  c.save();c.beginPath();c.arc(x,y,52,0,7);c.clip();c.drawImage(image,0,0);
  c.strokeStyle='#52443627';c.lineWidth=1;for(let i=0;i<22;i++){let a=Math.random()*104-52;c.beginPath();c.moveTo(x-48,y+a+9);c.lineTo(x+48,y+a-9);c.stroke()}c.restore();
  for(let i=0;i<3;i++)if(Math.hypot(x-126-i*224,y-134)<56&&!found.has(i)){
   found.add(i);tone(260+i*80);$('body').textContent='拓出的图案　'+found.size+' / 3';
  }
  if(found.size===3){el.remove();advance(6);message('拓出来了','这就是门票上的三个印章！我记得画本里还有一张空票。','回到画本');$('picture').hidden=false;$('picture').src=image.toDataURL()}
 }
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);move(e)};el.onpointermove=move;
}
function puzzle(sequence=[]){
 const answer=['小船','铅笔','星星'];
 function pick(item){
  if(item!==answer[sequence.length]){tone(151);message('顺序不太对','再看看那张拓印。先坐船，再画画，最后盖个星星。','再试一次',()=>puzzle());return}
  tone(392+sequence.length*90);if(sequence.length<2)return puzzle([...sequence,item]);
  advance(7);message('给小宇的第一张票','“星期六来我家玩。画没画完也可以带来。\n还有，上回那张照片我没贴。”\n\n我把纸星星粘在票角上。这次可得送出去。','收好邀请函');showTicket(3)
 }
 message('补上三枚图章','画本里夹着一句话。\n“从左往右盖，别又把船盖倒啦。”','再看看',null,false,Object.fromEntries(['星星','小船','铅笔'].map(s=>[s,()=>pick(s)])));showTicket(sequence.length)
}
function interact(){
 if(!active||modal||climb||near==null)return;
 reach=1;guide=false;tone(370);
 if(!seen.includes(near))seen.push(near);save();
 switch(near){
 case 0:advance(1);return message('画纸背面','“小宇的票在星星盒里。别又忘了。”\n\n这字是我写的。星星盒……是以前装饼干的那个吧？','把画纸折好',null,true);
 case 1:return box();
 case 2:if(phase<2)return message('模型梯','上面是我的画本。先把给小宇的东西找齐。','看看附近',()=>guide=true);
 if(phase===2)advance(3);return ladder();
 case 3:if(phase===3){advance(4);return message('星期六，晴','“今天开博物馆。门票只做一张，反正就小宇来。”\n\n下面一页被撕掉了，还留着几个凹印。把台灯打开看看。','去开灯')}
 if(phase===6)return puzzle();
 return message('摊开的画本',phase>=7?'纸星星贴好了。还差把票送出去。':phase===4?'有点暗。台灯开关在窗边。':'顺着纸面轻轻涂一遍，应该能看清了。');
 case 4:if(phase===4){advance(5);return message('灯亮了','纸上还真有印子！我以前上课就爱这么玩，拿铅笔侧着蹭两下就出来了。','去找铅笔')}
 return message('台灯',phase<4?'灯下摊着我的画本。':'灯罩上还粘着一小块双面胶。');
 case 5:if(phase===5)return rub();
 return message('短铅笔','上面两排小牙印。小时候一想不出来画什么，我就咬笔头。');
 case 6:return ladder();
 case 7:if(phase<8)return message('门上的小缝','缝刚好能塞进一张纸。旁边写着“凭票入场”。','继续找',()=>guide=true);
 if(phase===9)return finish();
 return message('门缝里传来敲门声','“你怎么还没开门啊？”\n\n我把票从门缝底下塞了进去。','松开手',()=>advance(9));
 case 8:return message('揉皱的纸团','“今天做恐龙。胶水挤多了，报纸一直粘手。尾巴明天再做。”');
 case 9:return message('搬家用的木箱','侧面写着“我的东西，别扔”。底下又加了两个感叹号。');
 case 10:return message('纸箱里的半只恐龙','尾巴没装，肚子上还露着一块旧报纸。小宇说拿它当镇馆之宝。');
 case 11:return message('蓝颜料','盖子都拧不开了。上次为了画一条河，用掉了大半瓶。');
 case 12:return message('展品清单','画了一半的画、少了翅膀的飞机、没寄的信。\n最后一行，小宇写了“我的暑假作业”。');
 }
}
function finish(){message('第一位观众','门底下又滑出一张纸，是春游那天的合照。这回小宇睁着眼。\n\n“说好了啊，第一张票给我。我把没做完的恐龙也带来了。”\n\n我拉开门。博物馆今天开张了。','回到标题',pause)}
function journal(){if(climb)return;
 const notes=['画纸背面写着，票在星星盒里。','拿到了给小宇的纸星星。','木梯通向桌上的画本。','撕掉的那页留下了压痕。','台灯照出了凹印。','拓印顺序是小船、铅笔、星星。','邀请函补好了。','把票塞进小门。','小宇收到了第一张票。'];
 message('随身本',notes.slice(0,phase).slice(-3).join('\n')+'\n\n下一步　'+goal()+'\n额外发现　'+[8,9,10,11,12,13,14].filter(i=>seen.includes(i)).length+' / 7','合上',null,false,{'看向目标':()=>guide=true,...(phase?{'查看画纸':()=>message('桌下的小门','右下角的箭头指着门环。','收好',null,true)}:{})})
}
$('journal').onclick=journal;$('start').onclick=()=>start(false);$('continue').onclick=()=>start(true);
$('pause').onclick=pause;$('prompt').onclick=interact;$('goal').onclick=()=>guide=true;
$('settings').onclick=()=>message('声音与操作','拖动画面转头，WASD 或方向键移动，空格跳跃，靠近物品按 E。F 转向目标，J 查看随身本，Esc 暂停。\n\n手机可点左上角任务转向，点右下角提示互动。','返回',null,false,{[muted?'开启音效':'关闭音效']:()=>{muted=!muted;tone(440)}});
function leap(){if(active&&!climb&&!modal&&jump===0)velocity=.425}
$('jump').onclick=leap;
onkeydown=e=>{
 if(e.repeat)return;
 if(e.code==='Escape'&&modal){$('next').click();return}
 if(climb)return;
 if(modal){if(e.target.tagName==='BUTTON'&&e.code==='Enter')return;if(['Enter','KeyE','Space'].includes(e.code)){e.preventDefault();$('next').click()}return}
 if(!active)return;
 if(e.code==='Space'){e.preventDefault();leap()}else if(e.code==='KeyJ')journal();else if(e.code==='Escape')pause();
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
 if(climb||!drag||!active||modal)return;
 guide=false;yaw-=(e.clientX-drag.clientX)*4.4/innerWidth;
 pitch=clamp(pitch-(e.clientY-drag.clientY)*3/innerHeight,-1.36,1.34);drag=e;
};
function update(dt){
 const walking=active&&!modal&&!climb&&!(phase===9&&opening<1);
 const dx=Number(!!(keys.d||keys.arrowright))-Number(!!(keys.a||keys.arrowleft));
 const dz=Number(!!(keys.w||keys.arrowup))-Number(!!(keys.s||keys.arrowdown));
 const dist=Math.hypot(dx,dz),speed=.215*dt/(dist||1);
 if(walking&&dist){
  const x=p.x+(Math.sin(yaw)*dz-Math.cos(yaw)*dx)*speed,z=p.z+(Math.cos(yaw)*dz+Math.sin(yaw)*dx)*speed;
  if(free(x,p.z))p.x=x;if(free(p.x,z))p.z=z;step+=dt*10;
 }
 elapsed+=dt;dusts.position.y=Math.sin(elapsed*.39)*.028;
 const target=pts[targetId()];
 if(walking){
  velocity-=1.95*dt;jump=Math.max(0,jump+velocity*dt);if(!jump)velocity=0;
  if(guide){
   const x=target.x-p.x,z=target.z-p.z;
   const diff=Math.atan2(x,z)-yaw;
   const da=Math.atan2(Math.sin(diff),Math.cos(diff));
   const dy=clamp(Math.atan2(target.y-p.y-.099,Math.max(.09,Math.hypot(x,z))),-1.04,.85)-pitch;
   yaw+=da*Math.min(1,dt*8);pitch+=dy*Math.min(1,dt*8);
   if(Math.abs(da)+Math.abs(dy)<.018)guide=false;
  }
 }
 if(climb){
  climb.time+=dt;
  const t=Math.min(1,climb.time/2.5),a=topFloor?1-t:t,u=clamp((a-.16)/.65,0,1);
  const approach=Math.min(1,t*6);
  p.lerpVectors(climb.from,new V(railX-(topFloor?.119*(1-clamp(a/.19,0,1)):0),.129+.316*u,.068+.138*u+.073*clamp((a-.81)/.19,0,1)),approach);
  const aim=topFloor?Math.PI:0;
  yaw=climb.yaw+Math.atan2(Math.sin(aim-climb.yaw),Math.cos(aim-climb.yaw))*approach;
  pitch=T.MathUtils.lerp(climb.pitch,topFloor?-.69:.52-.85*clamp((a-.64)/.36,0,1),approach);
  if(t===1){climb=null;topFloor=!topFloor;if(!topFloor&&phase===7)advance(8);guide=true;save();tone(396)}
 }
 page.visible=phase===0||!active;
 lid.rotation.x+=((boxOpen?-1.65:0)-lid.rotation.x)*dt*6;token.visible=phase<2;
 glow.intensity=active&&phase<5?.084:.28;
 if(phase===9&&opening<1&&active&&!modal){
  opening=Math.min(1,opening+dt*.57);if(opening===1)finish()
 }
 hinge.rotation.y= .87-opening*1.31;portal.intensity=.002+opening*.067;
 const bob=walking&&dist?Math.sin(step)*.002:0;
 camera.position.set(p.x,p.y+.099+bob+jump,p.z);
 camera.rotation.set(pitch,Math.PI+yaw,0,'YXZ');
 camera.updateMatrixWorld();
 if(!active){camera.position.set(-.024,.591,.049);camera.rotation.set(-.15,Math.PI-.35,0,"YXZ")}
 const k=Math.min(1,eye.aspect/1.24);
 reach=Math.max(0,reach-dt*.75);
 for(const {hand,side} of arms){
  hand.position.set(-side*.139*k*k,-.092*k+bob*1.4+reach*.02*k,-.177*k-reach*.017*k);
  hand.scale.setScalar(k*k*.97);
 }
 near=null;if(!walking){$('pin').hidden=true;$('prompt').style.display='none'}
 if(walking){
  let best=9;
  pts.forEach((t,i)=>{
   if(i===1&&!phase)return;if(t.up!==topFloor||(i===0&&phase>0))return;
   const x=t.x-p.x,z=t.z-p.z,d=Math.hypot(x,z);
   if(d<t.range&&d-(i===targetId()?.135:0)<best&&(x*Math.sin(yaw)+z*Math.cos(yaw)>d*.34||d<.057)){near=i;best=d-(i===targetId()?.135:0)}
  });
  $('chapter').textContent=topFloor?'阁楼  /  书桌':'序章  /  阁楼';
  $('goal').textContent=goal();
  $('prompt').style.display=near==null?'none':'block';
  if(near!=null)$('prompt').textContent='E　'+(near===7&&phase>=8?'递出邀请函':pts[near].name);
  const loc=new V(target.x,target.y,target.z).project(camera);
  $('pin').hidden=phase===9||loc.z>1||loc.z<0||Math.abs(loc.x)>.97||Math.abs(loc.y)>.94;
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

