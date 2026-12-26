// The same sheet travels from the studio to the album.
const blues=['#8bb7c1','#4c8999','#25657f','#32526d']
export const notes=['考完试的那个下午，你调的蓝真好看。','等到了青海湖，替我看看水是什么蓝。','']
const brown='#67442d',red='#a34732',teal='#255e6a'
function sheet(){
 const paper=document.createElement('canvas')
 paper.width=840;paper.height=476
 const c=paper.getContext('2d')
 const wash=c.createLinearGradient(0,0,840,476)
 wash.addColorStop(0,'#f6e5c0');wash.addColorStop(.42,'#fff5d9');wash.addColorStop(1,'#e7c99b')
 c.fillStyle=wash;c.fillRect(0,0,840,476)
 return paper
}
function write(c,s,x,y,size,color=brown){
 c.font=size+'px KaiTi,STKaiti,serif';c.fillStyle=color;c.fillText(s,x,y)
}
function grain(c){
 let seed=731
 const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
 c.fillStyle='#985e2a18'
 for(let i=0;i<34000;i++)c.fillRect(840*random(),476*random(),2*random(),2*random())
}
function sample(c,x,y,i){
 c.save();c.translate(x,y);c.rotate(-.08+i*.035)
 c.fillStyle=blues[i]
 for(let j=0;j<70;j++){
  c.globalAlpha=.36+.4*Math.sin(j*.15)**2
  c.fillRect(Math.sin(j*.63)*6+5-j*.2,j,99+Math.cos(j*.37)*6,3)
 }
 c.restore()
}
export function impression(sketch,ink){
 if(ink>=10)return sketch
 const print=document.createElement('canvas');print.width=840;print.height=476
 const c=print.getContext('2d')
 c.fillStyle='#f9eccf';c.fillRect(0,0,840,476)
 c.globalAlpha=.16;c.drawImage(sketch,0,0);c.globalAlpha=1
 const edge=176+ink*49
 c.beginPath();c.moveTo(0,0)
 for(let j=0;j<=480;j+=5)c.lineTo(edge+8*Math.sin(j*.12)+3*Math.sin(j*.47),j)
 c.lineTo(0,476);c.clip();c.drawImage(sketch,0,0)
 return print
}
export function stationery(sketch,star,getInk){
 function front(stage,choice=0){
  const card=sheet(),c=card.getContext('2d')
  if(stage===1){
   c.drawImage(sketch,0,0)
   // A movable viewfinder on the original four paint swatches.
   const x=626+choice*37
   c.strokeStyle='#fffbde';c.lineWidth=8;c.strokeRect(x,39,44,60)
   c.strokeStyle=red;c.lineWidth=4;c.strokeRect(x,39,44,60)
   c.fillStyle=blues[choice];c.fillRect(597,342,166,69)
   write(c,['一','二','三','四'][choice],662,393,38,'#fff6d2')
  }else if(stage===0){
   write(c,'试 色 纸',76,115,47);write(c,'期末考前一天',580,108,26)
   for(let i=0;i<4;i++){
    sample(c,113+i*171,195,i)
    write(c,['一','二','三','四'][i],148+i*171,323,29)
   }
   write(c,'哪一种，最像我想去的那片水？',140,408,34,teal)
  }else{
   c.drawImage(impression(sketch,getInk()),0,0,840,476,24,24,792,428)
   c.fillStyle='#f8edcf';c.fillRect(585,52,190,105)
   write(c,'青 海 湖',625,91,31,teal)
   write(c,'还没去过的地方',599,127,23)
   c.strokeStyle=teal;c.lineWidth=2;c.strokeRect(588,51,184,100)
   write(c,'第三种蓝',615,391,28)
  }
  c.strokeStyle='#94634499';c.lineWidth=2;c.strokeRect(14,14,812,448)
  grain(c);return card
 }
 function back(choice,done=false){
  const card=sheet(),c=card.getContext('2d')
  c.lineWidth=2;c.strokeStyle='#98643b88';c.strokeRect(15,15,810,446)
  for(let i=0;i<6;i++)c.strokeRect(57+i*40,51,30,37)
  c.strokeStyle=red;c.setLineDash([5,5]);c.strokeRect(673,39,115,131);c.setLineDash([])
  c.drawImage(sketch,212,37,400,348,684,50,93,80)
  write(c,'未完成',694,155,24,red)
  write(c,'给那年夏天的我',61,178,40)
  for(let i=0;i<3;i++)c.fillRect(63,271+i*61,693,1.2)
  write(c,notes[choice],63,260,34,teal)
  if(done){
   c.save();c.translate(649,354);c.rotate(-.17);c.strokeStyle=red;c.lineWidth=3
   for(let r of [73,78]){c.beginPath();c.arc(0,0,r,0,7);c.stroke()}
   write(c,'未 寄 出',-54,9,29,red);write(c,'青海湖',-30,-24,19,red)
   write(c,'未完成博物馆',-48,39,16,red);c.restore()
  }
  write(c,star?'☆   从阁楼寄来':'从阁楼寄来',60,426,24,red)
  grain(c);return card
 }
 return {front,back}
}
