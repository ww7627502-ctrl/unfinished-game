import * as T from 'three'
function sequence(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
function surface(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h
 return c.getContext('2d')
}
export function stock(g,seed=22,colour='#efdfba'){
 const {width:w,height:h}=g.canvas,r=sequence(seed)
 g.save();g.fillStyle=colour;g.fillRect(0,0,w,h)
 const edges=g.createRadialGradient(w*.47,h*.46,0,w*.47,h*.46,Math.max(w,h)*.62)
 edges.addColorStop(0,'#ffffea55');edges.addColorStop(.68,'#ae72400c');edges.addColorStop(1,'#89401672')
 g.fillStyle=edges;g.fillRect(0,0,w,h)
 for(let i=0;i<72;i++){
  const x=r()*w,y=r()*h,d=r()*w*.14
  const pool=g.createRadialGradient(x,y,0,x,y,d+1)
  pool.addColorStop(0,i%2?'#874a1c10':'#ffffec28');pool.addColorStop(1,'#ca985500')
  g.fillStyle=pool;g.fillRect(x-d,y-d,d*2,d*2)
 }
 for(let i=0;i<w*h/18;i++){
  g.fillStyle=i%3?'#80502f20':'#fffcef78'
  g.fillRect(r()*w,r()*h,r()*4+.3,r()*1.6)
 }
 for(let i=0;i<120;i++){
  g.fillStyle='#74370e35';g.beginPath();g.arc(w*r(),h*r(),r()**5*2.6+.2,0,7);g.fill()
 }
 g.restore()
}
export function walnut(){
 const g=surface(512,768),r=sequence(331)
 g.fillStyle='#d7aa79';g.fillRect(0,0,512,768)
 for(let j=0;j<4;j++){
  const x=j*128
  const blend=g.createLinearGradient(x,0,x+128,0)
  for(const [p,c] of [[0,'#542a19'],[.025,'#f4d49c'],[.08,'#ffda9d75'],[.49,'#af633522'],[.93,'#65362942'],[1,'#693621']])blend.addColorStop(p,c)
  g.fillStyle=blend;g.fillRect(x,0,128,768)
  const knot=180+380*r()
  for(let i=0;i<280;i++){
   let a=r()*118+4,y=r()*960-330
   g.beginPath()
   for(let t=0;t<380;t+=9){
    const b=y+t,plume=(a-60)*.7*Math.exp(-(((b-knot)/77)**2)-(((a-60)/29)**2))
    g.lineTo(x+a+plume+Math.sin(b*.022+j)*2+r()*1.4,b)
   }
   g.strokeStyle=i%3?'#58271520':'#ffe8b53d';g.lineWidth=.35+r()**4*5;g.stroke()
  }
  for(let i=0;i<12;i++){
   g.strokeStyle='#57251440';g.beginPath();g.ellipse(x+61,knot,1+i*.86,4+i*3,.02,0,7);g.stroke()
  }
 }
 const map=new T.CanvasTexture(g.canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
export function palettePaper(){
 const g=surface(220,410),r=sequence(813)
 stock(g)
 for(let i=0;i<120;i++){
  g.beginPath();g.fillStyle=['#b8613030','#2b58492c','#76538226','#d5872d33'][i%4]
  g.arc(i%2?r()*28:220-r()*31,r()*410,r()**3*8,0,7);g.fill()
 }
 document.documentElement.style.setProperty('--swatches','url('+g.canvas.toDataURL('image/webp',.86)+')')
}
