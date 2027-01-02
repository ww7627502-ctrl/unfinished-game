// Shared exploration controls. Key bindings stay available while the menu is closed.
const glyph = d => '<svg viewBox="0 0 24 24" width="23" height="23" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.45" fill="none" aria-hidden="true"><path d="'+d+'"/></svg>'
const book = glyph('M12 6Q8 3 2 5V19Q8 17 12 20Q16 17 22 19V5Q16 3 12 6V20M17 4V11L19 9L21 11V4')
const menu = glyph('M4 6H20M4 12H20M4 18H16')
const cross = glyph('M6 6L18 18M6 18L18 6')
const common = [['移动','W A S D / 方向键'],['环顾','拖动画面'],['跳跃 / 攀爬','空格'],['互动','E'],['随身本','J'],['选展馆','M']]
const buses={}
function level(key){
 try{return Math.max(0,Math.min(100,Number(localStorage.getItem('mix.'+key)??100)))}catch{return 100}
}
export function mix(ac,key){
 if(buses[key]?.context!==ac){
  const gain=buses[key]=ac.createGain()
  gain.gain.value=level(key)/100
  gain.connect(ac.destination)
 }
 return buses[key]
}
function mixer(panel){
 const rack=document.createElement('div')
 rack.className='mixer'
 for(const [id,title] of [['fx','音效'],['voice','对白']]){
  const row=document.createElement('label')
  row.innerHTML='<span>'+title+'</span><input type="range" min="0" max="100"><output></output>'
  const slider=row.querySelector('input'),num=row.lastChild
  slider.oninput=()=>{
   num.value=slider.value
   try{localStorage.setItem('mix.'+id,slider.value)}catch{}
   const bus=buses[id]
   if(bus)bus.gain.setTargetAtTime(slider.value/100,bus.context.currentTime,.015)
  }
  panel.addEventListener('showSettings',()=>{slider.value=num.value=level(id)})
  rack.append(row)
 }
 panel.querySelector('details').before(rack)
}
export function mountHud(root,{onOpen,choose,exit,attic,voice,sound,graphics,recover}){
 const gallery=root.id==='gallery', get=s=>root.querySelector(s)
 const objective=get(gallery?'.thread':'#quest')
 objective.classList.add('objective')
 objective.title='点击目标带路或互动'
 const journal=get(gallery?'.journal':'#journal')
 journal.title='随身本'
 journal.setAttribute('aria-label','随身本')
 journal.innerHTML=book
 const tools=document.createElement('div')
 tools.className='inkTools'
 tools.innerHTML='<button type="button" aria-label="菜单" title="菜单">'+menu+'</button>'
 const toggle=tools.firstChild
 tools.prepend(journal)
 root.append(tools)
 const panel=document.createElement('dialog')
 panel.className='inkMenu'
 panel.setAttribute('aria-label','探索菜单')
 const keys=common.concat(gallery?
  [['带路','G'],['物品栏','L'],['移动木梯','拖动 / 方向键'],['转向 / 放下 / 取消','Q E / Enter / Esc'],['跑步','按住 Shift'],['悬挂','按住空格'],['翻上 / 横移 / 松手','W / A D / S'],['接线 / 留白 / 暂放','按三次 E / ↑ / ↓'],['切换视角','V / F5'],['近看','Q'],['手电','F'],['调节光束','滚轮 / [ ]'],['返回入口','R']]:
  [['带路 / 停止','F'],['选择物品','1 / 2 / 3'],['拓印','按住空格'],['暂停','Esc']])
 panel.innerHTML='<div class="inkHead">探索菜单<button aria-label="关闭菜单" autofocus>'+cross+'</button></div>'+
 '<div class="inkActions"><button class="choose">选择展馆</button><button class="home">'+(gallery?'回到入口':'回到封面')+'</button></div>'+
 '<div class="inkSettings"></div><details><summary>操作与快捷键</summary><dl>'+keys.map(([name,key])=>'<div><dt>'+name+'</dt><dd>'+key+'</dd></div>').join('')+'</dl></details>'+
 '<button class="resumeGame">继续探索</button>'
 root.append(panel)
 mixer(panel)
 const settings=panel.querySelector('.inkSettings')
 if(gallery){
  const bar=get('.clockbar')
  root.append(get('.hop'))
  settings.append(bar)
  const back=document.createElement('button')
  back.textContent='回到阁楼'
  back.onclick=attic
  panel.querySelector('.inkActions').append(back)
 }
 for(const [name,fn] of [['对白',voice],['音效',sound]]){
   if(!fn)continue
   const b=document.createElement('button')
   const refresh=()=>{b.setAttribute('aria-pressed',String(fn(false)));b.textContent=name+(fn(false)?' · 开':' · 关')}
   b.onclick=()=>{fn(true);refresh()}
   settings.append(b);refresh()
   panel.addEventListener('showSettings',refresh)
 }
 if(graphics){
  const mode=document.createElement('button')
  const update=value=>{
   mode.textContent=value?'兼容画面 · 开':'兼容画面 · 关'
   mode.setAttribute('aria-pressed',String(value))
  }
  mode.onclick=()=>update(graphics(true))
  update(graphics(false));settings.append(mode)
 }
 const close=()=>{panel.close();toggle.blur()}
 if(recover){
  const rescue=document.createElement('button')
  rescue.textContent='回到落脚点'
  rescue.onclick=()=>{close();recover()}
  panel.querySelector('.inkActions').append(rescue)
 }
 function action(selector,fn){
  panel.querySelector(selector).onclick=()=>{close();fn?.()}
 }
 action('.choose',choose);action('.home',exit);action('.resumeGame');action('.inkHead button')
 toggle.onclick=()=>{
  onOpen()
  panel.querySelector('details').open=false
  panel.dispatchEvent(new Event('showSettings'))
  panel.showModal();panel.scrollTop=0
 }
 panel.onclick=e=>{
  if(e.target!==panel)return
  const r=panel.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
 }
 panel.addEventListener('keydown',e=>e.stopPropagation())
 panel.addEventListener('cancel',e=>{e.preventDefault();close()})
 return panel
}
