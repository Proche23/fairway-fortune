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
 const values=[1,5,10,25,100]
 const key='slotHub.baccarat.history.1'
 let history=[],chips=[],chip=1,round=null,active=null,skip=false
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
  const returns={
   player:at(bets,'player')*(winner==='player'?200:winner==='tie'?100:0),
   banker:at(bets,'banker')*(winner==='banker'?195:winner==='tie'?100:0),
   tie:at(bets,'tie')*(winner==='tie'?900:0)
  }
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
  if(!r.player[2])return 'Player stands on '+p+'. Banker '+(r.banker[2]?'draws':'stands')+' on '+b+'.'
  const card=['','A','2','3','4','5','6','7','8','9','10','J','Q','K'][r.player[2].rank]
  return 'Player draws '+card+' on '+p+'. Banker '+(r.banker[2]?'draws':'stands')+' on '+b+'.'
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
 function controls(){
  const busy=!!active,available=Table.cash(),wager=total(chips)
  $('stake').querySelector('strong').textContent=money(wager)
  $('deal').disabled=!busy&&(!wager||wager>available)
  $('deal').textContent=busy?'Skip':'Deal'
  $('undo').disabled=$('clear').disabled=busy||!wager
  $('repeat').disabled=busy||!!wager||!history.length||total(history[0].bets)>available
  $('history').disabled=busy
  Table.lock(busy)
  for(const spot of spots){
   const id=spot.dataset.id,value=at(chips,id),token=spot.querySelector('b')
   spot.disabled=busy
   spot.classList.toggle('won',round?.winner===id)
   token.textContent=value?money(value):''
   const index=values.indexOf(value)
   token.style.setProperty('--chip-color',index<0?'#983251':$('chips').children[index].style.getPropertyValue('--ink'))
   spot.setAttribute('aria-label',names[id]+'. '+spot.querySelector('small').textContent+'. '+money(value)+' on this spot.')
  }
 }
 function showResult(){
  const detail=round.net===0?(round.winner==='tie'?'Your bets were returned':'Broke even'):
    'Net '+signed(round.net)+' · Bet '+money(total(round.bets))+' · Returned '+money(round.paid)
  report(headline(round),detail,round.net>0?'gain':round.net<0?'loss':'even')
  Table.say(drawNote(round))
 }
 function update(){
  controls()
  if(active)return
  const wager=total(chips),available=Table.cash()
  if(wager>available){
   report('Bet exceeds balance',money(wager)+' bet · '+money(available)+' available','loss')
   return Table.say('Balance changed. Undo or clear chips before dealing.')
  }
  if(wager){
   report('Ready to deal',money(wager)+' bet · '+money(available-wager)+' left to bet')
   const id=chips.at(-1)[0]
   if(id==='banker')Table.say('The Banker bet pays '+money(at(chips,id)*95/100)+' profit after 5% commission.')
   else if(id==='tie')Table.say('A tie pays 8 to 1 and returns any Player or Banker bets.')
   else Table.say('Player pays even money. A tie returns the Player bet.')
  }else if(round)showResult()
  else{
   report('Closest to 9 wins','Only the last digit counts')
   Table.say('Pick a chip and bet on Player, Banker or Tie.')
  }
  if(!wager&&available<1)Table.say('Minimum bet is $1. Use Refresh Funds in the Hub to refill your balance.')
 }
 function edit(next){
  if(active)return
  if(round&&next.length){round=null;showCards(null)}
  chips=next
  Table.click()
  update()
 }
 function add(id){
  if(active)return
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
  chip=v
  Table.say(money(v)+' chip selected. Choose Player, Banker or Tie.')
 })
 $('undo').onclick=()=>remove(chips.length-1)
 $('clear').onclick=()=>edit([])
 $('repeat').onclick=()=>{if(!chips.length&&history.length)edit(history[0].bets.slice())}
 $('shoe').innerHTML=cardArt(null,true)
 $('tip').textContent='Hold or right-click a bet to remove one chip.'

 // Airy, high-frequency paper slide, then the low slap as the card lands.
 let noise
 function cardSound(landing){
  const ctx=Table.audio()
  if(!ctx)return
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
 async function slide(r,id,index,first,last){
  const zone=$(id+'Cards')
  const card=r[id][index]
  const visible=()=>$(id+'Total').textContent=score(r[id].slice(0,index+1))
  const neighbors=!skip&&Table.animate?Array.from(zone.children,el=>({el,left:el.getBoundingClientRect().left})):[]
  zone.insertAdjacentHTML('beforeend',cardArt(card))
  const face=zone.lastElementChild
  if(skip||!Table.animate){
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
  const lead=first?75:0,duration=lead+365
  let sounded=false
  await hands.play(duration,t=>{
   const ms=t*duration-lead
   const reach=first?sweep(ms,-lead,0):1
   const move=sweep(ms,29,265),release=sweep(ms,190,365)
   for(const {el,dx} of neighbors)el.style.transform='translateX('+dx*(1-sweep(ms,0,230))+'px)'
   const flip=ease(ms,36,179),turn=(flip<.5?-flip:1-flip)*Math.PI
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
   face.style.transform='translate('+x+'px,'+y+'px) rotate('+angle+'rad) rotateY('+turn+'rad) scale('+factor+')'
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
    object:{dx:cx-hx,dy:cy-hy,width:width*Math.abs(Math.cos(turn)),height:width*1.4,rotation:angle}
   })
  })
  for(const {el} of neighbors)el.style.transform=''
  back.remove()
  face.style.zIndex=face.style.transform=''
  face.removeAttribute('aria-hidden')
  visible()
 }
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
  if(!silent&&r.net>0)Table.win(r.net,r.net>=total(r.bets)*4)
 }
 function fastForward(){
  skip=true
  hands.finish?.()
 }
 async function deal(){
  if(active){fastForward();return}
  const wager=total(chips)
  if(!wager||!Table.pay(wager)){update();return}
  const r=active=dealRound(shoe(),chips)
  skip=false
  round=null
  controls()
  Table.click()
  if(Table.animate)Table.skip(fastForward)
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
  try{
   for(const [i,id] of order.entries()){
    if(active!==r)break
    if(i>=4){
     report(names[id]+' draws','Third card')
     Table.say(names[id]+' draws on '+score(r[id].slice(0,2))+'.')
    }
    await slide(r,id,i<4?Math.floor(i/2):2,i===0,i===order.length-1)
   }
  }finally{finish(r)}
 }
 $('deal').onclick=deal
 addEventListener('balancechange',update)
 addEventListener('pagehide',()=>{
  if(active){fastForward();finish(active,true)}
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
  if(r.winner==='banker'&&r.returns.banker)append(summary,'p','Banker commission of '+money(at(r.bets,'banker')*5/100)+' deducted.')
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
