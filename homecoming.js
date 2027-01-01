import * as T from 'three'
import {collection} from './collection.js?v=38'
import {workshopPreview,previewDesk,read,finished} from './visits.js?v=49'
import {diary} from './keepsakes.js?v=44'
import {dress} from './art-attack.js?v=46'
import {relief} from './papier.js?v=49'
import {plaque,hanger} from './nameplate.js?v=49'
import {stock} from './patina.js?v=45'

const V=T.Vector3
const center=new V(-.195,.512,.414)
const spots=[[-.077,.029,.10],[.015,.033,0],[-.079,-.025,-.08],[-.006,-.026,.11],[.076,-.008,0]]
const labels=['第一排的猫','第七次试飞','给小宇','末班车前','放学以后']
export function homecoming({scene,camera,loader,shadow,hud,fx,open,close}){
 const d=read(),flags=finished(d)
 const sign=d.letters?.piece
 flags.push((workshopPreview||flags.every(Boolean))&&(!!sign||!!d.paperStudio?.piece||d.paperDino?.stage===3))
 const ids=flags.flatMap((yes,i)=>yes?[i]:[])
 const extras=collection.filter(o=>d.notes?.found?.[o.id])
 if(!ids.length&&!extras.length)return
 const stories=diary(d)
 stories[0]=d.show38?.ending==='wait'?'星星停在屋檐上。小废稿替我守着下一场。':'猫跳过了街。第一排，只有小废稿。'
 stories[4]=sign?'「'+sign.name+'」　小时候想挂在房门上的名字，今天终于有地方挂了。':d.paperStudio?.piece?'这回，我没照着电视做。这是我自己想出来的。':'以前总说等有空再做。这只恐龙，是我今天做的。'
 const prints=[],positions=[],root=new T.Group()
 root.position.copy(center)
 // The open sketchbook rises toward the window.
 root.rotation.set(-Math.atan(.218),Math.PI,0,'XYZ')
 scene.add(root);root.visible=false
 const lamp=new T.PointLight(0xffdfac,.022,.45);lamp.position.set(-.09,.17,.055);root.add(lamp)
 const anchor=document.createElement('button')
 anchor.className='attic46';anchor.textContent='画本里的收藏　'+ids.length+'/5'+(extras.length?'　·　散页 '+extras.length:'')+'　›';hud.append(anchor)
 const tray=document.createElement('section');tray.id='returns46';tray.hidden=true
 tray.innerHTML='<h2>阁楼　 /　 留在画本里的东西</h2><div><p aria-live="polite"></p><button>上一件</button><button>看全部</button><button>下一件</button><button>收起画本</button></div>'
 document.body.append(tray)
 const pages=document.createElement('button')
 pages.textContent='散页 '+extras.length
 const [prev,all,next,leave]=tray.querySelectorAll('button'),text=tray.querySelector('p')
 pages.hidden=!extras.length||!ids.length;leave.before(pages)
 if(workshopPreview){
  tray.querySelector('h2').textContent='阁楼　 /　 试玩收藏'
  prev.hidden=next.hidden=true
  leave.textContent='回工作桌'
 }
 const ray=new T.Raycaster(),aim=new V(),eye=new V()
 let selected=-1,old,twist=0,hold,leaf=-1
 function photo(i,parent,url){
  const c=document.createElement('canvas');c.width=480;c.height=352
  const g=c.getContext('2d');stock(g,12+i)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  const pic=new T.Mesh(new T.PlaneGeometry(.066,.0484),new T.MeshStandardMaterial({map:tex,roughness:1}))
  pic.rotation.x=-Math.PI/2;pic.position.y=.001;parent.add(pic);prints[i]=pic
  const img=new Image(),item=extras[leaf],num=i===5?leaf+1:i+1
  if(i===5&&!url){
   g.fillStyle='#863c2c';g.font='24px KaiTi,serif';g.fillText('未完成博物馆　/　拾遗',34,51)
   g.fillStyle='#3e2b21';g.font='38px KaiTi,serif';g.fillText(item.name,34,119)
   g.font='27px KaiTi,serif'
   for(const [j,line] of item.memory.match(/.{1,15}/gu).entries())g.fillText(line,34,180+42*j)
   return
  }
  img.onload=()=>{
   const h=Math.min(img.height,img.width/1.61),w=h*1.61
   g.drawImage(img,(img.width-w)/2,(img.height-h)/2,w,h,13,13,454,282)
   g.font='28px KaiTi,serif';g.fillStyle='#502f22';g.fillText(i===5?item.name:labels[i],24,333)
   g.font='italic 23px Georgia';g.fillStyle='#944431';g.fillText('Nº '+String(num).padStart(2,'0'),390,332);tex.needsUpdate=true
  }
   prints[5]=null
  img.src=url||'./assets/visit'+i+'.jpg'
 }
 let play
 try{play=localStorage.getItem('unfinished.matinee.'+d.show38?.ending)}catch{}
 for(const i of ids){
  const [x,z,rot]=spots[i],base=new T.Group()
  root.add(base);base.position.set(x,0,-z);base.rotation.y=rot;positions[i]=base
  const shade=shadow.clone();shade.position.set(.001,-.0001,.001);shade.scale.set(1.22,1.24,1);shade.material=shadow.material.clone();shade.material.opacity=.93;base.add(shade)
  photo(i,base,[play,null,d.handwriting,d.photo][i])
 }
 const handmade=flags[4]&&(sign||d.paperStudio?.piece)
 let swinging,elapsed=0
 if(flags[4]&&sign){
  const {stand,pivot}=hanger(),{group}=plaque(sign)
  pivot.add(group);group.position.y=-.426;swinging=pivot
  stand.scale.setScalar(.075)
  prints[4].visible=false;positions[4].add(stand);positions[4].userData.model=stand
 }else if(handmade){
  const {group}=relief(handmade)
  prints[4].visible=false
  group.scale.setScalar(.067)
  group.position.y=.002
  positions[4].add(group);positions[4].userData.model=group
 }
 if(flags[1]||flags[4]&&!handmade)loader.load('./assets/souvenirs.glb?v=46',({scene:source})=>{
  const dino=source.getObjectByName('dinosaur_piggy_bank_3d_model')
  function mount(i,group,size,yaw){
   group.rotation.y+=yaw
   const box=new T.Box3().setFromObject(group,true),dims=box.getSize(new V())
   const k=size/Math.max(dims.x,dims.y,dims.z)
   const point=box.getCenter(new V());point.y=box.min.y
   group.scale.multiplyScalar(k);group.position.addScaledVector(point,-k)
   prints[i].visible=false;positions[i].add(group);positions[i].userData.model=group
  }
  if(flags[1]){
   const wings=new T.Group()
   for(const n of [...source.children])if(n!==dino)wings.add(n)
   mount(1,wings,.096,-.68)
  }
  if(flags[4]&&!handmade){
   const spin=new T.Group(),pivot=new V(1.67,-.386,.855)
   spin.add(dino);dino.position.sub(pivot);spin.rotation.y=.75
   dress(dino,new V(),d.paperDino)
   mount(4,spin,.064,-Math.atan2(.95,.32))
  }
 },undefined,()=>{}) // Photographs stay in place if the optional miniatures cannot load.
 const stack=new T.Group()
 root.add(stack);stack.visible=false;positions[5]=stack
 function flip(index){
  leaf=index
  for(const i of ids)positions[i].visible=index<0
  stack.visible=index>=0
  if(prints[5]){
   stack.remove(prints[5]);prints[5].geometry.dispose()
   prints[5].material.map.dispose();prints[5].material.dispose()
  }
  pages.textContent=index<0?'散页 '+extras.length:'回到收藏'
  if(index<0)return select(-1)
  const o=extras[index]
  let url
  photo(5,stack,url||(o.id===104?'./assets/visit0.jpg':null))
  photo(5,stack,url||'./assets/visit'+o.room+'.jpg')
  select(5)
  text.textContent=(index+1)+' / '+extras.length+'　'+o.name+'　·　'+o.memory
  all.disabled=true
 }
 pages.onclick=()=>flip(leaf<0?0:-1)
 function select(i){
  selected=i;twist=0
  text.textContent=i<0&&workshopPreview?'这件作品只留在试玩画本里。':i<0?(flags[4]?'五件东西，都带回来了。画本还剩好多页。':'点一件收藏，看看我停在了哪一步。'):stories[i]||labels[i]
  all.disabled=i<0;fx('fold')
 }
 function enter(){
  if(root.visible||!open())return
  old={pos:camera.position.clone(),q:camera.quaternion.clone(),lens:camera.fov}
  root.visible=true;tray.hidden=false;flip(ids.length?-1:0)
  if(workshopPreview&&flags[4])select(4)
  tick(0,true)
  fx('chime')
 }
 function exit(){
  if(workshopPreview)return location.replace(previewDesk)
  root.visible=false;tray.hidden=true
  camera.position.copy(old.pos);camera.quaternion.copy(old.q);camera.fov=old.lens;camera.updateProjectionMatrix()
  close()
 }
 function cycle(n){
  if(leaf>=0)return flip((leaf+n+extras.length)%extras.length)
  select(ids[selected<0?(n>0?0:ids.length-1):(ids.indexOf(selected)+n+ids.length)%ids.length])
 }
 anchor.onclick=enter;leave.onclick=exit;prev.onclick=()=>cycle(-1);next.onclick=()=>cycle(1);all.onclick=()=>select(-1)
 tray.onpointerdown=e=>{
  if(e.target.closest('button'))return
  hold={x:e.clientX,y:e.clientY,angle:twist};tray.setPointerCapture(e.pointerId)
 }
 tray.onpointermove=e=>{if(hold&&positions[selected]?.userData.model)twist=hold.angle+(e.clientX-hold.x)*.018}
 tray.onpointerup=e=>{
  if(!hold)return
  const dist=e.clientX-hold.x;hold=null
  if(Math.abs(dist)>12){if(!positions[selected]?.userData.model)cycle(dist>0?-1:1);return}
  if(leaf>=0)return cycle(1)
  ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
  const hit=ray.intersectObjects(ids.map(i=>positions[i]),true).find(h=>h.object.visible)
  let obj=hit?.object
  while(obj&&obj.parent!==root)obj=obj.parent
  const i=positions.indexOf(obj)
  if(i>=0)select(i===selected?-1:i)
 }
 tray.onpointercancel=()=>{hold=null}
 window.addEventListener('keydown',e=>{
  if(!root.visible)return
  e.stopImmediatePropagation()
  if(e.code==='Escape')exit()
  if(e.code==='ArrowLeft')cycle(-1)
  if(e.code==='ArrowRight')cycle(1)
 },true)
 function tick(dt,instant=false){
  const t=instant?1:1-Math.exp(-dt*7),base=positions[selected],model=base?.userData.model
  for(const i of ids)positions[i].rotation.y=T.MathUtils.lerp(positions[i].rotation.y,spots[i][2]+(i===selected?twist:0),t)
  elapsed+=dt
  if(swinging)swinging.rotation.z=.065*Math.sin(elapsed*3.8)
  root.updateMatrixWorld(true)
  const at=base?base.getWorldPosition(new V()):center.clone()
  const framed=selected===4&&sign
  at.y+=framed?.031:model?(selected===4&&!handmade?.028:.01):base?0:.007
  const scale=base?(model?1.04:.84):2.2
  const dir=framed?new V(0,.35,-1):model?new V(0,selected===1||handmade?1.4:.53,-1):new V(.06,1,-.56)
  const distance=.114*scale*Math.max(1,1.34/camera.aspect)
  aim.lerp(at,t);eye.lerp(dir.normalize().multiplyScalar(distance).add(at),t)
  camera.position.copy(eye);camera.lookAt(aim);camera.fov=48
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 return {enter,tick,get active(){return root.visible}}
}
