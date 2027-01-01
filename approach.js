import * as T from 'three'

// Measured clear approaches in the collision grid, not interaction radii.
// Optional angle is the takeoff direction, in radians from local +Z.
const routes={
 143:[95,340],14:[322,271],18:[370,281],169:[395,173],177:[681,454],44:[644,508],49:[698,569],102:[75,378],104:[151,275],115:[87,287,.05],147:[108,274,3.03],
 156:[157,340,-.61],161:[117,380,1.89],23:[426,137,2.45],170:[342,176],171:[450,176],
 25:[649,290,2.98],26:[644,191,-.08],29:[594,276,2.95],35:[712,207,-.06],
 185:[678,196,.03],186:[604,187,-.18],100:[719,479,1.18],97:[817,428,1.28],83:[807,459],
 52:[699,503,.79],75:[704,508,1.99],157:[707,570],
 main0:[151,275],main1:[97,283,-2.94],main2:[342,158,3.18],main3:[608,280,3.14],
 main4:[730,200],main5:[694,544,1.65],desk:[699,503,.79]
}
// Only tall wall displays need the portable library ladder.
// hall, feet X/Z, top rung height, direction toward the wall
const ladders={
 74:[4,689,586,-40,705,592,705,592],144:[0,55,292,28,47,295],28:[2,556,214,39,547,212],164:[2,740,143,42,749,140],
 95:[3,786,578,25,794,582],181:[3,592,624,74,583,624],182:[3,681,514,72,673,510],
 81:[3,756,677,78,757,686],77:[4,659,595,-64,652,601]
}
export function approach(goal,id){
 if(!goal)return
 const l=ladders[id],route=l?l.slice(1,3):routes[id]
 if(route){
  goal[1]=route[0];goal[2]=route[1]
  goal.land=({main3:[608,260],52:[744.37,511.26],75:[731,498]})[id]
  goal.jump=route[2];goal.ladder=!!l;goal.exact=true
 }
 return goal
}
export function makeLadder(world,pos){
 const root=new T.Group(),wood=new T.MeshStandardMaterial({color:0x854524}),bronze=new T.MeshStandardMaterial({color:0xe0a050})
 const unit=new T.BoxGeometry(1,1,1)
 root.visible=false;world.add(root)
 function box(x,y,z,w,h,d,m){
  const o=new T.Mesh(unit,m);o.scale.set(w,h,d);o.position.set(x,y,z);root.add(o);return o
 }
 let current
 return function nearby(room,x,z,height){
  const site=Object.values(ladders).find(([r,a,b])=>r===room&&Math.hypot(x-a,z-b)<21)
  root.visible=!!site
  if(!site){current=null;return}
  if(site===current?.site)return current
  const [,a,b,top,u,v,endX=a,endZ=b]=site,dir=Math.atan2(u-a,v-b),base=height(a,b),h=top/200-base
  const run=Math.hypot(endX-a,endZ-b)/200
  root.clear();root.position.copy(pos(a,b,base));root.rotation.y=dir
  for(const sign of [-1,1]){
   box(sign*.031,h/2+.012,.021+run/2,.007,Math.hypot(run,h)+.024,.009,wood).rotation.x=Math.atan2(run,h)
   box(sign*.031,h+.023,.021+run,.008,.008,.011,bronze)
   box(sign*.031,h/2,-.017+run/2,.006,Math.hypot(h,.051+run),.008,wood).rotation.x=Math.atan2(.051+run,h)
  }
  for(let j=1;j<h/.025;j++)box(0,j*.025,.021+run*j*.025/h,.061,.005,.009,wood)
  box(0,h-.003,run,.074,.006,.059,bronze)
  current={site,a,b,base,h,dir,endX,endZ}
  return current
 }
}
