import * as T from 'three'

// Project the opening back onto the receiver, including sloped surfaces,
// instead of putting a bright rectangle slightly above the floor.
const projection=`
varying vec3 museumPoint;
uniform vec3 aperture[2], sunlight;
uniform vec4 bearing[2];
uniform float apertureWidth, skylight;
#include <shadowmask_pars_fragment>
float pane(vec3 p, vec4 axis){
 vec2 forward=axis.xy, right=vec2(-forward.y,forward.x);
 float d=dot(p.xz,forward);
 float u=dot(p.xz,right)-axis.z*d;
 float v=p.y+axis.w*d;
 float w=apertureWidth;
 float blur=.0028+.009*max(d,0.);
 float edge=length(vec2(u,max(v-w,0.)))-w;
 float frame=min(abs(u)-.0032,abs(v)-.004);
 if(skylight>.5){
   u=dot(p.xz,right)+axis.z*p.y;
   v=d+p.y/axis.w;
   edge=max(abs(u)-w,abs(v)-.26);
   frame=min(abs(u)-.013,abs(mod(v+.065,.13)-.065)-.01);
   d=-p.y;
   blur=.011;
 }
 float outline=max(edge,-v-2.*w);
 return smoothstep(.055,.128,d)*(1.-smoothstep(-blur,blur,outline))
        *(.06+.94*smoothstep(-blur,blur,frame));
}
`
export function windowlight(world,avatar,sun,openings,pos){
 const center=[new T.Vector3(),new T.Vector3()],axis=[new T.Vector4(),new T.Vector4()]
 const params={aperture:{value:center},bearing:{value:axis},sunlight:{value:new T.Color()},apertureWidth:{value:0},skylight:{value:0}}
 const seen=new Set()
 world.traverse(o=>{
  if(!o.isMesh||!o.material.isMeshStandardMaterial)return
  const m=o.material
  o.receiveShadow=true
  if(seen.has(m))return
  seen.add(m)
  const previous=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-pane'
  m.onBeforeCompile=function(shader,r){
   previous.call(this,shader,r)
   Object.assign(shader.uniforms,params)
   shader.vertexShader='varying vec3 museumPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    museumPoint=(modelMatrix*vec4(transformed,1.)).xyz;`)
   shader.fragmentShader=shader.fragmentShader.replace('void main() {',projection+'\nvoid main() {')
    .replace('#include <opaque_fragment>',`
     if(apertureWidth>0.){
      float patchLight=max(pane(museumPoint-aperture[0],bearing[0]),pane(museumPoint-aperture[1],bearing[1]));
      outgoingLight+=sunlight*patchLight*getShadowMask()*(.045+mix(diffuseColor.rgb,sqrt(max(diffuseColor.rgb,vec3(0.))),.62));
     }
     #include <opaque_fragment>`)
  }
 })
 avatar.traverse(o=>{if(o.isMesh)o.castShadow=true})
 sun.castShadow=true;world.add(sun.target)
 sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{top:.9,bottom:-.9,left:-.9,right:.9,near:.08,far:4})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.00006;sun.shadow.normalBias=.00035
 const img=document.createElement('canvas');img.width=img.height=128
 const ctx=img.getContext('2d'),rad=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [r,a] of [[0,1],[.22,.54],[.54,.12],[1,0]])rad.addColorStop(r,'rgba(255,255,255,'+a+')')
 ctx.fillStyle=rad;ctx.fillRect(0,0,128,128)
 const map=new T.CanvasTexture(img)
 const glows=[0,1].map(()=>{
  const sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
  world.add(sprite);return sprite
 })
 const frame=new T.MeshStandardMaterial({color:0x966434})
 for(const i of [0,2])for(const [x,z,h,nx,nz] of openings[i]){
  const w=i===0?.054:.092
  for(const [a,b] of [[2.2*w,.007],[.006,4.1*w]]){
   const rail=new T.Mesh(new T.BoxGeometry(a,b,.01),frame)
   rail.position.copy(pos(x,z,h));rail.rotation.y=Math.atan2(nx,nz);world.add(rail)
  }
 }
 return (room,point,day,solar,offset)=>{
  const high=Math.max(0,solar),slope=room===1?1.16+high*.65:.395+.27*high
  params.skylight.value=room===1?1:0
  params.apertureWidth.value=[.054,.23,.092,0,0][room]
  params.sunlight.value.setRGB(.085,.16,.4).lerp(new T.Color(1.76,1.05+.35*high,.38+.41*high),day)
  params.sunlight.value.multiplyScalar(room===1?.58:.86)
  glows.forEach((sprite,i)=>{
   const o=openings[room][i];sprite.visible=!!o
   if(!o)return
   const [x,z,h,nx,nz]=o,n=Math.hypot(nx,nz)
   center[i].copy(pos(x,z,h))
   axis[i].set(nx/n,nz/n,room===1?offset*.19:.26*offset-.08,slope)
   sprite.position.copy(center[i]).add(new T.Vector3(nx*.04,-.018,nz*.04))
   sprite.scale.setScalar([.63,1.12,.84][room])
   sprite.material.opacity=.14+day*.45
   sprite.material.color.setRGB(.39,.6,1).lerp(new T.Color(1,.56+.18*high,.14),day)
  })
  const a=axis[room===2&&point.distanceToSquared(center[1])<point.distanceToSquared(center[0])?1:0]
  const dir=room>=3?new T.Vector3(.4,1,.7):new T.Vector3(-a.x+a.y*a.z,slope,-a.y-a.x*a.z)
  sun.target.position.copy(point)
  sun.position.copy(point).addScaledVector(dir.normalize(),2)
 }
}
