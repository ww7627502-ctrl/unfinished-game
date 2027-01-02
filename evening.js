import {visits,finished,outcome} from './visits.js?v=51'
import {collection} from './collection.js?v=51'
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
export function evening({ui,notes,save,clear,tone,foley,book,craft,data,follow,say,camera,world}){
 const panel=book.querySelector('section')
 const close=()=>{book.hidden=true}
 const local=i=>collection.filter(o=>o.room===i)
 const count=i=>local(i).filter(o=>notes.found[o.id]).length
 function link(root,title,fn,css=''){
  const b=document.createElement('button');b.className=css;b.textContent=title;b.onclick=fn;root.append(b);return b
 }
 function addJournal(i){
  const section=document.createElement('div');section.className='folio31'
  const marks=notes.marks,entries=collection.filter(o=>o.room===i)
  section.innerHTML='<header></header><div></div><p></p>'
  section.querySelector('header').textContent='本馆小展品　'+count(i)+' / '+entries.length+'　·　自由探索'
  if(i<2){
   const f=data.show38
   section.querySelector('header').textContent=i===0?'《等风的猫》　'+(f.ending==='across'?'星星过了街':f.ending==='wait'?'留到明天':f.stage?'幕布已拉开':'等待开场'):'《第七次试飞》　'+(f.air?'木翼动了':f.unjammed?'转轴松了':'待试飞')
  }
  const list=section.querySelector('div'),text=section.querySelector('p')
  text.textContent='轻点名字，小人会走到展品旁。小展品不影响彩蛋开放。'
  for(const item of entries){
   const n=marks[item.id]||0,found=notes.found[item.id]
   const b=link(list,(found?'✦ ':n?'◐ ':'')+item.name,()=>{close();follow(item.id)},'object31')
   if(found)b.onfocus=b.onmouseenter=()=>text.textContent=item.memory
  }
  section.append(text)
  link(section,'回到本馆故事',()=>{close();follow(null)})
  link(section,'今夜收馆',()=>wrap(i),'end31')
  panel.querySelector('h2').after(section)
  panel.scrollTop=0
 }
 function wrap(i){
  const found=count(i),main=i===4?craft.done:finished(data)[i]
  const unfinished=local(i).some(o=>[1,2].includes(notes.marks[o.id]))||!main&&(i===4?craft.stage:data.progress[i]||i===0&&data.show38.round)
  const some=found||main||unfinished
  const tail=notes.last||visits[i][1]
  panel.innerHTML='<button class="close" aria-label="关闭">×</button><h2>灯熄以前</h2><p></p><div class="routes31"></div><hr><small></small>'
  panel.querySelector('.close').onclick=close
  panel.querySelector('p').textContent=some?'今晚停在「'+tail+'」。门外已经安静了，这一页要怎么收起来？':'只逛一逛，也算来过。'
  const routes=panel.querySelector('div')
  const add=(k,name)=>link(routes,name,()=>end(k))
  if(!some)add('quiet','轻轻带上门')
  else{
   add('return','把这一页折个角，改天再来')
   if(unfinished)add('blank','把没做完的样子也展出来')
   if(main)add('mend','把这段故事留在馆里')
   if(found>=3)add('archive','给拾回的记忆办一次小展')
   if(i===4&&craft.done)link(routes,'把作品带回阁楼',()=>location.assign('?attic&homecoming'))
  }
  panel.querySelector('small').textContent='已写下的夜晚　'+(notes.ends.map(k=>endings[k][0]).join(' · ')||'还没有')+'。收馆会保留进度。'
  function end(k){
   const [title,body]=endings[k]
   if(!notes.ends.includes(k))notes.ends.push(k)
   if(k==='tired')notes.stress=0
   save();foley('leaf')
   panel.innerHTML='<div class="last31"><small>未完成博物馆　 /　 今夜的尾声</small><h2></h2><p></p><hr></div>'
   panel.querySelector('h2').textContent=k==='mend'?visits[i][1]:title
   const names=local(i).filter(o=>notes.found[o.id]).slice(-3).map(o=>'「'+o.name+'」')
   const line=k==='archive'?names.join('、')+'。':k==='blank'?'「'+tail+'」就停在这里。':
    k==='return'?'翻到「'+tail+'」那一页。':''
   panel.querySelector('p').textContent=k==='mend'?outcome(data,i):line+body
   link(panel,'回到阁楼',()=>location.assign('?attic'))
   link(panel,'再逛一会儿',close)
   panel.scrollTop=0
  }
 }
 return {addJournal,wrap}
}
