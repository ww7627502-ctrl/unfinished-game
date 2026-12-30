import * as T from 'three'

// Coordinates are measured in picture heights, with the brush tip at the origin.
export function grip(world,camera){
 const root=new T.Group(),left=new T.Group(),right=new T.Group()
 world.add(root);root.add(left,right);root.visible=false
 const glove=0xa6673c,edge=0x603625,coat=0xe5be8b,band=0x763427,gold=0xe3aa53
 const mats=new Map()
 function tube(parent,color,path,flat=.72){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.84,emissive:color,emissiveIntensity:.18,side:T.DoubleSide}))
  const pts=[],tri=[],N=12
  path.forEach(([x,y,z,r],i)=>{
   const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)]
   const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
   for(let j=0;j<N;j++){
    const t=2*Math.PI*j/N,h=r*Math.cos(t)
    pts.push(x-h*Math.sin(angle),y+h*Math.cos(angle),z+r*flat*Math.sin(t))
    if(i){const k=i*N+j,l=i*N+(j+1)%N;tri.push(k-N,l-N,k,k,l-N,l)}
   }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(tri);g.computeVertexNormals()
  const mesh=new T.Mesh(g,mats.get(color));parent.add(mesh);return mesh
 }
 function cuff(group,x,y,dx){
  const section=(color,...rings)=>tube(group,color,rings.map(([t,r])=>[x+dx*t,y-t,.021,r]))
  // Bend toward the elbow so the sleeve exits the side of a tall viewport.
  const side=Math.sign(dx)
  tube(group,coat,[[x+side*2,y-1,.021,.2],[x+side*.42,y-.48,.021,.118],
   [x+dx*.24,y-.24,.021,.096],[x+dx*.09,y-.09,.021,.073],
   [x+dx*.056,y-.056,.021,.078],[x+dx*.04,y-.04,.021,.066],[x+dx*.038,y-.038,.021,0]])
  section(band,[.072,.075],[.065,.078],[.036,.072],[.031,.058],[.03,0])
  section(gold,[.047,.076],[.042,.075])
  section(edge,[.039,.061],[.021,.063],[.016,.057],[.015,0])
 }
 cuff(left,0,-.063,-.33)
 tube(left,glove,[[0,-.12,.012,.041],[0,-.063,.012,.05],[0,-.01,.013,.068],[-.003,.036,.011,.065],[-.005,.057,.008,.045],[0,.06,.008,0]],.45)
 for(const [x,y,d,w] of [[-.049,.121,-.046,.014],[-.018,.16,-.021,.017],[.014,.18,.006,.018],[.045,.164,.034,.017]]){
  tube(left,glove,[[x,.009,.012,.016],[x,.04,.013,w*1.14],[x+d*.5,y*.68,.012,w],[x+d*.83,y-.025,.007,w*.88],[x+d,y,.006,w*.76],[x+d,y+.008,.005,.002]])
 }
 tube(left,glove,[[.02,-.039,.005,.025],[.056,-.016,.006,.032],[.085,.008,.006,.021],[.117,.026,.005,.018],[.126,.032,.005,.001]])
 cuff(right,.223,-.215,.52)
 tube(right,glove,[[.25,-.29,.014,.044],[.21,-.193,.01,.062],[.176,-.143,.012,.073],[.141,-.116,.006,.049],[.132,-.103,.006,.001]])
 for(let i=0;i<3;i++){
  const x=.12+i*.023,y=-.124-i*.023
  tube(right,glove,[[x+.063,y+.014,.021,.021],[x+.033,y+.028,.016,.023],[x,y,.013,.019],[x-.007,y-.018,.011,.016],[x,y-.024,.012,.001]])
 }
 const shaft=(c,...a)=>tube(right,c,a.map(([s,r])=>[s,-s*.73,s*.25,r]),1)
 const nib=shaft(0x382338,[0,.0003],[.023,.007],[.036,.006])
 nib.material=nib.material.clone()
 shaft(gold,[.034,.007],[.036,.008],[.062,.008],[.065,.007])
 shaft(0x5b211b,[.062,.007],[.074,.009],[.305,.006],[.312,0])
 shaft(gold,[.076,.0093],[.08,.0093])
 tube(right,glove,[[.205,-.163,.031,.034],[.167,-.102,.043,.034],[.132,-.074,.048,.024],[.099,-.071,.041,.018],[.088,-.078,.035,.009],[.09,-.083,.032,0]])
 tube(right,glove,[[.196,-.17,.025,.035],[.165,-.145,.044,.032],[.131,-.119,.056,.023],[.11,-.094,.054,.019],[.11,-.085,.051,0]])
 let press=0
 return (m,dt,pigment)=>{
  root.visible=m?.k===0&&m.mode==='paint'&&m.t>.4
  if(!root.visible)return
  const d=.038,span=Math.min(1,camera.aspect/1.55)
  root.scale.setScalar(2*d*Math.tan(camera.fov*Math.PI/360)*span)
  root.position.set(0,0,-d).applyQuaternion(camera.quaternion).add(camera.position)
  root.quaternion.copy(camera.quaternion)
  press=T.MathUtils.damp(press,m.pressed?1:0,20,dt)
  const [x,y]=m.cursor||[.18,-.09],lift=m.pressed?0:.014*(1-press),intro=.6*(1-T.MathUtils.smoothstep(m.t,.4,.85))
  right.position.set(x,y+lift-intro,0)
  right.rotation.z=.14*x-.16*y+lift*3
  left.position.set(-.328,-.207-intro-.008*press,.001)
  left.rotation.z=.14+Math.sin(m.t*2)*.013
  left.scale.setScalar(.89);right.scale.setScalar(.91)
  nib.material.color.set(pigment)
 }
}
