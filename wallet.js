// The hub owns cumulative transfers. Each game reconciles its saved offset once.
const Bank=(()=>{
 const key='slotHub.ledger.1'
 const read=()=>JSON.parse(localStorage.getItem(key)||'{"wallet":0,"golf":0,"pirate":0}')
 const sync=(id,state)=>{
  try{
   let net=read()[id]||0
   state.cash+=net-(state.applied||0)
   state.applied=net
  }catch{}
 }
 function connect(id,state,refresh){
  sync(id,state)
  try{Object.assign(state,JSON.parse(localStorage.getItem('slotHub.sound')||'{}'))}catch{}
  addEventListener('storage',e=>{if(e.key===key)refresh()})
  addEventListener('pageshow',e=>{if(e.persisted)refresh()})
 }
 function sound(s){try{localStorage.setItem('slotHub.sound',JSON.stringify({muted:s.muted,volume:s.volume}))}catch{}}
 return {key,read,sync,connect,sound}
})()
