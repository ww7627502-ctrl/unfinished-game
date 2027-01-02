import * as T from 'three'
import {windowlight} from './windowlight.js?v=45'

// Inward normals of the paired studio windows, skylight and green arches.
const openings=[
 [[39,327,.259,1,.04],[37,363,.259,1,.04]],
 [[324,114,.89,.12,1],[419,118,.91,-.12,1]],
 [[626,121,.34,.2,1],[798,259,.34,-1,-.08]],
 [],[]
]
export function daylight(world,ui,pos){
 const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight()
 const torch=new T.SpotLight(0xffefcc,0,1.38,.39,.54,1.45)
 const lamp=new T.Group();world.add(lamp)
 const brass=new T.MeshStandardMaterial({color:0xdb9941,metalness:.28,roughness:.54,emissive:0x6f4318})
 const leather=new T.MeshStandardMaterial({color:0x533329,emissive:0x2c1611})
 const glass=new T.MeshBasicMaterial({color:0xfff2bb})
 function tube(r1,r2,len,z,m){
  const part=new T.Mesh(new T.CylinderGeometry(r1,r2,len,20),m)
  part.rotation.x=Math.PI/2;part.position.z=z;lamp.add(part)
 }
 tube(.0028,.0028,.0164,0,leather)
 for(let z of [-.008,-.006,.005,.007])tube(.0031,.0031,.001,z,brass)
 tube(.0053,.003,.005,.01,brass)
 tube(.0056,.0056,.003,.013,leather)
 tube(.0058,.0058,.001,.0147,brass)
 tube(.0048,.0048,.0009,.0151,glass)
 // Close view of the grip. The third-person model uses the rig's own hand.
 const grip=new T.Group();lamp.add(grip)
 const glove=new T.MeshStandardMaterial({color:0x694434,emissive:0x42241b})
 const coat=new T.MeshStandardMaterial({color:0xe8bd92,emissive:0x825438})
 const ball=new T.SphereGeometry(1,14,10)
 function pad(x,y,z,w,h,d,m){
  const p=new T.Mesh(ball,m);grip.add(p);p.scale.set(w,h,d);p.position.set(x,y,z);return p
 }
 grip.scale.setScalar(.001)
 pad(-2,-2.5,0,4.7,3.7,5.1,glove)
 for(let i=0;i<4;i++){
  const z=3-i*2.25
  pad(1.7,-1,z,2.6,3.15,1.4,glove).rotation.z=.32
  pad(.4,2.2,z,2.75,1.33,1.4,glove).rotation.z=-.28
 }
 pad(-2.55,1,1,1.7,2,4.6,glove).rotation.x=-.41
 for(const [z,r,m] of [[-4,5.4,glove],[-5,6,coat],[-6,6.1,brass],[-7,6.2,coat],[-15,7,coat]]){
  const sleeve=new T.Mesh(new T.CylinderGeometry(r,r+.25,z===-15?16:1.12,16),m)
  sleeve.position.set(-3+.24*z,-4+.53*z,z)
  sleeve.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(.24,.53,1).normalize())
  grip.add(sleeve)
 }
 let project,hand
 function setup(avatar,model){
  hand=avatar.getObjectByName('Right_Hand')
  model.traverse(o=>{if(o.isMesh&&!/^tripo_node_(4b94f511|95ca5e89|2bc1f9cc|9a70ff72)/.test(o.name))o.castShadow=true})
  project=windowlight(world,avatar,sun,openings,pos)
 }
 const fill=new T.PointLight(0xffdea2,0,.19)
 world.add(hemi,sun,torch,torch.target,fill)
 const windows=[0,1].map(()=>{
  const light=new T.SpotLight(0xffffff,0,1.85,.43,.62,1.3)
  world.add(light,light.target)
  return light
 })
 const bar=document.createElement('div')
 bar.className='clockbar'
 bar.innerHTML='<button class="time" title="切换清晨、正午、黄昏、夜晚或当地时间"></button><button class="torch" aria-pressed="false">手电</button><button class="hop">跳跃</button>'
 ui.append(bar)
 const [clock,button,hop]=bar.children
 bar.insertAdjacentHTML('beforeend','<button class="run" aria-pressed="false">跑步</button><button class="view">背后</button><label hidden>光束 <input aria-label="手电光束宽度" type="range" min="10" max="42" value="21"> <span></span></label>')
 const range=bar.querySelector('input'),label=bar.querySelector('label')
 const icons={
  torch:'M4 20l-1-3 8-8 1-4 4-3 6 6-3 4-4 1-8 8zM12 6l6 6M9 12l3 3',
  hop:'M5 18Q12 2 19 18M3 21h5m8 0h5M12 9V2m-3 3 3-3 3 3',
  run:'M15 4a2 2 0 1 0 4 0 2 2 0 1 0-4 0M5 10l4-3 5 1 3 4h4M14 8l-4 6 5 3-1 5M10 14l-4 4H2',
  view:'M2 12Q12-3 22 12Q12 27 2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0'
 }
 for(const [name,d] of Object.entries(icons)){
  bar.querySelector('.'+name).insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="'+d+'"/></svg>')
 }
 label.title='调节光束，聚光照得更远'
 function adjust(step=0){
  range.value=Number(range.value)+step
  torch.angle=T.MathUtils.degToRad(Number(range.value))
  torch.distance=2.15-Number(range.value)*.028
  label.querySelector('span').textContent=2*range.value+'°'
 }
 range.oninput=()=>adjust()
 adjust()
 let manual=null,lit=false,solar,offset
 const times=[7,12,18,23,null]
 try{const saved=Number(localStorage.getItem('unfinished.hour'));if(times.includes(saved))manual=saved}catch{}
 clock.onclick=()=>{
  manual=times[(times.indexOf(manual)+1)%times.length]
  try{localStorage.setItem('unfinished.hour',String(manual))}catch{}
  clock.blur()
 }
 button.onclick=()=>{lit=!lit;label.hidden=!lit;button.setAttribute('aria-pressed',String(lit));button.blur()}
 const C=h=>new T.Color(h)
 const sky=C(0xffedc9),night=C(0x263765),warm=C(0xff9953),moon=C(0x9ebfff)
 world.background=new T.Color()
 const atmosphere=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{day:{value:1},noon:{value:1}},
  vertexShader:`varying vec3 bearing;
   void main(){
    bearing=position;
    vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position=clip.xyww;
   }`,
  fragmentShader:`varying vec3 bearing;
   uniform float day,noon;
   void main(){
    vec3 d=normalize(bearing);
    float t=smoothstep(-.14,.69,d.y);
    vec3 dawn=mix(vec3(2.6,1.14,.48),vec3(.34,.29,.53),t);
    vec3 sunlit=mix(vec3(2.9,2.35,1.56),vec3(.43,.82,1.34),t);
    vec3 dusk=mix(vec3(.094,.154,.33),vec3(.009,.019,.085),t);
    vec3 cell=floor(d*105.);
    float seed=fract(sin(dot(cell,vec3(17.13,8.71,71.17)))*42754.12);
    dusk+=step(.986,seed)*(1.-smoothstep(.02,.19,length(fract(d*105.)-.5)))*1.6;
    gl_FragColor=vec4(mix(dusk,mix(dawn,sunlit,noon),day),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const dome=new T.Mesh(new T.SphereGeometry(1,32,16),atmosphere)
 dome.frustumCulled=false;dome.renderOrder=-1;world.add(dome)
 let previous=''
 // Warm pools at the album and workbench. Keep both mounted through camera cuts.
 const task=new T.PointLight(0xffce87,0,.88,1.7)
 world.add(task)
 let swing=0,weight=0
 function update(room,point,yaw,tilt,camera,first,climbing,moving,run,dt){
  const now=new Date(),hour=manual??(now.getHours()+now.getMinutes()/60+now.getSeconds()/3600)
  const target=Math.sin((hour-6)*Math.PI/12),shift=Math.cos((hour-6)*Math.PI/12)
  solar=T.MathUtils.damp(solar??target,target,3,dt)
  offset=T.MathUtils.damp(offset??shift,shift,3,dt)
  const day=T.MathUtils.smoothstep(solar,-.24,.32)
  atmosphere.uniforms.day.value=day
  atmosphere.uniforms.noon.value=T.MathUtils.smoothstep(solar,0,.77)
  const tint=warm.clone().lerp(sky,T.MathUtils.smoothstep(solar,0,.65))
  world.background.copy(night).lerp(tint,day)
  hemi.color.copy(moon).lerp(C(0xfff4e0),day);hemi.groundColor.copy(C(0x887daa)).lerp(C(0xe6c6b5),day)
  hemi.intensity=.51+day*.71
  task.intensity=room>=3?.122+.04*(1-day):0
  if(room>=3)task.position.copy(room===3?pos(708,527,.49):pos(695,473,-.052))
  sun.color.copy(moon).lerp(tint,day);sun.intensity=.25+day*.98
  project(room,point,day,solar,offset)
  windows.forEach((spot,i)=>{
   const o=openings[room][i];spot.visible=!!o
   if(!o)return
   const [x,z,h,nx,nz]=o
   spot.position.copy(pos(x,z,h))
   spot.target.position.copy(spot.position).add(new T.Vector3(nx*.52+nz*offset*.24,-h*.91,nz*.52-nx*offset*.24))
   spot.color.copy(moon).lerp(tint,day);spot.intensity=(room===1?.59:.24)*(.25+day)
  })
  const label=(manual===null?'当地 ':'')+String(Math.floor(hour)).padStart(2,'0')+':'+String(Math.floor(hour*60)%60).padStart(2,'0')
  if(previous!==label){clock.textContent=(target>0?'☀ ':'☾ ')+label;previous=label}
  lamp.visible=lit&&!climbing
  torch.intensity=lamp.visible?.68*(21/Number(range.value))**.68:0
  fill.intensity=lamp.visible?.004:0
  if(!lamp.visible)return
  const dir=new T.Vector3(Math.sin(yaw),-Math.tan(tilt+.028),-Math.cos(yaw)).normalize()
  grip.visible=first
  lamp.scale.setScalar(first?Math.min(.79,camera.aspect*.87):.73)
  if(first){
   swing+=dt*(run?18:13)
   weight+=((moving?1:0)-weight)*(1-Math.exp(-dt*10))
   lamp.position.set(Math.min(.021,.014*camera.aspect)+weight*.00065*Math.sin(swing),-.014+weight*.0005*Math.cos(2*swing),-.032).applyQuaternion(camera.quaternion).add(camera.position)
   dir.set(-.36,.18,-1).normalize().applyQuaternion(camera.quaternion)
   lamp.quaternion.copy(camera.quaternion).multiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,-1),new T.Vector3(-.36,.18,-1).normalize())).multiply(new T.Quaternion(0,1,0,0))
  }else{
   hand.getWorldPosition(lamp.position)
   lamp.position.addScaledVector(dir,.002)
   lamp.lookAt(lamp.position.clone().add(dir))
  }
  torch.position.copy(lamp.position).addScaledVector(dir,.016*lamp.scale.x)
  if(first)torch.target.position.copy(camera.getWorldDirection(dir).multiplyScalar(.35).add(camera.position))
  else torch.target.position.copy(torch.position).add(dir)
  fill.position.copy(torch.position)
 }
 return {button,hop,update,setup,adjust,get lit(){return lit}}
}
