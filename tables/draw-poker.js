// A card is a number from 0 to 51. Each consecutive group of 13 starts with an ace.
const DrawPoker=(()=>{
 const payouts=[
  [0,'No payout',''],
  [1,'Jacks or better','A pair of jacks, queens, kings or aces.'],
  [2,'Two pair','Two pairs of different ranks.'],
  [3,'Three of a kind','Three cards of one rank.'],
  [4,'Straight','Five consecutive ranks.'],
  [6,'Flush','All five cards in one suit.'],
  [9,'Full house','Three of a kind plus a pair.'],
  [25,'Four of a kind','Four cards of one rank.'],
  [50,'Straight flush','A straight in one suit.'],
  [Fair.royal,'Royal flush','10, jack, queen, king and ace in one suit.']
 ]
 const bit=Uint16Array.from({length:52},(_,i)=>1<<(i%13))
 const counts=new Uint8Array(1<<13)
 for(let i=1;i<counts.length;i++)counts[i]=counts[i>>1]+(i&1)
 const royal=1|(15<<9),highPair=1|(7<<10)
 // Use rank masks so the same evaluator can score every possible draw for Best hold.
 function rank(i,j,k,l,m){
  const a=bit[i],b=bit[j],c=bit[k],d=bit[l],e=bit[m]
  const mask=a|b|c|d|e,odd=a^b^c^d^e
  switch(counts[mask]){
   case 5:{
    const suit=Math.floor(i/13)
    const flush=suit===Math.floor(j/13)&&suit===Math.floor(k/13)&&suit===Math.floor(l/13)&&suit===Math.floor(m/13)
    const run=mask===royal||mask===31*(mask&-mask)
    if(flush)return mask===royal?9:run?8:5
    return run?4:0
   }
   case 4:return ((mask^odd)&highPair)?1:0
   case 3:return counts[odd]===1?2:3
   case 2:{
    const copies=1+(a===b)+(a===c)+(a===d)+(a===e)
    return copies===4||copies===1?7:6
   }
  }
  return 0
 }
 function pick(count,except=[]){
  const pack=Array.from({length:52},(_,i)=>i).filter(c=>!except.includes(c))
  const cards=[]
  while(cards.length<count){
   const i=Math.floor(Math.random()*pack.length)
   cards.push(pack[i])
   pack[i]=pack.at(-1)
   pack.pop()
  }
  return cards
 }
 // Every five-card set intersects the original deal in exactly one hold mask.
 // Within a mask all subsets of the remaining 47 cards are equally likely.
 async function bestHold(cards,details=false){
  const held=new Uint8Array(52)
  cards.forEach((card,i)=>held[card]=1<<i)
  const n=new Uint32Array(32),paid=new Float64Array(32)
  const outcomes=details?Array.from({length:32},()=>new Uint32Array(payouts.length)):null
  let start=performance.now()
  for(let a=0;a<48;a++){
   for(let b=a+1;b<49;b++){
    for(let c=b+1;c<50;c++)for(let d=c+1;d<51;d++){
     const base=held[a]|held[b]|held[c]|held[d]
     for(let e=d+1;e<52;e++){
      const mask=base|held[e]
      n[mask]++
      const kind=rank(a,b,c,d,e)
      paid[mask]+=payouts[kind][0]
      if(details)outcomes[mask][kind]++
     }
    }
    if(performance.now()-start>10){
     await new Promise(resolve=>setTimeout(resolve,0))
     start=performance.now()
    }
   }
  }
  let best=31
  for(let i=30;i>=0;i--)if(paid[i]*n[best]>paid[best]*n[i])best=i
  return details?{best,n,paid,outcomes}:best
 }
 return {payouts,rank,pick,bestHold}
})()

