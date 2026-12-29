import * as T from 'three'

// Project a square sheet of ink through the exhibit camera. Bake the projection
// into each mesh's local coordinates so the marks stay put when walking away.
const palette=['#342340','#aa3029','#ea8634','#f5cc58','#227667','#3263ac','#fcf2d3']
const labels=['墨','朱砂','橙','鹅黄','松绿','靛蓝','象牙白']
const N=768
// Registered in the original square ink projections, independent of viewport.
// Keep the printed left half of each study and leave a light underdrawing.
const studies={
 173:[[382,79],[525,80],[546,246],[398,246]],
 104:[[451,215],[471,211],[530,211],[552,212],[599,210],[645,211],[667,212],[671,220],[669,246],[672,272],[671,298],[668,309],[626,310],[581,307],[571,311],[531,309],[451,307]],
 161:[[276,465],[380,428],[386,435],[400,433],[408,425],[409,416],[490,387],[503,391],[541,537],[318,618],[306,616]]
}
function study(id){
 const vertices=studies[id]
 if(!vertices)return
 const path=new Path2D()
 vertices.forEach(([x,y],i)=>path[i?'lineTo':'moveTo'](x,y))
 path.closePath()
 const layer=document.createElement('canvas')
 layer.width=layer.height=N
 const a=layer.getContext('2d')
 a.clip(path)
 if(id===173){
  // The blank page opposite the original comic becomes its missing last panel.
  a.translate(924,319);a.scale(-1,-1)
  a.lineJoin='round';a.lineWidth=1.35;a.strokeStyle='#604834cc'
  a.fillStyle='#6d8da361'
  a.fill(new Path2D('M389 90 L475 90 Q456 109 480 121 L441 129 462 145 395 167 Z'))
  a.stroke(new Path2D('M394 91 L514 91 531 227 412 229 Z M405 186 L430 168 451 185 M413 182 L416 205 M484 185 L504 158 526 173 M407 204 L527 204'))
  a.beginPath();a.arc(429,122,15,0,Math.PI*2);a.fillStyle='#fada85';a.fill();a.stroke()
  a.stroke(new Path2D('M456 204 Q451 189 463 172 Q452 163 455 140 L465 148 Q469 146 476 146 L484 137 Q493 162 479 171 Q494 181 489 204 Z M458 201 C429 202 442 183 432 182 Q444 176 443 190 T458 195'))
  return {path,layer}
 }
 const sunset=id===104
 if(!sunset){
  a.fillStyle='#54816955';a.fill(new Path2D('M321 599 L311 562 Q312 534 335 541 Q350 516 365 549 L368 577 Z'))
  a.lineWidth=1.25;a.strokeStyle='#694b35aa'
  a.stroke(new Path2D('M308 561 Q314 535 333 547 Q348 513 365 551 M365 547 L372 579 459 546 450 514 M465 540 Q457 492 480 491 Q477 454 498 466 Q519 489 511 507 M490 483 L505 538 M486 509 L498 515 510 494'))
  a.stroke(new Path2D('M418 480 L408 449 422 444 440 496 M404 449 L425 441 M309 607 L474 546 M466 552 L528 527'))
  return {path,layer}
 }
 const wash=a.createLinearGradient(513,0,603,0)
 wash.addColorStop(0,'#f3dfbb00');wash.addColorStop(.61,'#e2c390e3');wash.addColorStop(1,'#f4dfbb')
 a.fillStyle=wash;a.fillRect(0,0,N,N)
 a.fillStyle='#814a2321'
 for(let i=0;i<1300;i++)a.fillRect(i*71.9%135+540,i*i*2.17%102+209,1,.75)
 const lines=[
  'M534 285 L554 282 567 273 579 274 605 251 614 258 632 242 658 257',
  'M541 286 L563 284 574 287 590 284 605 286 621 283 661 286 M551 291 L607 292 M580 296 L646 295 M623 301 L643 301',
  'M581 285 L581 273 590 266 598 273 598 285 M600 285 L600 275 616 275 616 285 M578 273 L616 273 609 266 590 266 M590 277 L590 284',
  'M549 232 Q553 227 559 232 Q563 225 570 227 M562 240 Q567 236 572 240 Q576 235 581 237 M605 263 L611 257'
 ]
 a.strokeStyle='#705d4aa3';a.lineWidth=.78
 for(const d of lines)a.stroke(new Path2D(d))
 a.beginPath();a.arc(591,243,10,0,Math.PI*2);a.stroke()
 return {path,layer}
}
function dab(hit){
 const map=hit.object.material.map
 if(!map?.image||!hit.uv)return
 const {x,y}=map.transformUv(hit.uv.clone()),im=map.image
 const c=document.createElement('canvas');c.width=c.height=1
 const a=c.getContext('2d')
 a.drawImage(im,x*im.width-2,y*im.height-2,4,4,0,0,1,1)
 const rgb=Array.from(a.getImageData(0,0,1,1).data).slice(0,3)
 return '#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join('')
}
function material(o,projection,map){
 const m=o.material.clone(),local=projection.clone().multiply(o.matrixWorld)
 const original=o.material.onBeforeCompile
 m.onBeforeCompile=function(s,r){
  original.call(this,s,r)
  s.uniforms.paperView={value:local}
  s.uniforms.inkMap={value:map}
  s.vertexShader='uniform mat4 paperView; varying vec4 paperPoint;\n'+s.vertexShader.replace('#include <project_vertex>',
   '#include <project_vertex>\n paperPoint = paperView * vec4(transformed, 1.);')
  s.fragmentShader='uniform sampler2D inkMap; varying vec4 paperPoint;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 paperUv = paperPoint.xy / paperPoint.w * .5 + .5;
   if(paperPoint.w>0.0 && all(lessThan(abs(paperUv-.5),vec2(.5)))){
    vec4 paint = texture2D(inkMap, paperUv);
    diffuseColor.rgb = mix(diffuseColor.rgb, paint.rgb, paint.a*.95);
   }`)
 }
 m.customProgramCacheKey=()=>'projected-ink36'
 return m
}
export function paper({objects,id,kind,eye,scale=1}){
 const cvs=document.createElement('canvas')
 cvs.width=cvs.height=N
 const ctx=cvs.getContext('2d'),map=new T.CanvasTexture(cvs)
 const draft=study(id)
 let recolor,previous=5
 function pick(value){
  if(value===-1)return
  previous=color=value;recolor?.()
 }
 function samplePalette(e,camera,box){
  const rect=e.target.getBoundingClientRect()
  ray.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-(e.clientY-rect.top)*2/rect.height},camera)
  const hit=ray.intersectObject(box,false)[0]
  if(!hit)return false
  // Prefer the nearest pan if a fingertip just grazes a white divider.
  const samples=[[0,0],[4,0],[-4,0],[0,4],[0,-4],[8,0],[-8,0],[0,8],[0,-8]]
  for(const [dx,dy] of samples){
   ray.setFromCamera({x:(e.clientX+dx-rect.left)*2/rect.width-1,y:1-(e.clientY+dy-rect.top)*2/rect.height},camera)
   const sample=ray.intersectObject(box,false)[0]
   if(!sample||sample.point.y>.119)continue
   const rgb=dab(sample)
   if(!rgb)continue
   const values=rgb.slice(1).match(/../g).map(n=>parseInt(n,16))
   if(Math.max(...values)-Math.min(...values)>35||Math.max(...values)<92){
    pick(rgb);return true
   }
  }
  return true
 }
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter
 eye.updateMatrixWorld()
 const projection=new T.Matrix4().makeScale(1/scale,1/scale,1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse)
 const meshes=[]
 for(const root of objects){
  root.updateWorldMatrix(true,true)
  root.traverse(o=>{if(o.isMesh){meshes.push(o);o.material=material(o,projection,map)}})
 }
 const key='unfinished.ink36.'+id,ray=new T.Raycaster()
 let strokes=[],color=kind==='water'?5:kind==='marker'?4:kind==='stamp'?1:0,wide=kind!=='pen',last=null,active=null
 try{strokes=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
 if(id===147){
  const lastDab=strokes.findLast(s=>typeof s[0]==='string')
  if(lastDab)pick(lastDab[0])
 }
 // The four cutouts come from the actual left page, sampled before applying ink.
 const animals=[[203,347,48,36],[307,334,53,35],[163,426,62,37],[301,409,51,36]]
 const cutouts=[]
 function samplePage(canvas,camera){
  const span=canvas.height*scale/Math.tan(camera.fov*Math.PI/360)
  for(const [x,y,w,h] of animals){
   const c=document.createElement('canvas')
   c.width=2*w;c.height=2*h
   c.getContext('2d').drawImage(canvas,canvas.width/2+span*((x-w)/N-.5),canvas.height/2+span*((y-h)/N-.5),2*w*span/N,2*h*span/N,0,0,2*w,2*h)
   cutouts.push(c)
  }
  refresh()
 }
 function render([i,r,...pts]){
  if(kind==='stickers'){
   const image=cutouts[i]
   if(!image)return
   ctx.save();ctx.translate(pts[0],pts[1]);ctx.rotate((pts[1]%19-9)*.024)
   ctx.beginPath();ctx.ellipse(0,0,image.width*.52,image.height*.53,0,0,Math.PI*2)
   ctx.shadowColor='#5f372787';ctx.shadowOffsetY=3;ctx.shadowBlur=5
   ctx.fillStyle='#fff4d4';ctx.fill();ctx.shadowColor='transparent'
   ctx.lineWidth=7;ctx.strokeStyle='#fff4d4';ctx.stroke();ctx.clip()
   ctx.drawImage(image,-image.width/2,-image.height/2)
   ctx.restore();map.needsUpdate=true;return
  }
  ctx.save()
  if(draft)ctx.clip(draft.path)
  ctx.globalCompositeOperation=i===-1?'destination-out':'source-over'
  ctx.strokeStyle=ctx.fillStyle=typeof i==='string'?i:palette[i]||palette[0]
  ctx.lineCap=ctx.lineJoin='round'
  if(kind==='stamp'&&i>=0){
   const [x,y,shape,theta]=pts
   ctx.translate(x,y);ctx.rotate(theta)
   ctx.lineWidth=r*.068;ctx.beginPath()
   if(shape===0)ctx.arc(0,0,r*.85,0,Math.PI*2)
   else if(shape===1)ctx.roundRect(-r*.8,-r*.8,1.6*r,1.6*r,r*.16)
   else for(let j=0;j<10;j++){const a=Math.PI*j/5,s=r*(j%2?.5:1);ctx.lineTo(Math.sin(a)*s,-Math.cos(a)*s)}
   ctx.closePath();ctx.stroke()
   ctx.globalAlpha=.26;ctx.fill();ctx.globalAlpha=.94
   if(shape!==2){ctx.font='bold '+r+'px serif';ctx.textAlign='center';ctx.fillText(id===185?'花':id===35?'寄':'念',0,r*.35)}
  }else{
   const trace=(w,opacity,off)=>{
    ctx.lineWidth=w;ctx.globalAlpha=opacity;ctx.beginPath();ctx.moveTo(pts[0]-.1,pts[1]+off)
    for(let j=0;j<pts.length;j+=2)ctx.lineTo(pts[j],pts[j+1]+off)
    ctx.stroke()
   }
   if(kind==='water'&&i!==-1){trace(r*1.4,.10,0);trace(r,.29,0);trace(r*.6,.2,r*.1)}
   else if(kind==='marker'&&i!==-1){trace(r,.68,0);trace(r*.17,.35,r*.42)}
   else trace(r,.97,0)
  }
  ctx.restore();map.needsUpdate=true
 }
 function refresh(){
  ctx.clearRect(0,0,N,N)
  for(const s of strokes)render(s)
  if(draft){
   ctx.save();ctx.globalCompositeOperation='destination-over';ctx.drawImage(draft.layer,0,0);ctx.restore()
  }
  map.needsUpdate=true
 }
 function save(){try{localStorage.setItem(key,JSON.stringify(strokes));return true}catch{return false}}
 refresh()
 function end(){
  if(kind==='stickers'&&active&&active[2]<400)strokes.pop()
  last=active=null
  refresh()
  return save()
 }
 let shape=0
 function paint(e,camera,place){
  const b=e.target.getBoundingClientRect()
  ray.setFromCamera({x:(e.clientX-b.left)*2/b.width-1,y:1-(e.clientY-b.top)*2/b.height},camera)
  const hit=ray.intersectObjects(meshes,false)[0]
  if(!hit){if(kind!=='stickers')last=active=null;return false}
  const p=hit.point.clone().applyMatrix4(projection)
  const x=Math.round((1+p.x)*N/2),y=Math.round((1-p.y)*N/2)
  if(x<0||x>=N||y<0||y>=N||draft&&!ctx.isPointInPath(draft.path,x,y)){
   last=active=null;return false
  }
  if(color!==-1)place?.(hit.point)
  if(kind==='stickers'){
   if(!active){
    if(e.type!=='pointerdown'||!cutouts.length)return false
    const n=animals.findIndex(([a,b,w,h])=>((x-a)/w)**2+((y-b)/h)**2<1.3)
    if(n<0)return false
    active=[n,0,x,y];strokes.push(active)
   }
   active[2]=x;active[3]=y;refresh()
   return true
  }
  const radius=color<0?34:kind==='water'?(wide?34:13):kind==='marker'?(wide?19:7):(wide?9:4)
  const r=draft?radius*(id===173?.38:.53):radius
  if(kind==='stamp'&&color>=0){
   if(active)return false
   active=[color,wide?42:26,x,y,shape,Math.sin(x+y)*.18]
   strokes.push(active);render(active)
  }else if(!last){
   active=[color,r,x,y];strokes.push(active);render(active)
  }else{
   if(Math.hypot(last[0]-x,last[1]-y)<1.5)return false
   active.push(x,y)
   render([color,r,...last,x,y])
  }
  last=[x,y]
  return true
 }
 function tools(ui,changed){
  const el=document.createElement('div');el.className='inkTray';ui.append(el)
  if(kind==='stickers')el.classList.add('peel')
  if(id===147)el.classList.add('dipping')
  function show(){
   el.replaceChildren()
   function option(label,fn,on=false,c=''){
    const b=document.createElement('button')
    b.type='button';b.title=b.ariaLabel=label;b.setAttribute('aria-pressed',on)
    if(c){b.style.setProperty('--pigment',c);b.className='pigment'}else b.textContent=label
    b.onclick=()=>{fn();show();changed()};el.append(b)
   }
   if(kind==='stickers'){
    option('撤销',()=>{strokes.pop();refresh();end()})
    return
   }
   if(id===147)option('笔尖颜色，点盒里的颜料换色',()=>pick(previous),color!==-1,typeof previous==='string'?previous:palette[previous])
   else palette.forEach((c,i)=>option(labels[i],()=>{color=i},i===color,c))
   if(kind==='stamp')option(['圆章','方章','星章'][shape],()=>{shape=(shape+1)%3;if(color<0)color=1})
   option(wide?'粗':'细',()=>wide=!wide)
   option('擦',()=>{if(color===-1)color=previous;else{previous=color;color=-1}},color===-1)
   option('撤销',()=>{strokes.pop();refresh();end()})
  }
  recolor=show;show()
  return ()=>{recolor=null;el.remove()}
 }
 return {tools,paint,end,samplePage,samplePalette,pick,get color(){return color},get tint(){
  const stroke=strokes.findLast(s=>s[0]!==-1)
  return stroke&&palette[stroke[0]]
 },get made(){
  if(kind==='stickers')return strokes.length>0
  return strokes.some(s=>s[0]!==-1&&(kind==='stamp'||s.length>=8))
 }}
}
