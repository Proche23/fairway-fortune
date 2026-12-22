const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms))
const bets=[1,2,5,10,20,50,100],key='scarab.v2'
const state={bet:5,free:0,total:0,volume:50,music:42,muted:false,board:[0,5,3,1,2,6,4,8,7,0,1,3,2,5,6,7,0,4,3,1]}
const money=c=>(c/100).toLocaleString('en-US',{style:'currency',currency:'USD'})
const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches
const panel=document.querySelector('dialog'),banner=document.querySelector('aside')
let busy=false
function save(){
 const {bet,free,total,board,music}=state
 try{localStorage.setItem(key,JSON.stringify({bet,free,total,board,music}))}catch{}
}
function restore(){
 Bank.sync('egypt',state)
 try{
   const saved=JSON.parse(localStorage.getItem(key))
   if(saved)return Object.assign(state,saved)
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
 const x=[0,50,100][v%3],y=[0,49,100][Math.floor(v/3)]
 return '<span class="glyph" role="img" aria-label="'+Temple.names[v]+'" style="background-position:'+x+'% '+y+'%"></span>'
}
function hud(){
 $('cash').textContent=money(state.cash)
 $('bet').textContent='$'+state.bet
 $('win').textContent=money(state.total)
 $('spin').textContent=state.free?'Free spin':'Spin'
 $('spin').disabled=busy||(!state.free&&state.cash<state.bet*100)
 $('less').disabled=busy||state.free||state.bet===1
 $('more').disabled=busy||state.free||state.bet===100
 $('sound').textContent=state.muted||!state.volume?'♫ ×':'♫'
 $('volume').value=state.volume
 $('music').value=state.music
 if(!busy&&$('spin').disabled)$('status').textContent='Lower bet or refresh funds in Hub'
}
function heading(message,detail=''){
 const count=Temple.bugs(state.board)
 document.body.classList.toggle('swarm',!!state.free)
 $('boost').textContent=state.free?state.free+' left':'20 lines'
 $('status').textContent=message||(state.free?'Scarab swarm':'3+ wilds start the swarm')
 $('bugs').innerHTML=state.free?count+' / 20':art(8).repeat(3)
 Array.from($('bugs').children).slice(count).forEach(el=>el.classList.add('dim'))
 $('feature').textContent=state.free?'Each new wild adds 1 spin':'Full board pays +100×'
 $('result').textContent=detail||(state.free?'Bonus active':'Wild scarabs substitute')
}
function cell(v){return '<div class="cell'+(v===8?' wild':'')+'">'+art(v)+'</div>'}
function refresh(){
 if(busy)return
 restore()
 $('board').innerHTML=state.board.map(cell).join('')
 heading()
 hud()
}
Bank.connect('egypt',state,refresh)
addEventListener('storage',e=>{if(e.key===key)refresh()})
refresh()
async function roll(r,old,bonus){
 const cells=$('board').children
 const locked=i=>bonus&&old[i]===8
 for(let i=0;i<20;i++){
   cells[i].classList.remove('hit')
   if(locked(i)||!motion())continue
   cells[i].firstElementChild.animate([
     {transform:'translateY(-115%)',filter:'blur(3px)'},
     {transform:'translateY(115%)',filter:'blur(3px)'}
   ],{duration:115,iterations:Infinity})
 }
 await wait(bonus?180:320)
 for(let x=0;x<5;x++){
   let landed=false
   for(let i=x;i<20;i+=5){
     if(locked(i))continue
     cells[i].outerHTML=cell(r.board[i])
     landed=true
     if(motion())cells[i].firstElementChild.animate([
       {transform:'translateY(-100%)'},{transform:'translateY(5%)',offset:.82},{transform:'none'}
     ],160)
     if(r.board[i]===8){
       gust=.85
       bell(5+x);bell(9+x,.095)
     }
   }
   if(landed)note(300+x*50,0,.14,.17,'triangle',105+x*22)
   await wait(bonus?95:145)
 }
 await wait(100)
}
async function play(){
 if(busy||panel.open)return
 unlock()
 restore()
 const {bet,free,board}=state,bonus=free>0
 if(!bonus&&state.cash<bet*100)return hud()
 busy=true
 try{
   hud()
   music(bonus)
   const r=Temple.spin(state)
   const cost=bonus?0:bet*100
   state.cash+=r.win-cost
   Bank.commit(state)
   state.board=r.board
   state.free=r.free
   state.total=(bonus?state.total:0)+r.win
   save()
   $('cash').textContent=money(state.cash-r.win)
   $('win').textContent=money(state.total-r.win)
   $('status').textContent=bonus?'Hunting scarabs…':'Spinning…'
   $('result').textContent=''
   drum(0);note(95,0,.4,.15,'triangle',550)
   await roll(r,board,bonus)
   for(const h of r.hits)for(const i of h.cells)$('board').children[i].classList.add('hit')
   hud()
   const n=r.added.length
   const lines=r.hits.length
   const gained='+'+n+' free spin'+(n===1?'':'s')
   const detail=r.win?'Won '+money(r.win):''
   heading(r.full?'Full board!':bonus&&!r.free?'Swarm complete':r.free&&n?gained:
     lines?lines+' winning line'+(lines===1?'':'s'):'',bonus&&!r.free?'Total '+money(state.total):detail)
   if(!bonus&&r.free){
     music(true)
     await celebrate('Scarab swarm<br>'+gained,1)
   }
   const ratio=r.win/(bet*100)
   if(r.full||ratio>=5){
     const tier=ratio>=25?3:ratio>=10?2:1
     await celebrate((r.full?'Full board!':['','Big win','Mega win','Pharaoh’s fortune'][tier])+'<br>'+money(r.win),tier)
   }else if(bonus&&!r.free){
     await celebrate('Swarm total<br>'+money(state.total),1)
   }else if(r.win){
     flourish(0)
     if(bonus)shower(4*n)
   }else if(!r.free)note(220,0,.2,.075,'triangle',147)
 }finally{
   busy=false
   Bank.sync('egypt',state)
   music(!!state.free)
   hud()
 }
}
$('spin').onclick=play
for(const [id,delta] of [['less',-1],['more',1]])$(id).onclick=()=>{
 unlock()
 state.bet=bets[bets.indexOf(state.bet)+delta]
 save()
 bell(delta>0?4:2)
 heading()
 hud()
}
$('rates').innerHTML='<tr><th>Symbol</th><th>3</th><th>4</th><th>5</th></tr>'+Temple.pays.map((row,i)=>'<tr><td>'+art(i)+Temple.names[i]+'</td>'+row.map(v=>'<td>'+v/100+'×</td>').join('')+'</tr>').join('')
$('paths').innerHTML=Temple.lines.map(line=>'<svg viewBox="0 0 50 40"><polyline fill="none" stroke="#fcd26d" stroke-width="3" points="'+line.map(i=>[i%5*10+5,Math.floor(i/5)*10+5].join(',')).join(' ')+'"/></svg>').join('')
$('help').onclick=()=>{unlock();bell(4);bell(7,.08);panel.showModal()}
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
 if(e.code==='Space'&&!panel.open&&!e.target.matches('button,a,input')){
   e.preventDefault()
   if(!e.repeat&&!$('spin').disabled)play()
 }
})
