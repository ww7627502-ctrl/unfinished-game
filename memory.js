import {impression} from './postcard.js?v=memory25'
// Keep the absence of a mark distinct from a completed picture, even after a reload.
export function memory({ui,sketch,saved,step,save,clear,home,tone,foley}){
 const $=s=>ui.querySelector(s),book=$('.booklet'),panel=$('.booklet section')
 const clamp=n=>Math.min(6,Math.max(0,Number.isInteger(n)?n:0))
 const log=saved.record||{}
 const legacy=Object.fromEntries(Array.from({length:step},(_,i)=>[i,true]))
 if(saved.bonus)legacy.toy=true
 const data={
  ink:step>=2&&Number.isInteger(log.ink)?Math.max(step>2?1:0,Math.min(10,log.ink)):step>2?10:0,
  spark:clamp(log.spark??Math.min(step,5)),stress:clamp(log.stress),
  events:{...log.events},found:{...legacy,...log.found},night:log.night||'',
  pieces:Array.isArray(log.pieces)&&log.pieces.slice().sort().join()==='0,1,2,3'&&log.pieces.every(Number.isInteger)?log.pieces:[2,0,3,1]
 }
 ui.insertAdjacentHTML('beforeend','<div class="strain"></div><div class="feeling"></div><button class="dawn">在这里停笔</button><div class="notice" hidden><small></small><p></p><div></div></div>')
 const popup=$('.notice')
 function update(){
  $('.feeling').innerHTML=['灵感','压力'].map((s,i)=>{
   const n=i?data.stress:data.spark
   return '<div>'+s+' <b aria-label="'+n+' / 6">'+'◆'.repeat(n)+'◇'.repeat(6-n)+'</b></div>'
  }).join('')
  $('.strain').style.opacity=data.stress/7
  $('.dawn').textContent='在这里停笔'
 }
 update()
 function record(){update();save()}
 function discover(id){
  if(data.found[id])return
  data.found[id]=true;data.spark=clamp(data.spark+1);record()
 }
 function write(n){
  data.ink=n
  if(n>=2)discover('first')
  if(n>=8)discover('rail')
  record()
 }
 function caption(){
  if(data.found[4])return '那片没画完的海，已经夹进相册了。'
  if(data.ink&&data.ink<10)return '木船上的蓝线还停在那儿。'
  if(data.night)return '天亮以后，这些东西还留在这里。'
  return '这里收着我说过「等有空再做」的事。'
 }
 const messages={
  1:['班级群　·　期末考试','明早八点半，第一场。别忘了带准考证。','我把这格蓝记在袖口了。'],
  2:['课程提醒　·　今晚截止','作业还没交。离提交截止只剩十分钟。','手里的笔停了，船身上还留着一截蓝。'],
  4:['实习群　·　排班变更','周末需要到岗。去青海的车票，得先退掉了。','挪开相机的那一页，我先空着。']
 }
 let pause=null
 function interrupt(k,stay,leave){
  if(!messages[k]||data.events[k]&&data.events[k]!=='waiting')return false
  clear()
  if(!data.events[k]){data.stress=clamp(data.stress+2);data.events[k]='waiting';record()}
  const [who,what,after]=messages[k]
  popup.hidden=false
  popup.querySelector('small').textContent=who
  popup.querySelector('p').textContent=what
  const row=popup.querySelector('div');row.replaceChildren()
  function resolve(keep){
   if(!pause)return
   if(keep&&data.spark){data.spark--;data.stress=clamp(data.stress-2)}
   data.events[k]=keep?'stay':'later';pause=null;popup.hidden=true;record()
   if(keep)stay()
   else leave(after)
  }
  pause=resolve
  for(const [i,label] of ['Esc　先去忙，保留原样',data.spark?'E　用一点灵感，再待一会儿':'E　再待一会儿'].entries()){
   const b=document.createElement('button');b.textContent=label;b.onclick=()=>resolve(i);row.append(b)
  }
  row.firstChild.focus({preventScroll:true})
  return true
 }
 function sheet(title){
  clear();book.hidden=false;panel.scrollTop=0
  panel.innerHTML='<button class="close" aria-label="合上">×</button><h2>'+title+'</h2>'
  $('.close').onclick=()=>book.hidden=true
 }
 function action(title,fn){
  const b=document.createElement('button');b.textContent=title;b.onclick=fn;panel.append(b)
 }
 function text(s){const p=document.createElement('p');p.textContent=s;panel.append(p)}
 function time(){
  sheet('时间展厅　·　被切开的下午')
  const solved=()=>data.pieces.every((v,i)=>i===v)
  const line=document.createElement('p'),row=document.createElement('div')
  panel.append(row,line);row.className='scrapTime'
  let chosen=-1
  function paint(){
   const done=solved()
   row.classList.toggle('whole',done);row.replaceChildren()
   data.pieces.forEach((v,i)=>{
    const b=document.createElement('button'),c=document.createElement('canvas')
    c.width=210;c.height=476;c.getContext('2d').drawImage(sketch,v*210,0,210,476,0,0,210,476)
    b.append(c, ['14:05','14:21','16:40','17:03'][v]);b.disabled=done
    b.classList.toggle('chosen',chosen===i)
    b.onclick=()=>{
     if(chosen<0)chosen=i
     else{
      const a=data.pieces
      ;[a[chosen],a[i]]=[a[i],a[chosen]];chosen=-1;foley('leaf')
      if(solved()){data.stress=clamp(data.stress-2);discover('time');tone(524)}
      record()
     }
     paint()
    };row.append(b)
   })
   line.textContent=done?'中间空了两个多小时。我去考了试。回来的时候，洗笔的水还是蓝的。':chosen<0?'按时间拼回这张画。点两张纸片，交换它们的位置。':'再选一张，和它换个位置。'
  }
  paint()
  action('回到大厅',()=>book.hidden=true)
  action('去看画本',()=>{book.hidden=true;home(0)})
 }
 function ending(){
  const a=data.ink,part=a>0&&a<10
  const title=part?'停在船身的蓝线':data.found[4]?'没寄出去的湖':data.found.time?'空下来的两小时':data.found.toy?'多出来的五分钟':a?'还没装帆的船':data.found[0]?'袖口的蓝':'空着的第一页'
  sheet('天快亮了　·　'+title)
  const print=part?impression(sketch,a):sketch
  const image=document.createElement('img');image.src=print.toDataURL();image.alt='那年夏天的画';panel.append(image)
  text(part?(data.events[2]==='later'?'那天我合上画本去交作业。':'我在船舷上试了几笔。')+'今天再看，蓝线还停在那儿。我竟然还记得，落下第一笔时手有点抖。':
    data.found[4]?'相册里没有青海湖的照片。夹进去的那张画上，水是我想象中的蓝。':
    data.found.time?'那两小时没有画。可我记得，走出考场就一路跑回去，想看看颜料干了是什么颜色。':
    data.found.toy?'我把纸恐龙转过来。那张没糊好的旧报纸上，印着放暑假的日子。':
    a?'船还没装帆。那天下午，我坐在窗边，一遍遍地摸船舷上的木纹。':
    data.found[0]?'两张画都没画完。我最喜欢第二张，天比第一张蓝了一点。':
    '小时候，我总把画本的第一页空出来，想着等画得最好看的那一天，再回来画它。')
  if(data.found[4]&&part)text('青海还没去成。我把半张船影夹进了旅行相册。')
  else if(data.events[4]==='later')text('那张车票退掉了。我还留着出发的日期。')
  if(data.stress>=4)text('手机又亮了。这次我把它轻轻扣在了桌面上。')
  if(data.found.toy&&part)text('纸恐龙肚子里那五分钟，我想留给下次回来的自己。')
  text('今天就到这里吧。下次翻开，还从这一页开始。')
  panel.append(document.createElement('hr'))
  action('收好，回到清晨',()=>{data.night=title;record();location.assign(location.pathname)})
  action('我还想逛一会儿',()=>book.hidden=true)
 }
 $('.dawn').onclick=ending
 function reset(){
  data.ink=0;data.events={};data.night='';data.stress=0;data.spark=0
  for(const k of [0,1,2,3,4,'first','rail'])delete data.found[k]
  record()
 }
 function entry(){
  const lines=[]
  if(data.ink&&data.ink<10)lines.push('船身上还有一截蓝线。回机械馆，还能从那一笔接着画。')
  if(data.events[1]==='later')lines.push('考试前，我记住了第三格的蓝。')
  if(data.events[2]==='later'&&data.ink>=10)lines.push('那天我去交了作业。后来，我又回来画完了那条线。')
  if(data.found.time)lines.push('14:21 到 16:40　那天下午，我离开了两个小时。')
  if(data.night)lines.push('上一次停笔　·　'+data.night)
  return lines.join('　')
 }
 return {data,discover,write,interrupt,caption,time,ending,reset,entry,
  get paused(){return !!pause},key(e){
   if(e.code==='Escape'||e.code==='KeyR')pause(0)
   if(e.code==='KeyE')pause(1)
  }}
}
