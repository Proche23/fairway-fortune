(()=>{
const $=s=>document.querySelector(s), key='slotHub.craps.1'
const fmt=v=>'$'+v.toLocaleString('en-US',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2})
const places={4:[2,1],5:[3,2],6:[6,5],8:[6,5],9:[3,2],10:[2,1]}
for(const [n,pay] of Object.entries(places)){
 $('#places').insertAdjacentHTML('beforeend','<button data-id="'+n+'"><span class="label">'+n+'<small>'+pay.join(':')+'</small></span></button>')
}
const buttons=[...document.querySelectorAll('#layout button')]
const lineLabels=[$('#lineTitle'),$('[data-id=pass] small'),$('[data-id=dont] small')]
const openingLabels=lineLabels.map(el=>el.textContent)
const cubes=[0,1].map(i=>new CasinoDie($('#dice'),i))
const pit=$('#pit'),wall=$('#backWall')
const dealerHands=new DealerHands(pit)
const {ease,sweep}=DealerHands
const mix=(a,b,t)=>a+(b-a)*t
const clamp=x=>Math.max(0,Math.min(1,x))
// Release and flight times are in milliseconds. Skips are the points along
// the outbound flight where a die meets the felt before striking the wall.
const throws=[
 {name:'snap',release:450,flight:[233,207],skips:[.71],height:.5,turns:.74,bank:0,spread:.16,rebound:.26},
 {name:'lob',release:586,flight:[306,334],skips:[.80],height:1.6,turns:1.16,bank:.01,spread:.21,rebound:.23},
 {name:'skip',release:503,flight:[294,257],skips:[.39,.75],height:.38,turns:1.31,bank:.07,spread:.18,rebound:.32},
 {name:'sweep',release:564,flight:[281,236],skips:[.63],height:.91,turns:.93,bank:-.106,spread:.174,rebound:.30},
 {name:'backspin',release:608,flight:[238,271],skips:[.65],height:1,turns:-1.06,bank:.085,spread:.19,rebound:.38}
]
let remaining=[],lastThrow
function nextThrow(id){
 // Use a separate shuffle for the animation. The two dice have already
 // been rolled, and no outcome or payout depends on this choice.
 if(!remaining.length)remaining=throws.slice()
 const choices=remaining.filter(style=>style!==lastThrow)
 const style=choices[(Number(id.split('-')[0])>>>12)%choices.length]
 remaining.splice(remaining.indexOf(style),1)
 lastThrow=style
 const wallHits=style.flight.map(ms=>style.release+ms)
 const bumps=style.name==='lob'?[197,321,392]:style.name==='skip'?[115,203,268]:[157,264,331]
 const rackAt=Math.max(...wallHits)+bumps[2]+148
 return {...style,wallHits,bumps,rackAt,duration:rackAt+136}
}
function heading(i){
 const seed=Number(state.id?.split('-')[i]??0)
 return (i?-1:1)*(6+(seed>>>7)%13)
}
function showDice(pair){
 dealerHands.finish?.()
 pit.classList.remove('casting','scooping')
 pit.querySelector('.throw-dice')?.remove()
 for(const spot of wall.children)spot.style.opacity=0
 $('#dice').style.opacity=''
 cubes.forEach((cube,i)=>cube.rest(pair[i],heading(i)))
}
function throwDice(pair,style){
 dealerHands.start()
 const {release,wallHits,bumps,rackAt,duration}=style
 const {width:W,height:H}=dealerHands
 const origins=cubes.map(c=>dealerHands.center(c.element))
 const w=origins[0].width,mx=(origins[0].x+origins[1].x)/2,my=origins[0].y
 const wide=wall.offsetHeight>wall.offsetWidth
 const along=wide?W:H,across=wide?H:W,rail=wide?wall.offsetLeft:wall.offsetTop
 const layer=document.createElement('div')
 layer.className='throw-dice'
 layer.dataset.throw=style.name
 pit.append(layer)
 $('#dice').style.opacity=0
 const dice=origins.map((origin,i)=>{
  const cube=new CasinoDie(layer,i)
  const side=i?1:-1,lane=wide?-side:side
  cube.heading=cubes[i].heading
  const from=CasinoDie.angles[cubes[i].value-1],to=CasinoDie.angles[pair[i]-1]
  const spot=wall.children[i]
  // Vary the points of contact without changing either rolled value.
  const variation=(Number(state.id.split('-')[i])%101-50)/100
  const contact=across*(.5+style.bank+lane*(style.spread+.046*variation))
  spot.style[wide?'top':'left']=contact+'px'
  return {origin,cube,side,lane,from,to,spot,contact,variation,heldHeading:cube.heading*.2,landing:heading(i)}
 })
 // Keep the back of the glove facing the camera. The thumb and fingers
 // close around the pair beneath the knuckles, then extend on release.
 function pose(ms){
  const reach=sweep(ms,0,166),gather=ease(ms,128,257)
  const lift=sweep(ms,221,release-112)
  const withdraw=sweep(ms,release+42,release+226)
  const u=clamp((ms-236)/(release-236)),wind=Math.sin(Math.PI*u)**2
  const stroke=clamp((ms-release+105)/105)**2+.31*(1-(1-clamp((ms-release)/64))**3)
  const shake=Math.sin(u*4*Math.PI)*wind
  let drawBack=0,cross=0,twist=0,flex=0
  switch(style.name){
   case 'snap':
    drawBack=.38*wind;twist=.33*wind-.21*stroke;break
   case 'lob':
    drawBack=.82*wind;cross=-.46*wind;flex=.23*wind;break
   case 'skip':
    drawBack=.19*wind;cross=.25*shake;flex=-.16*wind;break
   case 'sweep':
    cross=.93*wind-.41*stroke;twist=.4*wind-.13*stroke;break
   case 'backspin':
    drawBack=.51*wind+.16*shake;cross=-.34*shake;twist=-.38*wind+.17*shake;break
  }
  const roll=-.08+.33*lift-.16*stroke+.09*shake
  const pitch=-.14+.19*lift+.16*stroke+flex
  const angle=(wide?-.15-.56*lift-.46*stroke:.07-.16*lift+.10*stroke)+twist
  const size=Math.min(w*2.26,W*.303)*(1+.078*style.height*lift)
  const advance=along*(wide?.129:.12)*stroke-w*drawBack
  const x=mx+(wide?.26*w*lift+advance:(W*.47-mx)*lift+w*cross)-w*(wide?2.7:.56)*withdraw
  const y=my+(wide?w*(.24*lift+cross):w*.86*lift+advance)-size*2.15*(1-reach+withdraw)
  const grip=ease(ms,108,258)*(1-ease(ms,release-46,release+56))
  return {x,y,angle,roll,pitch,size,grip,scale:size/80,gather,lift,
    project:Glove.projection(roll,pitch)}
 }
 function inPalm(hand,{side,origin}){
  const {angle,scale,gather}=hand
  const [u,v,z]=hand.project([side*15.9,side*1.8,0])
  const dx=(u*Math.cos(angle)-v*Math.sin(angle))*scale
  const dy=(u*Math.sin(angle)+v*Math.cos(angle))*scale
  return {
   x:mix(origin.x,hand.x+dx,gather),y:mix(origin.y,hand.y+dy,gather),
   dz:z*scale,width:mix(w,27.4*scale,gather)
  }
 }
 const cast=pose(release)
 for(const d of dice)d.start=inPalm(cast,d)
 // After striking the rail, reverse the main tumble and pick the equivalent
 // angle that lands on the rolled face. Let the other axis take the short way.
 function land(a,b,dir,progress){
  const delta=dir?dir*(80+((dir*(b-a)-80)%360+360)%360):((b-a)%360+540)%360-180
  return a+delta*progress
 }
 function bounce(ms,d,i){
  const {cube,start,contact,variation,lane,from,to,side,spot,heldHeading,landing}=d
  const hit=wallHits[i],after=ms-hit
  const t=clamp((ms-release)/(hit-release)),q=clamp((after-20)/(bumps[2]+8))
  const arc=(a,b)=>{const u=clamp((after-a)/(b-a));return 4*u*(1-u)}
  const first=style.skips[0],rise=clamp(t/first)
  let height=style.height*(1-rise)*(.58+2.86*rise)
  for(let k=0;k<style.skips.length;k++){
   const a=style.skips[k],b=style.skips[k+1]??1
   const hop=clamp((t-a)/(b-a))
   height+=style.height*.86*hop*(1-hop)/(k+1)
  }
  if(after>=0)height=(.38+.17*style.height)*arc(20,bumps[0])+.18*arc(bumps[0],bumps[1])+.046*arc(bumps[1],bumps[2])
  const width=mix(start.width,w*.89,t)+w*.092*(height-style.height*.58*(1-t))
  const spin=1-(1-clamp((after-20)/(bumps[1]-20)))**1.72
  const rock=.135*arc(bumps[1],bumps[2])*Math.cos((after-bumps[1])*.059)
  const turns=style.turns*360
  const rx=from[0]+(wide?side*125:-turns)*t
  const ry=from[1]+(wide?turns:side*125)*t
  const yaw=cast.angle*180/Math.PI*(1-t)+side*(62*t*(1-spin)+28*Math.sin(q*Math.PI))
  const reverse=Math.sign(turns)
  cube.draw(land(rx,to[0],wide?0:reverse,spin),land(ry,to[1],wide?-reverse:0,spin),
   yaw,cast.roll*(1-t)+(wide?rock:0),cast.pitch*(1-t)+(wide?0:rock),mix(heldHeading,landing,spin))
  const leading=width*(wide?cube.right:cube.bottom)
  // Only the instant of contact depends on the rotating corners. Away
  // from the rail the center of mass is independent of the spin.
  const end=rail-mix(w*.60,leading,ease(after,-47,-6)*(1-ease(after,20,72)))+1.5
  const rebound=Math.max(1.6*w,along*(style.rebound+.081*side+.042*variation))
  const forward=Math.min(rail-leading+1.5,mix(wide?start.x:start.y,end,t*(1.15-.15*t))
   -rebound*(1-(1-q)**2.15))
  // Fan apart as the fingers open, leaving room for both cubes to tumble.
  const lateral=mix(wide?start.y:start.x,contact,t*(1.65-.65*t))+lane*w*.14*Math.sin(Math.PI*t)
   +across*lane*(variation*.074-.033)*spin
   -style.bank*across*sweep(q)*1.18
  // A localized glint on the rubber at each separate impact.
  spot.style.opacity=String(ease(after,-12,12)*(1-ease(after,12,142)))
  if(after>=0&&after<90&&!d.struck){
   d.struck=true
   Table.sparks(spot,'impact')
  }
  return {x:wide?forward:lateral,y:wide?lateral:forward,width,height,dz:start.dz-w*ease(t,0,.34)}
 }
 dealerHands.play(duration,t=>{
  const ms=t*duration,hand=pose(ms)
  const objects=[]
  pit.classList.toggle('scooping',ms<release+164)
  pit.classList.toggle('casting',ms>=release-180&&ms<rackAt)
  if(ms>=rackAt){
   $('#dice').style.opacity=sweep(ms,rackAt,duration-8)
   layer.style.opacity=1-sweep(ms,rackAt,duration-8)
   cubes.forEach((cube,i)=>{
    if(cube.value!==pair[i]||cube.heading!==heading(i))cube.rest(pair[i],heading(i))
   })
  }
  dice.forEach((d,i)=>{
   const {cube,from}=d,die=cube.element
   let p
   if(ms<=release){
    p=inPalm(hand,d)
    p.height=hand.lift*style.height*.58
    cube.draw(...from,hand.angle*hand.gather*180/Math.PI,hand.roll*hand.gather,hand.pitch*hand.gather,
     mix(cube.heading,d.heldHeading,hand.gather))
   }else p=bounce(ms,d,i)
   const {x,y,width,height,dz}=p
   die.style.zIndex=dz>0?'2':'1'
   die.style.setProperty('--shadow',w*height*.38+'px')
   die.style.setProperty('--softness',w*(.037+height*.113)+'px')
   die.style.transform='translate('+(x-w/2)+'px,'+(y-w/2)+'px) scale('+width/w+')'
   if(ms>200&&ms<release+226)objects.push({dx:x-hand.x,dy:y-hand.y,dz,width,basis:cube.basis})
  })
  if(ms>0&&ms<release+226)dealerHands.hand({
   ...hand,mode:'cup',side:1,spread:.21+.22*(1-hand.grip),
   shoulder:mx-w*1.35,object:objects
  })
 })
}
let contacts=[]
function rattle(style){
 contacts=[]
 const ctx=Table.audio()
 if(!ctx)return
 // Pair short filtered noise bursts with a resonant knock for each contact.
 const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.06),ctx.sampleRate)
 const samples=buffer.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 const impacts=!style?[0,36,75,130,197].map(ms=>[ms,.22]):
  [[201,.17],[236,.2],[style.release-123,.16],[style.release-50,.13],...style.wallHits.flatMap(hit=>[
   ...style.skips.map((at,j)=>[mix(style.release,hit,at),j?.14:.21]),[hit,.45,true],
   ...style.bumps.map((delay,j)=>[hit+delay,[.29,.17,.09][j]])
  ])]
 impacts.forEach(([ms,amp,wallHit],i)=>{
  const t=ctx.currentTime+ms/1000
  const f=wallHit?280+Math.random()*62:(i%2?860:610)+Math.random()*150
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),osc=ctx.createOscillator()
  src.buffer=buffer
  filter.type='bandpass';filter.frequency.value=f*(wallHit?6:4);filter.Q.value=wallHit?.84:1.4
  src.connect(filter).connect(gain).connect(Table.output)
  gain.gain.setValueAtTime(amp,t);gain.gain.exponentialRampToValueAtTime(.001,t+.055)
  contacts.push(src,osc)
  src.start(t)
  osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(f*.45,t+.025)
  const tone=ctx.createGain()
  tone.gain.setValueAtTime(amp*(wallHit?.53:.4),t);tone.gain.exponentialRampToValueAtTime(.0001,t+(wallHit?.085:.04))
  osc.connect(tone).connect(Table.output);osc.start(t);osc.stop(t+(wallHit?.09:.05))
 })
}
// Profit per dollar. A null result leaves the stake in play.
function result(id,n,p){
 if(places[id])return +id===n?places[id][0]/places[id][1]:n===7?-1:null
 const craps=[2,3,12].includes(n)
 if(id==='craps')return craps?8:-1
 if(id==='seven')return n===7?5:-1
 if(id==='yo')return n===11?17:-1
 if(id==='field')return n===2||n===12?3:[3,4,9,10,11].includes(n)?1:-1
 if(!p&&n===12&&id==='dont')return 0
 const pass=p?(n===p?1:n===7?-1:null):(craps?-1:n===7||n===11?1:null)
 if(pass===null)return null
 // Pass wins 244/495. Don't Pass wins 949/1980 and pushes 55/1980.
 if(id==='pass')return pass>0?251/244:-1
 return pass<0?976/949:-1
}
let state={point:0,bets:{},history:[]},pending=[],busy=false,showReturn=false
let sequence=null
const names={pass:'Pass Line',dont:'Don’t Pass',field:'Field',craps:'Any Craps',seven:'Any 7',yo:'Eleven'}
const nameOf=id=>places[id]?'Place '+id:names[id]
const isLine=id=>id==='pass'||id==='dont'
const sum=bets=>Object.values(bets).reduce((s,v)=>s+v,0)
const newTotal=()=>pending.reduce((s,[,v])=>s+v,0)
const money=n=>Math.round(n*100)/100
const signed=n=>n>0?'+'+fmt(n):n<0?'−'+fmt(-n):'$0'

