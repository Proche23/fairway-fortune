(()=>{
 const $=id=>document.getElementById(id)
 const money=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:Number.isInteger(n)?0:2})
 const signed=n=>n>0?'+'+money(n):n<0?'−'+money(-n):money(0)
 const names={player:'Player',tie:'Tie',banker:'Banker'}
 const spots=[...document.querySelectorAll('#spots button')]
 const hands=new DealerHands($('felt'))
 const {ease,sweep}=DealerHands
 const point=card=>card.rank>=10?0:card.rank
 const score=cards=>cards.reduce((sum,c)=>sum+point(c),0)%10
 const total=chips=>chips.reduce((sum,[,value])=>sum+value,0)
 const at=(chips,id)=>total(chips.filter(([spot])=>spot===id))
 const values=Table.denominations
 const key='slotHub.baccarat.history.1'
 let history=[],chips=[],round=null,active=null,skip=false
 let reveal=null,flipAnimation=null
 const turnKey='slotHub.baccarat.turn'
 const turnOption=append($('trail'),'label','','turnOption')
 const manual=document.createElement('input')
 manual.type='checkbox'
 turnOption.append(manual,'Turn last card')
 turnOption.title='Drag across the last card to peek or click to turn it. It turns automatically after four seconds.'
 const turnSide=append($('trail'),'select')
 turnSide.id='turnSide'
 turnSide.setAttribute('aria-label','Which card to turn last')
 turnSide.add(new Option('Last dealt',''))
 turnSide.add(new Option('Player','player'))
 turnSide.add(new Option('Banker','banker'))
 $('rules').querySelectorAll('p')[1].append(' With Turn last card on, choose the last card dealt or the final card of Player or Banker. That card stays face down until the deal is complete. Drag to peek, click or press Reveal. The card turns automatically after four seconds. Your choice only changes the reveal.')
 try{
  manual.checked=sessionStorage.getItem(turnKey)==='on'
  const saved=sessionStorage.getItem(turnKey+'.side')
  if(saved==='player'||saved==='banker')turnSide.value=saved
 }catch{}
 turnSide.hidden=!manual.checked
 manual.onchange=()=>{
  turnSide.hidden=!manual.checked
  try{sessionStorage.setItem(turnKey,manual.checked?'on':'off')}catch{}
  if(!round)Table.say(manual.checked?turnOption.title:'The dealer turns every card automatically.')
 }
 turnSide.onchange=()=>{
  try{sessionStorage.setItem(turnKey+'.side',turnSide.value)}catch{}
  Table.sparks(turnSide,'ui')
  Table.click()
 }
 try{
  const records=JSON.parse(sessionStorage.getItem(key))
  if(Array.isArray(records))history=records.slice(0,8)
 }catch{}

 // Take cards uniformly from a fresh eight-deck shoe without replacement.
 function shoe(){
  const deck=Array.from({length:416},(_,i)=>i%52)
  return ()=>{
   const i=Math.floor(Math.random()*deck.length)
   const chosen=deck[i]
   deck[i]=deck.at(-1)
   deck.pop()
   return {rank:chosen%13+1,suit:Math.floor(chosen/13)}
  }
 }
 function bankerDraws(bank,third){
  if(third===null)return bank<=5
  if(bank<3)return true
  if(bank===3)return third!==8
  if(bank===4)return third>=2&&third<=7
  if(bank===5)return third>=4&&third<=7
  return bank===6&&(third===6||third===7)
 }
 function dealRound(take,bets){
  const player=[],banker=[]
  for(let i=0;i<2;i++){player.push(take());banker.push(take())}
  const natural=score(player)>=8||score(banker)>=8
  if(!natural){
   if(score(player)<=5)player.push(take())
   if(bankerDraws(score(banker),player[2]?point(player[2]):null))banker.push(take())
  }
  const p=score(player),b=score(banker)
  const winner=p===b?'tie':p>b?'player':'banker'
  // Stakes are whole play dollars. Settle all payouts in integer cents.
  const returns={player:0,banker:0,tie:0}
  if(winner==='tie'){
   returns.player=at(bets,'player')*100
   returns.banker=at(bets,'banker')*100
  }
  returns[winner]=Fair.cents(at(bets,winner)*100*(1+Fair.baccarat[winner]))
  const paid=returns.player+returns.banker+returns.tie
  return {player,banker,natural,winner,bets,returns,paid:paid/100,net:(paid-total(bets)*100)/100}
 }
 function headline(r){
  const p=score(r.player),b=score(r.banker)
  return r.winner==='tie'?'Tie · '+p+' to '+b:names[r.winner]+' wins · '+Math.max(p,b)+' to '+Math.min(p,b)
 }
 function drawNote(r){
  const p=score(r.player.slice(0,2)),b=score(r.banker.slice(0,2))
  if(r.natural)return 'Natural '+Math.max(p,b)+'. Both hands stop after two cards.'
  function describe(id,before){
   const hand=r[id]
   if(!hand[2])return names[id]+' stands on '+before+'.'
   const card=['','A','2','3','4','5','6','7','8','9','10','J','Q','K'][hand[2].rank]
   return names[id]+' draws '+card+' on '+before+' for '+score(hand)+'.'
  }
  return describe('player',p)+' '+describe('banker',b)
 }
 function report(title,detail,state=''){
  $('result').dataset.state=state
  $('outcome').textContent=title
  $('detail').textContent=detail
 }
 function showCards(r){
  for(const id of ['player','banker']){
   const zone=$(id+'Cards')
   zone.classList.toggle('idle',!r)
   zone.closest('section').classList.toggle('won',!!r&&(r.winner===id||r.winner==='tie'))
   zone.innerHTML=r?r[id].map(c=>cardArt(c)).join(''):cardArt(null,true).repeat(2)
   $(id+'Total').textContent=r?score(r[id]):'–'
  }
 }
 // Preview all chips without sampling a cent or drawing from the shoe. Only
 // the winning spot can return a fractional cent, even on a three-way bet.
 const preview=TableCoach.panel('betDetails','Your possible returns')
 const outcomes=Object.keys(names)
 function amounts(id){
  const stake=total(chips),win=at(chips,id)
  const push=id==='tie'?stake-win:0
  const raw=win*100*(1+Fair.baccarat[id]),nearest=Math.round(raw)
  const fraction=Math.abs(nearest-raw)<1e-8?0:raw-Math.floor(raw)
  const paid=nearest+push*100,net=paid-stake*100
  const low=Math.floor(raw)+(push-stake)*100
  return {stake,win,push,fraction,paid,net,low,approx:fraction?'≈':''}
 }
 function explore(winner){
  const {body,show}=preview
  body.replaceChildren()
  const tabs=append(body,'div','','coachActions')
  const detail=append(body,'div','')
  detail.setAttribute('aria-live','polite')
  for(const id of outcomes){
   const tab=append(tabs,'button',names[id])
   tab.onclick=()=>select(id)
  }
  function select(id){
   Array.from(tabs.children).forEach((b,i)=>b.setAttribute('aria-pressed',outcomes[i]===id))
   const {stake,win,push,fraction,paid,net,low,approx}=amounts(id)
   detail.replaceChildren()
   const line=append(detail,'div','','coachLine')
   append(line,'strong',id==='tie'?'If the hands tie':'If '+names[id]+' wins')
   append(line,'strong',approx+signed(net/100)+' net',net>0?'coachGood':net<0?'coachBad':'')
   const table=append(detail,'table','')
   const head=table.createTHead().insertRow()
   for(const title of ['Bet','Stake','Result','Returned'])append(head,'th',title)
   const rows=table.createTBody()
   for(const spot of outcomes){
    const value=at(chips,spot)
    if(!value)continue
    const hit=id===spot,returned=!hit&&id==='tie'
    const row=rows.insertRow()
    append(row,'td',names[spot])
    append(row,'td',money(value))
    append(row,'td',hit?'Win':returned?'Push':'Loss',hit?'coachGood':returned?'':'coachBad')
    append(row,'td',hit?approx+money((paid-push*100)/100):money(returned?value:0))
   }
   const foot=table.createTFoot().insertRow()
   append(foot,'th','Total')
   append(foot,'td',money(stake))
   append(foot,'td','')
   append(foot,'td',approx+money(paid/100))
   const pushed=['player','banker'].filter(spot=>at(chips,spot)).map(spot=>names[spot])
   const note=push?pushed.join(' and ')+' '+(pushed.length===1?'returns':'return')+' '+money(push)+'. ':''
   const winText=win?names[id]+' pays about '+Number(Fair.baccarat[id].toFixed(3))+' to 1.':push?'':'No bet covers this outcome.'
   append(detail,'p',note+winText)
   if(fraction){
    const pct=n=>n<.0001?'<0.01%':n>.9999?'>99.99%':Number((n*100).toFixed(2))+'%'
    append(detail,'p','The payout falls between cents. For this outcome the net is '+signed(low/100)+' ('+pct(1-fraction)+') or '+signed((low+1)/100)+' ('+pct(fraction)+').','coachNote')
   }
  }
  select(winner)
  show()
 }
 const estimates=outcomes.map(id=>{
  const button=append($('netOptions'),'button','',id)
  button.setAttribute('aria-haspopup','dialog')
  append(button,'span',names[id])
  const amount=append(button,'strong','')
  button.onclick=()=>{if(!active&&chips.length)explore(id)}
  return {button,amount,id}
 })
 function previewBets(wager,available){
  const visible=!active&&wager>0&&wager<=available
  $('netPreview').hidden=!visible
  $('result').hidden=visible
  if(!visible)return
  $('netLabel').textContent='Net on '+money(wager)+' · Select an amount for details'
  for(const {button,amount,id} of estimates){
   const {net,approx}=amounts(id)
   amount.textContent=approx+signed(net/100)
   amount.className=net>0?'coachGood':net<0?'coachBad':''
   button.setAttribute('aria-label',names[id]+', '+(approx?'about ':'')+signed(net/100)+' net. View returns.')
  }
 }
 function controls(){
  const busy=!!active,available=Math.min(Table.cash(),Table.maxBet),wager=total(chips)
  previewBets(wager,available)
  manual.disabled=busy
  turnSide.disabled=busy
  $('stake').querySelector('strong').textContent=money(wager)
  $('deal').disabled=!busy&&(!wager||wager>available)
  $('deal').textContent=reveal?'Reveal':busy?'Skip':'Deal'
  $('undo').disabled=$('clear').disabled=busy||!wager
  const last=history.length?total(history[0].bets):0
  Table.doubleButton(wager,last,busy)
  $('repeat').disabled=busy||!!wager||!last||last>available
  $('repeat').title=last>Table.maxBet?'Last bet exceeds your $'+Table.maxBet+' maximum':'Put back the last round’s chips'
  for(const [button,next] of [[$('repeat'),last],[$('doubleBet'),2*(wager||last)]]){
   if(button.disabled)delete button.dataset.next
   else button.dataset.next=money(next)
  }
  $('history').disabled=busy
  Table.lock(busy)
  for(const spot of spots){
   const id=spot.dataset.id,value=at(chips,id),token=spot.querySelector('b')
   spot.disabled=busy
   spot.classList.toggle('won',round?.winner===id&&round.net>0)
   const backed=round&&at(round.bets,id)
   const returned=backed?money(round.returns[id]/100):''
   const pushed=backed&&round.winner==='tie'&&id!=='tie'
   spot.querySelector('em').textContent=backed?(pushed?'Push ':'Back ')+returned:''
   token.textContent=value?money(value):''
   const index=values.indexOf(value)
   token.style.setProperty('--chip-color',index<0?'#983251':$('chips').children[index].style.getPropertyValue('--ink'))
   const detail=backed?'Last bet '+money(backed)+(pushed?' pushed, ':', ')+returned+' returned.':money(value)+' on this spot.'
   spot.setAttribute('aria-label',names[id]+'. '+spot.querySelector('small').textContent+'. '+detail)
  }
 }
 function showResult(){
  const detail=round.net===0?(round.winner==='tie'?'Your bets were returned':'Broke even'):
    'Net '+signed(round.net)+' · Bet '+money(total(round.bets))+' · Returned '+money(round.paid)
  report(headline(round),detail,round.net>0?'gain':round.net<0?'loss':'even')
  if(round.net>0){
   const amount=document.createElement('b')
   amount.textContent='Net '+signed(round.net)
   $('detail').replaceChildren(amount,detail.slice(amount.textContent.length))
  }
  Table.say(drawNote(round))
 }
 function update(){
  const reset=!active&&total(chips)>Table.maxBet
  if(reset){chips=[];preview.dialog.close()}
  controls()
  if(active)return
  const wager=total(chips),available=Table.cash()
  if(wager>available){
   report('Bet exceeds balance',money(wager)+' bet · '+money(available)+' available','loss')
   return Table.say('Balance changed. Undo or clear chips before dealing.')
  }
  if(wager){
   report('Ready to deal',money(wager)+' bet · '+money(Math.min(available,Table.maxBet)-wager)+' left to bet')
   const tie=at(chips,'tie')
   Table.say(tie&&tie<wager?'On a tie, your Tie bet wins and the other chips come back.':
    tie?'The Tie bet pays only if the two totals match.':'On a tie, Player and Banker bets come back.')
  }else if(round)showResult()
  else{
   report('Closest to 9 wins','Only the last digit counts')
   Table.say('Pick a chip and bet on Player, Banker or Tie.')
  }
  if(!wager&&available<1)Table.say('Minimum bet is $1. Use Refresh Funds in the Hub to refill your balance.')
  if(reset)Table.cleared()
 }
 function edit(next){
  if(active)return
  const increase=total(next)-total(chips)
  if(increase>0&&(!Table.canAdd(total(chips),increase)||total(next)>Table.cash()))return
  if(round&&next.length){clearPrize();round=null;showCards(null)}
  chips=next
  Table.click()
  update()
 }
 function add(id){
  if(active)return
  const chip=Table.chip
  if(total(chips)+chip>Table.cash()){
   if(Table.cash()<1)return Table.say('Minimum bet is $1. Use Refresh Funds in the Hub to refill your balance.')
   return Table.say('Only '+money(Math.max(0,Table.cash()-total(chips)))+' available. Choose a smaller chip or remove a bet.')
  }
  edit([...chips,[id,chip]])
 }
 function remove(i){
  if(active||i<0)return
  edit(chips.filter((_,index)=>index!==i))
 }
 for(const spot of spots){
  const id=spot.dataset.id
  spot.onclick=()=>add(id)
  Table.onUndo(spot,()=>remove(chips.findLastIndex(([key])=>key===id)))
 }
 Table.chips(values,v=>{
  Table.say(money(v)+' chip selected. Choose Player, Banker or Tie.')
 })
 $('undo').onclick=()=>remove(chips.length-1)
 $('clear').onclick=()=>edit([])
 $('repeat').onclick=()=>{if(!chips.length&&history.length)edit(history[0].bets.slice())}
 $('doubleBet').onclick=()=>{
  const source=chips.length?chips:history[0]?.bets
  if(source?.length)edit(source.concat(source))
 }
 $('shoe').innerHTML=cardArt(null,true)
 $('tip').textContent='Right-click a bet to remove one chip.'

 // Short, local sounds follow the table's mute setting and master gain.
 const sources=new Set()
 function cue(name,gain,rate=1,delay=0){
  const src=window.PlayCues?.play(name,Table.audio(),Table.output,{gain,rate,delay})
  if(src){
   sources.add(src)
   src.addEventListener('ended',()=>sources.delete(src),{once:true})
  }
  return src
 }
 function silence(){
  for(const src of sources)src.stop()
  sources.clear()
 }

 // Turning a card only controls its presentation. The shoe and bets are
 // already resolved. Skip, timeout and pagehide all unblock the same wait.
 async function turnLast(face,back,id){
  const label=face.getAttribute('aria-label')
  $(id+'Total').textContent='?'
  face.removeAttribute('aria-hidden')
  face.setAttribute('role','button')
  face.setAttribute('aria-label','Turn last '+names[id]+' card')
  face.tabIndex=0
  face.classList.add('turnNow')
  report('Turn the '+names[id]+' card','Drag to peek · Click to reveal')
  Table.say('The '+names[id]+' card turns automatically in four seconds.')
  let drag=null,peeled=false,edge=90
  await new Promise(resolve=>{
   const timer=setTimeout(()=>reveal?.(),4000)
   reveal=()=>{clearTimeout(timer);reveal=null;resolve()}
   face.onclick=reveal
   face.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    drag={id:e.pointerId,x:e.clientX,width:face.getBoundingClientRect().width}
    face.setPointerCapture(e.pointerId)
   }
   face.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return
    const distance=e.clientX-drag.x
    if(!peeled&&Math.abs(distance)<4)return
    if(!peeled){
     Table.sparks(face,'peek')
     cue('card',.16,.89)
    }
    peeled=true
    const amount=Math.min(1,Math.abs(distance)/drag.width)
    edge=distance<0?90:-90
    back.style.transformOrigin=distance<0?'left center':'right center'
    back.style.transform='perspective(520px) rotateY('+edge*amount+'deg)'
    back.style.filter='brightness('+(1-amount*.42)+')'
   }
   face.onpointerup=e=>{if(e.pointerId===drag?.id&&peeled)reveal?.()}
   face.onpointercancel=()=>{
    drag=null
    peeled=false
    back.style.transform=back.style.filter=''
   }
   face.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();Table.sparks(face,'peek');reveal?.()}
   }
   $('deal').textContent='Reveal'
  })
  if(document.activeElement===face)$('deal').focus({preventScroll:true})
  face.onclick=face.onkeydown=null
  face.onpointerdown=face.onpointermove=face.onpointerup=face.onpointercancel=null
  face.removeAttribute('tabindex')
  face.setAttribute('role','img')
  face.setAttribute('aria-label',label)
  face.classList.remove('turnNow')
  if(skip)return
  $('deal').textContent='Skip'
  if(!Table.animate)return
  cue('card',.38,1.13)
  if(peeled){
   flipAnimation=back.animate([{transform:back.style.transform},{transform:'perspective(520px) rotateY('+edge+'deg)'}],
    {duration:130,easing:'ease-out'})
   await flipAnimation.finished
   flipAnimation=null
   back.style.display='none'
   return
  }
  for(const [from,to] of [[0,-90],[90,0]]){
   flipAnimation=face.animate([from,to].map(a=>({transform:'perspective(550px) rotateY('+a+'deg)'})),
    {duration:135,easing:from?'ease-out':'ease-in'})
   await flipAnimation.finished
   flipAnimation=null
   back.style.display='none'
   if(skip)return
  }
 }

 // Airy, high-frequency paper slide, then the low slap as the card lands.
 let noise
 function cardSound(landing){
  const ctx=Table.audio()
  if(!ctx)return
  if(cue('card',.37,.97+Math.random()*.09))return
  if(!noise){
   noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.22),ctx.sampleRate)
   const samples=noise.getChannelData(0)
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  }
  const start=ctx.currentTime
  for(const [offset,freq,level,length] of [[0,2200,.11,.14],[landing,580,.32,.047]]){
   const when=start+offset,src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
   src.buffer=noise
   filter.type='bandpass'
   filter.frequency.setValueAtTime(freq+Math.random()*180,when)
   filter.frequency.exponentialRampToValueAtTime(offset?210:5300,when+length)
   gain.gain.setValueAtTime(.0001,when)
   gain.gain.linearRampToValueAtTime(level,when+(offset?.003:.023))
   gain.gain.exponentialRampToValueAtTime(.0001,when+length)
   src.connect(filter).connect(gain).connect(Table.output)
   src.start(when)
   src.stop(when+length)
  }
 }
 async function slide(r,id,index,first,last,turn){
  const zone=$(id+'Cards')
  const card=r[id][index]
  let revealed=false
  function visible(){
   if(revealed||active!==r)return
   revealed=true
   const badge=$(id+'Total')
   badge.textContent=score(r[id].slice(0,index+1))
   if(!skip&&Table.animate){
    badge.animate([{transform:'scale(.87)'},{transform:'scale(1.15)',offset:.42},{transform:'none'}],{duration:216})
    if(index>0)cue('pluck',.16,index===2?1.5:id==='player'?1:1.25)
   }
  }
  const neighbors=!skip&&Table.animate?Array.from(zone.children,el=>({el,left:el.getBoundingClientRect().left})):[]
  zone.insertAdjacentHTML('beforeend',cardArt(card))
  const face=zone.lastElementChild
  // Keep the chosen hand’s last card covered, even when the other side draws next.
  function keepCovered(back){
   face.setAttribute('aria-hidden','true')
   $(id+'Total').textContent='?'
   return async()=>{
    await turnLast(face,back,id)
    back.remove()
    visible()
    if(!skip&&!Table.animate)cardSound(.04)
   }
  }
  if(skip||!Table.animate){
   if(turn&&!skip){
    const back=$('shoe').firstElementChild.cloneNode(true)
    face.append(back)
    return keepCovered(back)
   }
   visible()
   if(!skip&&last)cardSound(.04)
   return
  }
  const back=$('shoe').firstElementChild.cloneNode(true)
  face.append(back)
  for(const item of neighbors)item.dx=item.left-item.el.getBoundingClientRect().left
  face.style.zIndex=2
  face.setAttribute('aria-hidden','true')
  hands.start()
  const src=hands.center($('shoe')),end=hands.center(face)
  const matrix=new DOMMatrixReadOnly(getComputedStyle($('shoe')).transform)
  const baseWidth=$('shoe').offsetWidth
  const scale=Math.hypot(matrix.a,matrix.b)*baseWidth/end.width
  const yaw=Math.atan2(matrix.b,matrix.a)
  const homeX=src.x-(.22*matrix.a+.44*matrix.c)*baseWidth
  const homeY=src.y-(.22*matrix.b+.44*matrix.d)*baseWidth
  const size=Math.min(end.width*1.12,hands.width*.20)
  const side=id==='player'?-1:1
  const lead=first?75:0,duration=lead+(last&&!turn?410:365)
  let sounded=false
  await hands.play(duration,t=>{
   const ms=t*duration-lead
   const reach=first?sweep(ms,-lead,0):1
   const move=sweep(ms,29,265),release=sweep(ms,190,365)
   for(const {el,dx} of neighbors)el.style.transform='translateX('+dx*(1-sweep(ms,0,230))+'px)'
   const flip=turn?0:last?ease(ms,114,291):ease(ms,36,179)
   const rotation=(flip<.5?-flip:1-flip)*Math.PI
   const angle=yaw*(1-move)+side*.12*Math.sin(move*Math.PI)
   const x=(src.x-end.x)*(1-move)+side*size*.15*Math.sin(move*Math.PI)
   const y=(src.y-end.y)*(1-move)+.21*size*Math.sin(move*Math.PI)
   const factor=scale+(1-scale)*move+.09*Math.sin(move*Math.PI)
   const width=end.width*factor
   if(ms>=27&&!sounded){cardSound(Math.max(0,250-ms)/1000);sounded=true}
   if(flip>=.5&&face.hasAttribute('aria-hidden')){
    face.removeAttribute('aria-hidden')
    back.style.display='none'
    visible()
   }
   face.style.transform='translate('+x+'px,'+y+'px) rotate('+angle+'rad) rotateY('+rotation+'rad) scale('+factor+')'
   // Grip the same corner through the turn and release before returning.
   const dx=-.22*width*Math.cos(flip*Math.PI),dy=-.44*width
   const cx=end.x+x,cy=end.y+y
   const tipX=cx+dx*Math.cos(angle)-dy*Math.sin(angle)
   const tipY=cy+dx*Math.sin(angle)+dy*Math.cos(angle)
   const hx=tipX+(homeX-tipX)*release
   const hy=(tipY+((last?-size:homeY)-tipY)*release)*reach-(1-reach)*size
   hands.hand({x:hx,y:hy,size,mode:'card',grip:ease(ms,0,29)*(1-ease(ms,156,215)),
    angle:-.63+(.82+side*.22)*ease(move,0,.8)*(1-release),
    pitch:-.1+.15*Math.sin(flip*Math.PI),roll:.12-.61*Math.sin(flip*Math.PI),
    spread:.23+.31*Math.sin(release*Math.PI),shoulder:hands.width*.59,
    object:{dx:cx-hx,dy:cy-hy,width:width*Math.abs(Math.cos(rotation)),height:width*1.4,rotation:angle}
   })
  })
  for(const {el} of neighbors)el.style.transform=''
  face.style.zIndex=face.style.transform=''
  if(turn&&!skip&&active===r)return keepCovered(back)
  back.remove()
  face.removeAttribute('aria-hidden')
  visible()
 }
 // Constellations start at actual card edges. The bronze chips travel from
 // the paid spot to the play balance, independently of settlement.
 let particles,cleanup
 function clearPrize(){
  silence()
  clearTimeout(cleanup)
  particles?.remove()
  delete $('felt').dataset.paid
  delete $('felt').dataset.burst
  document.body.style.removeProperty('--bac-award-y')
 }
 function glints(zone){
  const box=zone.firstElementChild.getBoundingClientRect(),end=zone.lastElementChild.getBoundingClientRect()
  const cx=(box.left+end.right)/2,cy=box.top+box.height/2
  const rx=(end.right-box.left)/2,ry=box.height/2
  for(let i=0;i<24;i++){
   const angle=(i+Math.random()*.75)*Math.PI/12,dx=Math.cos(angle),dy=Math.sin(angle)
   const length=1/Math.max(Math.abs(dx/rx),Math.abs(dy/ry))
   const dist=ry*(.48+Math.random()*1.1)
   const el=append(particles,'i','',i%3===0?'star':'shard')
   el.style.left=(cx+dx*length)+'px'
   el.style.top=(cy+dy*length)+'px'
   el.animate([
    {opacity:0,transform:'scale(.2)'},
    {opacity:1,offset:.22},
    {transform:'translate('+dx*dist*.76+'px,'+(dy*dist*.76-10)+'px) rotate(130deg) scale(1.1)',offset:.52},
    {opacity:0,transform:'translate('+dx*dist+'px,'+(dy*dist+12)+'px) rotate(260deg) scale(.15)'}
   ],{duration:580+Math.random()*365,delay:i%5*43,easing:'ease-out',fill:'both'})
  }
 }
 function collect(id){
  const bet=spots.find(s=>s.dataset.id===id).getBoundingClientRect()
  const purse=document.querySelector('.table-header .purse b').getBoundingClientRect()
  const x=bet.left+bet.width*.78,y=bet.top+bet.height*.32
  const dx=purse.left+purse.width/2-x,dy=purse.top+purse.height/2-y
  for(let i=0;i<3;i++){
   const token=append(particles,'i','♠','bronze')
   token.style.left=x+'px'
   token.style.top=y+'px'
   const mx=dx*.58+(i-1)*17
   token.animate([
    {transform:'scale(.35)',opacity:0},
    {transform:'translateY(-9px) scale(1.06)',opacity:1,offset:.16},
    {transform:'translate('+mx+'px,'+dy*.61+'px) rotateY(245deg)',opacity:.94,offset:.61},
    {transform:'translate('+dx+'px,'+dy+'px) rotateY(540deg) scale(.33)',opacity:0}
   ],{duration:685,delay:120+i*85,easing:'cubic-bezier(.22,.05,.29,1)',fill:'both'})
  }
 }
 function award(r){
  const big=r.net>=total(r.bets)*4
  const felt=$('felt')
  felt.dataset.paid=r.winner
  if(big){
   // Leave the two hands, the score badges and the actual tie result in view.
   anchorPrize()
  }
  Table.win(r.net,big)
  if(skip||!Table.animate||document.hidden)return
  felt.dataset.burst='on'
  particles=append(document.body,'div','','baccaratBurst')
  particles.setAttribute('aria-hidden','true')
  particles.dataset.paid=r.winner
  for(const id of ['player','banker'])if(r.winner===id||r.winner==='tie')glints($(id+'Cards'))
  collect(r.winner)
  cue(big?'spark':'flash',big?.34:.24,r.winner==='player'?1.12:.97)
  cue('chip',.32,1.04,.57)
  cleanup=setTimeout(()=>{particles.remove();particles=null;delete felt.dataset.burst},1350)
 }
 function anchorPrize(){
  const y=Math.min(innerHeight*.7,$('result').getBoundingClientRect().bottom)
  document.body.style.setProperty('--bac-award-y',Math.max(0,y)+'px')
 }
 addEventListener('resize',()=>{
  if(document.body.style.getPropertyValue('--bac-award-y'))anchorPrize()
 })
 function finish(r,silent=false){
  if(active!==r)return
  active=null
  round=r
  chips=[]
  if(r.paid)Table.credit(r.paid)
  history=[r,...history].slice(0,8)
  try{sessionStorage.setItem(key,JSON.stringify(history))}catch{}
  showCards(r)
  showHistory()
  Table.skip(null)
  update()
  if(!silent&&r.net>0)award(r)
 }
 function fastForward(){
  skip=true
  silence()
  reveal?.()
  flipAnimation?.finish()
  hands.finish?.()
 }
 async function deal(){
  if(reveal){reveal();return}
  if(active){fastForward();return}
  const wager=total(chips)
  if(!wager||!Table.pay(wager)){update();return}
  const r=active=dealRound(shoe(),chips)
  window.PlayCues?.prime(Table.audio(),['card','chip','flash','pluck','spark'])
  skip=false
  round=null
  controls()
  Table.click()
  if(Table.animate||manual.checked)Table.skip(fastForward)
  report('Cards out','Bets locked')
  Table.say('Two cards for each hand.')
  for(const id of ['player','banker']){
   $(id+'Cards').classList.remove('idle')
   $(id+'Cards').replaceChildren()
   $(id+'Total').textContent='–'
  }
  const order=['player','banker','player','banker']
  if(r.player[2])order.push('player')
  if(r.banker[2])order.push('banker')
  const covered=manual.checked?order.lastIndexOf(turnSide.value||order.at(-1)):-1
  let uncover
  try{
   for(const [i,id] of order.entries()){
    if(active!==r)break
    if(i>=4){
     report(names[id]+' draws','Third card')
     Table.say(names[id]+' draws on '+score(r[id].slice(0,2))+'.')
    }
    const held=await slide(r,id,i<4?Math.floor(i/2):2,i===0,i===order.length-1,i===covered)
    if(held)uncover=held
   }
   if(uncover&&!skip&&active===r)await uncover()
  }finally{finish(r)}
 }
 $('deal').onclick=deal
 addEventListener('balancechange',update)
 addEventListener('pagehide',()=>{
  if(active){fastForward();finish(active,true)}
  clearPrize()
 })

 function append(parent,tag,content,style=''){
  const el=document.createElement(tag)
  el.textContent=content
  el.className=style
  parent.append(el)
  return el
 }
 function marker(parent,tag,r,i){
  const first=names[r.winner][0]
  const badge=append(parent,tag,first+Math.max(score(r.player),score(r.banker)),r.winner)
  badge.title=headline(r)+' · Net '+signed(r.net)
  badge.setAttribute('aria-label',(i?'Earlier round '+i:'Latest round')+'. '+badge.title)
  return badge
 }
 function showHistory(){
  $('tip').hidden=!!history.length
  $('history').hidden=!history.length
  $('recent').replaceChildren()
  history.forEach((r,i)=>marker($('recent'),'span',r,i))
 }
 function details(index){
  const r=history[index],summary=$('summary')
  Array.from($('selection').children).forEach((b,i)=>b.setAttribute('aria-pressed',index===i))
  summary.replaceChildren()
  const row=append(summary,'div','','hands')
  for(const id of ['player','banker']){
   const hand=append(row,'div','',id)
   append(hand,'h3',names[id]+' · '+score(r[id]))
   append(hand,'div','','cards').innerHTML=r[id].map(c=>cardArt(c)).join('')
  }
  append(summary,'h3',headline(r))
  append(summary,'p',drawNote(r))
  const ledger=append(summary,'table','')
  const head=ledger.createTHead().insertRow()
  for(const label of ['Bet','Stake','Returned'])append(head,'th',label)
  const body=ledger.createTBody()
  for(const id of Object.keys(names)){
   const stake=at(r.bets,id)
   if(!stake)continue
   const line=body.insertRow()
   append(line,'td',names[id])
   append(line,'td',money(stake))
   append(line,'td',money(r.returns[id]/100))
  }
  const foot=ledger.createTFoot().insertRow()
  append(foot,'th','Net result').colSpan=2
  append(foot,'td',signed(r.net))
  if(r.winner==='tie')append(summary,'p','A tie returns Player and Banker bets.')
 }
 $('history').onclick=event=>{
  const list=$('selection')
  list.replaceChildren()
  history.forEach((r,i)=>{marker(list,'button',r,i).onclick=()=>details(i)})
  details(Math.max(0,Array.from($('recent').children).indexOf(event.target)))
  $('rounds').showModal()
  $('rounds').scrollTop=0
 }
 showCards(null)
 showHistory()
 update()
})()
