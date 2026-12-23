// A single play balance per browser, in cents. Import old balances only once.
const Bank=(()=>{
 const key='slotHub.balance.2',start=100000
 let previous,temporary,volatile=false
 const valid=amount=>Number.isSafeInteger(amount)&&amount>=0
 function temporaryOnly(){
  if(volatile)return
  volatile=true
  if(typeof document==='undefined')return
  const status=document.createElement('div')
  status.setAttribute('role','status')
  status.textContent='Storage unavailable. Play balance is temporary on this page.'
  status.style.cssText='position:fixed;z-index:1000;bottom:0;left:0;right:0;text-align:center;color:#fff0c7;background:#182623;font:12px/1.4 system-ui;pointer-events:none'
  document.body?.append(status)
 }
 function read(){
  if(volatile)return temporary??start
  try{
   const value=localStorage.getItem(key)
   if(value!==null)return valid(Number(value))&&value.trim()!==''?Number(value):write(start)
   const old=JSON.parse(localStorage.getItem('slotHub.ledger.1')||'{}')
   let total=old.wallet||0
   for(const [id,save] of [['golf','fairwayV1'],['pirate','blackwake.1']]){
    const game=JSON.parse(localStorage.getItem(save)||'{}')
    total+=(game.cash??50000)+(old[id]||0)-(game.applied||0)
   }
   return write(valid(total)?total:start)
  }catch{temporaryOnly();return temporary??start}
 }
 function write(amount){
  if(!valid(amount))return temporary??start
  temporary=amount
  if(!volatile)try{localStorage.setItem(key,String(amount))}catch{temporaryOnly()}
  return amount
 }
 function sync(id,state){previous=state.cash=read()}
 // Serialize the check and write shared by different games. Legacy reel
 // routines commit before their first await, so let playback run unlocked.
 function begin(fn){
  if(!navigator.locks)return fn()
  let playback
  return navigator.locks.request(key,()=>{playback=fn()}).then(()=>playback)
 }
 function commit(state){
  const change=state.cash-previous
  if(change)previous=state.cash=write(Math.max(0,read()+change))
 }
 function reset(state){
  const cash=write(start)
  if(state)previous=state.cash=cash
  return cash
 }
 function connect(id,state,refresh){
  sync(id,state)
  try{
   const audio=JSON.parse(localStorage.getItem('slotHub.sound')||'{}')
   if(typeof audio?.muted==='boolean')state.muted=audio.muted
   if(Number.isFinite(audio?.volume))state.volume=Math.max(0,Math.min(100,audio.volume))
  }catch{}
  addEventListener('storage',e=>{if(e.key===key)refresh()})
  addEventListener('pageshow',e=>{if(e.persisted)refresh()})
 }
 function sound(s){try{localStorage.setItem('slotHub.sound',JSON.stringify({muted:s.muted,volume:s.volume}))}catch{}}
 return {key,read,sync,begin,connect,sound,commit,reset}
})()
