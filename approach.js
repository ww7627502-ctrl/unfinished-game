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
// Offer alignment only when the player takes the ladder out near a high exhibit.
export function suggestion(room,x,z,height){
 const site=Object.values(ladders).find(([r,a,b])=>r===room&&Math.hypot(x-a,z-b)<9)
 if(!site)return null
 const [,a,b,top,u,v,endX=a,endZ=b]=site,base=height(a,b)
 return {a,b,h:top/200-base,dir:Math.atan2(u-a,v-b),run:Math.hypot(endX-a,endZ-b)}
}
