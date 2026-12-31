export const places={sea:'海边',forest:'山林',city:'城市',home:'故乡'}
export function restore(data){
 const c=data.choices??={},f=data.show38||{}
 // Old saves retain their stamps. Never infer that a letter was mailed.
 if(f.stage||data.done?.[0])c.paint??={color:'#b07944',outcome:f.outcome||'old'}
 if(f.air||data.done?.[1])c.machine??={motion:'steady'}
 if(data.done?.[2])c.letter??={action:'keep',message:'生日快乐'}
 if(data.done?.[3])c.travel??={destination:'home',departed:false,luggage:'相机'}
 return data
}
export function diary(data){
 const {paint:p,machine:m,letter:l,travel:t}=data.choices
 return [
  p&&('颜料 · '+({exam:'交了卷，天已黑了',late:'两页都留了白',art:'先把街灯点亮',both:'红勾和灯火都在'}[p.outcome]||'街灯亮了')),
  m&&('试飞记录 · '+({gentle:'慢慢转',steady:'匀速转',fast:'追着风跑'}[m.motion])+(data.notes?.sailRaised?'，帆已升起':'')),
  l&&('邮票 · '+({keep:'收起',send:'寄出',fly:'放飞'}[l.action])+'「'+l.message+'」'),
  t&&('车票 · '+places[t.destination]+'，'+(t.departed?'赶上了末班车':'错过了末班车')+'，带着'+t.luggage)
 ]
}
export function remember(data,key,value){
 data.choices[key]=value
}
