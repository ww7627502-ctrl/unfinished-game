import {visits} from './visits.js?v=studio26'
import {collection} from './collection.js?v=31'

const calls=[
 ['班群 · 明天交稿','「今晚十点前把作业传上来，没画完的也要交。」','屏幕亮了一下。我手上的颜色还没干。'],
 ['教务处 · 考试安排','「明早八点半开考，请带好证件。」','工具放回去，书摊开来。桌子就这么大。'],
 ['家里 · 语音留言','「饭热好了。信的事，等你有空再说吧。」','我把要说的话在心里念了一遍。'],
 ['实习群 · 临时通知','「明早提前到岗。上周的材料也带来一下。」','我刚把明天的路线画到了第二站。'],
 ['门外 · 敲了两声','「说好了就玩五分钟。该收书包啦。」','我把手缩回来，指头上还粘着一点胶。']
]
const echoes=[
 ['寝室 · 熄灯提醒','「今晚十一点断电。记得保存文件。」','我下意识去按保存。手里握着的却是一支铅笔。'],
 ['同学 · 借工具','「锉刀还在你那儿吗？我现在过去拿。」','上一次收起工具，已经是半年前了。'],
 ['快递点 · 即将打烊','「还有十分钟，今天寄件的请抓紧。」','信封上印着去年的日期。该按今天的日子重写吗？'],
 ['车站 · 改签提醒','「你选的那趟车，发车时间提前了。」','我还没想好要带什么，就先算起了赶路的时间。'],
 ['门外 · 有人在等','「剪刀借我一下，包完书皮就还你。」','桌上的边角料铺了一地。我把最大的一片攥在手里。']
]
const endings={
 quiet:['在馆里走了一圈','什么也没带走。出门时，我又回头看了一眼那张桌子。原来我还记得从哪里开始。'],
 blank:['给空白装了框','我没有补上最后一笔。灯光落在空着的那一块，照出了纸上反复擦过的痕迹。'],
 return:['夹一枚书签','我把铅笔横放在书脊上。门关上了，纸还压在它下面。下次不用重新开头。'],
 tired:['最后一班车','一路都听见手机在响。今晚我先回去睡个好觉，那些声音就留在门外吧。'],
 five:['借来的五分钟','楼下又喊了一声。这一次我答了“就来”，手上却不慌了。五分钟也够做一件喜欢的事。'],
 mend:['接缝朝外','我接上了从前断掉的地方。新旧两段颜色有一点不同，刚好能看出我曾经回来过。'],
 archive:['有人来过','我把几件小东西摆到一起，忽然认出它们的主人。原来这些年，我一直都在做东西。'],
 star:['把明天存起来','纸星星落进去，轻轻响了一下。等忙完这阵子，我就来取出另一个下午。']
}
export function evening({ui,notes,save,clear,tone,foley,book,craft,data,follow,say}){
 const panel=book.querySelector('section')
 const close=()=>{book.hidden=true}
 const count=()=>Object.keys(notes.found).length
 function interruption(i,type,name,putDown){
  const key=type+i
  if(notes.calls[key])return
  clear()
  notes.stress=Math.min(9,notes.stress+2);notes.calls[key]='pause';save()
  const [from,msg,thought]=(type==='side'?echoes:calls)[i]
  tone(412)
  const d=document.createElement('dialog');d.className='call31'
  d.innerHTML='<small></small><h2></h2><p></p><div></div><small class="cost31"></small>'
  d.querySelector('small').textContent=from+'　/　'+name
  d.querySelector('h2').textContent=msg
  d.querySelector('p').textContent=thought
  const actions=d.querySelector('div')
  const choice=(label,k,fn)=>{
   const b=document.createElement('button');b.textContent=label;actions.append(b)
   b.onclick=()=>{
    notes.calls[key]=k;d.close();d.remove()
    fn();save();foley('leaf')
   }
   return b
  }
  const pause=choice('先去忙，夹上书签','pause',()=>{
   notes.stress=Math.max(0,notes.stress-2);putDown()
   say('「'+name+'」停在这里。随身本里可以接着做。')
  })
  if(notes.spark)choice('再给我五分钟','stay',()=>{notes.spark--;notes.stress--})
  else choice('再做一会儿','stay',()=>{notes.stress=Math.min(9,notes.stress+1)})
  choice('这样也值得留下','keep',()=>{notes.kept=name;putDown();say('「'+name+'」按此刻的样子收进了随身本。')})
  d.querySelector('.cost31').textContent='灵感 '+notes.spark+'　压力 '+notes.stress+'　·　'+(notes.spark?'继续会用掉一点灵感，缓解一点压力。':'继续会多一点压力。')+'先去忙可以缓解两点。'
  d.addEventListener('keydown',e=>e.stopPropagation())
  d.oncancel=e=>{e.preventDefault();pause.click()}
  ui.append(d);d.showModal()
 }
 function link(root,title,fn,css=''){
  const b=document.createElement('button');b.className=css;b.textContent=title;b.onclick=fn;root.append(b);return b
 }
 function addJournal(i){
  const section=document.createElement('div');section.className='folio31'
  const marks=notes.marks,entries=collection.filter(o=>o.room===i)
  section.innerHTML='<header></header><div></div><p></p>'
  section.querySelector('header').textContent='拾到的记忆 '+count()+'　 灵感 '+notes.spark+'　 压力 '+notes.stress
  const list=section.querySelector('div'),text=section.querySelector('p')
  text.textContent=notes.kept?'我想留下「'+notes.kept+'」现在的样子。':'轻点展品名，小人会走到它身边。'
  for(const item of entries){
   const n=marks[item.id]||0,found=notes.found[item.id]
   const b=link(list,(found?'✦ ':n?'◐ ':'')+item.name+(n&&n!==3?' '+n+'/3':''),()=>{close();follow(item.id)},'object31')
   if(found)b.onfocus=b.onmouseenter=()=>text.textContent=item.memory
   if(notes.kept===item.name)b.classList.add('kept31')
  }
  section.append(text)
  link(section,'回到本馆故事',()=>{close();follow(null)})
  link(section,'今夜收馆',()=>wrap(i),'end31')
  panel.querySelector('h2').after(section)
  panel.scrollTop=0
 }
 function wrap(i){
  const found=count(),main=data.done.filter(Boolean).length+Number(craft.done)
  const some=found||main||Object.values(notes.marks).some(Boolean)||data.progress.some(Boolean)||craft.stage
  const states=Object.values(notes.calls)
  const tail=notes.last||visits[i][1]
  panel.innerHTML='<button class="close" aria-label="关闭">×</button><h2>灯熄以前</h2><p></p><div class="routes31"></div><hr><small></small>'
  panel.querySelector('.close').onclick=close
  panel.querySelector('p').textContent=some?'今晚停在「'+tail+'」。门外已经安静了，这一页要怎么收起来？':'只逛一逛，也算来过。'
  const routes=panel.querySelector('div')
  const add=(k,name)=>link(routes,name,()=>end(k))
  if(!some)add('quiet','轻轻带上门')
  else{
   add('return','把这一页折个角，改天再来')
   if(notes.kept||Object.values(notes.marks).some(n=>n===1||n===2)||data.progress.some((n,j)=>n&&!data.done[j])||craft.stage&&!craft.done)add('blank','把没做完的样子也展出来')
   if(notes.stress>=3)add('tired','把手机关掉，早点回家')
   if(states.includes('stay'))add('five','留一盏灯，等五分钟再走')
   if(main)add('mend','把接好的作品放到窗边')
   if(found>=3)add('archive','给拾回的记忆办一次小展')
   if(craft.done&&craft.deposited)add('star','把时间交给纸恐龙')
  }
  panel.querySelector('small').textContent='已写下的夜晚　'+(notes.ends.map(k=>endings[k][0]).join(' · ')||'还没有')+'。收馆会保留进度。'
  function end(k){
   const [title,body]=endings[k]
   if(!notes.ends.includes(k))notes.ends.push(k)
   if(k==='tired')notes.stress=0
   save();foley('leaf')
   panel.innerHTML='<div class="last31"><small>未完成博物馆　 /　 今夜的尾声</small><h2></h2><p></p><hr></div>'
   panel.querySelector('h2').textContent=title
   const names=collection.filter(o=>notes.found[o.id]).slice(-3).map(o=>'「'+o.name+'」')
   const line=k==='archive'?names.join('、')+'。':k==='blank'?'「'+(notes.kept||tail)+'」就停在这里。':
    k==='return'?'翻到「'+tail+'」那一页。':k==='tired'?'今天有 '+states.length+' 次，我不得不停下手里的事。':''
   panel.querySelector('p').textContent=line+body
   link(panel,'回到阁楼',()=>location.assign('?attic'))
   link(panel,'再逛一会儿',close)
   panel.scrollTop=0
  }
 }
 return {interruption,addJournal,wrap}
}
