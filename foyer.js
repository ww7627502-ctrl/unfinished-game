import * as T from 'three'

// A small proscenium for the original exhibits. Keep the source transforms and materials.
export function foyer({world,ui,camera,avatar,shadow,pose,keys,enter,chapter}){
 const hall=new T.Scene(),V=T.Vector3
 hall.background=new T.Color(0x201e27)
 hall.fog=new T.FogExp2(0x251c23,.33)
 function mesh(geometry,color,x,y,z,parent=hall){
  const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.83}))
  m.position.set(x,y,z);parent.add(m);return m
 }
 const box=(x,y,z,w,h,d,c)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z)
 const disk=(x,y,z,r,h,c)=>mesh(new T.CylinderGeometry(r,r,h,64),c,x,y,z)
 const brass=0xaf7744,timber=0x58372e,stone=0x57454a
 hall.add(new T.HemisphereLight(0xffe3ce,0x917278,1.15))
 const key=new T.DirectionalLight(0xffda9c,1.55)
 key.position.set(-1,2,1);hall.add(key)
 for(let i=-8;i<=8;i++)for(let j=-4;j<=7;j++){
  box(.148*i+(j%2)*.074,-.013,.092*j,.1478,.026,.0918,[0x514144,0x5b4845,0x604940,0x564347][(i*i+j+8)%4])
 }
 for(const r of [.176,.179,.31,.316,.47]){
  const rim=mesh(new T.RingGeometry(r,r+.0016,128),brass,0,.0003,.06)
  rim.rotation.x=-Math.PI/2
 }
 box(0,.34,-.43,2.6,.69,.06,0x282534)
 for(let i=-5;i<=5;i++)box(i*.16,.32,-.39,.008,.64,.07,timber)
 const destinations=['时间展厅','未竟之物','记忆仓库']
 const gates=[]
 const models=['vintage_photo_album_3d_model','wooden_boat_3d_model','dinosaur_piggy_bank_3d_model']
 let float,trace
 const exhibits=[]
 for(let i=0;i<3;i++){
  const x=(i-1)*.36,z=-.18,center=i===1
  for(const sign of [-1,1]){
   box(x+sign*.16,.148,z,.029,.296,.085,stone)
   box(x+sign*.16,.15,z+.044,.006,.29,.006,brass)
   for(const y of [.017,.28])box(x+sign*.16,y,z,.043,.031,.1,timber)
   box(x+sign*.16,.296,z,.049,.005,.105,brass)
  }
  for(let j=0;j<23;j++){
   const a=(j+.5)*Math.PI/23
   box(x+.16*Math.cos(a),.296+.16*Math.sin(a),z,.034,.02155,.085,j===11?brass:stone).rotation.z=a
  }
  mesh(new T.TorusGeometry(.144,.002,8,64,Math.PI),brass,x,.296,z+.044)
  for(const [y,r,h,col] of [[.009,.118,.018,timber],[.05,.105,.078,0x3d2930],[.088,.112,.008,brass],[.096,.115,.011,timber]]){
   disk(x,y,z,r,h,col)
  }
  const obj=world.getObjectByName(models[i])
  obj.updateWorldMatrix(true,true)
  const group=new T.Group(),clone=obj.clone()
  obj.matrixWorld.decompose(clone.position,clone.quaternion,clone.scale)
  group.add(clone)
  const bounds=new T.Box3().setFromObject(clone),size=bounds.getSize(new V()),mid=bounds.getCenter(new V())
  if(center){
   trace=chapter.stroke.clone();group.add(trace);trace.position.sub(mid)
  }
  clone.position.sub(mid)
  group.scale.setScalar((center?.255:.163)/Math.max(size.x,size.y,size.z))
  group.position.set(x,.188,z);hall.add(group)
  exhibits.push(group)
  if(center)float=group
  else if(!i)group.rotation.set(.75,-.25,0)
  else group.rotation.y=-.25
  const pool=new T.PointLight(0xffb758,.043,.49)
  pool.position.set(x,.268,z+.11);hall.add(pool)
  const spot=new T.SpotLight(0xffda96,.27,1,.36,.85)
  spot.position.set(x,.46,z+.025);spot.target.position.set(x,0,z+.13);hall.add(spot,spot.target)
  const shaft=mesh(new T.CylinderGeometry(.009,.137,.384,40,1,true),0,x,.264,z+.057)
  shaft.rotation.x=-.27;shaft.material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:'varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying float v;void main(){gl_FragColor=vec4(1.,.62,.27,.065*sin(3.14159*v));}'})
  const label=document.createElement('button')
  label.className='portal';label.textContent=destinations[i];label.onclick=()=>visit(i)
  ui.append(label);gates.push(label)
 }
 const dust=new T.BufferGeometry(),dots=[]
 for(let i=0;i<430;i++)dots.push(Math.random()*1.3-.65,Math.random()*.52,Math.random()*.56-.28)
 dust.setAttribute('position',new T.Float32BufferAttribute(dots,3))
 const motes=new T.Points(dust,new T.PointsMaterial({color:0xffd083,size:.0014,transparent:true,opacity:.65}));hall.add(motes)
 let x,z,face,t=0,near=-1
 const menu=ui.querySelector('select'),foot=ui.querySelector('small')
 const prompt=ui.querySelector('output'),usual=foot.textContent
 function visit(i){
  if(i===0)chapter.time()
  else enter(i===2?4:chapter.nextRoom())
 }
 function open(show){
  ui.classList.toggle('lobby',show)
  foot.hidden=false;foot.textContent=show?'走到展台前按 E，或点展厅名　 ·　 J 随身本':usual
  if(!show){world.add(avatar,shadow);return}
  hall.add(avatar,shadow);menu.value=5
  x=0;z=.239;face=Math.PI;near=-1
 }
 function tick(dt){
  if(chapter.paused)return hall
  t+=dt;float.position.y=.188+.008*Math.sin(t*.95)
  float.rotation.y=.21*Math.sin(t*.6);trace.visible=chapter.stroke.visible
  motes.position.y=.016*Math.sin(t*.48)
  const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const u=axis('d','a'),v=axis('s','w'),speed=(keys.has('shift')?.347:.215)*dt/Math.max(1,Math.hypot(u,v))
  const ox=x,oz=z
  x=T.MathUtils.clamp(x+speed*u,-.47,.47);z=T.MathUtils.clamp(z+speed*v,-.035,.36)
  if(u||v){const d=Math.atan2(u,v)-face;face+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*15))}
  pose(dt,ox!==x||oz!==z,new V(x,.002,z),face,0,0,false,{run:keys.has('shift')})
  avatar.visible=shadow.visible=true
  const narrow=camera.aspect<1.22
  camera.fov=narrow?66:53
  camera.position.set(x*.8,.218,.49+z*.59+(narrow?.14:0))
  camera.lookAt(x*.84,.058,z-.29)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  near=-1
  gates.forEach((el,i)=>{
   const px=(i-1)*.36,p=new V(px,.312,-.164).project(camera)
   el.hidden=!narrow&&(Math.abs(p.x)>1.04||p.y>.87)
   el.style.left=(narrow?17+33*i:T.MathUtils.clamp(50+p.x*50,11,89))+'%';el.style.top=(narrow?29:50-p.y*50)+'%'
   const close=z<.064&&Math.abs(x-px)<.14
   el.classList.toggle('lit',close)
   if(close)near=i
  })
  prompt.textContent=near>=0?'E　'+destinations[near]:chapter.caption()
  return hall
 }
 function pick(e){
  if(chapter.paused)return
  const rect=e.target.getBoundingClientRect(),ray=new T.Raycaster()
  ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera)
  const hit=exhibits.findIndex(g=>ray.intersectObject(g,true).length)
  if(hit!==-1)visit(hit)
 }
 return {open,tick,pick,act(){if(near>=0)visit(near)}}
}
