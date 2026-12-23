// One local snapshot for play money, unlocks and personal records.
const Bank=(()=>{
 // Temporary website playtest control. Set to zero to disable it everywhere.
 const debugAddDollars=1000
 const key='slotHub.run.1'
 const starters=['titan','golf','blackjack']
 const games=[...starters,'pirate','egypt','storm','sugar','tide','ember','heist','dragon','frost','disco','crown','roulette','craps','baccarat','draw-poker']
 const prices=[1000,1500,2200,3000,4000,5250,6750,8500,10500,13000,16000,19500,24000,30000,38000]
 const refills=[200,250,325,475,650,850,1100,1400,1800,2300,2900,3600,4500,5500,6750,10000]
 const limits=[10,20,30,40,50,65,80,100,125,150,175,200,250,300,350,500]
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
 function fresh(){return {cash:refills[0]*100,unlocked:[],peak:refills[0]*100,win:0,swap:false}}
 function write(state){
  if(!valid(state.cash))throw Error('Invalid play balance')
  if(state.debugCredit)state.debugCredit=Math.min(state.debugCredit,state.cash)
  if(!state.debugCredit)delete state.debugCredit
  state.peak=Math.max(state.peak,state.cash-(state.debugCredit||0))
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
  // One-time upgrade. Return outstanding stakes and let owners pick
  // any replacement game. A completed collection gets its last price back.
  const retired=Array.isArray(s.unlocked)&&s.unlocked.includes('sports')
  const full=unlocked.length===prices.length
  const credit=valid(s.debugCredit)?Math.min(s.cash,s.debugCredit):0
  const state={cash:s.cash,unlocked,peak:valid(s.peak)?Math.max(s.cash-credit,s.peak):s.cash-credit,
   win:valid(s.win)?s.win:0,swap:!full&&(s.swap===true||retired)}
  if(credit)state.debugCredit=credit
  // Reading a clean campaign must not write an older snapshot over a
  // concurrent purchase, including old saves with an empty ticket list.
  if(!retired&&!s.tickets?.length)return state
  const seen=new Set()
  if(Array.isArray(s.tickets))for(const t of s.tickets){
   if(t?.status!=='open'||typeof t.id!=='string'||!t.id||seen.has(t.id)||!valid(t.stake)||t.stake>50000)continue
   seen.add(t.id)
   if(valid(state.cash+t.stake))state.cash+=t.stake
  }
  if(retired&&full&&valid(state.cash+5000000))state.cash+=5000000
  // Do not overwrite a changed save on another tab during migration.
  try{if(localStorage.getItem(key)!==text)return load()}catch{temporaryOnly()}
  return write(state)
 }
 function read(){return load().cash}
 function levelIndex(s){return s.unlocked.length+Number(s.swap)}
 function maxBet(){return limits[levelIndex(load())]}
 const tableMultiplier=10
 function tableMaxBet(){return maxBet()*tableMultiplier}
 function resetAmount(){return refills[levelIndex(load())]*100}
 // Keep all older stakes addressable by saved rounds and bonus receipts.
 const steps=[1,2,5,12,15,25,425,...limits].sort((a,b)=>a-b)
 function betSteps(max=maxBet()){return steps.filter(v=>v<=max)}
 function has(id,state=load()){return starters.includes(id)||state.unlocked.includes(id)}
 function levelAt(i){
  if(i<0||i>=limits.length)return null
  return {level:i+1,max:limits[i],tableMax:limits[i]*tableMultiplier,refill:refills[i]*100,price:prices[i]?prices[i]*100:0}
 }
 function progress(state=load()){
  const i=levelIndex(state)
  return {...levelAt(i),cash:state.cash,games:[...starters,...state.unlocked],next:levelAt(state.swap?i:i+1),
   price:state.swap?0:levelAt(i).price,swap:state.swap,peak:state.peak,win:state.win,levels:limits.map((_,n)=>levelAt(n))}
 }
 // A Web Lock orders callbacks, but a different renderer can still have
 // a stale localStorage cache. Publish a counter AFTER the wallet and
 // receipt writes. Its IndexedDB copy tells the next owner which local
 // marker to wait for. Neither marker contains player or gameplay data.
 const marker=key+'.revision'
 let connection
 function openCounter(){
  if(volatile||typeof indexedDB==='undefined')return
  return connection??=new Promise((resolve,reject)=>{
   const request=indexedDB.open(marker,1)
   request.onupgradeneeded=()=>request.result.createObjectStore('counter')
   request.onsuccess=()=>{
    const db=request.result
    db.onclose=db.onversionchange=()=>{connection=null;db.close()}
    resolve(db)
   }
   request.onerror=request.onblocked=()=>reject()
  }).catch(()=>null)
 }
 function counter(db,value){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('counter',value===undefined?'readonly':'readwrite')
   const store=tx.objectStore('counter')
   const request=value===undefined?store.get(0):store.put(value,0)
   tx.oncomplete=()=>resolve(request.result)
   tx.onabort=()=>reject(tx.error)
  })
 }
 async function catchUp(db){
  const expected=await counter(db)
  const current=()=>Number(localStorage.getItem(marker))
  if(valid(expected)&&current()<expected){
   // Recheck the counter itself. A queued event for an older operation
   // is not proof the preceding write has arrived. A clear or external
   // restore can leave an old marker with no further event. In that
   // case keep the restored save and reseed above both counters.
   await new Promise(resolve=>{
    function done(){clearTimeout(timer);removeEventListener('storage',check);resolve()}
    function check(){try{if(current()>=expected)done()}catch{done()}}
    const timer=setTimeout(done,750)
    addEventListener('storage',check)
    check()
   })
  }
  const last=Math.max(expected||0,current())
  return valid(last+1)?last+1:1
 }
 function begin(fn){
  if(typeof navigator==='undefined'||!navigator.locks)return fn()
  let playback
  return navigator.locks.request(key,async()=>{
   let db,revision
   try{db=await openCounter();if(db)revision=await catchUp(db)}catch{db=null}
   // Only the synchronous part changes the paid round. The animation
   // promise belongs to the caller and must never hold the wallet lock.
   playback=fn()
   if(db&&!volatile)try{
    localStorage.setItem(marker,String(revision))
    await counter(db,revision)
   }catch{/* Without persistent storage the Web Lock still orders callbacks. */}
  }).then(()=>playback)
 }
 function purchase(id,quotedPrice){
  return begin(()=>{
   const s=load(),p=progress(s)
   if(!games.includes(id)||has(id,s)||!p.next)return {error:'That game is already available.'}
   if(p.price!==quotedPrice)return {error:'The price changed. Review the new level first.'}
   if(s.cash<p.price)return {error:'Your play balance is below the unlock price.'}
   s.unlocked.push(id)
   if(s.swap)s.swap=false
   else s.cash=Math.max(s.cash-p.price,p.next.refill)
   const next=progress(write(s))
   // Same-tab observers do not receive the browser's own storage event.
   if(typeof dispatchEvent==='function')dispatchEvent(new Event('campaignchange'))
   return next
  })
 }
 function reset(state){
  const s=load(),p=progress(s)
  s.cash=Math.max(s.cash,p.refill)
  write(s)
  if(state)previous=state.cash=s.cash
  return s.cash
 }
 function sync(id,state){previous=state.cash=read()}
 function commit(state){
  const change=state.cash-previous
  if(!change||!Number.isSafeInteger(change))return
  const s=load()
  if(!blocked&&Number.isSafeInteger(s.cash+change)){
   s.cash=Math.max(0,s.cash+change)
   s.win=Math.max(s.win,change)
   write(s)
  }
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
  addEventListener('campaignchange',refresh)
 }
 function sound(s){try{localStorage.setItem('slotHub.sound',JSON.stringify({muted:s.muted,volume:s.volume}))}catch{}}

 // Guard game URLs as well as Hub cards.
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
  location.replace('../index.html?v=desktop20&locked='+encodeURIComponent(id)+'#'+folder)
 }
 guard()
 function installDebug(){
  if(blocked||!debugAddDollars||!document.getElementById('library'))return
  const button=document.createElement('button')
  button.type='button'
  button.id='debugFunds'
  button.title='Add play money for testing. This credit is excluded from winnings and peak balance.'
  const label='Debug +$'+debugAddDollars.toLocaleString('en-US')
  button.textContent=label
  document.querySelector('main').prepend(button)
  let timer
  button.onclick=async e=>{
   if(e.detail)button.blur()
   if(blocked||button.disabled)return
   button.disabled=true
   try{
    const added=await begin(()=>{
     const s=load(),credit=debugAddDollars*100
     if(!valid(s.cash+credit))return false
     s.cash+=credit
     s.debugCredit=(s.debugCredit||0)+credit
     write(s)
     return true
    })
    if(added)dispatchEvent(new StorageEvent('storage',{key}))
    button.textContent=added?'Added $'+debugAddDollars.toLocaleString('en-US'):'Limit reached'
    clearTimeout(timer)
    timer=setTimeout(()=>{button.textContent=label},740)
   }finally{button.disabled=false}
  }
 }
 if(typeof document!=='undefined'&&document.getElementById?.('library'))installDebug()
 if(typeof window!=='undefined'){
  window.addEventListener('pageshow',e=>{if(e.persisted)guard()})
  window.addEventListener('storage',e=>{if(e.key===key||!e.key)guard()})
 }
 return {key,read,sync,begin,connect,sound,commit,reset,maxBet,tableMaxBet,resetAmount,betSteps,has,progress,purchase}
})()
