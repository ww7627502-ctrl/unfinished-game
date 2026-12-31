import {places,remember,count} from './keepsakes.js?v=43'

const endings={send:'小宇，今年我不等颜料干了。信已经寄出去了。',keep:'我把卡片放回盒子。下次见面，我想亲口说。',fly:'纸飞机飞出了窗。那句话，风替我念了一遍。'}
const verbs={send:'寄给小宇',keep:'收进盒子',fly:'折成纸飞机'}
const words=['对不起，我来晚了','生日快乐','下次一起去吧']
const luggage=['相机','小宇的信','画本']
export function passage({data,props,cue,chapter,buttons,button,close,save,reward,fx,reshoot}){
 const s=data.progress
 function prompt(text){if(cue.textContent!==text)cue.textContent=text}
 function begin(m){
  buttons.replaceChildren()
  if(m.k===3){
   if(m.writing){
    prompt('在背面写几句，画个小记号，或留白。点纸角翻回去。')
    button('重写',()=>{props.letterhead();delete data.handwriting;save()})
   }else prompt('轻点翻面写字。拖动卡片向左收好、向右寄出，或往上放飞。')
  }else if(m.k===4){
   if(s[2]===3){
    prompt(endings[data.choices.letter.action])
    button('重写卡片',()=>{s[2]=0;data.dots=[];props.paint();save();close('回到长桌，重新拿起那张卡。')})
   }else{
    prompt('在盒盖的星星里涂一笔。然后从盒边向上推开盖子。')
    ;['姜黄','朱红','湖绿'].forEach((label,i)=>button(label,()=>{m.color=i;begin(m)},i===m.color))
    button('擦掉',()=>{data.dots=[];props.paint();save();begin(m)})
   }
  }else if(s[3]===2){
   prompt('按住刚拍的照片，向右滑，把它夹进相册。')
   button('重新取景',reshoot)
  }else if(s[3]===3){
   prompt(data.choices.travel.departed?'车窗外的灯，一盏一盏往后退。':'车已经走了。我在站台上又拍了一张。')
   button('换个方向',()=>{s[3]=0;save();begin(m)})
  }else if(m.destination){
   prompt('只够带一件行李。按住相册，向左带相机、向上带信、向右带画本。')
  }else prompt('从相机往外拖。向左去海边、向上去山林、向右去城市、向下回家。')
  button('先放下',()=>close())
 }
 function finish(m,key,choice,text){
  remember(data,key,choice)
  const room=m.k===4?2:3
  data.done[room]=true;reward();save();buttons.replaceChildren()
  m.end=3.5;prompt(text)
  chapter.textContent=(room===2?'邮票':'车票')+'　·　'+count(data)+' / 4'
  m.message=count(data)===4?'四件信物都在了。去手工馆，把它们放回桌上的画本。':text
 }
 function pointer(m,e){
  if(m.t<.58||m.end)return true
  const k=m.k,r=e.target.getBoundingClientRect(),span=Math.min(r.height,r.width/1.55)
  if(k===3&&m.writing){
   if(m.t-m.flipped<.4)return true
   if(e.type==='pointerdown'&&m.writer==null){
    m.writer=e.pointerId;e.target.setPointerCapture(e.pointerId);m.prev=null
   }
   if(m.writer!==e.pointerId)return true
   if(e.type==='pointerup'||e.type==='pointercancel'){
    if(m.wrote){data.handwriting=props.reverse.toDataURL();save()}
    m.writer=null;m.prev=null;return true
   }
   const mark=props.write(e,m)
   if(mark==='turn'&&e.type==='pointerdown'){
    m.writing=false;m.writer=null;fx('fold');begin(m)
   }else if(mark==='ink'){m.wrote=true;fx('brush')}
   return true
  }
  if(e.type==='pointerdown'){
   if(m.grab||k===4&&s[2]===3||k===5&&s[3]===3)return true
   const hit=props.hit(e,props.objects[k])
   if(!hit&&!(k===5&&s[3]===2))return true
   e.target.setPointerCapture(e.pointerId)
   m.grab={id:e.pointerId,x:e.clientX,y:e.clientY}
   if(k===4){
    m.prev=props.brush(e,m.color,null)
    m.grab.ink=!!m.prev
   }
  }
  const g=m.grab
  if(!g||g.id!==e.pointerId)return true
  const x=(e.clientX-g.x)/span,y=(e.clientY-g.y)/span,length=Math.hypot(x,y)
  const up=-y>Math.abs(x)
  if(e.type==='pointercancel'){m.grab=null;m.shiftX=m.shiftY=0;begin(m);return true}
  const release=e.type==='pointerup'
  if(release)m.grab=null
  m.shiftX=release?0:Math.max(-.32,Math.min(.32,x))
  m.shiftY=release?0:Math.max(-.25,Math.min(.25,y))
  if(k===3){
   if(release&&length<.025){
    m.writing=true;m.flipped=m.t;fx('fold');begin(m);return true
   }
   const action=up?'fly':x>0?'send':'keep'
   if(length>.06)prompt(verbs[action]+'　·　'+words[action==='send'?0:action==='keep'?1:2])
   if(release&&length>.09){
    data.card={action,message:words[action==='send'?0:action==='keep'?1:2]}
    s[2]=1;save();fx('fold',x);close('「'+data.card.message+'。」去墙角找给小宇的礼盒。')
   }
  }else if(k===4){
   if(g.ink){
    if(!release){m.prev=props.brush(e,m.color,m.prev);if(m.prev)fx('brush',x)}
    else{save();prompt('从星星外侧往上推开盖子。')}
   }else if(release){
    if(!data.dots.length)prompt('星星还是空的。先沿着铅笔印涂一点颜色。')
    else if(y<-.085){
     const letter=data.card||{action:'keep',message:'生日快乐'}
     s[2]=3;fx({send:'post',keep:'stamp',fly:'wind'}[letter.action])
     finish(m,'letter',{...letter,color:data.dots.at(-1)[2]},endings[letter.action])
    }
   }
  }else if(s[3]===2){
   if(release&&x>.08){
    const trip=data.trip||{destination:'home',luggage:'相机'}
    const departed=Date.now()<=trip.due
    s[3]=3;fx(departed?'train':'fold')
    finish(m,'travel',{destination:trip.destination,luggage:trip.luggage,departed},
     departed?'赶上了。窗外是去'+places[trip.destination]+'的路。':'错过了开往'+places[trip.destination]+'的车。我留下了站台的照片。')
   }
  }else if(length>.065){
   if(!m.destination){
    const place=Math.abs(x)>Math.abs(y)?x<0?'sea':'city':y<0?'forest':'home'
    prompt('车票上写着「'+places[place]+'」。松手选定。')
    if(release){m.destination=place;fx(place,x);begin(m)}
   }else{
    const item=luggage[up?1:x<0?0:2]
    prompt('带上'+item+'。松手后，45 秒内拍照并回到相册。')
    if(release){data.trip={destination:m.destination,luggage:item,due:Date.now()+45000};fx('train',-.45);reshoot()}
   }
  }
  return true
 }
 return {begin,pointer}
}
