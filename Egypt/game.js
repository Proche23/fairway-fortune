const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms))
const bets=[1,2,5,10,20,50,100],key='scarab.v2'
const state={bet:5,free:0,total:0,volume:50,music:42,muted:false,board:[0,5,3,1,2,6,4,8,7,0,1,3,2,5,6,7,0,4,3,1]}
const money=c=>(c/100).toLocaleString('en-US',{style:'currency',currency:'USD'})
const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches
const panel=document.querySelector('dialog'),banner=document.querySelector('aside')
let busy=false,automatic=false,autoTimer,remaining=0,fast=false
const picker=$('picker')
try{fast=localStorage.getItem('scarab.fast')==='1'}catch{}
state.columns=[]
function save(){
 const {bet,free,total,board,music,columns}=state
 try{localStorage.setItem(key,JSON.stringify({bet,free,total,board,music,columns,rowsVersion:1}))}catch{}
}
function restore(){
 Bank.sync('egypt',state)
 try{
   const saved=JSON.parse(localStorage.getItem(key))
   if(saved){
     Object.assign(state,saved)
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
 }catch{}
}
function art(v){
 if(v===10)return '<span class="spent">✦</span>'
 if(v===-1)return '<span class="spent" aria-label="Jade collected">☥</span>'
 if(v===8||v===9)return '<span class="glyph jade" role="img" aria-label="'+Temple.names[v]+'"></span>'
 const x=[0,50,100][v%3],y=[0,49,100][Math.floor(v/3)]
 return '<span class="glyph" role="img" aria-label="'+Temple.names[v]+'" style="background-position:'+x+'% '+y+'%"></span>'
}
function hud(){
 $('cash').textContent=money(state.cash)
 $('bet').textContent='$'+state.bet
 $('win').textContent=money(state.total)
 $('spin').textContent=state.free?'Free spin':'Spin'
 const short=!state.free&&state.cash<state.bet*100
 if(!busy&&short)automatic=false
 $('spin').disabled=busy||automatic||short
 $('auto').disabled=!automatic&&(short||busy)
 $('auto').textContent=automatic?'■ Stop '+remaining:'↻ Auto'
 $('fast').setAttribute('aria-pressed',String(fast))
 $('auto').setAttribute('aria-pressed',String(automatic))
 $('halt').hidden=!automatic
 $('less').disabled=busy||automatic||state.free||state.bet===1
 $('more').disabled=busy||automatic||state.free||state.bet===100
 $('sound').textContent=state.muted||!state.volume?'♫ ×':'♫'
 $('volume').value=state.volume
 $('level').textContent=state.volume+'%'
 $('music').value=state.music
 if(!busy&&short)$('status').textContent='Lower bet or refresh funds in Hub'
}
function heading(message,detail=''){
 const count=Temple.bugs(state.board)
 document.body.classList.toggle('swarm',!!state.free)
 $('boost').textContent=state.free?state.free+' left':'20 lines'
 $('status').textContent=message||(state.free?'Anubis awakens':'3+ beetles awaken Anubis')
 $('bugs').innerHTML=state.free?Temple.rows(state.board).length+' / 4 rows':art(8).repeat(3)
 Array.from($('bugs').children).slice(count).forEach(el=>el.classList.add('dim'))
 $('feature').textContent=state.free?'Each beetle adds 1 spin':'Full board pays +100×'
 $('result').textContent=detail||(state.free?'Pair beetles to lock a row':'Stack 3 guardians vertically')
}
function cell(v){return '<div class="cell'+(v===8?' wild':v===9?' locked':'')+'">'+art(v)+'</div>'}
function refresh(){
 if(busy)return
 restore()
 clearLines()
 $('board').innerHTML=state.board.map(cell).join('')
 renderColumns(state.columns)
 heading()
 hud()
}
Bank.connect('egypt',state,refresh)
state.volume=50
addEventListener('storage',e=>{if(e.key===key)refresh()})
refresh()
async function play(){
 if(busy||panel.open||picker.open)return
 unlock()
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
   clearLines()
   music(bonus)
   const r=Temple.spin(state)
   const cost=bonus?0:bet*100
   state.cash+=r.win-cost
   Bank.commit(state)
   state.board=r.board
   state.columns=r.columns
   state.free=r.free
   state.total=(bonus?state.total:0)+r.win
   save()
   $('cash').textContent=money(state.cash-r.win)
   $('win').textContent=money(state.total-r.win)
   $('status').textContent=bonus?'Hunting scarabs…':'Spinning…'
   $('result').textContent=''
   drum(0);note(95,0,.4,.15,'triangle',550)
   await roll(r,board,bonus)
   if(r.trigger){
     music(true)
     await awaken(r.added.length)
   }
   await expandColumns(r)
   if(bonus||r.trigger)await collect(r)
   for(const h of r.hits)for(const i of h.cells)$('board').children[i].classList.add('hit')
   const n=r.added.length
   const lines=r.hits.length
   const gained='+'+n+' free spin'+(n===1?'':'s')
   const summary=bonus&&!r.free
   const prize=summary?state.total:r.win
   if(prize>=5*bet*100){
     heading(r.full?'Full board!':summary?'Bonus complete':'Counting winnings…','✦')
     await countWin(prize,bet,r.full,summary)
   }
   hud()
   const detail=r.win?'Won '+money(r.win):''
   heading(r.full?'Full board!':bonus&&!r.free?'Bonus complete':r.free&&n?gained:
     lines?lines+' winning line'+(lines===1?'':'s'):'',bonus&&!r.free?'Total '+money(state.total):detail)

   showLines(r.hits,bet)
   if(prize>=5*bet*100)return
   if(bonus&&!r.free){
     await celebrate('Bonus total<br>'+money(state.total),1)
   }else if(r.win){
     flourish(0)
     if(bonus)shower(4*n)
   }else if(!r.free)note(220,0,.2,.075,'triangle',147)
 }finally{
   busy=false
   Bank.sync('egypt',state)
   music(!!state.free)
   if(!remaining&&!state.free)automatic=false
   hud()
   if(automatic)scheduleAuto(state.total?(fast?430:820):(fast?120:300))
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
   if(!automatic||document.hidden||panel.open)return stopAuto()
   if(!busy)play().catch(err=>{stopAuto();console.error(err)})
 },delay)
}
$('auto').onclick=()=>{
 if(automatic)return stopAuto()
 unlock()
 bell(4)
 $('stake').textContent=money(state.bet*100)+' per paid spin. Free spins don’t use up your count.'
 picker.showModal()
}
for(const count of [5,10,25,50,100]){
 const option=document.createElement('button')
 option.textContent=count
 option.onclick=()=>{
   picker.close()
   unlock()
   remaining=count
   automatic=true
   hud()
   scheduleAuto(0)
 }
 $('counts').append(option)
}
$('fast').onclick=()=>{
 unlock()
 fast=!fast
 try{localStorage.setItem('scarab.fast',fast?'1':'0')}catch{}
 $('fast').setAttribute('aria-pressed',String(fast))
 bell(fast?9:3)
}
$('halt').onclick=stopAuto
addEventListener('pagehide',stopAuto)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAuto()})
$('spin').onclick=play
for(const [id,delta] of [['less',-1],['more',1]])$(id).onclick=()=>{
 unlock()
 clearLines()
 state.bet=bets[bets.indexOf(state.bet)+delta]
 save()
 bell(delta>0?4:2)
 heading()
 hud()
}
$('rates').innerHTML='<tr><th>Symbol</th><th>3</th><th>4</th><th>5</th></tr>'+Temple.pays.map((row,i)=>'<tr><td>'+art(i)+Temple.names[i]+'</td>'+row.map(v=>'<td>'+v/100+'×</td>').join('')+'</tr>').join('')
$('paths').innerHTML=Temple.lines.map(line=>'<svg viewBox="0 0 50 40"><polyline fill="none" stroke="#fcd26d" stroke-width="3" points="'+line.map(i=>[i%5*10+5,Math.floor(i/5)*10+5].join(',')).join(' ')+'"/></svg>').join('')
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
$('volume').onchange=()=>bell(5)
$('music').oninput=e=>{
 state.music=+e.target.value
 music(!!state.free)
 save()
}
addEventListener('keydown',e=>{
 if(e.key==='Escape'&&automatic)stopAuto()
 if(e.code==='Space'&&!panel.open&&!e.target.matches('button,a,input')){
   e.preventDefault()
   if(!e.repeat&&!$('spin').disabled)play()
 }
})


