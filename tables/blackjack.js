(() => {
 const $ = id => document.getElementById(id)
 const money = n => n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:Number.isInteger(n)?0:2})
 const dealerHands=new DealerHands($('felt'))
 const ease=DealerHands.ease
 let fast=false,resume
 const chips=[]
 const pause=ms=>new Promise(resolve=>{
   const timer=setTimeout(resolve,fast?0:!Table.animate?15:ms)
   resume=()=>{clearTimeout(timer);resolve()}
 })
 function skip(){
   fast=true
   dealerHands.finish?.()
   resume?.()
 }
 const tell=message=>{Table.say(message);$('bjstatus').textContent=message}
 let deck, dealer=[], hands=[], turn=0, phase='bet', bet=0, hidden=true

 // Paper sliding against the felt, followed by the tap of a card corner.
 function cardSound(flip=false){
  const ctx=Table.audio()
  if(!ctx) return
  const t=ctx.currentTime, length=flip?.18:.115
  const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*length),ctx.sampleRate)
  const channel=buffer.getChannelData(0)
  for(let i=0;i<channel.length;i++) channel[i]=Math.random()*2-1
  const source=ctx.createBufferSource(), f=ctx.createBiquadFilter(), g=ctx.createGain()
  source.buffer=buffer
  f.type='bandpass'
  f.frequency.setValueAtTime(1450+Math.random()*300,t)
  f.frequency.exponentialRampToValueAtTime(flip?5500:3400,t+length)
  g.gain.setValueAtTime(.001,t)
  g.gain.linearRampToValueAtTime(.32,t+length*.32)
  g.gain.exponentialRampToValueAtTime(.005,t+length)
  source.connect(f).connect(g).connect(Table.output)
  source.start(t)
  const osc=ctx.createOscillator(),env=ctx.createGain()
  osc.type='triangle'
  osc.frequency.setValueAtTime(flip?550:365,t+length)
  osc.frequency.exponentialRampToValueAtTime(98,t+length+.052)
  env.gain.setValueAtTime(.17,t+length)
  env.gain.exponentialRampToValueAtTime(.001,t+length+.06)
  osc.connect(env).connect(Table.output)
  osc.start(t+length);osc.stop(t+length+.07)
 }

 function shuffle(){
  deck=Array.from({length:312},(_,i)=>({suit:Math.floor(i/13)%4,rank:i%13+1}))
  for(let i=deck.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
 }
 function score(cards){
  const low=cards.reduce((s,c)=>s+Math.min(c.rank,10),0)
  return low+(low<=11&&cards.some(c=>c.rank===1)?10:0)
 }
 const hand=(stake,cards=[])=>({stake,cards})
 const total=()=>hands.reduce((n,h)=>n+h.stake,0)
 const canSplit=()=>hands.length===1 && hands[0].cards.length===2 && hands[0].cards[0].rank===hands[0].cards[1].rank
 function renderHand(cards,i){
  const house=i===-1, playing=phase==='play'&&turn===i
  const count=score(house&&hidden?cards.slice(0,1):cards)
  const result=house?'':hands[i]?.result
  const label=house?'Dealer':hands.length<2?'You':'Hand '+(i+1)
  const description=[label,count||'',result|| (count>21?'Bust':'')].filter(Boolean).join(' · ')
  let art=cards.map((c,n)=>cardArt(c,house&&hidden&&n===1)).join('')
  if(!cards.length) {
   const chip=bet?'<div class="bjstake"><span>'+money(bet)+'</span></div>':'♠'
   art=house?(phase==='bet'?cardArt(null,true).repeat(2):'<div class="outline"></div>'):'<div class="outline">'+chip+'</div>'
  }
  const caption='<strong>'+description+'</strong>'
  return `<div class="bjhand ${playing?'active':''} ${result==='Win'||result==='Blackjack'?'winner':''}">
   ${house?caption:''}<div class="rowcards ${cards.length?'':'idle'}">${art}</div>${house?'':caption}</div>`
 }
 function fit(){
  document.querySelectorAll('.rowcards').forEach(row=>{
   const n=row.children.length
   if(n<2) return
   const width=row.firstElementChild.offsetWidth
   const space=row.parentElement.parentElement.clientWidth/row.parentElement.parentElement.children.length - 20
   row.style.setProperty('--overlap',Math.min(-9,(space-width*n)/(n-1))+'px')
  })
 }
 function buttons(){
  const betting=phase==='bet', h=hands[turn]
  $('betbar').hidden=!betting
  $('actions').hidden=betting
  Table.lock(!betting)
  if(phase!=='busy')fast=false
  Table.skip(phase==='busy'&&!fast?skip:null)
  $('undobet').disabled=$('clearbet').disabled=!bet
  $('deal').textContent=bet?'Deal '+money(bet):'Deal'
  $('deal').disabled=!bet||bet>Table.cash()
  $('hit').disabled=$('stand').disabled=phase!=='play'
  $('double').disabled=phase!=='play'||h.cards.length!==2||h.stake>Table.cash()
  $('split').disabled=phase!=='play'||!canSplit()||h.stake>Table.cash()
  $('wager').textContent=(betting?'Bet ':'In play ')+money(betting?bet:total())
 }
 function render(){
  $('house').innerHTML=renderHand(dealer,-1)
  $('players').classList.toggle('split',hands.length===2)
  $('players').innerHTML=hands.length?hands.map((h,i)=>renderHand(h.cards,i)).join(''):renderHand([],0)
  fit();buttons()
 }
 function lock(){phase='busy';buttons()}
 // On the opening deal the hand returns to the shoe between cards.
 async function draw(cards,atShoe=false,another=false){
  cards.push(deck.pop())
  render()
  if(fast||!Table.animate){
   if(!fast)cardSound()
   return pause(35)
  }
  const target=cards===dealer?$('house'):$('players').children[hands.findIndex(h=>h.cards===cards)]
  const card=target.querySelector('.bjcard:last-child')
  const faceUp=!card.classList.contains('back')
  const caption=target.querySelector('strong')
  const nextCount=caption.textContent
  // Only announce the new total once the face of the card is visible.
  if(faceUp){
   const previous=score(cards.slice(0,-1))
   caption.textContent=nextCount.split(' · ')[0]+(previous?' · '+previous:'')
   card.setAttribute('aria-hidden','true')
  }
  const cover=$('shoe').firstElementChild.cloneNode(true)
  cover.style.cssText='position:absolute;inset:0;width:100%;height:100%'
  if(faceUp)card.append(cover)
  card.style.zIndex=2
  dealerHands.start()
  const source=dealerHands.center($('shoe')),end=dealerHands.center(card)
  const shoeMatrix=new DOMMatrixReadOnly(getComputedStyle($('shoe')).transform)
  const scale=Math.hypot(shoeMatrix.a,shoeMatrix.b)*$('shoe').offsetWidth/end.width
  const size=Math.min(end.width*1.02,dealerHands.width*.2)
  const table=dealerHands.width
  let sounded=false
  await dealerHands.play(atShoe?560:675,t=>{
   const reach=atShoe?1:ease(t,0,.21),pull=atShoe?.05:.21
   const move=ease(t,pull,.86),returning=ease(t,.65,1)
   const arc=Math.sin(move*Math.PI)
   const x=(source.x-end.x)*(1-move)+size*arc*.33
   const y=(source.y-end.y)*(1-move)+size*arc*(cards===dealer?.48:-.18)
   const flip=faceUp?ease(move,.08,.74):1
   const factor=scale+(1-scale)*move+.09*arc
   if(!sounded&&t>=pull){sounded=true;cardSound()}
   if(flip>=.5&&card.hasAttribute('aria-hidden')){
    caption.textContent=nextCount
    card.removeAttribute('aria-hidden')
   }
   cover.style.display=flip>=.5?'none':'grid'
   card.style.transform=`translate(${x}px,${y}px) rotate(${13*(1-move)-arc*11}deg) rotateY(${(flip<.5?-flip:1-flip)*180}deg) scale(${factor})`
   const homeY=another?source.y:-size*.68
   const carryY=end.y+y-end.width*move*.19
   dealerHands.hand({
    x:end.x+x+(source.x-end.x-x)*returning+size*.13*arc,
    y:(carryY+(homeY-carryY)*returning)*reach-size*.6*(1-reach),
    angle:-.76+move*(cards===dealer?1.57:1.2)*(1-returning),
    grip:.16+.39*ease(t,pull-.08,pull+.08)*(1-returning),
    spread:.16+.45*returning,
    shoulder:table*.67,size
   })
  })
  cover.remove()
  caption.textContent=nextCount
  card.removeAttribute('aria-hidden')
  card.style.transform=card.style.zIndex=''
 }
 async function reveal(){
  if(fast||!Table.animate){
   hidden=false;render()
   if(!fast)cardSound(true)
   return pause(30)
  }
  dealerHands.start()
  let card=$('house').querySelector('.bjcard:last-child')
  const {x,y,width}=dealerHands.center(card)
  const size=Math.min(width,dealerHands.width*.2)
  await dealerHands.play(630,t=>{
   const reach=ease(t,0,.31)-ease(t,.68,1)
   const turn=ease(t,.3,.72)
   if(hidden&&turn>=.5){
    hidden=false;render();cardSound(true)
    card=$('house').querySelector('.bjcard:last-child')
   }
   const lift=Math.sin(Math.PI*turn)
   card.style.transform=`translateY(${-lift*width*.16}px) rotateY(${180*(hidden?-turn:1-turn)}deg)`
   dealerHands.hand({x:x+width*(.4-.8*turn),y:(y-lift*width*.16)*reach-size*.65*(1-reach),
     angle:.5+.27*turn,size,grip:.15+.67*lift,spread:.25})
  })
  hidden=false;render()
 }
 async function finish(){
  lock()
  tell('Dealer reveals')
  await reveal()
  const natural=hands.length===1&&hands[0].cards.length===2&&score(hands[0].cards)===21
  if(!natural&&hands.some(h=>score(h.cards)<=21)){
   while(score(dealer)<17){tell('Dealer draws');await draw(dealer)}
  }
  const d=score(dealer)
  let payout=0
  for(const h of hands){
   const p=score(h.cards)
   if(p>21) h.result='Bust'
   else if(natural&&d!==21){payout+=2.5*h.stake;h.result='Blackjack'}
   else if(p>d||d>21){payout+=2*h.stake;h.result='Win'}
   else if(p===d){payout+=h.stake;h.result='Push'}
   else h.result='Lost'
  }
  if(payout) Table.credit(payout)
  const net=payout-total()
  tell(net>0?(natural?'Blackjack!  +':'You win  +')+money(net):net<0?(d===21&&dealer.length===2?'Dealer blackjack':'Round lost')+'  −'+money(-net):hands.every(h=>h.result==='Push')?'Push · Bet returned':'Break even')
  phase='bet'
  if(bet>Table.cash()){bet=0;chips.length=0}
  render()
  if(net>0){
   $('bjprize').textContent=(natural?'Blackjack! ':'Win ')+'+'+money(net)
   Table.win(net,natural||net>bet)
  }
 }
 async function next(){
  const h=hands[turn]
  if(h.cards.length===1) await draw(h.cards)
  if(score(h.cards)>=21||h.doubled||(hands.length>1&&h.cards[0].rank===1)) return advance()
  phase='play'
  tell(hands.length===1?'Your move':'Play hand '+(turn+1))
  render()
 }
 async function advance(){
  turn++
  if(turn===hands.length) return finish()
  return next()
 }
 $('deal').onclick=async()=>{
  if(phase!=='bet'||!bet||!Table.pay(bet)) return
  $('bjprize').textContent=''
  dealer=[];hidden=true;turn=0;hands=[hand(bet)]
  lock();shuffle();tell('Dealing…');Table.click()
  for(let i=0;i<2;i++){
   await draw(hands[0].cards,i===1,true)
   await draw(dealer,true,i===0)
  }
  if(score(dealer)===21) return finish()
  await next()
 }
 $('hit').onclick=async()=>{
  if(phase!=='play')return
  lock();await draw(hands[turn].cards);await next()
 }
 $('stand').onclick=()=>{
  if(phase!=='play')return
  lock();Table.click();advance()
 }
 $('double').onclick=async()=>{
  const h=hands[turn]
  if(phase!=='play'||h.cards.length!==2||!Table.pay(h.stake))return
  lock();Table.click();h.doubled=true;h.stake*=2
  tell('Double down');await draw(h.cards);await advance()
 }
 $('split').onclick=async()=>{
  if(phase!=='play'||!canSplit()||!Table.pay(bet))return
  lock();Table.click();hands.push(hand(bet,[hands[0].cards.pop()]))
  tell('Split pair');render();await pause(300);await next()
 }
 function changeBet(value){
  if(phase!=='bet')return
  if(value>Table.cash()) return tell('Bet exceeds your balance')
  $('bjprize').textContent=''
  if(!value)chips.length=0
  bet=value;hands=[];dealer=[]
  tell(bet?'Add chips or deal':'Choose chips to place your bet')
  render()
 }
 $('clearbet').onclick=()=>{Table.click();changeBet(0)}
 $('shoe').innerHTML=cardArt(null,true)
 const values=[1,5,10,25,100]
 function undo(i){
  if(phase!=='bet'||i<0)return
  const [amount]=chips.splice(i,1)
  Table.click();changeBet(bet-amount)
 }
 $('undobet').onclick=()=>undo(chips.length-1)
 Table.onUndo($('wager'),()=>undo(chips.length-1))
 Table.onUndo($('players'),()=>undo(chips.length-1))
 Table.chips(values,v=>{
  if(phase==='bet'&&bet+v<=Table.cash())chips.push(v)
  changeBet(bet+v)
 })
 Array.from($('chips').children).forEach((el,i)=>Table.onUndo(el,()=>undo(chips.lastIndexOf(values[i]))))
 addEventListener('balancechange',()=>phase==='bet'&&bet>Table.cash()?changeBet(0):buttons())
 addEventListener('resize',fit)
 changeBet(0)
})()

