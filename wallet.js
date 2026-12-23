// The campaign uses play dollars in integer cents. Keeping cash, unlocks
// and sports tickets in one record makes each purchase a single write.
// The old sandbox balance is left untouched, outside the new campaign.
const Bank=(()=>{
 const key='slotHub.run.1'
 const starters=['titan','golf','blackjack']
 const games=[...starters,'pirate','egypt','storm','sugar','tide','ember','heist','dragon','frost','disco','crown','roulette','craps','baccarat','draw-poker','sports']
 const prices=[1000,1500,2200,3000,4000,5250,6750,8500,10500,13000,16000,19500,24000,30000,38000,50000]
 const refills=[200,250,325,475,650,850,1100,1400,1800,2300,2900,3600,4500,5500,6750,8250,10000]
 const limits=[10,12,15,20,25,30,40,50,65,80,100,125,150,200,250,350,500]
 const valid=v=>Number.isSafeInteger(v)&&v>=0
 let previous,volatile=false,temporary
 function temporaryOnly(){
  if(volatile)return
  volatile=true
  if(typeof document==='undefined')return
  const status=document.createElement('div')
  status.setAttribute('role','status')
  status.textContent='Storage unavailable. Progress is temporary on this page.'
  status.style.cssText='position:fixed;z-index:1000;bottom:0;left:0;right:0;text-align:center;color:#fff0c7;background:#182623;font:14px/1.5 system-ui;pointer-events:none'
  document.body?.append(status)
 }
 function fresh(){return {cash:refills[0]*100,unlocked:[],tickets:[]}}
 function write(state){
  if(!valid(state.cash))throw Error('Invalid play balance')
  temporary=state
  if(!volatile)try{localStorage.setItem(key,JSON.stringify(state))}catch{temporaryOnly()}
  return state
 }
 function load(){
  if(volatile)return temporary??fresh()
  let text
  try{text=localStorage.getItem(key)}catch{temporaryOnly();return temporary??fresh()}
  if(!text)return write(fresh())
  let s
  try{s=JSON.parse(text)}catch{}
  if(!s||!valid(s.cash))return write(fresh())
  const unlocked=[...new Set(Array.isArray(s.unlocked)?s.unlocked:[])].filter(id=>games.includes(id)&&!starters.includes(id))
  const tickets=Array.isArray(s.tickets)?s.tickets.filter(t=>t&&typeof t.id==='string'&&valid(t.stake)&&['open','won','lost','push','void'].includes(t.status)):[]
  return {cash:s.cash,unlocked,tickets}
 }
 function read(){return load().cash}
 function maxBet(){return limits[load().unlocked.length]}
 function resetAmount(){return refills[load().unlocked.length]*100}
 function betSteps(max=maxBet()){return [1,2,5,...limits].filter(v=>v<=max)}
 function has(id,state=load()){return starters.includes(id)||state.unlocked.includes(id)}
 function reserved(s){return s.tickets.reduce((n,t)=>n+(t.status==='open'?t.stake:0),0)}
 function levelAt(i){
  if(i<0||i>=limits.length)return null
  return {level:i+1,max:limits[i],refill:refills[i]*100,price:prices[i]?prices[i]*100:0}
 }
 function progress(state=load()){
  const i=state.unlocked.length
  return {...levelAt(i),cash:state.cash,games:[...starters,...state.unlocked],next:levelAt(i+1),
   reserved:reserved(state),levels:limits.map((_,n)=>levelAt(n))}
 }
 // One lock name across tabs, including the existing reels and tables.
 function begin(fn){
  if(typeof navigator==='undefined'||!navigator.locks)return fn()
  let playback
  return navigator.locks.request(key,()=>{playback=fn()}).then(()=>playback)
 }
 function purchase(id,quotedPrice){
  return begin(()=>{
   const s=load(),p=progress(s)
   if(!games.includes(id)||has(id,s)||!p.next)return {error:'That game is already available.'}
   if(p.price!==quotedPrice)return {error:'The price changed. Review the new level first.'}
   if(s.cash<p.price)return {error:'Your play balance is below the unlock price.'}
   s.unlocked.push(id)
   s.cash=Math.max(s.cash-p.price,p.next.refill-p.reserved)
   return progress(write(s))
  })
 }
 function reset(state){
  const s=load(),p=progress(s)
  s.cash=Math.max(s.cash,p.refill-p.reserved)
  write(s)
  if(state)previous=state.cash=s.cash
  return s.cash
 }
 function sync(id,state){previous=state.cash=read()}
 function commit(state){
  const change=state.cash-previous
  if(!change||!Number.isSafeInteger(change))return
  const s=load()
  if(!blocked){s.cash=Math.max(0,s.cash+change);write(s)}
  previous=state.cash=s.cash
 }
 function connect(id,state,refresh){
  sync(id,state)
  try{
   const audio=JSON.parse(localStorage.getItem('slotHub.sound')||'{}')
   if(typeof audio?.muted==='boolean')state.muted=audio.muted
   if(Number.isFinite(audio?.volume))state.volume=Math.max(0,Math.min(100,audio.volume))
  }catch{}
  addEventListener('storage',e=>{if(e.key===key||!e.key)refresh()})
  addEventListener('pageshow',e=>{if(e.persisted)refresh()})
 }
 function sound(s){try{localStorage.setItem('slotHub.sound',JSON.stringify({muted:s.muted,volume:s.volume}))}catch{}}

 function placeTicket(ticket){
  return begin(()=>{
   const s=load()
   if(!has('sports',s))return {error:'Unlock Sports in the Hub first.'}
   if(!ticket||!['id','league','home','away','date'].every(k=>typeof ticket[k]==='string'&&ticket[k].trim())||ticket.home===ticket.away)return {error:'Invalid game. Refresh the board.'}
   if(!valid(ticket.stake)||ticket.stake<100||ticket.stake>limits[s.unlocked.length]*100||ticket.stake>s.cash)return {error:'Choose an amount within your balance and bet limit.'}
   if(s.tickets.some(t=>t.id===ticket.id))return {error:'You already have a ticket for this game.'}
   if(!['home','away'].includes(ticket.side)||!['scheduled','live'].includes(ticket.state)||
    !Number.isFinite(ticket.start)||!/^\d{8}$/.test(ticket.date)||
    (ticket.state==='scheduled'&&Date.now()>=ticket.start)||
    (ticket.state==='live'&&(!valid(ticket.homeScore)||!valid(ticket.awayScore))))return {error:'This market is closed. Refresh the board.'}
   const row={...ticket,placed:Date.now(),status:'open',payout:0}
   s.tickets.unshift(row)
   s.cash-=ticket.stake
   write(s)
   return row
  })
 }
 // A live ticket compares only points added after the confirmed snapshot.
 // The stake is returned on an equal score, void event or long data outage.
 function settleTicket(id,event){
  return begin(()=>{
   const s=load(),t=s.tickets.find(t=>t.id===id&&t.status==='open')
   if(!t)return
   const final=event?.id===id&&event.state==='final'&&valid(event.homeScore)&&valid(event.awayScore)
   const expired=Date.now()>Math.max(t.placed,t.start)+72*3600000
   if(!final&&!(event?.id===id&&event.state==='void')&&!expired)return
   const home=final?event.homeScore-(t.state==='live'?t.homeScore:0):0
   const away=final?event.awayScore-(t.state==='live'?t.awayScore:0):0
   if(!final||home<0||away<0||event.home!==t.home||event.away!==t.away)t.status='void'
   else{
    t.finalHome=event.homeScore;t.finalAway=event.awayScore
    t.status=home===away?'push':(home>away?'home':'away')===t.side?'won':'lost'
   }
   t.payout=t.stake*(t.status==='won'?2:t.status==='lost'?0:1)
   t.closed=Date.now()
   s.cash+=t.payout
   s.tickets=s.tickets.filter(x=>x.status==='open'||x.closed>Date.now()-86400000*30)
   write(s)
   return t
  })
 }
 // Guard game URLs as well as the Hub cards. The scoreboard is viewable
 // by everyone. Ticket placement checks the Sports unlock separately.
 function page(){
  if(typeof location==='undefined')return
  let path=location.pathname.toLowerCase()
  try{path=decodeURIComponent(path).toLowerCase()}catch{}
  if(/\/arcade\/(index\.html)?$/.test(path)){
   const id=new URLSearchParams(location.search).get('game')
   return ['titan','storm','sugar','tide','ember','heist','dragon','frost','disco','crown'].includes(id)?id:'titan'
  }
  if(/\/tables\/[\w-]+\.html$/.test(path))return path.split('/').pop().split('.')[0]
  if(/\/egypt\/(index\.html)?$/.test(path))return 'egypt'
  if(/\/pirate game\/(index\.html)?$/.test(path))return 'pirate'
  if(path.endsWith('/fairway fortune.html')||path.endsWith('/game/index.html'))return 'golf'
 }
 let blocked=false
 function guard(){
  const id=page()
  if(!id||!games.includes(id)||has(id))return
  blocked=true
  document.documentElement.style.visibility='hidden'
  document.documentElement.inert=true
  const folder=location.pathname.includes('/tables/')?'tables':'slots'
  location.replace('../index.html?v=reels1&locked='+encodeURIComponent(id)+'#'+folder)
 }
 guard()
 if(typeof window!=='undefined'){
  window.addEventListener('pageshow',e=>{if(e.persisted)guard()})
  window.addEventListener('storage',e=>{if(e.key===key||!e.key)guard()})
 }
 return {key,read,sync,begin,connect,sound,commit,reset,maxBet,resetAmount,betSteps,has,progress,purchase,placeTicket,settleTicket,tickets:()=>load().tickets}
})()
