const names={scrap:'小废稿',keeper:'馆长',hero:'我'}
const panel=document.createElement('dialog')
panel.className='conversation'
panel.setAttribute('aria-label','角色对话')
panel.innerHTML=`
 <div class="portrait"></div>
 <section>
  <p aria-live="polite" aria-atomic="true"><b></b><span></span></p>
  <button class="advance" aria-label="继续对话"></button>
  <div class="answers"></div>
 </section>`
document.body.append(panel)
const portrait=panel.querySelector('.portrait')
const name=panel.querySelector('b'),text=panel.querySelector('span')
const advance=panel.querySelector('.advance'),answers=panel.querySelector('.answers')
const cache=new Map()
function picture(id){
 if(!cache.has(id)){
  const img=new Image()
  img.alt='';img.src=new URL('./assets/portrait-'+id+'.webp',import.meta.url)
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const motion=new Image()
   motion.onload=()=>{img.src=motion.src}
   motion.src=new URL('./assets/speak-'+id+'.webp',import.meta.url)
  }
  cache.set(id,img)
 }
 return cache.get(id)
}
export const conversation={
 get open(){return panel.open},
 show(lines,choices=[],onExit=()=>{}){
  if(panel.open)return
  let i=0
  function finish(action){
   if(!panel.open)return
   panel.close()
   portrait.replaceChildren()
   answers.replaceChildren()
   onExit()
   action?.()
  }
  function draw(){
   const [id,line,gesture]=lines[i]
   const image=picture(id)
   if(portrait.firstChild!==image)portrait.replaceChildren(image)
   panel.dataset.speaker=id
   name.textContent=names[id]
   // Keep short phrases together on narrow screens.
   text.replaceChildren(...line.match(/[^，。！？]+[，。！？]?/gu).map(phrase=>{
    if(phrase.length>10)return document.createTextNode(phrase)
    const part=document.createElement('span')
    part.textContent=phrase
    return part
   }))
   gesture?.()
   if(lines[i+1])picture(lines[i+1][0])
   const choosing=i===lines.length-1&&choices.length>0
   advance.hidden=choosing
   if(choosing){
    for(const [label,action] of choices){
     const option=document.createElement('button')
     option.textContent=label
     option.onclick=()=>finish(action)
     answers.append(option)
    }
   }
   ;(answers.firstChild||advance).focus({preventScroll:true})
  }
  function next(){
   if(++i<lines.length)draw()
   else finish()
  }
  advance.onclick=next
  panel.oncancel=e=>{e.preventDefault();finish()}
  panel.onkeydown=e=>{
   e.stopPropagation()
   if(e.key==='Tab')return
   e.preventDefault()
   if(e.repeat)return
   if(e.key==='Escape')return finish()
   const options=[...answers.children]
   const selected=Math.max(0,options.indexOf(document.activeElement))
   if(['KeyE','Enter','Space'].includes(e.code)){
    if(options.length)options[selected].click()
    else next()
   }else if(options.length){
    const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key]
    if(step)options[(selected+step+options.length)%options.length].focus()
    else if(/^[1-9]$/.test(e.key))options[Number(e.key)-1]?.click()
   }
  }
  advance.hidden=false
  panel.showModal()
  draw()
 }
}
