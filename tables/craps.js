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
 state.id=crypto.getRandomValues(new Uint32Array(2)).join('-')
 const style=Table.animate?nextThrow(state.id):null
 state.until=Date.now()+(style?.duration??250)
 state.rolling=true;save();scheduleSettlement()
 buttons.forEach(b=>b.classList.remove('mark'))
 draw();say('Dice out','Bets locked')
 if(style)throwDice(state.pair,style)
 rattle(style)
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
