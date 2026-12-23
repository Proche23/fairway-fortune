// Synthesized mallets, bent drum hits and plucked fifths.
let ctx,master
const reelTones=new Set()
function mix(){
 if(master)master.gain.setTargetAtTime(state.muted||document.hidden?0:state.volume/100,ctx.currentTime,.012)
}
document.addEventListener('visibilitychange',mix)
function unlock(){
 if(!window.AudioContext)return
 if(!ctx){
   ctx=new AudioContext()
   master=ctx.createGain()
   master.gain.value=0
   master.connect(ctx.destination)
   mix()
 }
 if(ctx.state==='suspended')ctx.resume()
}
function note(f,delay=0,len=.18,amp=.17,type='sine',end=f){
 if(!ctx||state.muted)return
 const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay
 o.type=type
 o.frequency.setValueAtTime(f,t)
 o.frequency.exponentialRampToValueAtTime(end,t+len*.8)
 g.gain.setValueAtTime(0,t)
 g.gain.linearRampToValueAtTime(amp,t+.006)
 g.gain.exponentialRampToValueAtTime(.0001,t+len)
 o.connect(g).connect(master)
 o.start(t)
 o.stop(t+len)
 if(skipRoll&&delay>0)reelTones.add(o)
}
function drum(t){note(190,t,.25,.38,'sine',48);note(800,t,.05,.075,'triangle',230)}
const scale=[0,1,4,5,7,8,10]
function bell(n,t=0){
 const f=294*2**(Math.floor(n/7)+scale[n%7]/12)
 note(f,t,.39,.2,'triangle')
 note(f*2.01,t,.22,.06)
}
function flourish(tier){
 const count=[4,12,20,32][tier]
 let t=0
 for(let j=0;j<count;j++){
   if(j%4===0){drum(t);note(j%8?110:147,t,.46,.21,'triangle')}
   if(tier>1&&j%4===2)note(2800,t,.09,.065,'sawtooth',450)
   bell([0,2,4,7,4,5,7,9][j%8]+Math.floor(j/8)*2,t)
   t+=.136-.075*j/count
 }
 drum(t)
 for(const n of [294,441,588,740,882])note(n,t,1,.12,'triangle')
 return t*1000+490
}
const tracks=['temple.ogg','anubis.ogg'].map(src=>{
 const track=new Audio(src)
 track.loop=true
 track.preload='auto'
 return track
})
let active=-1
function music(bonus){
 if(!ctx)return
 const target=bonus?1:0
 if(active!==target){
   if(active>=0)tracks[active].pause()
   active=target
 }
 const track=tracks[active]
 track.playbackRate=1
 track.volume=Math.min(1,state.volume*state.music/10000*(bonus?1.16:1))
 if(document.hidden||state.muted||!track.volume)track.pause()
 else if(track.paused)track.play().catch(()=>{})
}
document.addEventListener('visibilitychange',()=>music(state.free>0))
addEventListener('pagehide',()=>tracks.forEach(t=>t.pause()))


