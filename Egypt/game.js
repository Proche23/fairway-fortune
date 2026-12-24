const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms))
const bets=Bank.betSteps(Infinity),key='scarab.v2'
const state={bet:5,free:0,total:0,receipt:null,volume:50,music:42,muted:false,board:[0,5,3,1,2,6,4,8,7,0,1,3,2,5,6,7,0,4,3,1]}
const money=c=>(c/100).toLocaleString('en-US',{style:'currency',currency:'USD'})
const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches
const panel=document.querySelector('dialog'),banner=document.querySelector('aside')
let busy=false,automatic=false,autoTimer,remaining=0,fast=false
const reelFX=ReelFX.create('egypt',$('board'),5,()=>!motion())
const templeTap=reelFX.interactions({
 bus(){if(state.muted||!state.volume)return;unlock();return master},
 voiced:el=>el.matches('#spin,.machinePull,#less,#more,#help,#sound,#feature,#fast,#autoFast,[data-n],#guide form button')||
  el.matches('#auto')&&!automatic||el.closest('#board')&&(!!skipRoll||!el.classList.contains('chosen')),
 targets:'#board,#vision'
})
try{fast=localStorage.getItem('scarab.fast')==='1'}catch{}
fast=SlotPlay.speed(fast)
state.columns=[]
const starter=state.board.slice()
state.savedReels={}
// Guardians, reels and receipts belong to the bet that earned them. A
// migrated bet must use the same switch as a manual bet change.
function switchBet(next){
 state.savedReels[state.bet]={board:state.board,columns:state.columns,total:state.total,receipt:state.receipt}
 state.bet=next
 Object.assign(state,{receipt:null},state.savedReels[next]||{columns:[],board:starter.slice(),total:0})
}
function limitBet(){
 if(state.free)return false
 const limit=Math.min(state.bet,Bank.maxBet())
 const next=bets.findLast(n=>n<=limit)??bets[0]
 if(next===state.bet)return false
 switchBet(next)
 save()
 return true
}
function save(){
 const {bet,free,total,board,music,columns,savedReels,receipt}=state
 try{localStorage.setItem(key,JSON.stringify({bet,free,total,board,music,columns,savedReels,receipt,rowsVersion:1}))}catch{}
}
function restore(){
 Bank.sync('egypt',state)
 try{
   const saved=JSON.parse(localStorage.getItem(key))
   if(saved){
     Object.assign(state,saved)
     // Older saves kept one receipt even when the player switched bets.
     state.receipt=saved.receipt?.stake===state.bet*100?saved.receipt:null
     if(!saved.rowsVersion&&state.free){
       for(let pos=0;pos<20;pos+=5){
         const row=state.board.slice(pos,pos+5),n=Temple.bugs(row)
         if(n>1)state.board.fill(9,pos,pos+5)
         else if(n){state.free++;state.board[pos+row.indexOf(8)]=-1}
       }
       if(Temple.rows(state.board).length===4){
         state.free=0
         state.total+=state.bet*10000
         state.cash+=state.bet*10000
         Bank.commit(state)
       }
       save()
     }
     return
   }
   const old=JSON.parse(localStorage.getItem('scarab.v1'))
   if(old){
     state.bet=old.bet
     state.free=old.free||0
     if(state.free)state.board=old.board.map(v=>[0,1,2,5,3,4,8][v])
     const seals=old.seals||[]
     while(seals.length>=10){
       const tier=old.tier||1+Math.floor(Math.random()*5)
       state.total+=seals.splice(0,10).reduce((sum,v)=>sum+v,0)*tier
       old.tier=0
     }
     state.cash+=state.total
     Bank.commit(state)
   }
   save()
 }catch{}finally{limitBet()}
}
function art(v){
 if(v===10)return '<span class="spent">✦</span>'
 if(v===-1)return '<span class="spent collected" role="img" aria-label="Beetle collected"></span>'
 if(v===8||v===9)return '<span class="glyph jade" role="img" aria-label="'+Temple.names[v]+'"></span>'
 const x=[0,50,100][v%3],y=[0,49,100][Math.floor(v/3)]
 return '<span class="glyph" role="img" aria-label="'+Temple.names[v]+'" style="background-position:'+x+'% '+y+'%"></span>'
}
function hud(){
 const cap=Bank.maxBet()
 const wide=Math.max(state.total,state.cash)>=1000000
 document.querySelector('footer').classList.toggle('wideAmounts',wide)
 $('betLimit').textContent=state.free?'Free bet':(wide?'Max $':'Bet · Max $')+cap
 $('more').title=state.free?'Free spins at your original bet':'Level limit $'+cap
 $('feature').disabled=busy
 $('cash').textContent=money(state.cash)
 $('bet').textContent='$'+state.bet
 $('win').textContent=money(state.total)
 $('winLabel').textContent=state.free||state.receipt?.free?'Round total':'Paid'
 $('spin').textContent=skipRoll?'Skip':state.free?'Free spin':'Spin'
 const short=!state.free&&state.cash<state.bet*100
 if(!busy&&short)automatic=false
 $('spin').disabled=!skipRoll&&(busy||automatic||short)
 $('auto').disabled=!automatic&&(short||busy)
 $('auto').textContent=automatic?'■ Stop'+(remaining?' '+remaining:''):'↻ Auto'
 $('fast').setAttribute('aria-pressed',String(fast))
 $('auto').setAttribute('aria-pressed',String(automatic))
 $('halt').hidden=!automatic
 $('less').disabled=busy||automatic||state.free||state.bet===1
 $('more').disabled=busy||automatic||state.free||state.bet>=cap
 $('sound').textContent=state.muted||!state.volume?'♫ ×':'♫'
 $('volume').value=state.volume
 $('level').textContent=state.volume+'%'
 $('music').value=state.music
 if(!busy&&short)$('status').textContent='Lower bet or refresh funds in Hub'
}
function heading(message,detail=''){
 const count=Temple.bugs(state.board)
 document.body.classList.toggle('swarm',!!state.free)
 document.body.classList.toggle('eclipsed',!!state.free)
 $('boost').textContent=state.free?state.free+' free':'20 lines'
 const receipt=state.receipt
 const complete=!state.free&&receipt?.free
 const capped=receipt&&receipt.stake>0&&receipt.total>=1000*receipt.stake
 $('status').textContent=message||(state.free?'New beetle +1 free spin':capped?'Sun Gate · 1,000×':complete?'Round total · '+money(receipt.total):'3+ beetles start free spins')
 const rows=Temple.rows(state.board).length
 $('bugs').style.setProperty('--progress',rows*25+'%')
 $('bugs').classList.toggle('charged',rows===3)
 $('bugs').innerHTML=state.free||rows===4?rows+' / 4 rows':art(8).repeat(3)
 Array.from($('bugs').children).slice(count).forEach(el=>el.classList.add('dim'))
 $('feature').textContent='Round details'
 if(receipt&&!state.free){
   const net=receipt.total-receipt.stake
   $('feature').textContent='Net '+(net<0?'−':net>0?'+':'')+money(Math.abs(net))
   $('feature').dataset.result=net>0?'gain':'neutral'
   $('feature').setAttribute('aria-label','Round details · '+$('feature').textContent)
 }else{
   delete $('feature').dataset.result
   $('feature').removeAttribute('aria-label')
 }
 $('result').textContent=detail||(state.free?(rows<3?'Next row +'+Temple.rowAwards[rows]/100+'×':'4th row → 1,000×'):'Click a symbol')
 if(state.columns.length>=3)$('boost').textContent=state.free?state.free+' free · 2×':'2× lines'
}
function cell(v){return '<div role="button" tabindex="-1" title="Inspect symbol" aria-label="Inspect '+(Temple.names[v]||(v===-1?'collected beetle':'guardian wild'))+'" class="cell'+(v===8?' wild':v===9?' locked':'')+'">'+art(v)+'</div>'}
function refresh(){
 if(busy)return
 $('payout')?.remove()
 restore()
 clearLines()
 $('board').innerHTML=state.board.map(cell).join('')
 renderColumns(state.columns)
 heading()
 hud()
}
Bank.connect('egypt',state,refresh)
try{
 const audio=JSON.parse(localStorage.getItem('slotHub.sound'))
 if(audio&&Number.isFinite(audio.volume)){
   state.volume=Math.min(100,Math.max(0,audio.volume))
   state.muted=!!audio.muted
 }
}catch{}
addEventListener('storage',e=>{if(e.key===key)refresh()})
refresh()
async function play(){
 if(busy||document.querySelector('dialog[open]'))return
 unlock()
 busy=true
 $('payout')?.remove()
 hud()
 const scheduled=automatic
 return Bank.begin(()=>{
  if(scheduled&&(!automatic||document.hidden)){busy=false;return stopAuto()}
  return startSpin()
 })
}
async function startSpin(){
 busy=false
 if(document.querySelector('dialog[open]'))return stopAuto()
 restore()
 const {bet,free,board}=state,bonus=free>0
 if(!bonus&&state.cash<bet*100)return hud()
 if(automatic&&!bonus){
   if(!remaining)return stopAuto()
   remaining--
 }
 busy=true
 try{
   hud()
   window.Celebration?.clear()
   clearLines()
   for(const slot of $('board').querySelectorAll('.hit'))slot.classList.remove('hit')
   music(bonus)
   const r=Temple.spin(state)
   const cost=bonus?0:bet*100
   state.cash+=r.win-cost
   Bank.commit(state)
   recordRound(r,bet,bonus)
   state.board=r.board
   state.columns=r.columns
   state.free=r.free
   state.total=r.total
   save()
   $('cash').textContent=money(state.cash-r.win)
   $('win').textContent=money(state.total-r.win)
   $('status').textContent=bonus?'Hunting scarabs…':'Spinning…'
   $('result').textContent=''
   $('feature').textContent='Round details'
   delete $('feature').dataset.result
   $('feature').removeAttribute('aria-label')
   drum(0);note(95,0,.4,.15,'triangle',550)
   let skipped=await roll(r,board,bonus)
   if(r.trigger){
     music(true)
     await awaken(r.added.length)
   }
   await expandColumns(r)
   if(bonus||r.trigger)await collect(r)
   if(r.capped){
     automatic=false
     clearTimeout(autoTimer)
     await spectacle('sun')
   }else if(r.twinStarted)await spectacle('twin')
   for(const h of r.hits)for(const i of h.cells)$('board').children[i].classList.add('hit')
   if(r.hits.length&&motion()){
     gust=Math.max(gust,.55)
     for(const i of new Set(r.hits.flatMap(h=>h.cells))){
       const tile=$('board').children[i]
       if(tile.classList.contains('locked')||r.columns.some(c=>c.x===i%5))continue
       tile.firstElementChild?.animate([
         {transform:'scale(1)'},{transform:'scale(1.09) rotate(3deg)',offset:.35},{transform:'scale(1)'}
       ],{duration:520,delay:i%5*85})
     }
   }
   const n=r.added.length
   const lines=r.hits.length
   const gained='+'+n+' free spin'+(n===1?'':'s')
   const summary=bonus&&!r.free
   const prize=summary?state.total:r.win
   if(summary&&r.win&&!r.capped){
     await showPayout(r.win,'Final free spin',950)
   }
   if(prize>=5*bet*100){
     heading(r.capped?'Sun Gate · 1,000×':summary?'Bonus complete':'Counting winnings…','✦')
     const skippedCount=await countWin(prize,bet,r.capped,summary)
     skipped=skipped||skippedCount
   }
   hud()
   if(!r.free&&prize>bet*100&&!skipped&&motion()&&!SlotPlay.still(false)){
     $('win').parentElement.animate([
       {outline:'1px solid #ffe38e00',outlineOffset:'-6px'},
       {outline:'2px solid #ffe38e',outlineOffset:'-2px',offset:.34},
       {outline:'1px solid #65ffeb00',outlineOffset:'2px'}
     ],{duration:650,easing:'ease-out'})
   }
   if(!r.free&&prize>bet*100){
     const origins=lines>1?document.querySelectorAll('#frame .rimSpark'):$('board').querySelectorAll('.hit')
     reelFX.prize([...origins],prize>=bet*500,$('cash'))
   }
   if(!r.free&&prize>bet*100&&prize<bet*500)window.Celebration?.win({amount:(prize-bet*100)/100,big:false,context:state.muted?null:ctx,output:master,balance:$('cash'),theme:'#e7b450',quietMotion:!motion()})
   const detail=r.win?'Paid '+money(r.win):bonus?'No payout':''
   heading(r.capped?'Sun Gate · 1,000×':summary?'Round total · '+money(state.total):r.free&&n?gained:
     lines?lines+' winning line'+(lines===1?'':'s'):r.arrivals.length?'Guardian wild active':bonus?'New beetle +1 free spin':'No win this spin',summary?'Last spin · '+money(r.win):detail)

   if(!r.capped)showLines(r.hits,bet)
   if(prize>=5*bet*100)return
   if(summary&&prize){
     shower(24)
     if(!window.Celebration)flourish(1)
     await showPayout(prize,'Bonus total',1600)
   }else if(r.win&&(bonus||r.free||r.win>cost)){
     const duration=Celebration.timing.small
     showPayout(r.win,bonus?'Free spin payout':r.win>cost?'Win':'Payout',duration)
     if(r.free||r.win>cost&&!window.Celebration)flourish(0)
     if(bonus)shower(4*n)
   }else if(!r.free)note(220,0,.2,.075,'triangle',147)
 }finally{
   busy=false
   Bank.sync('egypt',state)
   music(!!state.free)
   if(!state.free&&(!remaining||SlotPlay.stopAt(state.total/(bet*100))))automatic=false
   const total=state.total
   if(limitBet()){
     refresh()
     $('status').textContent='Round paid '+money(total)+' · Next bet $'+state.bet
   }else hud()
   if(automatic)scheduleAuto(state.total>=500*bet?350:state.total?Celebration.timing.small:(fast?120:300))
 }
}
function stopAuto(){
 clearTimeout(autoTimer)
 automatic=false
 remaining=0
 hud()
}
function scheduleAuto(delay){
 clearTimeout(autoTimer)
 autoTimer=setTimeout(()=>{
   if(!automatic||document.hidden||document.querySelector('dialog[open]'))return stopAuto()
   if(!busy)play().catch(err=>{stopAuto();console.error(err)})
 },delay)
}
$('auto').onclick=()=>{
 if(automatic)return stopAuto()
 unlock()
 bell(4)
 SlotPlay.choose({bet:Math.min(state.bet,Bank.maxBet()),fast,toggle:toggleSpeed,start(count){
   unlock()
   remaining=count
   automatic=true
   hud()
   scheduleAuto(0)
 }})
}
function toggleSpeed(){
 unlock()
 fast=SlotPlay.setSpeed(!fast)
 $('fast').setAttribute('aria-pressed',String(fast))
 bell(fast?9:3)
 return fast
}
$('fast').onclick=toggleSpeed
$('halt').onclick=stopAuto
addEventListener('pagehide',stopAuto)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAuto()})
$('spin').onclick=()=>skipRoll?skipRoll():play()
for(const [id,delta] of [['less',-1],['more',1]])$(id).onclick=()=>{
 if(busy||automatic||state.free)return
 const next=bets[bets.indexOf(state.bet)+delta]
 if(!next||next>Bank.maxBet())return refresh()
 unlock()
 clearLines()
 switchBet(next)
 save()
 bell(delta>0?4:2)
 refresh()
}
$('rates').innerHTML='<tr><th>Symbol</th><th>3</th><th>4</th><th>5</th></tr>'+Temple.pays.map((row,i)=>'<tr><td>'+art(i)+Temple.names[i]+'</td>'+row.map(v=>'<td>'+v/100+'×</td>').join('')+'</tr>').join('')
function lineMap(line){
 return '<svg viewBox="0 0 50 40" aria-hidden="true"><polyline fill="none" stroke="#fcd26d" stroke-width="3" points="'+line.map(i=>[i%5*10+5,Math.floor(i/5)*10+5].join(',')).join(' ')+'"/></svg>'
}
$('paths').innerHTML=Temple.lines.map((line,i)=>'<div>'+lineMap(line)+(i+1)+'</div>').join('')
$('guideBeetles').innerHTML=art(8).repeat(3)
for(const grid of panel.querySelectorAll('.sample')){
 const row=grid.classList.contains('rowSample')
 grid.innerHTML=Array.from({length:20},(_,i)=>'<span class="'+((row?Math.floor(i/5)===1:i%5===2)?'lit':'')+'"></span>').join('')
}
$('help').onclick=()=>{stopAuto();unlock();bell(4);bell(7,.08);panel.showModal()}
panel.onclose=()=>bell(2)
$('sound').onclick=()=>{
 unlock()
 state.muted=!state.muted&&state.volume>0
 if(!state.volume)state.volume=50
 mix();music(!!state.free);Bank.sound(state);hud();bell(7)
}
$('volume').oninput=e=>{
 state.volume=+e.target.value
 state.muted=false
 mix();music(!!state.free);Bank.sound(state);hud()
}
$('music').oninput=e=>{
 state.music=+e.target.value
 music(!!state.free)
 save()
}
addEventListener('keydown',e=>{
 if(e.key==='Escape'&&automatic)stopAuto()
 if(e.code==='Space'&&!panel.open&&!e.target.matches('button,a,input')){
   e.preventDefault()
   if(!e.repeat&&!$('spin').disabled)$('spin').click()
 }
})
