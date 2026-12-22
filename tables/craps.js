(()=>{
const $=s=>document.querySelector(s), key='slotHub.craps.1'
const fmt=v=>'$'+(v%1?v.toFixed(2):v)
const places={4:[9,5],5:[7,5],6:[7,6],8:[7,6],9:[7,5],10:[9,5]}
for(const [n,pay] of Object.entries(places)){
 $('#places').insertAdjacentHTML('beforeend','<button data-id="'+n+'">'+n+'<small>'+pay.join(':')+'</small></button>')
}
const buttons=[...document.querySelectorAll('#layout button')]
const cubes=[0,1].map(i=>new CasinoDie($('#dice'),i))
const pit=$('#pit'),wall=$('#backWall')
const dealerHands=new DealerHands(pit)
const {ease,sweep}=DealerHands
const release=580,wallHits=[846,888],bumps=[173,298,365],rollTime=1510
const mix=(a,b,t)=>a+(b-a)*t
const clamp=x=>Math.max(0,Math.min(1,x))
function showDice(pair){
 dealerHands.finish?.()
 pit.classList.remove('casting','scooping')
 pit.querySelector('.throw-dice')?.remove()
 for(const spot of wall.children)spot.style.opacity=0
 $('#dice').style.opacity=''
 cubes.forEach((cube,i)=>{
  cube.value=pair[i]
  cube.draw(...CasinoDie.angles[cube.value-1])
 })
}
function throwDice(pair){
 dealerHands.start()
 const {width:W,height:H}=dealerHands
 const origins=cubes.map(c=>dealerHands.center(c.element))
 const w=origins[0].width,mx=(origins[0].x+origins[1].x)/2,my=origins[0].y
 const wide=wall.offsetHeight>wall.offsetWidth
 const along=wide?W:H,across=wide?H:W,rail=wide?wall.offsetLeft:wall.offsetTop
 const layer=document.createElement('div')
 layer.className='throw-dice'
 pit.append(layer)
 $('#dice').style.opacity=0
 const dice=origins.map((origin,i)=>{
  const cube=new CasinoDie(layer,i)
  const side=i?1:-1,lane=wide?side:-side
  const from=CasinoDie.angles[cubes[i].value-1],to=CasinoDie.angles[pair[i]-1]
  const spot=wall.children[i]
  // Vary the points of contact without changing either rolled value.
  const variation=(Number(state.id.split('-')[i])%101-50)/100
  const contact=across*(.5+lane*(.195+.082*variation))
  spot.style[wide?'top':'left']=contact+'px'
  return {origin,cube,side,lane,from,to,spot,contact,variation}
 })
 // Reach over the pair, scoop into the palm, rotate palm up and cast.
 // The two dice stay in the same wrist frame throughout the wind-up.
 function pose(ms){
  const reach=sweep(ms,0,173),gather=ease(ms,116,257)
  const turn=sweep(ms,206,398),back=ease(ms,339,472)
  const withdraw=sweep(ms,644,842)
  const stroke=clamp((ms-470)/(release-470))**2+.44*(1-(1-clamp((ms-release)/73))**3)
  const shake=Math.sin((ms-355)*.042)*ease(ms,345,402)*(1-ease(ms,430,497))
  const roll=-.07+3.10*turn-.20*stroke+.10*shake
  const pitch=-.17+.08*turn+.22*stroke+.07*shake
  const angle=wide?-.11-.52*turn+.13*back-.51*stroke:.04+.18*turn-.17*stroke
  const size=Math.min(w*2.38,W*.31)*(1+.045*turn)
  const scale=size/80
  const advance=along*(wide?.126:.112)*stroke
  const x=mx+(wide?w*(.46*turn-.59*back+.08*shake)+advance:(W*.44-mx)*turn+w*.09*shake)
    -w*.35*Math.sin(roll)-w*(wide?3.4:.7)*withdraw
  const y=my+(wide?w*(.31*turn-.48*back+.08*shake):w*(.87*turn-.46*back)+advance)
    -size*2.28*(1-reach+withdraw)
  const grip=ease(ms,101,257)*(1-ease(ms,493,622))
  return {x,y,angle,roll,pitch,size,grip,scale,gather,turn,reach,
    project:Glove.projection(roll,pitch)}
 }
 function inPalm(hand,{side,origin}){
  const {angle,scale,gather}=hand
  const [u,v,z]=hand.project([side*16.7,side*1.4,0])
  const dx=(u*Math.cos(angle)-v*Math.sin(angle))*scale
  const dy=(u*Math.sin(angle)+v*Math.cos(angle))*scale
  return {
   x:mix(origin.x,hand.x+dx,gather),y:mix(origin.y,hand.y+dy,gather),
   dz:z*scale,width:mix(w,25.6*scale,gather)
  }
 }
 const cast=pose(release)
 for(const d of dice)d.start=inPalm(cast,d)
 // Keep the die's leading vertex on the rubber during impact. The first
 // low hop clips the felt before the rail. Three smaller hops follow it.
 function bounce(ms,d,i){
  const {cube,start,contact,variation,lane,from,to,side,spot}=d
  const hit=wallHits[i],after=ms-hit
  const t=clamp((ms-release)/(hit-release)),q=clamp((after-20)/390)
  const arc=(a,b)=>{const u=clamp((after-a)/(b-a));return 4*u*(1-u)}
  const short=clamp((t-.69)/.31)
  const height=after<0? (t<.69?(.69-t)*(.85+5*t):.8*short*(1-short)):
    .53*arc(20,bumps[0])+.27*arc(bumps[0],bumps[1])+.07*arc(bumps[1],bumps[2])
  const width=mix(start.width,w*.76,t)+w*.11*(height-.59*(1-t))+w*.09*q
  const spin=1-(1-q)**2
  const rock=after>bumps[1]?Math.sin((after-bumps[1])*.062)*39*(1-q):0
  const rx=from[0]+(wide?135:-215)*t
  const ry=from[1]+(wide?230:135)*t
  const yaw=cast.angle*180/Math.PI*(1-t)+side*(54*t*(1-spin)+32*Math.sin(q*Math.PI))
  cube.draw(mix(rx,to[0]+(wide?0:360),spin)+rock,mix(ry,to[1]-(wide?360:0),spin),
   yaw,mix(cast.roll,2*Math.PI,t),cast.pitch*(1-t))
  const leading=width*(wide?cube.right:cube.bottom)
  // Only the instant of contact depends on the rotating corners. Away
  // from the rail the center of mass is independent of the spin.
  const end=rail-mix(w*.52,leading,ease(after,-47,-6)*(1-ease(after,20,72)))+1.5
  const rebound=along*(.28+.083*side+.07*variation)
  const forward=Math.min(rail-leading+1.5,mix(wide?start.x:start.y,end,t*(1.15-.15*t))
   -rebound*(1-(1-q)**2.15)-(!wide?height*w*.28*t:0))
  const lateral=mix(wide?start.y:start.x,contact,t)+across*lane*(variation*.13-.056)*spin
   -(wide?w*.47*height*t:0)
  // A localized glint on the rubber at each separate impact.
  spot.style.opacity=String(ease(after,-12,12)*(1-ease(after,12,142)))
  return {x:wide?forward:lateral,y:wide?lateral:forward,width,height,dz:start.dz+w*t}
 }
 dealerHands.play(rollTime,t=>{
  const ms=t*rollTime,hand=pose(ms)
  const objects=[]
  const rack=sweep(ms,1350,1490)
  pit.classList.toggle('scooping',ms<738)
  pit.classList.toggle('casting',ms>=369&&ms<1345)
  if(ms>=1350){
   $('#dice').style.opacity=rack
   layer.style.opacity=1-rack
   cubes.forEach((cube,i)=>{
    if(cube.value!==pair[i]){
     cube.value=pair[i]
     cube.draw(...CasinoDie.angles[pair[i]-1])
    }
   })
  }
  dice.forEach((d,i)=>{
   const {cube,from}=d,die=cube.element
   let p
   if(ms<=release){
    p=inPalm(hand,d)
    p.height=hand.turn*.59
    cube.draw(...from,hand.angle*hand.gather*180/Math.PI,hand.roll*hand.gather,hand.pitch*hand.gather)
   }else p=bounce(ms,d,i)
   const {x,y,width,height,dz}=p
   die.style.zIndex=dz>0?'2':'1'
   die.style.setProperty('--shadow',w*height*.47+'px')
   die.style.setProperty('--softness',w*(.065+height*.097)+'px')
   die.style.transform='translate('+(x-w/2)+'px,'+(y-w/2)+'px) scale('+width/w+')'
   if(ms>200&&ms<842)objects.push({dx:x-hand.x,dy:y-hand.y,dz,width,basis:cube.basis})
  })
  if(ms>0&&ms<842)dealerHands.hand({
   ...hand,mode:'cup',side:1,spread:.21+.22*(1-hand.grip),
   shoulder:mx-w*1.35,object:objects
  })
 })
}
let contacts=[]
function rattle(reduced){
 contacts=[]
 const ctx=Table.audio()
 if(!ctx)return
 // Pair short filtered noise bursts with a resonant knock for each contact.
 const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.06),ctx.sampleRate)
 const samples=buffer.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 const impacts=reduced?[0,36,75,130,197].map(ms=>[ms,.22]):
  [[201,.17],[236,.2],[374,.19],[445,.17],...wallHits.flatMap(hit=>[
   [release+.69*(hit-release),.21],[hit,.45,true],
   ...bumps.map((delay,j)=>[hit+delay,[.29,.17,.09][j]])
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
 if(id==='craps')return craps?7:-1
 if(id==='seven')return n===7?4:-1
 if(id==='yo')return n===11?15:-1
 if(id==='field')return n===2||n===12?2:[3,4,9,10,11].includes(n)?1:-1
 if(!p&&n===12&&id==='dont')return 0
 const pass=p?(n===p?1:n===7?-1:null):(craps?-1:n===7||n===11?1:null)
 return pass===null?null:id==='pass'?pass:-pass
}
let state={point:0,bets:{},history:[]},pending=[],chip=1,busy=false
const sum=bets=>Object.values(bets).reduce((s,v)=>s+v,0)
function bets(){
 const all={...state.bets}
 for(const [id,v] of pending)all[id]=(all[id]||0)+v
 return all
}
function say(title,text){Table.say(title+(state.point?" · Point "+state.point:""));$('#call').textContent=title;$('#outcome').textContent=text}
function draw(){
 const all=bets(),p=state.point
 $('#puck b').classList.toggle('on',!!p)
 $('#puck b').textContent=p||'OFF'
 $('#puck span').textContent=p?'Point is '+p:'Come-out roll'
 $('#stakes b').textContent=fmt(sum(all))
 $('#undo').disabled=$('#clear').disabled=busy||!pending.length
 $('#roll').disabled=!busy&&(!p&&!sum(all))
 $('#roll').textContent=busy?'Skip roll':p&&!sum(all)?'Free roll':'Roll dice'
 $('#trail').innerHTML='Last rolls '+Array.from({length:6},(_,i)=>'<span>'+(state.history[i]||'–')+'</span>').join('')
 for(const b of buttons){
  const id=b.dataset.id
  b.disabled=busy||!!(p&&['pass','dont'].includes(id))
  b.classList.toggle('point',+id===p)
  if(all[id])b.dataset.bet=fmt(all[id])
  else delete b.dataset.bet
 }
 Table.lock(busy)
}
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
function read(){try{return JSON.parse(localStorage.getItem(key))||state}catch{return state}}
function exclusive(fn){if(navigator.locks)navigator.locks.request(key,fn);else fn()}
function load(){
 const latest=read()
 if(state.id!==latest.id)pending=[]
 state=latest
 if(state.rolling){
  busy=true;draw();say('Dice out','Bets locked')
  scheduleSettlement()
  return
 }
 busy=false
 showDice(state.pair||[5,3])
 if(state.title)say(state.title,state.text)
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
function settle(){
 const {pair,point:p}=state,n=pair[0]+pair[1]
 let net=0,paid=0,resolved=0
 for(const [id,v] of Object.entries(state.bets)){
  const r=result(id,n,p)
  if(r===null)continue
  const profit=Math.round(r*v*100)/100
  resolved+=v;net+=profit;paid+=v+profit
  delete state.bets[id]
  if(r>0)$('#layout [data-id="'+id+'"]').classList.add('mark')
 }
 net=Math.round(net*100)/100
 state.history=[n,...state.history.slice(0,5)]
 state.point=p?(n===7||n===p?0:p):places[n]?n:0
 state.title=n+' · '+(p&&n===7?'Seven out':p===n?'Point made':!p&&state.point?'Point set':n===2?'Snake eyes':n===12?'Boxcars':n===11?'Yo eleven':n===7?'Natural':pair[0]===pair[1]?'Doubles':pair.join(' + '))
 const left=sum(state.bets)
 state.text=(net>0?'Won +'+fmt(net):net<0?'Lost '+fmt(-net):resolved?'Broke even':'No bets settled')+(left?' · '+fmt(left)+' in play':'')
 state.rolling=false;save()
 if(paid)Table.credit(Math.round(paid*100)/100)
 showDice(pair);say(state.title,state.text);busy=false;draw()
 if(net>0)Table.win(net,net>=resolved*4)
}
function roll(){
 if(busy||(!state.point&&!sum(bets())))return
 if(read().id!==state.id){load();return}
 const cost=sum(bets())-sum(state.bets)
 if(cost&&!Table.pay(cost)){say('Not enough funds','Clear or reduce your new bets.');return}
 state.bets=bets();pending=[];busy=true
 state.pair=[1+Math.floor(Math.random()*6),1+Math.floor(Math.random()*6)]
 const reduced=!Table.animate
 state.id=crypto.getRandomValues(new Uint32Array(2)).join('-')
 state.until=Date.now()+(reduced?250:rollTime)
 state.rolling=true;save();scheduleSettlement()
 buttons.forEach(b=>b.classList.remove('mark'))
 draw();say('Dice out','Bets locked')
 if(!reduced)throwDice(state.pair)
 rattle(reduced)
}
for(const b of buttons)b.onclick=()=>{
 if(sum(bets())-sum(state.bets)+chip>Table.cash()){say('Not enough funds','Choose a smaller chip or clear new bets.');return}
 pending.push([b.dataset.id,chip]);Table.click()
 buttons.forEach(b=>b.classList.remove('mark'))
 say('Bets open','Roll when ready.');draw()
}
$('#undo').onclick=()=>{pending.pop();Table.click();draw()}
$('#clear').onclick=()=>{pending=[];Table.click();draw()}
$('#roll').onclick=()=>exclusive(()=>{
 if(!busy)return roll()
 const latest=read()
 if(!latest.rolling||latest.id!==state.id)return load()
 for(const source of contacts)source.stop()
 settle()
})
for(const b of buttons)Table.onUndo(b,()=>{
 if(busy)return
 const i=pending.findLastIndex(([id])=>id===b.dataset.id)
 if(i<0)return
 pending.splice(i,1);Table.click();draw();say('Chip removed','Bets open')
})
Table.chips([1,5,10,25,100],v=>chip=v)
addEventListener('storage',e=>{if(e.key===key)load()})
addEventListener('pageshow',e=>{if(e.persisted)load()})
load()
})()
