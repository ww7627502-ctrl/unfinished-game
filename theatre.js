import * as T from 'three'

// The shelf is rotated with the north wall. All moving parts share its rail.
export function theatre(world,frame,red,cream,street,data){
 const rig=new T.Group()
 rig.position.set((75-360)/200,0,(260-220)/200)
 rig.scale.setScalar(.005);rig.rotation.y=.34
 world.add(rig);frame.attach(rig)
 function drape(o,side){
  const w=80,h=36,g=new T.PlaneGeometry(1,1,w,h)
  rig.add(o);o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.setScalar(1)
  o.geometry=g
  const c=document.createElement('canvas');c.width=384;c.height=512
  const a=c.getContext('2d')
  a.fillStyle=side<0?'#a23927':'#e6bc83';a.fillRect(0,0,384,512)
  for(let i=0;i<6000;i++){
   a.fillStyle=i%2?'#32142814':'#ffdfaa16';a.fillRect(i*71.33%384,i*i*5.33%512,1,5)
  }
  a.fillStyle=side<0?'#da9c58':'#ac653b'
  for(const y of [18,485,493])a.fillRect(0,y,384,3)
  a.fillRect(side<0?374:7,0,3,494)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  o.material=new T.MeshStandardMaterial({map,roughness:.94,side:T.DoubleSide})
  let last=-1
  return open=>{
   if(Math.abs(last-open)<.0005)return
   last=open
   const v=g.attributes.position
   for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
    const u=side<0?1-i/w:i/w,t=j/h
    const pleat=Math.sin(u*Math.PI*12+t*.74)
    const gather=Math.sin(t*Math.PI*.85)**2
    const width=16.6-open*(9.7+3.9*gather)
    v.setXYZ(j*(w+1)+i,.22+side*(16.65-width*(1-u)),64.12-t*(22.87+.26*pleat-.9*open*(1-u)),2.53+pleat*(.48+.19*open)+.18*gather)
   }
   v.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()
  }
 }
 const left=drape(red,-1),right=drape(cream,1)
 function panel(w,h,x,y,z,transparent=false){
  const c=document.createElement('canvas');c.width=Math.round(w*28);c.height=Math.round(h*28)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent,depthWrite:!transparent}))
  rig.add(o);o.position.set(x,y,z)
  const a=c.getContext('2d');a.scale(c.width/960,c.height/660)
  return [a,o]
 }
 const [sky,screen]=panel(33,23,.23,52.52,.83)
 const [cat,puppet]=panel(6.1,4.65,0,48.95,1.48,true)
 cat.fillStyle=cat.strokeStyle='#261c2a'
 cat.shadowColor='#ffce7e';cat.shadowBlur=5
 cat.lineWidth=44;cat.lineCap='round'
 cat.stroke(new Path2D('M390 509 Q200 499 212 300 T94 170'))
 cat.fill(new Path2D('M245 651 L287 456 Q305 350 530 386 L579 293 L542 113 L667 207 L764 197 L845 74 L850 324 Q810 386 733 398 L701 651 L656 651 L622 505 L415 512 L310 651Z'))
 cat.fillStyle='#ffe199';cat.fillRect(760,272,47,30)
 cat.strokeStyle='#da582e';cat.lineWidth=37
 cat.stroke(new Path2D('M559 360 L743 399 M586 368 Q528 252 413 292'))
 let hue,clock=0,dirty=true
 function paint(color){
  hue=color
  const a=sky,gradient=a.createLinearGradient(0,0,0,536)
  gradient.addColorStop(0,'#192038');gradient.addColorStop(.53,'#475775');gradient.addColorStop(1,'#ed9a5e')
  a.fillStyle=gradient;a.fillRect(0,0,960,660)
  a.fillStyle='#fff2bb'
  for(let i=1;i<78;i++)a.fillRect(i*139.5%960,i*i*54.71%342,1+i%4,2+i%3)
  a.shadowBlur=35;a.shadowColor='#ffe298'
  a.save()
  a.globalAlpha=.65;a.translate(480,257);a.rotate(-.23)
  a.drawImage(street.sky,283,220,215,330,-478,-244,956,348)
  a.restore()
  a.beginPath();a.arc(562,171,68,0,Math.PI*2);a.fill();a.shadowBlur=0
  for(let i=0;i<2;i++){
   a.fillStyle=['#63657a','#48495c'][i]
   a.beginPath();a.moveTo(0,600)
   for(let j=0;j<44;j++)a.lineTo(j*23,305+i*69+Math.sin(j*.33+i)*52+Math.sin(j*1.7)*8)
   a.lineTo(960,640);a.fill()
  }
  const house=(x,y,w)=>{
   a.save();a.translate(x,y);a.scale(w/200,1)
   a.fillStyle='#554053';a.fillRect(-82,0,164,335)
   a.fill(new Path2D('M-132 -10 Q-73 -7 -42 -58 L40 -58 Q88 -7 132 -10 Q114 16 39 11 L-59 11 Q-107 17 -132 -10'))
   a.fillStyle='#ffca74'
   for(let j=-2;j<=2;j++)a.fillRect(j*23-9,33,17,39)
   a.restore()
  }
  house(128,338,221);house(345,422,170);house(803,347,247);house(645,435,124)
  a.fillStyle='#282137';a.fillRect(377,476,206,190)
  for(const x of [-40,581]){
   a.fillStyle='#9c664b';a.fillRect(x,475,420,185);a.fillStyle='#2e2432';a.fillRect(x,491,420,169)
  }
  // Rows of tiles and backlit latticework under the puppet's feet.
  for(let x=0;x<960;x+=31){
   if(x>=359&&x<575)continue
   a.fillStyle='#714444';a.fillRect(x,484,27,9)
   a.fillStyle='#473043';a.beginPath();a.arc(x+13,493,14,0,Math.PI);a.fill()
  }
  for(let x=62;x<940;x+=183){
   if(x>350&&x<570)continue
   a.fillStyle='#583744';a.fillRect(x,525,113,132)
   for(let i=0;i<5;i++)for(let j=0;j<3;j++){
    a.fillStyle=['#c27b55','#e69e59','#f4bb77'][j]
    a.fillRect(x+i*19+11,535+34*j,15,29)
   }
  }
  const lights={art:3,both:3,exam:1,late:0}[data.show38.outcome]??3
  if(data.show38.outcome==='both'){
   // The grade is folded into a new constellation above the backdrop.
   a.fillStyle='#ffefa1'
   for(const [x,y] of [[384,131],[433,94],[498,154]]){
    a.beginPath()
    for(let i=0;i<8;i++){
     const angle=i*Math.PI/4,r=i%2?4:16
     a.lineTo(x+Math.cos(angle)*r,y+Math.sin(angle)*r)
    }
    a.fill()
   }
  }
  for(const [x,y] of [[291,179],[690,216],[744,161]].slice(0,lights)){
   a.fillRect(x-2,0,4,y);a.fillRect(x-2,y+12,5,56)
   a.fillStyle=color;a.shadowColor=color;a.shadowBlur=23
   a.beginPath();a.ellipse(x,y,25,34,0,0,Math.PI*2);a.fill();a.shadowBlur=0
   a.fillStyle='#ffdfa1';a.fillRect(x-12,y-19,4,34)
   a.fillStyle='#241c2c';a.fillRect(x-14,y-34,28,6);a.fillRect(x-14,y+30,28,6)
  }
  for(let i=0;i<11000;i++){
   a.fillStyle=i%2?'#13122420':'#fff0b710';a.fillRect(i*173.77%960,i*i*1.77%660,1.7,1.7)
  }
  screen.material.map.needsUpdate=true
 }
 function update(dt,l,r){
  left(l);right(r)
  const tint=street.tint||'#ff7533'
  if(dirty||tint!==hue){paint(tint);dirty=false}
  const lit=Math.min(l,r)
  screen.material.color.setScalar(.22+({late:.22,exam:.43,both:.84}[data.show38.outcome]??.69)*lit)
  clock=lit>.76?clock+dt:0
  const step=T.MathUtils.smoothstep(clock,0,2.35)
  const jump=update.jump??(data.show38.ending==='across'?1:0)
  const leap=Math.sin(jump*Math.PI)
  const rest=(update.rest??(data.show38.ending==='wait'?1:0))
  puppet.position.x=-10.3+5.1*step+11.9*jump
  puppet.scale.y=1-.24*rest
  puppet.position.y=49.66+leap*6.2+.2*Math.abs(Math.sin(clock*8))*(step<1?1:0)-.39*rest
  puppet.rotation.z=.48*Math.sin(jump*2*Math.PI)+.035*Math.sin(clock*2)
 }
 update.rig=rig;update.dry=()=>{dirty=true}
 return update
}
