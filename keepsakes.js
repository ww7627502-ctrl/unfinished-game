export const names=['颜料','木齿轮','邮票','车票']
export const places={sea:'海边',forest:'山林',city:'城市',home:'故乡'}
const keys=['paint','machine','letter','travel']
export function count(data){return keys.filter(k=>data.choices?.[k]).length}
export function restore(data){
 const c=data.choices??={},f=data.show38||{}
 // Old saves retain their stamps. Never infer that a letter was mailed.
 if(f.stage||data.done?.[0])c.paint??={color:'#b07944',outcome:f.outcome||'old'}
 if(f.air||data.done?.[1])c.machine??={motion:'steady'}
 if(data.done?.[2])c.letter??={action:'keep',message:'生日快乐'}
 if(data.done?.[3])c.travel??={destination:'home',departed:false,luggage:'相机'}
 data.final??={assembled:[],endings:[]}
 data.final.unlocked=count(data)===4
 return data
}
export function missing(data){return names.filter((_,i)=>!data.choices[keys[i]]).join('、')}
export function diary(data){
 const {paint:p,machine:m,letter:l,travel:t}=data.choices
 return [
  p&&('颜料 · '+({exam:'交了卷，天已黑了',late:'两页都留了白',art:'先把街灯点亮',both:'红勾和灯火都在'}[p.outcome]||'街灯亮了')),
  m&&('木齿轮 · '+({gentle:'慢慢转',steady:'匀速转',fast:'追着风跑'}[m.motion])+(data.notes?.sailRaised?'，帆已升起':'')),
  l&&('邮票 · '+({keep:'收起',send:'寄出',fly:'放飞'}[l.action])+'「'+l.message+'」'),
  t&&('车票 · '+places[t.destination]+'，'+(t.departed?'赶上了末班车':'错过了末班车')+'，带着'+t.luggage)
 ].filter(Boolean)
}
export function remember(data,key,value){
 const c=data.choices
 if(JSON.stringify(c[key])!==JSON.stringify(value)){
  data.final.assembled=[]
  data.final.ending=null
 }
 c[key]=value
 data.final.unlocked=count(data)===4
}
