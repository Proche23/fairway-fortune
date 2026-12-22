(()=>{
const $=s=>document.querySelector(s), key='slotHub.craps.1'
const fmt=v=>'$'+(v%1?v.toFixed(2):v)
const places={4:[9,5],5:[7,5],6:[7,6],8:[7,6],9:[7,5],10:[9,5]}
for(const [n,pay] of Object.entries(places)){
 $('#places').insertAdjacentHTML('beforeend','<button data-id="'+n+'">'+n+'<small>'+pay.join(':')+'</small></button>')
}
const buttons=[...document.querySelectorAll('#layout button')]
const angles=[[0,0],[0,90],[90,0],[-90,0],[0,-90],[0,180]]
const dots=['5','19','159','1379','13579','134679']
const cubes=[0,1].map(()=>{
 const die=document.createElement('div')
 die.className='die'
 die.innerHTML='<div><div class="cube"></div></div>'
 $('#dice').append(die)
 const cube=die.querySelector('.cube')
 angles.forEach(([x,y],i)=>{
  const face=document.createElement('div')
  face.style.transform='rotateX('+x+'deg) rotateY('+y+'deg) translateZ(calc(var(--die)*.5))'
  face.innerHTML=[...dots[i]].map(p=>'<i style="grid-area:'+Math.ceil(p/3)+'/'+((p-1)%3+1)+'"></i>').join('')
  cube.append(face)
 })
 return cube
})
const dealerHands=new DealerHands($('#pit'))
const rotation=(a,b)=>'rotateX('+a+'deg) rotateY('+b+'deg)'
const rollTime=1920
function showDice(pair){
 dealerHands.finish?.()
 cubes.forEach((cube,i)=>{
  const [x,y]=angles[pair[i]-1]
  const die=cube.closest('.die')
  die.style.transform=''
  die.style.removeProperty('--shadow')
  die.style.removeProperty('--softness')
  cube.style.transform=rotation(-x,-y)
  Array.from(cube.children).forEach((f,j)=>f.classList.toggle('top',j===pair[i]-1))
 })
}
function throwDice(pair){
 dealerHands.start()
 const ease=DealerHands.ease
 const dice=cubes.map((cube,i)=>{
  const die=cube.closest('.die')
  const current=Array.from(cube.children).findIndex(f=>f.classList.contains('top'))
  return {die,cube,origin:dealerHands.center(die),from:angles[current],to:angles[pair[i]-1]}
 })
 // The dice stay in the fingers until release. Project three successively
 // smaller ballistic arcs onto the felt and settle each cube on its own face.
 dealerHands.play(rollTime,t=>{
  const ms=t*rollTime
  dice.forEach(({die,cube,origin,from,to},i)=>{
   const side=i?1:-1,w=origin.width
   const time=ms-i*32
   const withdraw=ease(time,1072,1380)
   const reach=ease(time,0,294)-withdraw
   const grip=ease(time,242,446)-ease(time,977,1100)
   const lift=ease(time,460,702)
   const shake=Math.sin((time-605)*.039)*ease(time,590,722)*(1-ease(time,848,941))
   const toss=ease(time,870,1018)
   const release=1018+i*32
   const flight=Math.max(0,Math.min(1,(ms-release)/(i?846:773)))
   const carry=1-ease(flight,0,.62)
   const arc=(a,b)=>Math.max(0,4*(flight-a)*(b-flight)/((b-a)**2))
   const height=arc(0,.48)*.79+arc(.48,.78)*.29+arc(.78,.94)*.09
   const room=Math.min(1,origin.y/(w*2.6))
   const holdX=w*side*(.015*lift+.037*shake)
   const holdY=w*(-.27*lift+.105*shake+.52*toss)*room
   const dx=holdX*carry+w*side*.21*Math.sin(flight*Math.PI)
   const dy=holdY*carry+w*(.17*Math.sin(flight*Math.PI)-height*.45)
   const scale=1+.085*lift*carry+height*.10
   const rotationZ=side*(7*shake+12*lift*carry-8*toss*carry)
   const airborne=lift*carry+height
   die.style.setProperty('--shadow',w*airborne*.32+'px')
   die.style.setProperty('--softness',w*(.07+airborne*.09)+'px')
   die.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+') rotate('+rotationZ+'deg)'
   if(flight>0){
    const spin=1-(1-flight)**2
    const rock=flight>.76?Math.sin((flight-.76)*Math.PI/.12)*40*(1-flight):0
    cube.style.transform=rotation(-from[0]+(720+from[0]-to[0])*spin+rock,-from[1]+(side*360+from[1]-to[1])*spin)
    for(const f of cube.children)f.classList.remove('top')
   }
   if(reach>0){
    // Follow through towards the felt after letting go. The fingers no
    // longer track the dice as they bounce away from the point of release.
    const follow=ease(time,1018,1160)
    const x=origin.x+holdX+side*w*(.27*(1-reach)+.09*follow)
    const y=(origin.y+holdY+.16*w*room*follow)*reach-w*.92*(1-reach)
    const theta=(rotationZ+(i?-16:15))*Math.PI/180
    const handAngle=(side*(7*shake+12*lift-8*toss)+(i?-16:15))*Math.PI/180
    dealerHands.hand({
     x,y,mode:'die',side,angle:handAngle+.05*side-.16*side*follow,
     roll:-.16+.23*lift-.19*toss,pitch:-.24-.17*lift+.23*toss+.06*shake,
     shoulder:origin.x+side*w*.9,size:w*(1+.085*lift)*1.34,grip,spread:.4*(1-grip),
     object:flight===0?{dx:origin.x+dx-x,dy:origin.y+dy-y,width:w*scale,rotation:theta}:null
    })
   }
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
 const impacts=reduced?[0,20,40,56,94,111,150,173,195,222]:[405,446,702,821,1389,1456,1621,1710,1745,1845]
 impacts.forEach((ms,i)=>{
  const t=ctx.currentTime+ms/1000
  const amp=i<4?.18:i<6?.42:i<8?.23:.11
  const f=(i%2?860:610)+Math.random()*150
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),osc=ctx.createOscillator()
  src.buffer=buffer
  filter.type='bandpass';filter.frequency.value=f*4;filter.Q.value=1.4
  src.connect(filter).connect(gain).connect(Table.output)
  gain.gain.setValueAtTime(amp,t);gain.gain.exponentialRampToValueAtTime(.001,t+.055)
  contacts.push(src,osc)
  src.start(t)
  osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(f*.45,t+.025)
  const tone=ctx.createGain()
  tone.gain.setValueAtTime(amp*.4,t);tone.gain.exponentialRampToValueAtTime(.0001,t+.04)
  osc.connect(tone).connect(Table.output);osc.start(t);osc.stop(t+.05)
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
