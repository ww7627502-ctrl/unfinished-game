// Prefer mouse on hybrid PCs. A real touch can take over without reloading.
export const portable=matchMedia('(pointer:coarse) and (hover:none)').matches &&
 (navigator.userAgentData?.mobile || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ||
  (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1) || screen.width<=1024)

export function touchStick(container){
 const input={x:0,y:0,reset}
 if(!container)return input
 function mode(touch){
  if(touch===container.classList.contains('withStick'))return
  reset()
  container.classList.toggle('withStick',touch)
  document.body.classList.toggle('touchPlay',touch)
 }
 window.addEventListener('pointerdown',e=>mode(e.pointerType==='touch'),true)
 window.addEventListener('keydown',e=>{if(e.target.tagName!=='INPUT')mode(false)},true)
 const pad=document.createElement('div'),thumb=document.createElement('i')
 pad.className='stick34';pad.setAttribute('aria-label','拖动行走');pad.append(thumb)
 container.append(pad)
 let id=null
 mode(!!portable)
 function reset(){
  id=null;input.x=input.y=0;thumb.style.transform=''
 }
 function move(e){
  if(e.pointerId!==id)return
  const r=pad.getBoundingClientRect()
  let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
  const d=Math.hypot(x,y),radius=r.width*.34
  const scale=Math.max(1,d/radius)
  thumb.style.transform='translate('+x/scale+'px,'+y/scale+'px)'
  input.x=d<6?0:x/Math.max(d,radius)
  input.y=d<6?0:-y/Math.max(d,radius)
 }
 pad.onpointerdown=e=>{
  if(id!=null)return
  e.preventDefault();id=e.pointerId;pad.setPointerCapture(id);move(e)
 }
 pad.onpointermove=move
 pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{if(id===e.pointerId)reset()}
 window.addEventListener('blur',reset)
 return input
}
