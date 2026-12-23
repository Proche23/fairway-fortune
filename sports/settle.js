// A single lookup per open slate per pass. Bank rechecks ticket status
// under the wallet lock so simultaneous Hub and Sports tabs pay just once.
window.TicketDesk=(()=>{
 let working
 async function reconcile(){
  const groups=new Map(),results=[]
  for(const ticket of Bank.tickets()){
   if(ticket.status!=='open'||(ticket.state==='scheduled'&&ticket.start>Date.now()))continue
   const key=ticket.league+ticket.date
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(ticket)
  }
  for(const tickets of groups.values()){
   const {league,date}=tickets[0]
   let events=[]
   try{events=await ScoreFeed.events(league,date)}catch{}
   for(const ticket of tickets){
    const result=await Bank.settleTicket(ticket.id,events.find(event=>event.id===ticket.id))
    if(result)results.push(result)
   }
  }
  return results
 }
 function check(){
  if(!working)working=reconcile().finally(()=>{working=null})
  return working
 }
 function watch(update){
  const run=()=>{if(!document.hidden)check().then(update)}
  run()
  addEventListener('pageshow',e=>{if(e.persisted)run()})
  document.addEventListener('visibilitychange',run)
  setInterval(run,180000)
 }
 return {watch,check}
})()
