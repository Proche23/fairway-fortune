const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms))
const bets=[1,2,5,10,20,50,100],key='scarab.v1'
const state={bet:5,free:0,mult:1,total:0,volume:50,muted:false,board:[0,4,2,1,3,5,1,6,0,4,3,2,0,5,1,4,0,3,2,5]}
state.seals=[]
state.tier=0
function rollTier(){return 1+Math.floor(Math.random()*5)}
let busy=false
const money=c=>(c/100).toLocaleString('en-US',{style:'currency',currency:'USD'})
const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches
const panel=document.querySelector('dialog'),banner=document.querySelector('aside')
let gust=0
function desert(){
 const canvas=document.querySelector('canvas'),c=canvas.getContext('2d')
 const grains=Array.from({length:500},()=>[Math.random(),Math.random(),Math.random()])
 const cloud=document.createElement('canvas')
 cloud.width=512;cloud.height=128
 const brush=cloud.getContext('2d')
 for(let i=0;i<75;i++){
   const x=55+Math.random()*400,y=38+Math.random()*52
   const g=brush.createRadialGradient(x,y,0,x,y,32)
   g.addColorStop(0,'#ffdb8c44');g.addColorStop(1,'#ffc77a00')
   brush.fillStyle=g;brush.fillRect(x-32,y-32,64,64)
 }
 let t=0,last=-100
 function sweep(now){
   if(motion())requestAnimationFrame(sweep)
   if(now-last<32)return
   last=now
   const w=innerWidth,h=innerHeight
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   c.clearRect(0,0,w,h)
   t+=.0012+gust*.004
   gust*=.94
   for(let i=0;i<10;i++){
     c.globalAlpha=.4+gust*.26
     c.drawImage(cloud,((t*(1+i%3*.2)+i*.37)%2-1)*w,(.23+.06*i+.04*Math.sin(t*12+i))*h,w,h*.3)
   }
   c.fillStyle='#ffe5a2'
   for(const [x,y,z] of grains){
     c.globalAlpha=.2+z*.6
     c.fillRect(((x+t*(1+z*2))%1)*w,(y+.04*Math.sin(27*t+x*66))*h,1+z*2+gust*8,1+z)
   }
 }
 sweep(0)
}
desert()
function restore(){
 try{Object.assign(state,JSON.parse(localStorage.getItem(key)))}catch{}
 Bank.sync('egypt',state)
}
function save(){
 if(state.seals.length>=10&&!state.tier)state.tier=rollTier()
 const {bet,free,mult,total,board,seals,tier}=state
 try{localStorage.setItem(key,JSON.stringify({bet,free,mult,total,board,seals,tier}))}catch{}
}
function meter(n){
 $('meter').innerHTML=Array.from({length:10},(_,i)=>'<em class="'+(i<n?'filled':'')+'"></em>').join('')
 $('count').textContent=n>=10?'Reveal bonus ›':n+'/10 • Preview ›'
 $('trials').classList.toggle('ready',n>=10)
}
function hud(){
 meter(state.seals.length)
 $('trials').disabled=busy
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
 if(busy||$('trial').open)return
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
   let progress=state.seals.length
   if(!free)progress++
   const earned=r.steps.reduce((n,s)=>n+s.tags.length,free?0:1)
   state.seals.push(...Array(earned).fill(bet))
   Object.assign(state,{free:r.free,mult:r.mult,total:r.total,board:r.board})
   save()
   hud()
   meter(progress)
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
     if(step.tags.length){
       gust=1
       progress+=step.tags.length
       meter(progress)
       const flash=document.createElement('div')
       flash.className='combo'
       flash.textContent=step.tags.join(' ✦ ')+'   +'+step.tags.length
       $('frame').append(flash)
       step.tags.forEach((_,j)=>bell(7+j,.08*j))
       await wait(640+step.tags.length*125)
       flash.remove()
     }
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
   if(state.seals.length>=10&&!panel.open)openTrials()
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