function bets(){
 const all={...state.bets}
 for(const [id,v] of pending)all[id]=(all[id]||0)+v
 return all
}
function instructions(id,stake=Table.chip){
 const p=state.point
 if(places[id])return 'Roll '+id+' before 7 to win '+fmt(money(stake*result(id,+id,p)))+' on '+fmt(stake)+'.'
 if(id==='field')return 'Win on 2, 3, 4, 9, 10, 11 or 12. A 2 or 12 pays triple.'
 if(id==='pass')return '7 or 11 wins. 2, 3 or 12 loses. Any other total sets the point.'
 if(id==='dont')return '2 or 3 wins. 7 or 11 loses. A 12 returns your bet.'
 const n={craps:2,seven:7,yo:11}[id]
 return 'Roll '+(id==='craps'?'2, 3 or 12':n)+' next to win '+fmt(stake*result(id,n,p))+' on '+fmt(stake)+'.'
}
function guide(){
 const p=state.point,{pass,dont}=state.bets
 if(newTotal()>Table.cash())return 'Use Undo or Clear to reduce your bets before rolling.'
 if(pending.length){
  const id=pending.at(-1)[0]
  return instructions(id,bets()[id])
 }
 if(p){
  if(pass&&dont)return 'A '+p+' wins Pass Line. A 7 wins Don’t Pass. Other rolls keep both in play.'
  if(pass)return 'Roll '+p+' before 7 to win Pass Line. No extra bet needed.'
  if(dont)return 'Roll 7 before '+p+' to win Don’t Pass. No extra bet needed.'
  if(!sum(state.bets))return 'Line bets reopen on '+p+' or 7. You can roll for free.'
 }
 const active=Object.keys(state.bets)
 if(active.length){
  if(active.length===1)return 'Roll '+active[0]+' before 7 to win. Your bet is still in play.'
  return 'Your place bets stay in play until their number or 7 rolls.'
 }
 if(Table.cash()<1)return 'Minimum bet is $1. Use Refresh Funds in the Hub to reset your balance.'
 const last=state.receipts?.[0]
 if(showReturn&&!p&&last&&Number.isFinite(last.paid)){
  const label=rollName(last.pair,last.point)
  const n=last.pair[0]+last.pair[1]
  const race=last.point&&(n===7||n===last.point)?' · '+n+' before '+(n===7?last.point:7):''
  return label+race+' · '+fmt(last.paid)+' returned'
 }
 if(state.history.length)return 'Line bets are open. Choose a chip and click a bet.'
 return 'Start with Pass Line. A 7 or 11 wins on the first roll.'
}
function say(title,detail,hint=guide(),net=0){
 $('#call').textContent=title
 $('#outcome').textContent=detail
 $('#outcome').dataset.result=net>0?'profit':net<0?'loss':''
 Table.say(hint)
}
function shortFunds(){
 const available=money(Table.cash()-newTotal())
 if(available<0)return say('Balance changed','New bets exceed your balance by '+fmt(-available)+'.')
 if(newTotal()||sum(state.bets)||state.point){
  return say('Chip too large',fmt(available)+' available to add.','You can still roll. Only new bets come out of your balance.')
 }
 if(available<1)return say('Low balance','Minimum bet is $1.','Use Refresh Funds in the Hub to reset your play balance.')
 say('Chip too large',fmt(available)+' available.','Choose a smaller chip to place a bet.')
}
function ready(){
 const all=bets(),last=pending.at(-1)
 if(newTotal()>Table.cash()||(!state.history.length&&Table.cash()<1))return shortFunds()
 if(last){
  const id=last[0]
  const active=state.bets[id]||0
  say('Ready to roll',active?nameOf(id)+' · '+fmt(active)+' in play + '+fmt(all[id]-active)+' new':fmt(all[id])+' on '+nameOf(id))
 }else if(state.history.length){
  const lastRoll=state.receipts?.[0]
  const title=lastRoll?state.history[0]+' · '+rollName(lastRoll.pair,lastRoll.point):state.title
  say(title||'Last roll · '+state.history[0],state.text||'',guide(),lastRoll?.net)
 }else say('Place a bet',fmt(Table.chip)+' chip selected. Click a space on the felt.')
}
function showHistory(){
 const history=state.history
 const path=state.pointTrail||[]
 const count=path.length+(state.partialTrail?'+':'')+(path.length===1?' throw':' throws')
 $('#pointCount').textContent=path.length?(state.point?'':'Last point '+path[0]+' · ')+count:''
 const trail=$('#pointTrail')
 trail.hidden=!path.length
 trail.replaceChildren()
 if(path.length){
  add(trail,'h3','Point '+path[0]+' · '+count)
  const track=add(trail,'div','','pointTrack')
  path.forEach((n,i)=>add(track,'span',n,i===0?'pointStart':!state.point&&i===path.length-1?'pointEnd':''))
  if(state.partialTrail)add(trail,'small','Earlier throws were not saved. The first number marks the original point.')
 }
 $('#removeTip').hidden=!!history.length
 $('#history').hidden=!history.length
 $('#history').setAttribute('aria-label','Roll details, newest first. '+history.join(', '))
 $('.totals').replaceChildren(...history.map(n=>{
  const item=document.createElement('span')
  item.textContent=n
  return item
 }))
}
function draw(){
 const reset=!busy&&pending.length&&sum(bets())>Table.maxBet
 if(reset){pending=[];explorer.dialog.close()}
 const all=bets(),p=state.point,cost=newTotal(),active=sum(state.bets)
 $('#puck b').classList.toggle('on',!!p)
 $('#puck b').textContent=p?'ON':'OFF'
 $('#puck span').textContent=p?'Point is '+p:'Come-out roll'
 const labels=p?['Line bets locked until '+p+' or 7',p+' before 7','7 before '+p]:openingLabels
 lineLabels.forEach((el,i)=>el.textContent=labels[i])
 $('#removeTip').textContent=busy?'':!cost?'You can bet on several spots per roll.':
  'Right-click a bet to remove a chip'
 $('#newBets').hidden=!!active&&!cost
 $('#newBets b').textContent=fmt(cost)
 $('#activeBets').hidden=!active
 $('#activeBets b').textContent=fmt(active)
 $('#undo').disabled=$('#clear').disabled=busy||!pending.length
 const canSettle=!!sequence||(!busy&&!!active&&!pending.length)
 $('#undo').hidden=$('#clear').hidden=canSettle
 const settleButton=$('#settleBets')
 settleButton.hidden=!canSettle
 settleButton.setAttribute('aria-pressed',!!sequence)
 settleButton.textContent=sequence?'Stop':'Roll to settle'
 settleButton.title=sequence?'Finish the current throw and stop':'Roll only the chips already in play. No new bets.'
 $('#roll').disabled=!busy&&(!!sequence||(!p&&!sum(all))||cost>Table.cash())
 $('#roll span').textContent=busy?'Skip roll':!cost&&p&&!active?'Free roll':!cost&&active?'Roll again':'Roll dice'
 $('#roll').classList.toggle('skip',busy)
 $('#history').disabled=$('#whatIf').disabled=busy||!!sequence
 for(const b of buttons){
  const id=b.dataset.id,locked=p&&isLine(id),v=all[id]||0,committed=state.bets[id]||0
  b.disabled=busy||!!sequence||!!locked
  b.classList.toggle('point',+id===p)
  b.classList.toggle('activeBet',!!committed&&!busy)
  let label=nameOf(id)+(+id===p?', current point':'')
  if(locked)label+=', locked until '+p+' or 7'
  if(v){
   b.dataset.bet=fmt(v)
   const token=b.querySelector('.token')
   token.textContent=fmt(v)
   token.classList.toggle('wide',v>=1000)
   token.style.setProperty('--chip-color',colors.get(v)||'#9b2843')
   token.classList.toggle('stack',!colors.has(v)||v>committed&&committed>0)
   if(committed)label+=', '+fmt(committed)+' in play'
   if(v>committed)label+=', '+fmt(v-committed)+' new'
  }else delete b.dataset.bet
  b.setAttribute('aria-label',label)
  b.setAttribute('aria-description',locked?b.querySelector('small').textContent:instructions(id,v||Table.chip))
 }
 Table.lock(busy||!!sequence)
 if(busy)say('Dice out','Bets locked','Skip roll shows the same result immediately.')
 else ready()
 if(reset)Table.cleared()
}
function clearMarks(){
 for(const b of buttons){
  b.classList.remove('mark')
  delete b.dataset.result
 }
}
function editBet(){
 showReturn=false
 Table.click()
 clearMarks()
 draw()
}
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
function read(){try{return JSON.parse(localStorage.getItem(key))||state}catch{return state}}
function exclusive(fn){if(navigator.locks)navigator.locks.request(key,fn);else fn()}
function load(){
 cancelSequence()
 const latest=read()
 if(state.id!==latest.id)pending=[]
 state=latest
 showReturn=!!state.receipts?.length
 clearMarks()
 busy=!!state.rolling
 if(busy){
  showDice(state.receipts?.[0]?.pair||[5,3])
  scheduleSettlement()
 }else showDice(state.pair||[5,3])
 showHistory()
 draw()
}
function scheduleSettlement(){
 const id=state.id
 setTimeout(()=>exclusive(()=>{
  if(!state.rolling||state.id!==id)return
  const latest=read()
  if(latest.id!==id||!latest.rolling){load();return}
  settle()
 }),Math.max(0,state.until-Date.now()))
}
function rollName(pair,p){
 const n=pair[0]+pair[1]
 if(p&&n===7)return 'Seven out'
 if(p===n)return 'Point made'
 if(!p&&places[n])return 'Point set'
 if(n===2)return 'Snake eyes'
 if(!p&&n===3)return 'Craps'
 if(n===12)return 'Boxcars'
 if(!p&&(n===7||n===11))return 'Natural'
 return pair[0]===pair[1]?'Doubles':'Point stays'
}
function summary(entries,net,left){
 if(!entries.length)return 'Free roll · No bets'
 if(entries.length===1){
  const {id,change}=entries[0]
  if(change===null)return nameOf(id)+' · '+fmt(left)+' in play'
  if(!change)return 'Push · '+fmt(entries[0].stake)+' returned'
  return nameOf(id)+(change>0?' won ':' lost ')+fmt(Math.abs(change))
 }
 if(entries.every(e=>e.change===null))return fmt(left)+' still in play'
 return (net?'Net '+signed(net):'Broke even')+(left?' · '+fmt(left)+' in play':'')
}
function settle(){
 const {pair,point:p}=state,n=pair[0]+pair[1]
 let profitCents=0,resolved=0
 const entries=[]
 for(const [id,stake] of Object.entries(state.bets)){
  const rate=result(id,n,p)
  const cents=rate===null?null:Fair.cents(rate*stake*100)
  entries.push({id,stake,change:cents===null?null:cents/100})
  if(cents===null)continue
  resolved+=stake
  profitCents+=cents
  delete state.bets[id]
  const spot=$('#layout [data-id="'+id+'"]')
  spot.classList.add('mark')
  spot.dataset.result=cents>0?'profit':cents<0?'loss':'push'
 }
 const net=profitCents/100,paid=money(resolved+net)
 const receipt={pair,point:p,entries,net,paid,cost:state.cost}
 state.receipts=[receipt,...(state.receipts||[]).slice(0,5)]
 state.history=[n,...state.history.slice(0,5)]
 if(!p){
  state.pointTrail=places[n]?[n]:[]
  state.partialTrail=false
 }else{
  if(state.pointTrail?.[0]!==p){
   state.pointTrail=[p]
   state.partialTrail=true
  }
  state.pointTrail.push(n)
 }
 state.point=p?(n===7||n===p?0:p):places[n]?n:0
 state.title=n+' · '+rollName(pair,p)
 state.text=summary(entries,net,sum(state.bets))
 state.rolling=false;save()
 if(paid)Table.credit(paid)
 showDice(pair)
 busy=false
 showReturn=true
 if(!sum(state.bets))cancelSequence()
 showHistory()
 draw()
 if(p!==state.point&&Table.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
  $('#puck b').animate([
   {transform:'perspective(260px) rotateX(70deg) translateY(-9px)'},
   {transform:'perspective(260px) rotateX(-10deg) translateY(2px)',offset:.65},
   {transform:'none'}
  ],{duration:295,easing:'ease-out'})
 }
 if(net>0)Table.win(net,net>=resolved*4)
 if(sequence){
  const run=sequence
  const hold=net>0?(window.Celebration?.timing?.small??1220):650
  run.timer=setTimeout(()=>continueSequence(run),hold)
 }
}
// A sequence exists only in this tab. Check again inside the roll lock in
// case the player stopped or another tab changed the table while we waited.
function cancelSequence(){
 if(sequence)clearTimeout(sequence.timer)
 sequence=null
}
function stopSequence(){
 if(!sequence)return
 cancelSequence()
 draw()
}
function continueSequence(run){
 exclusive(()=>{
  if(run!==sequence)return
  if(busy||pending.length||!sum(state.bets)||document.hidden||document.querySelector('dialog[open]'))return stopSequence()
  roll()
 })
}
$('#settleBets').onclick=()=>{
 if(sequence)return stopSequence()
 if(busy||pending.length||!sum(state.bets))return
 sequence={}
 draw()
 continueSequence(sequence)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSequence()})
