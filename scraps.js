// A single gouache drawing, cut into six pieces in the workshop.
function sheet(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h
 return c.getContext('2d')
}
function grain(c){
 const {width:w,height:h}=c.canvas
 let seed=145
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 c.save();c.globalCompositeOperation='source-atop'
 for(let i=0;i<w*h/8;i++){
  c.fillStyle=rnd()>.5?'#975a2530':'#fffce745'
  c.fillRect(rnd()*w,rnd()*h,rnd()*3,.5+rnd()*2)
 }
 c.restore()
}
function path(c,d,fill,stroke='#573821',w=4){
 const p=new Path2D(d)
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
 return p
}
export function symbols(order){
 const c=sheet(order.length*145+20,170)
 c.lineJoin='round'
  // Crayon traces directly on the newspaper and cardboard.
  c.shadowColor='#f5dfb294';c.shadowBlur=5
 order.forEach((n,i)=>{
  c.save();c.translate(80+i*145,84);c.rotate(i*.08-.12)
  if(n===0)path(c,'M-10 -53 Q-19 21 54 20 Q29 63 -18 46 Q-61 28 -47 -16 Q-40 -43 -10 -53Z','#779ba4')
  if(n===1)path(c,'M0 -58 L16 -17 57 -15 26 12 36 52 0 32 -37 51 -26 9 -57 -15 -16 -17Z','#efb634')
  if(n===2){
   path(c,'M-33 0 A33 32 0 1 0 33 0 A33 32 0 1 0 -33 0','#d36736')
   for(let j=0;j<9;j++){c.rotate(Math.PI*2/9);path(c,'M0 41 L0 59',null,'#a94722',7)}
  }
  c.restore()
 })
  c.globalCompositeOperation='destination-out'
  for(let y=3;y<170;y+=3){c.fillStyle='rgba(0,0,0,'+(.12+.1*Math.cos(y))+')';c.fillRect(0,y,c.canvas.width,1)}
  grain(c);return c.canvas
}
export function drawing(){
 const c=sheet(1200,720)
 c.lineCap=c.lineJoin='round'
 c.fillStyle='#f8e6c1';c.fillRect(0,0,1200,720)
 for(let y=72;y<720;y+=45)path(c,'M0 '+y+' l1200 -2',null,'#759b9e66',2)
 path(c,'M69 0 V720 M78 0 V720',null,'#bb554953',2)
 path(c,'M85 527 Q373 546 510 529 T1166 525 L1140 558 Q608 593 85 527','#cea67577',null)
 path(c,'M110 513 L233 399 328 464 421 343 567 503 893 493 1005 350 1168 509','#a5b99c66','#62715880')
 path(c,'M388 410 L366 541 Q409 568 460 546 L480 420 M762 409 L757 547 Q807 563 858 545 L850 403','#b78058')
 path(c,'M420 293 L458 193 536 264 592 147 660 257 744 155 773 273 866 206 853 333 935 312 916 393','#efb13f')
 const body=path(c,'M361 270 Q236 304 210 217 Q186 134 278 105 Q385 67 427 155 Q446 196 437 292 Q685 139 862 337 Q972 464 1102 397 Q1038 503 806 470 L792 543 Q762 568 694 549 L691 484 Q586 516 445 479 L431 542 Q417 569 337 547 L361 432 Q339 393 361 270Z','#e9d1a7')
 c.save();c.clip(body)
 for(let y=215;y<510;y+=19){
  path(c,'M658 '+y+' l319 -21',null,'#65503a66',7)
  path(c,'M985 '+y+' l103 -5',null,'#65503a66',6)
 }
 for(let i=0;i<77;i++){
  const x=74+i*9
  path(c,'M'+x+' 63 l-166 498',null,['#337f91','#3a7797','#30659b','#398697'][i%4],14+6*Math.sin(i*47))
 }
 for(const [x,y] of [[439,374],[551,288],[333,188],[495,445],[590,360],[382,509]]){
  c.fillStyle='#9fbf79';c.beginPath();c.ellipse(x,y,32,21,-.42,0,7);c.fill()
 }
 c.restore();c.strokeStyle='#554035';c.lineWidth=6;c.stroke(body)
 path(c,'M267 173 Q280 133 301 176 M220 217 Q271 259 299 209',null,'#402f2a',8)
 path(c,'M320 206 q20 8 34 -3',null,'#ec9a6c',14)
 path(c,'M522 233 L671 218 673 232 522 247Z','#674229')
 path(c,'M572 26 L602 86 669 90 620 133 634 200 573 166 513 200 524 134 477 90 542 84Z','#efb032')
 path(c,'M447 72 L411 45 M476 167 L438 190 M698 85 L734 65',null,'#b16538',7)
 c.save();c.translate(835,115);c.rotate(.085)
 c.font='bold 50px KaiTi,serif';c.fillStyle='#9a4837';c.fillText('时间存钱罐',0,0)
 path(c,'M0 12 q138 10 258 1',null,'#9a4837',3);c.restore()
 c.font='52px KaiTi,serif';c.fillStyle='#423633'
 c.fillText('存一颗星星，就能再玩五分钟。',192,654)
 grain(c);return c.canvas
}
export function puzzle(image){
 const c=sheet(1260,768)
 function paint(order,cursor,selected,hint,solved){
  c.fillStyle='#65412b';c.fillRect(0,0,1260,768)
  if(solved)c.drawImage(image,0,0,1260,768)
  else order.forEach((piece,i)=>{
   const x=18+i%3*412,y=18+Math.floor(i/3)*372
   c.drawImage(image,piece%3*400,Math.floor(piece/3)*360,400,360,x,y,400,360)
   if(i===cursor||i===selected||hint&&piece===i){
    c.strokeStyle=i===selected?'#e78533':i===cursor?'#fff6a7':'#479985'
    c.lineWidth=13;c.strokeRect(x,y,400,360)
    if(i===selected){c.fillStyle='#ee953537';c.fillRect(x,y,400,360)}
   }
  })
 }
 return {paint,canvas:c.canvas}
}
