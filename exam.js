import * as T from 'three'

// The paper and pointer use the same camera-relative units as the easel.
// Only the due time is authoritative, including after a reload or a room change.
const W=1200,H=700,scale=.00103
const seconds=75, penalty=4
const rows=[207,321,435],box=954
const count=q=>q.solved.filter(Boolean).length
const digitX=n=>102+104*n
const ink='#49382e',red='#aa3e2a',blue='#24566b'
function test(){
 const roll=(a,b)=>a+Math.floor(Math.random()*(1+b-a))
 const sent=roll(3,7),left=roll(2,7),chairs=roll(2,4),sets=roll(2,5),lights=roll(3,9)
 return {due:Date.now()+seconds*1000,wrong:0,solved:[false,false,false],side:'test',paint:[0,0],
  tasks:[
   [`印了 ${sent+left} 张戏票，送出 ${sent} 张，剩`,left,'张'],
   [`每排 ${chairs} 个座位，排了 2 排，共`,chairs*2,'个'],
   [`${sets*lights} 盏灯笼平分给 ${sets} 户，每户`,lights,'盏']
  ]}
}
export function exam({world,camera,chapter,ui,props,foley,tone,save},f,prompt,finish,tray){
 const sheet=document.createElement('canvas')
 sheet.width=W;sheet.height=H
 const g=sheet.getContext('2d')
 const map=new T.CanvasTexture(sheet)
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter
 const paper=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map,transparent:true,depthWrite:true,depthTest:true,depthFunc:T.AlwaysDepth,toneMapped:false}))
 world.add(paper);paper.visible=false;paper.renderOrder=1000
 const base=document.createElement('canvas')
 base.width=W;base.height=H
 const b=base.getContext('2d')
 const wash=b.createLinearGradient(0,0,1200,530)
 for(const [x,c] of [[0,'#dac295'],[.12,'#f7e8c3'],[.48,'#f7eacb'],[.503,'#e7cfab'],[.54,'#f8ebcb'],[1,'#ecd5ad']])wash.addColorStop(x,c)
 b.fillStyle=wash;b.fillRect(0,0,W,H)
 for(let i=0;i<32000;i++){
  b.fillStyle=i%2?'#83543514':'#fffde343'
  b.fillRect(Math.random()*W,Math.random()*H,2,2)
 }
 b.strokeStyle='#95553980';b.lineWidth=2;b.strokeRect(19,18,1161,663)
 b.beginPath();b.moveTo(36,132);b.lineTo(1080,132);b.stroke()
 b.setLineDash([9,8]);b.beginPath();b.moveTo(1095,20);b.lineTo(1095,680);b.stroke()
 function text(s,x,y,size,c=ink,align='center'){
  g.textBaseline='middle';g.textAlign=align;g.font='bold '+size+'px KaiTi,STKaiti,serif';g.fillStyle=c;g.fillText(s,x,y)
 }
 function tile(n,x,y,raised){
  g.save();g.translate(x,y);g.rotate(raised?-.096:.021*Math.sin(n*10))
  g.fillStyle=raised?'#246174':'#faf1d7'
  g.shadowBlur=raised?17:4;g.shadowColor='#3f250a6b';g.shadowOffsetY=raised?10:4
  g.fillRect(-43,-48,86,96);g.shadowColor='transparent'
  text(n,0,4,62,raised?'#fff1c7':blue)
  g.restore()
 }
 let grab=null,bad=-1,until=0,x=0,y=0,fold=0,raise=0
 function draw(q){
  g.drawImage(base,0,0)
  text('周一',115,80,38,red)
  g.strokeStyle=red;g.lineWidth=3;g.beginPath();g.ellipse(115,78,63,37,-.15,0,Math.PI*2);g.stroke()
  text('数 学 随 堂 测 验',535,80,53)
  text('↑  上推交卷',930,81,38,red)
  rows.forEach((cy,i)=>{
   const [task,n,unit]=q.tasks[i]
   text(i+1+'.  '+task,60,cy,42,ink,'left')
   text(unit,1046,cy,42)
   const over=grab?.n!=null&&Math.abs(grab.py-cy)<57&&Math.abs(grab.px-box)<96
   g.strokeStyle=bad===i?red:over?blue:'#986747';g.lineWidth=over?6:3
   g.fillStyle=over?'#c0ddc2':'#fff4d97a';g.fillRect(box-56,cy-45,112,90);g.strokeRect(box-56,cy-45,112,90)
   if(q.solved[i]){
    text(n,box,cy,64,blue)
    g.strokeStyle=red;g.lineWidth=6;g.beginPath();g.moveTo(box+4,cy+20);g.lineTo(box+23,cy+32);g.lineTo(box+69,cy-29);g.stroke()
   }else if(bad===i)text('×',box,cy,63,red)
  })
  g.fillStyle='#9f624e';g.fillRect(40,507,1031,2)
  for(let n=0;n<10;n++)tile(n,digitX(n),594,false)
  const tab=q.side==='test'?'←推开画画':'→拉回答题'
  g.fillStyle=blue;g.fillRect(1098,178,81,346)
  Array.from(tab).forEach((c,i)=>text(c,1139,234+i*58,46,'#fff2ca'))
  if(grab?.n!=null)tile(grab.n,grab.px,grab.py,true)
  map.needsUpdate=true
 }
 function hint(q){
  if(q.side==='test')return count(q)===3?'答完了。左推试卷去画，或上推交卷。':'拖数字进方框。左推去画，答错扣 4 秒。'
  return q.paint[0]<50?'给右上方的天空铺色。拉回左侧试卷可答题。':q.paint[1]<50?'给下方的屋檐添色。拉回试卷可答题。':'布景好了。拉回试卷答题，或上推交卷。'
 }
 function mark(m){
  const q=f.round
  if(!q)return
  q.paint=props.street.coverage(q.start)
  if(expired(m))return
  if(m.mode==='paint')prompt(hint(q))
 }
 function expired(m){
  const q=f.round
  if(!q)return true
  if(Date.now()<q.due&&(count(q)<3||q.paint[0]+q.paint[1]<100))return false
  finish(m);return true
 }
 function side(m,mode){
  const q=f.round
  m.mode=q.side=mode;m.drag=m.prev=null;m.pressed=false
  grab=null;bad=-1;until=0
  draw(q);tray(m);prompt(hint(q));foley('leaf');save()
 }
 function begin(m){
  if(!f.round){
   f.round=test()
   f.round.start=props.street.strokeCount
  }
  fold=raise=0;x=0;y=-.24
  ui.classList.add('duet')
  side(m,f.round.side)
  paper.visible=true
  if(m.mode==='test'&&!count(f.round))prompt('拖数字填空，错扣 4 秒。向左推开卷子能继续画。')
 }
 function hide(){
  grab=null;paper.visible=false
  ui.classList.remove('duet','urgent')
 }
 function answer(m,i,n){
  const q=f.round
  if(i<0||q.solved[i])return
  if(q.tasks[i][1]===n){
   q.solved[i]=true;bad=-1;until=0;tone(480+count(q)*90);prompt(hint(q))
  }else{
   q.wrong++;q.due-=penalty*1000;bad=i;until=Date.now()+1300
   foley('click');prompt('擦掉重算，少了 4 秒。')
  }
  save();if(!expired(m))draw(q)
 }
 function pointer(m,e,u,v){
  const q=f.round
  if(!q||!paper.visible)return false
  if(m.mode==='paint'&&m.pressed&&Date.now()>=q.due)mark(m)
  if(expired(m))return true
  const px=(u-x)/scale+W/2,py=(v-y)/scale+H/2
  if(e.type==='pointerdown'&&!grab&&m.drag===null){
   if(px<0||px>W||py<0||py>H)return m.mode==='test'
   e.target.setPointerCapture(e.pointerId)
   const j=Math.round((px-digitX(0))/104)
   const n=m.mode==='test'&&py>511&&j>=0&&j<10?j:null
   grab={id:e.pointerId,u,v,n,px,py}
   if(n!=null)draw(q)
  }
  if(!grab||grab.id!==e.pointerId)return !!grab||m.mode==='test'
  const dx=u-grab.u,dy=v-grab.v
  const {n}=grab
  if(e.type==='pointercancel'){grab=null;fold=raise=0;draw(q);return true}
  if(e.type==='pointerup'){
   grab=null;fold=raise=0
   if(n!=null){
    draw(q)
    if(Math.abs(px-box)<105)answer(m,rows.findIndex(c=>Math.abs(c-py)<57),n)
   }else if(m.mode==='paint'&&dx>.065)side(m,'test')
   else if(m.mode==='test'&&dx<-.105&&-dx>Math.abs(dy))side(m,'paint')
   else if(m.mode==='test'&&dy<-.16&&-dy>Math.abs(dx)){
    if(count(q)===3||q.paint[0]+q.paint[1]===100)finish(m)
    else prompt('至少做完一件才能提前交卷。左推试卷可以继续画。')
   }else prompt(hint(q))
  }else if(n!=null){
   grab.px=px;grab.py=py;draw(q)
  }else{
   fold=T.MathUtils.clamp(dx,m.mode==='test'?-.55:0,m.mode==='test'?0:.55)
   if(m.mode==='test')raise=T.MathUtils.clamp(dy,-.24,0)
  }
  return true
 }
 function key(m,e){
  if(!paper.visible||e.code==='Escape')return false
  if(e.repeat||m.drag!==null||grab||expired(m))return true
  const q=f.round
  if(e.code==='Tab'){
   e.preventDefault();side(m,m.mode==='test'?'paint':'test')
  }else if(m.mode==='test'){
   if(/^(Digit|Numpad)\d$/.test(e.code))answer(m,q.solved.indexOf(false),Number(e.code.at(-1)))
   if(e.code==='Enter'&&(count(q)===3||q.paint[0]+q.paint[1]===100))finish(m)
  }
  return true
 }
 function tick(m,dt){
  if(paper.visible&&m.mode==='paint'&&m.pressed&&Date.now()>=f.round.due)mark(m)
  if(!paper.visible||expired(m))return
  const q=f.round,sec=Math.ceil((q.due-Date.now())/1000)
  const label='余时 '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+'　数学 '+count(q)+'/3　布景 '+(q.paint[0]+q.paint[1])+'%'
  if(chapter.textContent!==label){
   chapter.textContent=label;ui.classList.toggle('urgent',sec<=15)
   if(sec<=5)foley('click')
  }
  if(bad>=0&&Date.now()>until){bad=-1;draw(q);prompt(hint(q))}
  const span=Math.min(1,camera.aspect/1.55)
  const tucked=-(camera.aspect*.5/span-.135)-W*scale/2
  x=T.MathUtils.damp(x,(q.side==='paint'?tucked:0)+fold,20,dt)
  y=T.MathUtils.damp(y,raise-.014,18,dt)
  const depth=Math.max(.055,camera.near*2),factor=depth*2*Math.tan(camera.fov*Math.PI/360)*span/camera.zoom
  paper.scale.set(W*scale*factor,H*scale*factor,1)
  paper.position.set(x*factor,-y*factor,-depth).applyQuaternion(camera.quaternion).add(camera.position)
  paper.quaternion.copy(camera.quaternion)
 }
 return {begin,hide,tick,mark,pointer,key}
}
