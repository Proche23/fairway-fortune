const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms))
const bets=[1,2,5,10,20,50,100],key='scarab.v1'
const state={bet:5,free:0,mult:1,total:0,volume:50,muted:false,board:[0,4,2,1,3,5,1,6,0,4,3,2,0,5,1,4,0,3,2,5]}
let busy=false
const money=c=>(c/100).toLocaleString('en-US',{style:'currency',currency:'USD'})
const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches
const panel=document.querySelector('dialog'),banner=document.querySelector('aside')
function restore(){
 try{Object.assign(state,JSON.parse(localStorage.getItem(key)))}catch{}
 Bank.sync('egypt',state)
}
function save(){
 const {bet,free,mult,total,board}=state
 try{localStorage.setItem(key,JSON.stringify({bet,free,mult,total,board}))}catch{}
}
function hud(){
 $('cash').textContent=money(state.cash)
 $('bet').textContent='$'+state.bet
 $('win').textContent=money(state.total)
 $('boost').textContent=state.mult+'×'
 $('spin').textContent=state.free?'Free spin':'Spin'
 $('spin').disabled=busy||(!state.free&&state.cash<state.bet*100)
 $('less').disabled=busy||state.free||state.bet===1
 $('more').disabled=busy||state.free||state.bet===100
 $('sound').textContent=state.muted||!state.volume?'♫ ×':'♫'
 $('volume').value=state.volume
 if(!busy&&$('spin').disabled)$('status').textContent='Lower bet or refresh funds in Hub'
}
function drawBoard(board,previous){
 $('board').innerHTML=board.map(v=>'<div class="cell'+(v===6?' wild':'')+'">'+art(v)+'</div>').join('')
 const bugs=board.filter(v=>v===6).length
 $('bugs').innerHTML=art(6).repeat(3)
 Array.from($('bugs').children).slice(0,bugs).forEach(el=>el.classList.add('lit'))
 if(!busy)return
 for(let x=0;x<5;x++){
   const remaining=[]
   for(let i=x;i<20;i+=5)if(previous&&!previous.has(i))remaining.push(i)
   let dropped=false
   for(let i=x+15;i>=0;i-=5){
     const source=remaining.pop()
     if(source===i)continue
     dropped=true
     const distance=source===undefined?4:(i-source)/5
     if(motion())$('board').children[i].animate([
       {transform:'translateY(-'+distance*102+'%)'},
       {transform:'translateY(5%)',offset:.86},{transform:'none'}
     ],{duration:310,delay:x*65,fill:'backwards',easing:'ease-in'})
     if(board[i]===6&&source===undefined)bell(7+x,.33+x*.065)
   }
   if(dropped)note(265+x*43,.27+x*.065,.14,.22,'triangle',120+x*25)
 }
}
function refresh(){
 if(busy)return
 restore()
 drawBoard(state.board)
 $('status').textContent=state.free?state.free+' free spins left':'3 wild scarabs unlock 5 free spins'
 hud()
}
Bank.connect('egypt',state,refresh)
addEventListener('storage',e=>{if(e.key===key)refresh()})
refresh()
function shower(count){
 if(!motion())return
 for(let j=0;j<count;j++){
   const coin=document.createElement('i')
   $('frame').append(coin)
   const x=Math.random()*90-45
   coin.animate([{opacity:0},{opacity:1,top:Math.random()*35+'%',left:50+x+'%',offset:.4},
     {opacity:0,top:'94%',left:50+x+'%',transform:'rotateY(720deg)'}],
     {duration:950,delay:j*24,fill:'both'}).onfinish=()=>coin.remove()
 }
}
async function celebrate(title,tier){
 banner.innerHTML=title
 banner.hidden=false
 shower(tier*24)
 await wait(flourish(tier))
 banner.hidden=true
}
async function play(){
 if(busy)return
 unlock()
 restore()
 const {bet,free,mult}=state
 if(!free&&state.cash<bet*100)return hud()
 busy=true
 try{
   const r=Temple.spin(bet,free,mult)
   const cost=free?0:bet*100
   // Settle before animation so leaving mid-cascade never loses a prize.
   state.cash+=r.total-cost
   Bank.commit(state)
   Object.assign(state,{free:r.free,mult:r.mult,total:r.total,board:r.board})
   save()
   hud()
   $('cash').textContent=money(state.cash-r.total)
   $('win').textContent=money(0)
   $('spin').textContent='Spinning'
   $('status').textContent=free?'Free spin • '+(free-1)+' left':'Find 5 touching symbols'
   drum(0)
   note(120,0,.35,.16,'triangle',780)
   let previous,won=0,award=0
   for(const step of r.steps){
     $('boost').textContent=step.mult+'×'
     drawBoard(step.board,previous)
     await wait(660)
     if(step.bonus&&!award){
       award=step.bonus
       await celebrate('+'+award+' free spins',1)
     }
     if(!step.win)break
     won+=step.win
     $('win').textContent=money(won)
     $('status').textContent=step.mult+'× cascade  •  +'+money(step.win)
     for(const i of step.hits)$('board').children[i].classList.add('hit')
     for(let j=0;j<4;j++)bell(step.mult+j,.08*j)
     drum(.31)
     await wait(610)
     previous=step.hits
   }
   const ratio=won/(bet*100)
   if(ratio>=5){
     const tier=ratio>=25?3:ratio>=10?2:1
     await celebrate(['','Big win','Mega win','Pharaoh’s fortune'][tier]+'<br>'+money(won),tier)
   }else if(won)flourish(0)
   else if(!award){note(370,0,.16,.1);note(294,.09,.21,.11)}
   $('status').textContent=r.free?r.free+' free spins left':free?'Free spins complete':won?'You won '+money(won):'3 wild scarabs unlock 5 free spins'
 }finally{
   busy=false
   Bank.sync('egypt',state)
   hud()
 }
}
$('spin').onclick=play
for(const [id,delta] of [['less',-1],['more',1]])$(id).onclick=()=>{
 unlock()
 state.bet=bets[bets.indexOf(state.bet)+delta]
 save()
 bell(delta>0?4:2)
 $('status').textContent='3 wild scarabs unlock 5 free spins'
 hud()
}
$('rates').innerHTML=Temple.rates.map((v,i)=>'<span>'+art(i)+(v/100)+'×</span>').join('')
$('help').onclick=()=>{unlock();bell(4);bell(7,.08);panel.showModal()}
panel.onclose=()=>bell(2)
$('sound').onclick=()=>{
 unlock()
 state.muted=!state.muted&&state.volume>0
 if(!state.volume)state.volume=50
 mix();Bank.sound(state);hud();bell(7)
}
$('volume').oninput=e=>{
 state.volume=+e.target.value
 state.muted=false
 mix();Bank.sound(state);hud()
}
$('volume').onchange=()=>bell(5)
addEventListener('keydown',e=>{
 if(e.code==='Space'&&!panel.open&&!e.target.matches('button,a,input')){
   e.preventDefault()
   if(!e.repeat&&!$('spin').disabled)play()
 }
})