;(()=>{
 const $=id=>document.getElementById(id)
 const {rank,payouts,pick,bestHold}=DrawPoker
 const label=rate=>Number.isInteger(rate)?rate+'×':'≈'+rate.toFixed(2)+'×'
 const money=n=>'$'+n.toLocaleString('en-US')
 const face=id=>cardArt({rank:id%13+1,suit:Math.floor(id/13)})
 const back=cardArt(null,true)
 const key='slotHub.drawPoker.1'
 const dealer=new DealerHands($('felt'))
 const chips=Table.denominations
 const lowBalance='Use Refresh Funds in the Hub to reset your play balance.'
 const spots=[],payRows=[]
 let phase='bet',hand=null,betChips=[],fallback=null
 const stake=()=>betChips.reduce((s,n)=>s+n,0)
 const held=i=>!!(hand.held&(1<<i))
 const unheld=()=>[0,1,2,3,4].filter(i=>!held(i))
 const exclusive=fn=>navigator.locks?navigator.locks.request(key,fn):Promise.resolve(fn())
 function read(){
  try{return JSON.parse(localStorage.getItem(key))}catch{return fallback}
 }
 function save(value){
  fallback=value
  try{
   if(value)localStorage.setItem(key,JSON.stringify(value))
   else localStorage.removeItem(key)
  }catch{}
 }
 function say(title,status,call){
  $('headline').textContent=title
  $('status').textContent=status
  Table.say(call)
 }
 function controls(){
  const betting=phase==='bet',playing=phase==='hold'
  const amount=stake(),cash=Table.cash()
  $('stake').textContent=(betting?'Bet ':'In play ')+money(amount)
  $('betbar').hidden=!betting
  $('choices').hidden=betting
  const perfect=$('autoPerfect')
  perfect.disabled=!auto&&!playing&&(!betting||!amount||amount>Math.min(cash,Table.maxBet))
  perfect.setAttribute('aria-pressed',!!auto)
  perfect.textContent=auto?'Stop':'Auto Play Perfect'
  perfect.title=auto?'Resume manual play':'Play one hand using Best hold'
  if(!playing)highlight(null)
  $('deal').textContent=amount?'Deal '+money(amount):'Deal'
  $('deal').disabled=!betting||!amount||amount>Math.min(cash,Table.maxBet)
  $('undo').disabled=$('clear').disabled=!betting||!amount
  $('release').disabled=!playing||!hand.held
  $('best').disabled=$('draw').disabled=$('odds').disabled=$('chances').disabled=!playing
  if(!playing)$('pays').classList.remove('withChances')
  const left=hand?unheld().length:5
  $('draw').textContent=left?'Draw '+left:'Keep all'
  for(const spot of spots)spot.disabled=!playing
  Table.lock(!betting)
 }
 function payRow(r){
  payRows.forEach((row,i)=>row.classList.toggle('lit',r===i))
 }
 const rankNames=['aces','twos','threes','fours','fives','sixes','sevens','eights','nines','tens','jacks','queens','kings']
 function handName(cards,r){
  if(r>1)return payouts[r][1]
  const pair=cards.find((id,i)=>cards.some((other,j)=>j!==i&&other%13===id%13))
  if(pair!==undefined)return 'Pair of '+rankNames[pair%13]
  const high=Math.max(...cards.map(id=>id%13||13))
  return ['','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Jack','Queen','King','Ace'][high]+' high'
 }
 function payingRanks(cards,r,title){
  if(r!==2&&r!==3)return title+' pays '
  const ranks=cards.map(id=>id%13)
  const groups=ranks.filter((rank,i)=>ranks.indexOf(rank)===i&&ranks.lastIndexOf(rank)>i)
  if(r===3)return 'Three '+rankNames[groups[0]]+' pay '
  const [high,low]=groups.sort((a,b)=>(b||13)-(a||13)).map(rank=>rankNames[rank])
  return high[0].toUpperCase()+high.slice(1)+' and '+low+' pay '
 }
 function renderCard(i,id,caption='Hold',pays=false){
  const spot=spots[i]
  spot.innerHTML=(id==null?back:face(id))+'<span class="tag">'+caption+'</span>'
  const description=spot.firstChild.getAttribute('aria-label')
  spot.setAttribute('aria-label','Card '+(i+1)+', '+description+(pays?', '+caption+', contributes to payout':''))
  spot.classList.toggle('paying',pays)
  spot.classList.toggle('drawn',pays&&caption==='Drawn')
  spot.removeAttribute('aria-pressed')
 }
 function renderDeal(){
  payRow(0)
  $('headline').classList.remove('win')
  spots.forEach((_,i)=>renderCard(i,null))
 }
 function ready(){
  stopAuto()
  phase='bet'
  controls()
  renderDeal()
  if(Table.cash()<1)return say('Low balance','Minimum bet $1',lowBalance)
  say(stake()?'Ready to deal':'Place a bet','Returns include your bet',stake()?'Deal five cards, then choose which ones to keep.':'Click a chip, then Deal. A pair of jacks or higher gets your bet back.')
 }
 function changeBet(value,index){
  if(phase!=='bet')return
  if(index!=null){
   if(index<0)return
   betChips.splice(index,1)
   Table.click()
  }else{
   if(!Table.canAdd(stake(),value))return
   if(stake()+value>Table.cash()){
    Table.say(stake()?'That exceeds your balance. Undo a chip or choose a smaller one.':'Choose a smaller chip or refresh funds in the Hub.')
    return
   }
   betChips.push(value)
  }
  ready()
 }
 function refreshHold(){
  phase='hold'
  const left=unheld().length,r=rank(...hand.cards)
  spots.forEach((spot,i)=>{
   spot.setAttribute('aria-pressed',held(i))
   spot.lastChild.textContent=held(i)?'Held':'Hold'
  })
  payRow(r)
  controls()
  const title=r?handName(hand.cards,r):'Choose cards to keep'
  const summary=(5-left)+' held · '+left+' to replace'
  say(title,summary,'Choose your hold')
  recommend(hand)
 }
 function hold(mask){
  if(phase!=='hold')return
  hand.held=mask
  const current=hand
  exclusive(()=>{
   const stored=read()
   if(stored?.id===current.id&&!stored.final)save(current)
  })
  refreshHold()
 }
 function toggle(i){
  if(phase!=='hold')return
  flick(held(i)?'drop':'hold')
  hold(hand.held^(1<<i))
 }
 function report(finished,paid){
  stopAuto()
  const cards=finished.final,r=rank(...cards)
  const mult=payouts[r][0],title=handName(cards,r),net=Math.round((paid-finished.bet)*100)/100
  hand=null
  phase='bet'
  if(stake()>Math.min(Table.cash(),Table.maxBet))betChips=[]
  cards.forEach((id,i)=>{
   const matches=cards.filter(c=>c%13===id%13).length
   const pays=net>0&&(matches>1||![2,3,7].includes(r))
   const source=finished.held&(1<<i)?'Held':'Drawn'
   renderCard(i,id,pays?source:'',pays)
  })
  payRow(r)
  controls()
  $('headline').classList.toggle('win',net>0)
  const reason=title.endsWith(' high')?title+'. High cards alone don’t pay.':title+'. Jacks are the lowest paying pair.'
  say(title+(net>0?' · +'+money(net):''),paid?'Returned '+money(paid):'Lost '+money(-net),
   net>0?payingRanks(cards,r,title)+label(mult)+' including your bet.':net===0?title+' returns your bet.':
   reason+(Table.cash()<1?' '+lowBalance:!stake()?' Choose a smaller bet.':''))
  if(net>0)Table.win(net,mult>=6)
 }
 // Sliding paper and a soft corner tap for the deal, draw and hold actions.
 let stock
 function flick(kind='deal'){
  const ctx=Table.audio()
  if(!ctx)return
  const t=ctx.currentTime,len=kind==='deal'?.116:.065
  if(!stock){
   stock=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.14),ctx.sampleRate)
   const pcm=stock.getChannelData(0)
   for(let i=0;i<pcm.length;i++)pcm[i]=Math.random()*2-1
  }
  const noise=ctx.createBufferSource(),f=ctx.createBiquadFilter(),gain=ctx.createGain()
  noise.buffer=stock
  f.type='bandpass'
  f.frequency.setValueAtTime(kind==='hold'?2600:1350,t)
  f.frequency.exponentialRampToValueAtTime(kind==='drop'?990:4100,t+len)
  gain.gain.setValueAtTime(.001,t)
  gain.gain.linearRampToValueAtTime(.29,t+len*.28)
  gain.gain.exponentialRampToValueAtTime(.001,t+len)
  noise.connect(f).connect(gain).connect(Table.output)
  noise.start(t)
  const o=ctx.createOscillator(),v=ctx.createGain(),at=t+len*.88
  o.frequency.setValueAtTime(kind==='hold'?710:380,at)
  o.frequency.exponentialRampToValueAtTime(102,at+.04)
  v.gain.setValueAtTime(.112,at)
  v.gain.exponentialRampToValueAtTime(.001,at+.05)
  o.connect(v).connect(Table.output)
  o.start(at);o.stop(at+.06)
 }
 async function animate(cards,indices){
  if(!indices.length)return
  const {sweep,ease}=DealerHands
  for(const i of indices){
   renderCard(i,cards[i])
   spots[i].style.visibility='hidden'
  }
  if(Table.animate){
   dealer.start()
   Table.skip(()=>dealer.finish?.())
   const deck=dealer.center($('deck'))
   const ends=indices.map(i=>dealer.center(spots[i].firstChild))
   const fly=document.createElement('div')
   fly.className='flight'
   fly.setAttribute('aria-hidden','true')
   $('felt').append(fly)
   const w=ends[0].width,rot=14*Math.PI/180
   const startX=deck.x-deck.width*.19,startY=deck.y-deck.width*.51
   const step=330,reach=75
   let active=-1
   await dealer.play(reach+step*indices.length,progress=>{
    const elapsed=(reach+step*indices.length)*progress-reach
    const n=Math.max(0,Math.floor(elapsed/step)),t=elapsed-n*step
    if(n!==active){
     for(let j=active;j<n;j++)if(j>=0)spots[indices[j]].style.visibility=''
     active=n
     fly.innerHTML=face(cards[indices[n]])+back
     flick()
    }
    const dest=ends[n],u=sweep(t,20,229),flip=ease(t,40,180)
    const width=deck.width+(w-deck.width)*u
    const x=deck.x+(dest.x-deck.x)*u+Math.sin(u*Math.PI)*w*.08
    const y=deck.y+(dest.y-deck.y)*u-Math.sin(u*Math.PI)*w*.21
    const rotation=rot*(1-u)-Math.sin(u*Math.PI)*.17
    const turn=(1-flip)*Math.PI
    fly.style.display=t<232?'block':'none'
    fly.style.width=w+'px'
    fly.style.height=w*1.4+'px'
    fly.style.left=x-w/2+'px'
    fly.style.top=y-w*.7+'px'
    fly.style.transform='perspective(760px) rotate('+rotation+'rad) rotateY('+turn+'rad) scale('+width/w+')'
    if(t>=232)spots[indices[n]].style.visibility=''
    const gripX=width*.19*Math.cos(turn),gripY=-width*.52
    const px=x+gripX*Math.cos(rotation)-gripY*Math.sin(rotation)
    const py=y+gripX*Math.sin(rotation)+gripY*Math.cos(rotation)
    const lift=sweep(t,165,step),approach=sweep(t,-reach,0)
    const size=w*1.07,away=n+1===indices.length
    const handX=px+(startX-px)*lift
    const handY=-size+(py+size)*approach+((away?-size:startY)-py)*lift
    dealer.hand({
     x:handX,y:handY,size,angle:-.42+(n/indices.length-.55)*.7*u*(1-lift),
     grip:ease(t,-5,23)*(1-ease(t,130,199)),pitch:-.10+.2*Math.sin(flip*Math.PI),
     roll:.13-.3*Math.sin(flip*Math.PI),mode:'card',spread:.17,shoulder:dealer.width*.7,
     object:{dx:x-handX,dy:y-handY,width:Math.abs(width*Math.cos(turn)),height:width*1.4,rotation}
    })
   })
   fly.remove()
   Table.skip(null)
  }else flick()
  for(const i of indices)spots[i].style.visibility=''
 }
 function restore(){
  const live=read()
  if(!live){
   hand=null
   if(stake()>Math.min(Table.cash(),Table.maxBet))betChips=[]
   ready()
   return
  }
  if(auto!==live.id)stopAuto()
  hand=live
  betChips=live.chips.slice()
  if(live.final){
   const multiple=payouts[rank(...live.final)][0]
   const paid=Fair.cents(multiple*live.bet*100)/100
   if(paid)Table.credit(paid)
   save(null)
   report(live,paid)
  }else{
   $('headline').classList.remove('win')
   live.cards.forEach((id,i)=>renderCard(i,id))
   refreshHold()
  }
 }
 async function deal(){
  if(phase!=='bet'||!stake())return
  Table.audio()
  phase='dealing'
  controls()
  const fresh=await exclusive(()=>{
   if(read()||!Table.pay(stake())){restore();return false}
   hand={bet:stake(),chips:betChips.slice(),cards:pick(5),held:0,id:crypto.getRandomValues(new Uint32Array(2)).join('-')}
   if(auto)auto=hand.id
   save(hand)
   return true
  })
  if(!fresh)return
  renderDeal()
  say('Dealing…','Five cards','I’ll deal five. Then click any cards to hold.')
  await animate(hand.cards,[0,1,2,3,4])
  await exclusive(restore)
 }
 async function draw(){
  if(phase!=='hold')return
  phase='drawing'
  controls()
  const replace=unheld()
  const run=await exclusive(()=>{
   const live=read()
   if(!live||live.id!==hand.id||live.final){restore();return false}
   const extra=pick(replace.length,hand.cards)
   hand.final=hand.cards.slice()
   replace.forEach((i,n)=>hand.final[i]=extra[n])
   save(hand)
   return true
  })
  if(!run)return
  payRow(0)
  if(replace.length)say('Drawing…',replace.length===1?'1 replacement':replace.length+' replacements','Held cards stay in place. Your draw is free.')
  await animate(hand.final,replace)
  await exclusive(restore)
 }
 let auto=null,timer
 const analyses=new WeakMap()
 const percent=f=>f>0&&f<.0001?'<0.01%':f<1&&f>.9999?'>99.99%':Number((100*f).toFixed(2))+'%'
 function analysis(live){
  if(!analyses.has(live))analyses.set(live,bestHold(live.cards,true))
  return analyses.get(live)
 }
 let chances=false
 function showChances(live){
  $('pays').classList.remove('withChances')
  if(!chances)return
  analysis(live).then(({n,outcomes})=>{
   if(hand!==live||phase!=='hold'||!chances)return
   const mask=live.held,total=n[mask]
   payRows.forEach((row,i)=>{
    const count=outcomes[mask][i],chance=row.querySelector('small')
    chance.textContent=percent(count/total)
    chance.title=count.toLocaleString('en-US')+' of '+total.toLocaleString('en-US')+' possible results'
    chance.classList.toggle('possible',!!count)
   })
   $('pays').classList.add('withChances')
  })
 }
 $('chances').onclick=()=>{
  if(phase!=='hold')return
  chances=!chances
  $('chances').setAttribute('aria-pressed',chances)
  $('chances').textContent=chances?'Hide chances':'Show chances'
  showChances(hand)
 }
 function stopAuto(){
  clearTimeout(timer)
  auto=null
 }
 function cancel(){
  if(auto){stopAuto();controls()}
 }
 function highlight(mask){
  spots.forEach((spot,i)=>{
   const best=!!(mask&(1<<i))
   spot.classList.toggle('recommended',best)
   if(best)spot.setAttribute('aria-description','Recommended hold')
   else spot.removeAttribute('aria-description')
  })
  const draw=mask!==null&&mask===hand?.held
  $('draw').classList.toggle('recommended',draw)
  if(draw)$('draw').setAttribute('aria-description','Recommended move')
  else $('draw').removeAttribute('aria-description')
 }
 async function recommend(live){
  showChances(live)
  const {best:selected}=await analysis(live)
  if(hand!==live||phase!=='hold')return
  highlight(selected)
  if(auto!==live.id)return
  if(document.hidden||document.querySelector('dialog[open]')){cancel();return}
  if(live.held!==selected){flick('hold');hold(selected);return}
  clearTimeout(timer)
  timer=setTimeout(()=>{
   if(auto===live.id&&hand===live&&phase==='hold'&&live.held===selected)draw()
  },600)
 }
 $('autoPerfect').onclick=()=>{
  if(auto){cancel();return}
  if(phase==='bet'&&!$('deal').disabled){auto=true;deal()}
  else if(phase==='hold'){auto=hand.id;controls();recommend(hand)}
 }
 $('choices').addEventListener('click',cancel,true)
 $('cards').addEventListener('click',cancel,true)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()})
 $('rules').addEventListener('beforetoggle',e=>{if(e.newState==='open')cancel()})
 addEventListener('pagehide',cancel)
 $('best').onclick=async()=>{
  if(phase!=='hold')return
  const live=hand
  const {best:selected}=await analysis(live)
  if(hand!==live||phase!=='hold')return
  flick('hold')
  hold(selected)
 }
 const oddsView=TableCoach.panel('holdOdds','Compare holds')
 $('odds').onclick=async()=>{
  if(phase!=='hold')return
  const live=hand,{body,dialog}=oddsView,{add}=TableCoach
  let mask=live.held
  body.textContent='Counting possible draws…'
  oddsView.show()
  const {best,n,paid,outcomes}=await analysis(live)
  if(live!==hand||phase!=='hold'||!dialog.open)return
  body.replaceChildren()
  const meta=add(body,'div','','coachMeta')
  add(meta,'span','Click cards to try a hold')
  const count=add(meta,'strong')
  const cards=add(body,'div','','trialCards')
  live.cards.forEach((id,i)=>{
   const button=add(cards,'button')
   button.innerHTML=face(id)
   add(button,'span')
   button.onclick=()=>render(mask^(1<<i))
  })
  const actions=add(body,'div','','coachActions')
  add(actions,'button','My hold').onclick=()=>render(live.held)
  add(actions,'button','Best hold').onclick=()=>render(best)
  add(actions,'button','Use hold','coachNext').onclick=()=>{
   dialog.close()
   if(live===hand&&phase==='hold')hold(mask)
  }
  const result=add(body,'div','','trialResult')
  result.setAttribute('aria-live','polite')
  const breakdown=add(body,'div')
  function render(value){
   mask=value
   let held=0
   Array.from(cards.children).forEach((b,i)=>{
    const keep=!!(mask&(1<<i))
    if(keep)held++
    b.setAttribute('aria-pressed',keep)
    b.lastChild.textContent=keep?'Held':'Draw'
   })
   count.textContent=held+' held'
   const total=n[mask],rows=outcomes[mask],avg=paid[mask]/total
   result.replaceChildren()
   add(result,'strong',avg.toFixed(3)+'× average return')
   add(result,'span',mask===best?'Best average':(paid[best]/n[best]).toFixed(3)+'× best')
   add(result,'small',percent((total-rows[0]-rows[1])/total)+' profit · '+percent(rows[1]/total)+' even · '+percent(rows[0]/total)+' loss')
   breakdown.replaceChildren()
   for(let r=rows.length-1;r>=0;r--){
    if(!rows[r])continue
    const row=add(breakdown,'div','','coachLine')
    add(row,'span',payouts[r][1])
    add(row,'strong',percent(rows[r]/total),r>1?'coachGood':'')
   }
   add(breakdown,'p',total.toLocaleString('en-US')+(total===1?' possible result. ':' possible results. ')+'Returns include your stake. Use hold selects these cards. Only Draw or Keep all finishes the hand.','coachNote')
  }
  render(mask)
 }
 $('release').onclick=()=>{if(phase==='hold'){flick('drop');hold(0)}}
 $('deal').onclick=deal
 $('draw').onclick=draw
 $('undo').onclick=()=>changeBet(null,betChips.length-1)
 $('clear').onclick=()=>{if(phase==='bet'){betChips=[];Table.click();ready()}}
 $('deck').innerHTML=back
 for(let i=payouts.length-1;i>0;i--){
  const [mult,name,definition]=payouts[i]
  const row=document.createElement('li')
  row.innerHTML=name+'<b>'+label(mult)+'</b><small></small>'
  payRows[i]=row
  $('pays').append(row)
  $('payGuide').insertAdjacentHTML('beforeend','<dt>'+name+' · '+label(mult)+'</dt><dd>'+definition+'</dd>')
 }
 for(let i=0;i<5;i++){
  const spot=document.createElement('button')
  spot.type='button'
  spot.setAttribute('aria-keyshortcuts',String(i+1))
  spot.onclick=()=>toggle(i)
  spots.push(spot)
  $('cards').append(spot)
 }
 Table.chips(chips,v=>changeBet(v))
 Array.from($('chips').children).forEach((el,i)=>Table.onUndo(el,()=>changeBet(null,betChips.lastIndexOf(chips[i]))))
 Table.onUndo($('stake'),()=>changeBet(null,betChips.length-1))
 addEventListener('keydown',e=>{
  if(phase!=='hold'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]'))return
  if(/^[1-5]$/.test(e.key)){
   e.preventDefault()
   const i=+e.key-1
   Table.sparks(spots[i],held(i)?'undo':'action')
   cancel()
   toggle(i)
  }
 })
 addEventListener('balancechange',()=>{
  if(phase!=='bet')return
  if(stake()>Table.maxBet){betChips=[];ready();Table.cleared()}
  else if(stake()>Table.cash()){betChips=[];ready()}else controls()
 })
 addEventListener('storage',e=>{
  if(e.key!==key||phase==='drawing'||phase==='dealing')return
  cancel()
  oddsView.dialog.close()
  exclusive(()=>{
   const live=read()
   if(live?.final)return
   restore()
  })
 })
 addEventListener('pageshow',e=>{if(e.persisted&&phase!=='drawing'&&phase!=='dealing')exclusive(restore)})
 exclusive(restore)
})()
