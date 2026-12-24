(() => {
 const $ = id => document.getElementById(id)
 const money = n => n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:Number.isInteger(n)?0:2})
 const dealerHands=new DealerHands($('felt'))
 const {ease,sweep}=DealerHands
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
 const tell=(message,status=message)=>{
  Table.say(message)
  $('bjstatus').dataset.call=message
  $('bjstatus').textContent=status
 }
 let deck, dealer=[], hands=[], turn=0, phase='bet', bet=0, hidden=true,lastResult=''
 let auto=false,autoTimer,acting=false
 const perfect=$('autoPerfect')
 const fastButton=document.querySelector('.dealer-bar .fast')
 perfect.after(fastButton)
 function stopAuto(){
  clearTimeout(autoTimer)
  auto=false
 }
 perfect.onclick=()=>{
  if(auto){stopAuto();buttons();return}
  if(phase==='bet'&&!$('deal').disabled){
   auto=true
   $('deal').click()
   if(phase==='bet'){stopAuto();buttons()}
  }else if(phase==='play'){
   auto=true
   buttons()
  }
 }
 $('actions').addEventListener('click',()=>{if(!acting)stopAuto()},true)
 function pauseAuto(){
  if(auto){stopAuto();buttons()}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseAuto()})
 addEventListener('pagehide',pauseAuto)
 $('rules').addEventListener('beforetoggle',e=>{if(e.newState==='open')pauseAuto()})
 fastButton.setAttribute('aria-label','Skip card animation')

 // Paper sliding against the felt, followed by the tap of a card corner.
 function cardSound(flip=false,landing){
  const ctx=Table.audio()
  if(!ctx) return
  const t=ctx.currentTime, length=flip?.18:.115
  const tap=t+(landing??length)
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
  osc.frequency.setValueAtTime(flip?550:365,tap)
  osc.frequency.exponentialRampToValueAtTime(98,tap+.052)
  env.gain.setValueAtTime(.17,tap)
  env.gain.exponentialRampToValueAtTime(.001,tap+.06)
  osc.connect(env).connect(Table.output)
  osc.start(tap);osc.stop(tap+.07)
 }

 function shuffle(){
  deck=Array.from({length:312},(_,i)=>({suit:Math.floor(i/13)%4,rank:i%13+1}))
  for(let i=deck.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
 }
 const score=cards=>BlackjackStrategy.value(cards).total
 const hand=(stake,cards=[])=>({stake,cards})
 const total=()=>hands.reduce((n,h)=>n+h.stake,0)
 // The review holds only snapshots from this table’s most recent round.
 const steps=[]
 function remember(action){
  const house=dealer.map((card,i)=>hidden&&i===1?null:card)
  const players=hands.map(h=>({cards:h.cards.slice(),stake:h.stake,result:h.result}))
  steps.push({action,house,players})
 }
 function review(index){
  const {action,house,players}=steps[index],panel=$('reviewTable')
  const row=(label,cards,detail='')=>{
   const shown=cards.filter(Boolean)
   const total=shown.length?' · '+score(shown):''
   return '<section><strong>'+label+total+detail+'</strong><div class="reviewCards">'+
    cards.map(c=>cardArt(c,!c)).join('')+'</div></section>'
  }
  panel.innerHTML='<h3>'+ (index+1)+' / '+steps.length+' · '+action+'</h3>'+row('Dealer',house)+
   players.map(({cards,stake,result},i)=>row(players.length===1?'You':'Hand '+(i+1),cards,
    ' · '+money(stake)+(result?' · '+result:''))).join('')
  $('reviewBack').disabled=index===0
  $('reviewEnd').disabled=$('reviewNext').disabled=index===steps.length-1
  $('reviewBack').onclick=()=>review(index-1)
  $('reviewNext').onclick=()=>review(index+1)
  $('reviewEnd').onclick=()=>review(steps.length-1)
 }
 $('lastHand').onclick=()=>{
  if(phase!=='bet'||!steps.length)return
  review(0)
  $('handReview').showModal()
 }
 const canSplit=()=>hands.length===1 && hands[0].cards.length===2 && hands[0].cards[0].rank===hands[0].cards[1].rank
 function renderHand(cards,i){
  const house=i===-1, playing=phase==='play'&&turn===i
  const {total:count,soft}=BlackjackStrategy.value(house&&hidden?cards.slice(0,1):cards)
  const result=house?'':hands[i]?.result
  const label=house?'Dealer':hands.length<2?'You':'Hand '+(i+1)
  const natural=result==='Blackjack'
  const drawn21=result&&hands.length===1&&count===21&&cards.length>2
  const points=natural?'Natural 21':drawn21?(cards.length===3?'Three':cards.length)+'-card 21':playing&&soft?'Soft '+count:count
  const description=[label,points||'',result|| (count>21?'Bust':'')].filter(Boolean).join(' · ')
  let art=cards.map((c,n)=>cardArt(c,house&&hidden&&n===1)).join('')
  if(!cards.length) {
   const chip=bet?'<div class="bjstake"><span>'+money(bet)+'</span></div>':'♠'
   art=house?(phase==='bet'?cardArt(null,true).repeat(2):'<div class="outline"></div>'):'<div class="outline">'+chip+'</div>'
  }
  const stake=!house&&hands.length>1?'<span class="splitStake">'+money(hands[i].stake)+'</span>':''
  const caption='<strong><span class="handScore">'+description+'</span>'+stake+'</strong>'
  return `<div class="bjhand ${playing?'active':''} ${natural?'winner natural':result==='Win'?'winner':''}">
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
  const betting=phase==='bet', h=hands[turn],cash=Table.cash()
  $('lastHand').hidden=!betting||!steps.length
  $('betbar').hidden=!betting
  $('actions').hidden=betting
  Table.lock(!betting)
  if(betting){
   const counts=new Map()
   for(const v of chips)counts.set(v,(counts.get(v)||0)+1)
   Array.from($('chips').children).forEach((chip,i)=>{
    const count=counts.get(values[i])
    if(count){
     chip.dataset.count=count
     chip.setAttribute('aria-description',count+' in your bet. Press Delete to remove one.')
    }else{
     delete chip.dataset.count
     chip.removeAttribute('aria-description')
    }
   })
  }
  if(phase!=='busy')fast=false
  Table.skip(phase==='busy'&&!fast?skip:null)
  clearTimeout(autoTimer)
  if(betting)stopAuto()
  $('hints').hidden=auto
  perfect.hidden=!auto&&!fastButton.hidden
  perfect.disabled=!auto&&(betting?(!bet||bet>Math.min(cash,Table.maxBet)):phase!=='play')
  perfect.setAttribute('aria-pressed',auto)
  perfect.textContent=auto?'Stop':'Auto Play Perfect'
  perfect.title=auto?'Resume manual play':'Play one round, including affordable doubles and splits'
  $('undobet').disabled=$('clearbet').disabled=!bet
  $('deal').textContent=bet?'Deal '+money(bet):'Deal'
  $('deal').disabled=!bet||bet>Math.min(cash,Table.maxBet)
  $('hit').disabled=$('stand').disabled=phase!=='play'
  $('double').disabled=phase!=='play'||h.cards.length!==2||h.stake>cash
  $('split').disabled=phase!=='play'||!canSplit()||h.stake>cash
  $('wager').textContent=(betting?'Bet ':'In play ')+money(betting?bet:total())
  const move=BlackjackGuide.update(phase==='play'?{
   cards:h.cards,upcard:dealer[0],
   double:!$('double').disabled,split:!$('split').disabled,
   doubleAfterSplit:cash>=2*h.stake
  }:null,auto)
  if(move){
   tell(hands.length>1?'Play hand '+(turn+1):'Your move','')
   if(auto)autoTimer=setTimeout(()=>{
    if(!auto||phase!=='play'||hands[turn]!==h)return
    if(document.hidden||$('rules').open||$(move).disabled){pauseAuto();return}
    acting=true
    try{$(move).click()}finally{acting=false}
    if(phase==='play')pauseAuto()
   },520)
  }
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
  const row=()=>cards===dealer?$('house'):$('players').children[hands.findIndex(h=>h.cards===cards)]
  const previousPositions=!fast&&Table.animate&&cards.length?
   Array.from(row().querySelectorAll('.bjcard'),el=>el.getBoundingClientRect().left):[]
  cards.push(deck.pop())
  if(hands.length===2||cards.length>2){
   const label=hands.length===2?'Hand '+(turn+1)+' · ':''
   remember(cards===dealer?'Dealer draws':label+(hands[turn].doubled?'Double':cards.length===2?'Split draw':'Hit'))
  }
  render()
  if(fast||!Table.animate){
   if(!fast)cardSound()
   return pause(35)
  }
  const target=row()
  const card=target.querySelector('.bjcard:last-child')
  const neighbors=Array.from(target.querySelectorAll('.bjcard')).slice(0,-1)
   .map((el,i)=>({el,dx:previousPositions[i]-el.getBoundingClientRect().left}))
  const faceUp=!card.classList.contains('back')
  const caption=target.querySelector('.handScore')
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
  const sheen=document.createElement('i')
  sheen.className='card-sheen'
  card.append(sheen)
  card.style.zIndex=2
  dealerHands.start()
  const source=dealerHands.center($('shoe')),end=dealerHands.center(card)
  const shoeMatrix=new DOMMatrixReadOnly(getComputedStyle($('shoe')).transform)
  const shoeWidth=$('shoe').offsetWidth
  const shoeAngle=Math.atan2(shoeMatrix.b,shoeMatrix.a)*180/Math.PI
  const scale=Math.hypot(shoeMatrix.a,shoeMatrix.b)*shoeWidth/end.width
  const size=Math.min(end.width*1.13,dealerHands.width*.213)
  const table=dealerHands.width
  // Return to the identical point on the next card in the tilted shoe.
  const homeX=source.x-(.22*shoeMatrix.a+.44*shoeMatrix.c)*shoeWidth
  const homeY=another?source.y-(.22*shoeMatrix.b+.44*shoeMatrix.d)*shoeWidth:-size*.83
  let sounded=false
  // The flick and return overlap. Turn early so the rank remains visible
  // while the card glides to a stop and the other cards make room.
  const approach=atShoe?0:80,duration=approach+390
  await dealerHands.play(duration,t=>{
   const ms=duration*t-approach
   const reach=atShoe?1:sweep(ms,-approach,0)
   const move=sweep(ms,34,288),returning=sweep(ms,187,390)
   const grip=ease(ms,0,34)*(1-ease(ms,158,222))
   for(const {el,dx} of neighbors)el.style.transform='translateX('+dx*(1-sweep(ms,66,252))+'px)'
   const arc=Math.sin(move*Math.PI)
   const x=(source.x-end.x)*(1-move)+size*arc*.27
   const y=(source.y-end.y)*(1-move)+size*arc*(cards===dealer?.72:-.10)
   const flip=faceUp?ease(ms,44,180):1
   const factor=scale+(1-scale)*move+.095*arc
   const rotation=shoeAngle*(1-move)-arc*13,rad=rotation*Math.PI/180
   const turn=(flip<.5?-flip:1-flip)*Math.PI
   const width=end.width*factor
   const lift=Math.sin(Math.PI*flip)*.64+arc*.36
   if(!sounded&&ms>=34){sounded=true;cardSound(false,Math.max(0,264-ms)/1000)}
   if(flip>=.5&&card.hasAttribute('aria-hidden')){
    caption.textContent=nextCount
    caption.classList.add('counted')
    card.removeAttribute('aria-hidden')
   }
   cover.style.display=flip>=.5?'none':'grid'
   sheen.style.opacity=lift*.69
   sheen.style.backgroundPosition=(100-100*move)+'% 0'
   card.style.transform=`translate(${x}px,${y}px) rotate(${rotation}deg) rotateY(${turn}rad) scale(${factor})`
   card.style.boxShadow=`0 ${4+16*lift}px ${6+18*lift}px #17051680,0 1px 1px #30202199`
   // Grip a fixed point near the leading corner. Project it through the
   // same flip and yaw as the card so it doesn't slide in the fingers.
   const px=-.22*width*(faceUp?Math.cos(flip*Math.PI):1)
   const py=-.44*width
   const cx=end.x+x,cy=end.y+y
   const fingerX=cx+px*Math.cos(rad)-py*Math.sin(rad)
   const fingerY=cy+py*Math.cos(rad)+px*Math.sin(rad)
   const handX=fingerX+(homeX-fingerX)*returning
   const handY=(fingerY+(homeY-fingerY)*returning)*reach-size*.83*(1-reach)
   dealerHands.hand({
    x:handX,y:handY,size,mode:'card',grip,
    angle:-.76+(cards===dealer?1.37:1.14)*ease(move,0,.81)*(1-returning),
    pitch:-.09+.17*lift,roll:.14-.58*Math.sin(flip*Math.PI)+.11*Math.sin(Math.PI*returning),
    spread:.25+.36*Math.sin(returning*Math.PI),shoulder:table*.67,
    object:{dx:cx-handX,dy:cy-handY,width:width*Math.cos(turn),height:width*1.4,rotation:rad}
   })
  })
  for(const {el} of neighbors)el.style.transform=''
  sheen.remove()
  cover.remove()
  caption.textContent=nextCount
  card.removeAttribute('aria-hidden')
  card.style.transform=card.style.zIndex=card.style.boxShadow=''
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
  const size=Math.min(width*1.1,dealerHands.width*.213)
  await dealerHands.play(475,t=>{
   const reach=sweep(t,0,.26)-sweep(t,.69,1)
   const turn=ease(t,.244,.738)
   if(hidden&&turn>=.5){
    hidden=false;render();cardSound(true,.11)
    card=$('house').querySelector('.bjcard:last-child')
   }
   const lift=Math.sin(Math.PI*turn)
   const dx=-width*.39*Math.cos(turn*Math.PI),dy=-lift*width*.16
   card.style.transform=`perspective(840px) translateY(${dy}px) rotateY(${180*(hidden?-turn:1-turn)}deg) rotateZ(${lift*-3}deg)`
   card.style.boxShadow=`0 ${4+12*lift}px ${7+14*lift}px #16061599`
   const handY=(y+dy-width*.1)*reach-size*.72*(1-reach)
   dealerHands.hand({x:x+dx,y:handY,mode:'card',
     angle:.69-.66*turn,size,grip:ease(t,.15,.3)-ease(t,.7,.83),spread:.25,
     roll:-.43+.93*turn,pitch:-.10+.14*lift,
     object:{dx:-dx,dy:y+dy-handY,width:width*Math.abs(Math.cos(turn*Math.PI)),height:width*1.4}})
  })
  hidden=false;render()
 }
 const change=value=>value>0?'+'+money(value):value<0?'−'+money(-value):'Even'
 function resultCall(d,net,natural){
  if(hands.length>1){
   const parts=hands.map((h,i)=>{
    const delta=h.result==='Win'?h.stake:h.result==='Push'?0:-h.stake
    return 'Hand '+(i+1)+' '+(delta?change(delta):'push')
   })
   return parts.join(' · ')+' · '+(net?'Net '+change(net):'Break even')
  }
  const h=hands[0],p=score(h.cards)
  if(natural)return net?'Blackjack on your first two cards. '+change(net):'Two blackjacks. Your bet returns.'
  if(h.result==='Push')return 'Both hands have '+p+'. Your bet returns.'
  const reason=h.result==='Bust'?'You bust on '+p:d>21?'Dealer busts on '+d:
   d===21&&dealer.length===2?'Dealer blackjack':net>0?'Your '+p+' beats '+d:'Dealer’s '+d+' beats '+p
  return (h.doubled?'Doubled · ':'')+reason+' · '+change(net)
 }
 async function finish(){
  lock()
  tell('Dealer reveals')
  await reveal()
  remember('Dealer reveals')
  const natural=hands.length===1&&hands[0].cards.length===2&&score(hands[0].cards)===21
  if(!natural&&hands.some(h=>score(h.cards)<=21)){
   while(score(dealer)<17){tell('Dealer draws');await draw(dealer)}
  }
  const d=score(dealer)
  let payout=0
  for(const h of hands){
   const p=score(h.cards)
   if(p>21) h.result='Bust'
   else if(natural&&d!==21){payout+=Fair.cents((1+Fair.blackjack)*h.stake*100)/100;h.result='Blackjack'}
   else if(p>d||d>21){payout+=2*h.stake;h.result='Win'}
   else if(p===d){payout+=h.stake;h.result='Push'}
   else h.result='Lost'
  }
  if(payout) Table.credit(payout)
  const net=Math.round((payout-total())*100)/100
  remember('Result')
  $('reviewNet').textContent='Staked '+money(total())+' · Returned '+money(payout)+' · Net '+change(net)
  lastResult='Last hand · '+hands.map(h=>score(h.cards)).join(' / ')+' vs '+d+' · '+change(net)
  tell(resultCall(d,net,natural),net>0?(natural?'Blackjack!  +':'You win  +')+money(net):net<0?(d===21&&dealer.length===2?'Dealer blackjack':'Round lost')+'  −'+money(-net):hands.every(h=>h.result==='Push')?'Push · Bet returned':'Break even')
  phase='bet'
  if(bet>Math.min(Table.cash(),Table.maxBet)){bet=0;chips.length=0}
  render()
  if(net>0){
   $('bjprize').textContent=(natural?'Blackjack! ':'Win ')+'+'+money(net)
   if(natural&&!fast)Table.sparks($('players').querySelector('.natural .handScore'),'natural')
   Table.win(net,natural||net>bet)
  }
 }
 async function next(){
  const h=hands[turn]
  if(h.cards.length===1) await draw(h.cards)
  if(score(h.cards)>=21||h.doubled||(hands.length>1&&h.cards[0].rank===1)) return advance()
  phase='play'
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
  $('bjprize').classList.remove('lastRound')
  $('wager').removeAttribute('aria-description')
  dealer=[];hidden=true;turn=0;hands=[hand(bet)]
  steps.length=0
  lock();shuffle();tell('Dealing…');Table.click()
  for(let i=0;i<2;i++){
   await draw(hands[0].cards,i===1,true)
   await draw(dealer,true,i===0)
  }
  remember('Opening deal')
  if(score(dealer)===21) return finish()
  await next()
 }
 $('hit').onclick=async()=>{
  if(phase!=='play')return
  lock();tell('Drawing a card…');await draw(hands[turn].cards);await next()
 }
 $('stand').onclick=()=>{
  if(phase!=='play')return
  remember(hands.length===2?'Hand '+(turn+1)+' · Stand':'Stand')
  lock();tell('Stand');Table.click();advance()
 }
 $('double').onclick=async()=>{
  const h=hands[turn]
  if(phase!=='play'||h.cards.length!==2||!Table.matchStake(h.stake))return
  lock();Table.click();h.doubled=true;h.stake*=2
  tell('Double down');await draw(h.cards);await advance()
 }
 $('split').onclick=async()=>{
  if(phase!=='play'||!canSplit()||!Table.matchStake(bet))return
  lock();Table.click();hands.push(hand(bet,[hands[0].cards.pop()]))
  remember('Split')
  tell('Split pair');render();await pause(180);await next()
 }
 function changeBet(value){
  if(phase!=='bet')return
  if(value>Table.cash()) return tell('Bet exceeds your balance')
  $('bjprize').textContent=lastResult
  $('bjprize').classList.toggle('lastRound',!!lastResult)
  if(lastResult)$('wager').setAttribute('aria-description',lastResult)
  if(!value)chips.length=0
  bet=value;hands=[];dealer=[]
  const ready='Add chips or deal.'
  tell(bet?ready:'Choose chips to place your bet',
   bet?chips.length+(chips.length===1?' chip':' chips')+' · Right-click to remove one':'Right-click a chip to remove it')
  render()
 }
 $('clearbet').onclick=()=>{Table.click();changeBet(0)}
 $('shoe').innerHTML=cardArt(null,true)
 const values=Table.denominations
 function undo(i){
  if(phase!=='bet'||i<0)return
  const [amount]=chips.splice(i,1)
  Table.click();changeBet(bet-amount)
 }
 $('undobet').onclick=()=>undo(chips.length-1)
 Table.onUndo($('wager'),()=>undo(chips.length-1))
 Table.onUndo($('players'),()=>undo(chips.length-1))
 Table.chips(values,v=>{
  if(phase!=='bet'||!Table.canAdd(bet,v))return
  if(bet+v<=Table.cash())chips.push(v)
  changeBet(bet+v)
 })
 Array.from($('chips').children).forEach((el,i)=>Table.onUndo(el,()=>undo(chips.lastIndexOf(values[i]))))
 addEventListener('balancechange',()=>{
  if(phase==='bet'&&bet>Table.maxBet){changeBet(0);Table.cleared()}
  else if(phase==='bet'&&bet>Table.cash())changeBet(0)
  else buttons()
 })
 addEventListener('resize',fit)
 changeBet(0)
})()