document.addEventListener('beforetoggle',e=>{if(e.newState==='open'&&e.target.matches('dialog'))stopSequence()},true)
addEventListener('pagehide',cancelSequence)
function roll(){
 if(busy||(!state.point&&!sum(bets())))return
 if(read().id!==state.id){load();return}
 const cost=newTotal()
 if(sequence&&cost)return stopSequence()
 // A roll with no new stake can always resolve chips paid at a previous level.
 if(cost&&sum(bets())>Table.maxBet){draw();return}
 if(cost&&!Table.pay(cost,sum(state.bets))){draw();shortFunds();return}
 state.cost=cost
 state.bets=bets();pending=[];busy=true
 state.pair=[1+Math.floor(Math.random()*6),1+Math.floor(Math.random()*6)]
 state.id=crypto.getRandomValues(new Uint32Array(2)).join('-')
 const style=Table.animate?nextThrow(state.id):null
 state.until=Date.now()+(style?.duration??250)
 state.rolling=true;save();scheduleSettlement()
 clearMarks()
 draw()
 if(style)throwDice(state.pair,style)
 rattle(style)
}
// A receipt uses the point and stakes as they were before the throw.
function reason({id,change},n,p){
 if(change===null){
  if(isLine(id)&&!p)return 'Point set at '+n
  return 'Waiting for '+(isLine(id)?p:id)+' or 7'
 }
 if(change===0)return '12 returns this bet'
 if(isLine(id))return p?(n===7?'7 before '+p:'Point '+p+' made'):'First roll of '+n
 if(places[id])return n===7?'7 before '+id:id+' before 7'
 if(id==='field'&&[2,12].includes(n))return 'Triple payout on '+n
 return (change>0?'Wins on ':'Misses on ')+n
}
function add(parent,tag,text,style){
 const el=document.createElement(tag)
 if(style)el.className=style
 el.textContent=text
 parent.append(el)
 return el
}
function receiptAt(index){
 const el=$('#receipt'),n=state.history[index],item=state.receipts?.[index]
 el.replaceChildren()
 Array.from($('#rollList').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
 if(!item){
  add(el,'h3','Rolled '+n)
  add(el,'p','Only the total was saved for this earlier roll.')
  return
 }
 const {pair,point,entries,net,paid,cost}=item
 add(el,'h3',pair.join(' + ')+' = '+n+' · '+rollName(pair,point))
 if(!entries.length){
  add(el,'p','Free roll. No chips were at stake.')
  return
 }
 const table=add(el,'table',''),head=table.createTHead().insertRow()
 for(const title of ['Bet','Stake','Net result'])add(head,'th',title)
 const body=table.createTBody()
 for(const entry of entries){
  const {id,stake,change}=entry
  const row=body.insertRow()
  const cell=add(row,'td',nameOf(id))
  add(cell,'small',reason(entry,n,point))
  add(row,'td',fmt(stake))
  add(row,'td',change===null?'In play':change===0?'Push':signed(change),change>0?'profit':change<0?'loss':'')
 }
 const row=table.createTFoot().insertRow()
 add(row,'th','Net result').colSpan=2
 add(row,'td',signed(net),net>0?'profit':net<0?'loss':'')
 const balance=add(el,'p','')
 if(cost!=null)add(balance,'span','New bets charged '+fmt(cost)+'. ')
 add(balance,'span',paid?'Returned to balance '+fmt(paid)+' including stakes.':'No chips returned this roll.')
 if(entries.some(e=>e.change===null))add(balance,'span','The net result excludes bets still in play.')
}
$('#history').onclick=event=>{
 const list=$('#rollList')
 list.replaceChildren()
 state.history.forEach((n,i)=>{
  const b=add(list,'button',n)
  b.setAttribute('aria-label',(i?i+' '+(i===1?'roll':'rolls')+' ago':'Latest roll')+', '+n)
  b.onclick=()=>receiptAt(i)
 })
 const selected=Array.from($('.totals').children).indexOf(event.target)
 receiptAt(Math.max(0,selected))
 $('#breakdown').scrollTop=0
 $('#breakdown').showModal()
}
const values=Table.denominations
Table.chips(values,chip=>{
 showReturn=false
 draw()
 if(Table.cash()-newTotal()<chip)shortFunds()
 else Table.say(fmt(chip)+' chip selected. Click a bet to add it.')
})
const colors=new Map(values.map((v,i)=>[v,$('#chips').children[i].style.getPropertyValue('--ink')]))
for(const b of buttons){
 const id=b.dataset.id
 const token=add(b,'span','','token')
 token.setAttribute('aria-hidden','true')
 const preview=()=>{
  if(!b.disabled)Table.say(nameOf(id)+' · '+instructions(id,bets()[id]||Table.chip))
 }
 b.onpointerenter=e=>{if(e.pointerType==='mouse')preview()}
 b.onfocus=()=>{if(b.matches(':focus-visible'))preview()}
 b.onpointerleave=b.onblur=()=>{if(!busy)Table.say(guide())}
 b.onclick=()=>{
  const chip=Table.chip
  if(busy||b.disabled||!Table.canAdd(sum(bets()),chip))return
  if(newTotal()+chip>Table.cash()){shortFunds();return}
  pending.push([id,chip])
  editBet()
 }
 Table.onUndo(b,()=>{
  if(busy)return
  const i=pending.findLastIndex(([spot])=>id===spot)
  if(i<0){
   if(state.bets[id])Table.say(nameOf(id)+' is already in play. Only new chips can be removed.')
   return
  }
  pending.splice(i,1)
  editBet()
 })
}
$('#undo').onclick=()=>{pending.pop();editBet()}
$('#clear').onclick=()=>{pending=[];editBet()}
const explorer=TableCoach.panel('rollExplorer','What if I roll…')
$('#whatIf').onclick=()=>{
 if(busy)return
 const {body}=explorer,{add}=TableCoach
 const p=state.point,placed=bets(),sample=!sum(placed)
 if(sample)placed[p||'pass']=1
 body.replaceChildren()
 const meta=add(body,'div','','coachMeta')
 add(meta,'strong',p?'Point on '+p:'Come-out roll')
 add(meta,'span',sample?'Example · $1 on '+nameOf(p||'pass'):fmt(sum(placed))+' on the table')
 const grid=add(body,'div','','rollGrid')
 const readout=add(body,'div','','rollReadout')
 readout.setAttribute('aria-live','polite')
 function inspect(n){
  for(const b of grid.children)b.setAttribute('aria-pressed',+b.dataset.sum===n)
  readout.replaceChildren()
  const ways=6-Math.abs(7-n)
  const point=p?(n===7||n===p?0:p):places[n]?n:0
  const call=p&&n===7?'Seven out':p===n?'Point made':point?'Point '+(p?'stays at ':'set to ')+point:'Come-out again'
  add(readout,'h3',n+' · '+call)
  add(readout,'div',ways+' of 36 dice combinations · '+Number((ways*100/36).toFixed(2))+'%','rollChance')
  let net=0,active=0
  for(const [id,stake] of Object.entries(placed)){
   const rate=result(id,n,p)
   if(rate===null)active+=stake
   else net+=stake*rate
   const row=add(readout,'div','','coachLine')
   add(row,'span',nameOf(id)+' · '+fmt(stake))
   add(row,'strong',rate===null?'Stays in play':!rate?'Push · returned':signed(money(stake*rate)),
    rate>0?'coachGood':rate<0?'coachBad':'')
  }
  const footer=add(readout,'div','','coachLine rollTotal')
  add(footer,'strong',signed(money(net))+' net')
  add(footer,'span',active?fmt(active)+' still in play':'All bets settle')
 }
 for(let n=2;n<=12;n++){
  const button=add(grid,'button',String(n))
  button.dataset.sum=n
  button.setAttribute('aria-label','Preview a roll of '+n)
  button.onclick=()=>inspect(n)
 }
 inspect(p||7)
 add(body,'p','Pick a total to see what settles and what stays in play. This preview uses rounded amounts and never rolls the dice.','coachNote')
 explorer.show()
}
$('#roll').onclick=()=>exclusive(()=>{
 if(sequence&&!busy)return
 if(!busy)return roll()
 const latest=read()
 if(!latest.rolling||latest.id!==state.id)return load()
 for(const source of contacts)source.stop()
 settle()
})
addEventListener('balancechange',()=>{if(!busy)draw()})
addEventListener('storage',e=>{
 if(e.key!==key)return
 $('#breakdown').close()
 explorer.dialog.close()
 load()
})
addEventListener('pageshow',e=>{if(e.persisted)load()})
load()
})()
