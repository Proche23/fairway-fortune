// A single play balance per browser, in cents. Import old balances only once.
const Bank=(()=>{
 const key='slotHub.balance.2',start=100000
 let previous,temporary
 function read(){
  try{
   const value=localStorage.getItem(key)
   if(value!==null)return Number(value)
   const old=JSON.parse(localStorage.getItem('slotHub.ledger.1')||'{}')
   let total=old.wallet||0
   for(const [id,save] of [['golf','fairwayV1'],['pirate','blackwake.1']]){
    const game=JSON.parse(localStorage.getItem(save)||'{}')
    total+=(game.cash??50000)+(old[id]||0)-(game.applied||0)
   }
   localStorage.setItem(key,String(total))
   return total
  }catch{return temporary??start}
 }
 function write(amount){
  temporary=amount
  try{localStorage.setItem(key,String(amount))}catch{}
  return amount
 }
 function sync(id,state){previous=state.cash=read()}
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
  try{Object.assign(state,JSON.parse(localStorage.getItem('slotHub.sound')||'{}'))}catch{}
  addEventListener('storage',e=>{if(e.key===key)refresh()})
  addEventListener('pageshow',e=>{if(e.persisted)refresh()})
 }
 function sound(s){try{localStorage.setItem('slotHub.sound',JSON.stringify({muted:s.muted,volume:s.volume}))}catch{}}
 return {key,read,sync,connect,sound,commit,reset}
})()
