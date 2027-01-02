import {restore,places} from './keepsakes.js?v=44'
export const visits=[
 ['画室','等风的猫','考试前夜，我答应给小废稿演一场戏。画架上还差几盏灯。','那天的第一排，只有一个观众。'],
 ['机械馆','第七次试飞','六次都没飞起来。石阶上那双木翼，转轴里还夹着一张纸。','它没有离开桌面。松开手后，却自己扇了两下。'],
 ['信件馆','没说出口的话','把小宇的生日卡从桌上拿起。盒子里的星星，还差一笔。','当时我只差一句话。现在，终于写下来了。'],
 ['旅行馆','没能出发的远行','翻开相册，选一个方向。末班车开走前，留一张自己的照片。','那张车票上，终于有了一个地名。'],
 ['手工馆','放学后的《艺术创想》','那次放学，我只来得及揉好一团报纸。今天，用它拼出自己的名字。','我把自己的名牌，贴在了阁楼小门上。']
]
const query=new URLSearchParams(location.search)
export const workshopPreview=query.get('preview')==='workshop'&&(query.has('museum')||query.has('attic')&&query.has('homecoming'))
export const previewDesk='?museum&preview=workshop&v=room51#4'
export const key=workshopPreview?'unfinished.preview.studio.1':'unfinished.studio.1'
export function read(){
 try{return restore(JSON.parse(localStorage.getItem(key))||{})}catch{return restore({})}
}
// Only story endings count. Finding an exhibit or taking a photo isn't an ending.
export function finished(d){
 return [!!d.show38?.ending,!!d.show38?.air,!!d.choices?.letter,!!d.choices?.travel]
}
// Keep the earned ending while the player tries another route.
export function outcome(d,i){
 const {letter,travel}=d.choices||{},f=d.show38||{}
 if(i===0&&f.ending){
  const paper={both:'卷子和布景都赶上了。',exam:'卷子交齐了，街上只亮了一盏灯。',art:'铃响时，卷子上还空着几行。',late:'两张纸都留了白。'}
  return (paper[f.outcome]||'')+(f.ending==='wait'?'星星夹在台沿，明晚再演。':'小废稿看着猫跳过了两片屋顶。')
 }
 if(i===2&&letter)return {keep:'给小宇的卡片还在盒里。下次见面，亲口说。',send:'今年没等颜料干，给小宇的卡片已经寄出了。',fly:'那句话折进了机翼，飞出了窗。'}[letter.action]||visits[i][3]
 if(i===3&&travel)return travel.departed?'赶上了去'+places[travel.destination]+'的末班车。窗外的灯一盏盏往后退。':'没赶上去'+places[travel.destination]+'的末班车。还好，留下了站台的照片。'
 if(i===4&&d.paperStudio?.piece&&!d.letters?.piece)return '那件自己想出来的作品，收在阁楼的画本里。'
 if(i===4&&d.letters?.piece&&!d.letters.piece.mounted)return '名字已经连在一起了。回阁楼，把它贴在小门上。'
 return visits[i][3]
}
export function pick(go,back,extra){
 const panel=document.createElement('dialog')
 panel.id='visits'
 panel.innerHTML='<button class="shut" aria-label="关闭">×</button><small>阁楼　 /　 旧纸箱</small><h2>今天想接着玩哪一件？</h2><div></div><footer>可以随时回阁楼，进度保存在这台设备的浏览器里。</footer>'
 function close(){panel.close();panel.remove();back?.()}
 panel.oncancel=e=>{e.preventDefault();close()}
 panel.querySelector('.shut').onclick=close
 const record=read()
 panel.querySelector('small').textContent='阁楼　 /　 收留所有未完成的事'
 const craft=record.letters?.piece||record.paperStudio?.piece?3:record.letters?.draft?.name||record.paperStudio?.draft?.length?1:0,marks=finished(record)
 const missing=visits.slice(0,4).filter((_,i)=>!marks[i]).map(v=>v[0])
 panel.querySelector('footer').textContent=missing.length?'故事 '+(4-missing.length)+' / 4　每馆留下一个结局，开启手工馆。小展品可自由探索。':craft===3?'作品已经回到阁楼。打开画本，看看带回来的东西。':'四段故事已收好。去手工馆，跟着《艺术创想》做一件自己的作品。'
 visits.forEach(([name,title,body],i)=>{
  const b=document.createElement('button')
  const f=record.show38
  const done=i===4?craft===3:marks[i]
  const started=i===4?craft:i===0?f?.paint||f?.blocked||f?.slipped:record.progress?.[i]
  if(done)body=outcome(record,i)
  else if(i===0&&f?.stage)body='回到小剧场，给这场戏留下结尾。'
  b.innerHTML='<img alt="" src="./assets/visit'+(i===4?'-workshop51':i)+'.jpg"><span>'+name+(done?'　·　已留下':started?'　·　接着做':'')+'</span><b>'+title+'</b><p>'+body+'</p>'
  if(i===3&&record.photo?.startsWith('data:image/jpeg;base64,'))b.querySelector('img').src=record.photo
  if(i===0&&f?.ending){
   try{
    const photo=localStorage.getItem('unfinished.matinee.'+f.ending)
    if(photo?.startsWith('data:image/jpeg;base64,'))b.querySelector('img').src=photo
   }catch{}
  }
  if(i===4&&missing.length){
   b.disabled=true
   b.querySelector('span').textContent='手工馆　'+(4-missing.length)+'/4　未开'
   b.querySelector('p').textContent='还差'+missing.join('、')+'的故事结局。'
  }
  b.onclick=()=>{close();go(i)};panel.querySelector('div').append(b)
 })
 if(extra){const b=document.createElement('button');b.textContent='留在阁楼，找纸星星做入场券';b.onclick=()=>{close();extra()};panel.append(b)}
 document.body.append(panel);panel.showModal()
}
