// Short, procedural Foley. All sources use the same effects bus as footsteps.
export function soundscape(context,output){
 let noise
 const last={}
 return (id,pan=0)=>{
  const ac=context()
  if(!ac||ac.state!=='running')return
  const now=ac.currentTime
  if(now-(last[id]??-10)<(id==='brush'?.09:.16))return
  last[id]=now
  if(!noise){
   noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*3),ac.sampleRate)
   const a=noise.getChannelData(0)
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  function pulse(freq,to,vol,len,delay=0,q=1,attack=.015,ring=false){
   const at=now+delay,end=at+len
   const src=ring?ac.createOscillator():ac.createBufferSource()
   const g=ac.createGain(),f=ring?src:ac.createBiquadFilter()
   if(!ring){src.buffer=noise;f.type='bandpass';f.Q.value=q;src.connect(f)}
   f.frequency.setValueAtTime(freq,at);f.frequency.exponentialRampToValueAtTime(to,end)
   g.gain.setValueAtTime(.00001,at);g.gain.linearRampToValueAtTime(vol,at+attack)
   g.gain.exponentialRampToValueAtTime(.00001,end);f.connect(g)
   if(ac.createStereoPanner){
    const p=ac.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan))
    g.connect(p).connect(output(ac))
   }else g.connect(output(ac))
   src.start(at);src.stop(end)
  }
  const wood=(d,h=395)=>{pulse(2100,480,.21,.12,d,1,.002);pulse(h,h*.78,.07,.21,d,1,.004,true)}
  switch(id){
   case 'tape':pulse(2700,6500,.17,.28,0,.48,.022);pulse(6400,920,.16,.09,.19);break
   case 'dip':pulse(470,1420,.055,.15,0,1,.01,true);pulse(1050,2600,.038,.3,.04);break
   case 'press':pulse(1900,510,.15,.4,0,.7,.12);wood(.16,154);break
   case 'glide':pulse(860,4100,.098,.65,0,1,.08);pulse(1700,440,.085,1.4,.21,1,.3);break
   case 'brush':pulse(1900,4400,.045,.22,0,1,.047);break
   case 'bell':
    for(const d of [0,.36])for(const hz of [834,1643,2322])pulse(hz,hz*.999,.027,1.95,d,1,.008,true)
    break
   case 'stamp':wood(0,170);pulse(5400,700,.12,.29,.06);break
   case 'post':pulse(1200,3900,.12,.54,0,1,.12);wood(.32,250);wood(.44,182);break
   case 'fold':pulse(4800,950,.09,.43,0,1,.09);pulse(1250,5300,.08,.43,.22);break
   case 'jam':wood(0);wood(.085);pulse(460,172,.065,.51,.08,1,.03,true);break
   case 'cog':wood(0);wood(.09,287);break
   case 'wind':pulse(260,1660,.22,1.55,0,1,.23);pulse(1800,310,.12,1.75,.21,2,.23);break
   case 'sea':pulse(440,2300,.21,2.92,0,.55,.79);pulse(1700,280,.17,2,.86,.5,.33);break
   case 'forest':pulse(790,330,.17,2.8,0,.65,.51);for(const d of [.24,.46])pulse(2120,3190,.016,.18,d,1,.045,true);break
   case 'city':case 'train':
    for(let j=0;j<6;j++){wood(j*.36,128);wood(j*.36+.115,103)}
    pulse(115,440,.2,2.88,0,.6,.49)
    if(id==='train')for(const hz of [371,478])pulse(hz,hz*.87,.032,2.3,.08,1,.24,true)
    break
   case 'home':wood(0,270);wood(.29,250);pulse(780,340,.08,1.7,.65,4,.17);break
   case 'shutter':wood(0,610);wood(.12,365);pulse(6800,1200,.09,.24);break
   case 'chime':for(const hz of [1008,2166,3229])pulse(hz,hz,.018,1.65,0,1,.009,true);break
  }
 }
}
