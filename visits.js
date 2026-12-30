export const visits=[
 ['画室','等风的猫 · 布景','在画架上补几笔夜色，再拉开戏台的两片幕布。','灯亮了，猫却停在两座屋顶之间。记得还有一双替它送风的木翼。'],
 ['机械馆','等风的猫 · 风箱','上石阶，把帆布铺回木翼。看看是什么卡住了它。','木翼终于扇出了风。隔了这么久，戏台上还有人在等。'],
 ['信件馆','忘了送的生日礼物','读桌上的卡片，给盒盖上空着的星星涂色。','盒盖上的星星有了颜色。里面留着一张生日卡。'],
 ['旅行馆','没出发的旅行','拿起相机，在馆里拍一张照片，夹进相册。','这张照片就在馆里拍的。我把它放在出发前的那一页。'],
 ['手工馆','再玩五分钟','转动纸恐龙，找出它和怪兽盒之间的小秘密。','这只纸恐龙替我存下了放学后的五分钟。']
]
export const key='unfinished.studio.1'
export function read(){
 try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
}
export function pick(go,back,extra){
 const panel=document.createElement('dialog')
 panel.id='visits'
 panel.innerHTML='<button class="shut" aria-label="关闭">×</button><small>阁楼　 /　 旧纸箱</small><h2>今天想接着玩哪一件？</h2><div></div><footer>可以随时回阁楼，进度保存在这台设备的浏览器里。</footer>'
 function close(){panel.close();panel.remove();back?.()}
 panel.oncancel=e=>{e.preventDefault();close()}
 panel.querySelector('.shut').onclick=close
 const record=read()
 let craft=0
 try{craft=JSON.parse(localStorage.getItem('unfinished.museum.craft.1'))?.stage||0}catch{}
 visits.forEach(([name,title,body],i)=>{
  const b=document.createElement('button')
  const f=record.show38
  const done=i===4?craft===4:i===0?f?.stage:i===1?f?.air:record.done?.[i]
  const started=i===4?craft:i===0?f?.blocked||f?.slipped:record.progress?.[i]
  if(i===0&&f?.stage)body=f.air?'两段记忆都在了，回戏台再演一次。':'屋檐边的纸猫，还在等机械馆的风。'
  if(i===1&&f?.air)body='风已经吹进了画室。回到小剧场，看看第一排。'
  b.innerHTML='<img alt="" src="./assets/visit'+i+'.jpg"><span>'+name+(done?'　·　已留下':started?'　·　接着做':'')+'</span><b>'+title+'</b><p>'+body+'</p>'
  b.onclick=()=>{close();go(i)};panel.querySelector('div').append(b)
 })
 if(extra){const b=document.createElement('button');b.textContent='留在阁楼，找纸星星做入场券';b.onclick=()=>{close();extra()};panel.append(b)}
 document.body.append(panel);panel.showModal()
}
