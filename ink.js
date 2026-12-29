import * as T from 'three'

// Project a square sheet of ink through the exhibit camera. Bake the projection
// into each mesh's local coordinates so the marks stay put when walking away.
const palette=['#342340','#aa3029','#ea8634','#f5cc58','#227667','#3263ac','#fcf2d3']
const labels=['墨','朱砂','橙','鹅黄','松绿','靛蓝','象牙白']
const N=768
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
  ctx.globalCompositeOperation=i===-1?'destination-out':'source-over'
  ctx.strokeStyle=ctx.fillStyle=palette[i]||palette[0]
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
  place?.(hit.point)
  const p=hit.point.applyMatrix4(projection)
  const x=Math.round((1+p.x)*N/2),y=Math.round((1-p.y)*N/2)
  if(x<0||x>=N||y<0||y>=N)return false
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
  const r=color<0?34:kind==='water'?(wide?34:13):kind==='marker'?(wide?19:7):(wide?9:4)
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
   palette.forEach((c,i)=>option(labels[i],()=>color=i,i===color,c))
   if(kind==='stamp')option(['圆章','方章','星章'][shape],()=>{shape=(shape+1)%3;if(color<0)color=1})
   option(wide?'粗':'细',()=>wide=!wide)
   option('擦',()=>color=color<0?0:-1,color<0)
   option('撤销',()=>{strokes.pop();refresh();end()})
  }
  show()
  return ()=>el.remove()
 }
 return {tools,paint,end,samplePage,get made(){
  if(kind==='stickers')return strokes.length>0
  return strokes.some(s=>s[0]>=0&&(kind==='stamp'||s.length>=8))
 }}
}
