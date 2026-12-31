import {restore,count,missing} from './keepsakes.js?v=43'
export const visits=[
 ['画室','等风的猫 · 布景','在画架上补几笔夜色，再拉开戏台的两片幕布。','灯亮了，猫却停在两座屋顶之间。记得还有一双替它送风的木翼。'],
 ['机械馆','等风的猫 · 风箱','上石阶，把帆布铺回木翼。看看是什么卡住了它。','木翼终于扇出了风。隔了这么久，戏台上还有人在等。'],
 ['信件馆','没说出口的话','把小宇的生日卡从桌上拿起。盒子里的星星，还差一笔。','当时我只差一句话。现在，终于写下来了。'],
 ['旅行馆','没能出发的远行','翻开相册，选一个方向。末班车开走前，留一张自己的照片。','那张车票上，终于有了一个地名。'],
 ['手工馆','明天再做吧','把四件信物放回工作台。还有一小块，留给今天的你。','我在桌上拼出了自己的博物馆。']
]
export const key='unfinished.studio.1'
export function read(){
 try{return restore(JSON.parse(localStorage.getItem(key))||{})}catch{return restore({})}
}
export function pick(go,back,extra){
 const panel=document.createElement('dialog')
 panel.id='visits'
 panel.innerHTML='<button class="shut" aria-label="关闭">×</button><small>阁楼　 /　 旧纸箱</small><h2>今天想接着玩哪一件？</h2><div></div><footer>可以随时回阁楼，进度保存在这台设备的浏览器里。</footer>'
 function close(){panel.close();panel.remove();back?.()}
 panel.oncancel=e=>{e.preventDefault();close()}
 panel.querySelector('.shut').onclick=close
 const record=read()
 panel.querySelector('small').textContent='阁楼　 /　 收留所有未完成的事　 ·　'+count(record)+' / 4'
 let craft=0
 try{craft=JSON.parse(localStorage.getItem('unfinished.museum.craft.1'))?.stage||0}catch{}
 visits.forEach(([name,title,body],i)=>{
  const b=document.createElement('button')
  const f=record.show38
  const done=i===4?!!record.final.ending:i===0?f?.stage:i===1?f?.air:record.done?.[i]
  const started=i===4?craft:i===0?f?.blocked||f?.slipped:record.progress?.[i]
  if(i===0&&f?.stage)body=f.air?'两段记忆都在了，回戏台再演一次。':'屋檐边的纸猫，还在等机械馆的风。'
  if(i===1&&f?.air)body='风已经吹进了画室。回到小剧场，看看第一排。'
  const locked=i===4&&!record.final.unlocked
  if(locked){title='未开启的工作台';body='还缺'+missing(record)+'。留下未完成的一页也算。';b.disabled=true}
  b.innerHTML='<img alt="" src="./assets/visit'+i+'.jpg"><span>'+name+(done?'　·　已留下':started?'　·　接着做':'')+'</span><b>'+title+'</b><p>'+body+'</p>'
  if(locked)b.firstChild.style.filter='brightness(.24) grayscale(1)'
  b.onclick=()=>{close();go(i)};panel.querySelector('div').append(b)
 })
 if(extra){const b=document.createElement('button');b.textContent='留在阁楼，找纸星星做入场券';b.onclick=()=>{close();extra()};panel.append(b)}
 document.body.append(panel);panel.showModal()
}
