import * as T from 'three'

// Inward normals of the paired studio windows, skylight and green arches.
const openings=[
 [[39,327,.282,1,.04],[37,363,.282,1,.04]],
 [[324,114,.89,.12,1],[419,118,.91,-.12,1]],
 [[626,121,.402,.2,1],[798,259,.402,-1,-.08]],
 [],[]
]
export function daylight(world,ui,pos){
 const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight()
 const torch=new T.SpotLight(0xffedc7,0,1.38,.39,.54,1.45)
 const fill=new T.PointLight(0xffdea2,0,.19)
 world.add(hemi,sun,torch,torch.target,fill)
 const windows=[0,1].map(()=>{
  const light=new T.SpotLight(0xffffff,0,1.85,.43,.62,1.3)
  world.add(light,light.target)
  return light
 })
 const bar=document.createElement('div')
 bar.className='clockbar'
 bar.innerHTML='<button class="time" title="切换清晨、正午、黄昏、夜晚或当地时间"></button><button class="torch" aria-pressed="false">手电 F</button><button class="hop">跳跃</button>'
 ui.append(bar)
 const [clock,button,hop]=bar.children
 let manual=null,lit=false
 const times=[7,12,18,23,null]
 clock.onclick=()=>{manual=times[(times.indexOf(manual)+1)%times.length];clock.blur()}
 button.onclick=()=>{lit=!lit;button.setAttribute('aria-pressed',String(lit));button.textContent=lit?'关闭手电 F':'手电 F';button.blur()}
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
 function update(room,point,yaw,tilt){
  const now=new Date(),hour=manual??(now.getHours()+now.getMinutes()/60+now.getSeconds()/3600)
  const solar=Math.sin((hour-6)*Math.PI/12)
  const day=T.MathUtils.smoothstep(solar,-.24,.32)
  atmosphere.uniforms.day.value=day
  atmosphere.uniforms.noon.value=T.MathUtils.smoothstep(solar,0,.77)
  const tint=warm.clone().lerp(sky,T.MathUtils.smoothstep(solar,0,.65))
  world.background.copy(night).lerp(tint,day)
  hemi.color.copy(moon).lerp(sky,day);hemi.groundColor.copy(C(0x887daa)).lerp(C(0xffd7bb),day)
  hemi.intensity=.54+day*.82
  sun.color.copy(moon).lerp(tint,day);sun.intensity=.25+day*.98
  const offset=Math.cos((hour-6)*Math.PI/12)
  sun.position.set(offset*2,Math.abs(solar)+.38,.72)
  windows.forEach((spot,i)=>{
   const o=openings[room][i];spot.visible=!!o
   if(!o)return
   const [x,z,h,nx,nz]=o
   spot.position.copy(pos(x,z,h))
   spot.target.position.copy(spot.position).add(new T.Vector3(nx*.52+nz*offset*.24,-h*.91,nz*.52-nx*offset*.24))
   spot.color.copy(moon).lerp(tint,day);spot.intensity=(room===1?1.7:.7)*(.29+day)
  })
  const label=(manual===null?'当地 ':'')+String(Math.floor(hour)).padStart(2,'0')+':'+String(Math.floor(hour*60)%60).padStart(2,'0')
  if(previous!==label){clock.textContent=(day>.5?'☀ ':'☾ ')+label;previous=label}
  const dir=new T.Vector3(Math.sin(yaw),-Math.tan(tilt+.08),-Math.cos(yaw)).normalize()
  torch.position.copy(point).addScaledVector(dir,.046);torch.position.y+=.047
  torch.target.position.copy(torch.position).add(dir);fill.position.copy(torch.position)
  torch.intensity=lit?.91:0;fill.intensity=lit?.008:0
 }
 return {button,hop,update}
}
