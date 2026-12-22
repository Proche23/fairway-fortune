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
function showDice(pair,animate=false){
 cubes.forEach((cube,i)=>{
  const [x,y]=angles[pair[i]-1]
  const rotation=(a,b)=>'rotateX('+a+'deg) rotateY('+b+'deg)'
  const end=rotation(-x,-y)
  const old=cube.style.transform
  cube.style.transform=end
  Array.from(cube.children).forEach((f,j)=>f.classList.toggle('top',j===pair[i]-1))
  if(!animate)return
  const duration=i?950:850
  cube.animate({transform:[old,rotation(340,180),rotation(640-x,(i?-300:300)-y),rotation(731-x,(i?-370:370)-y),rotation(720-x,(i?-360:360)-y)]},{duration,easing:'ease-out'})
  const a=i?1:-1
  cube.parentElement.parentElement.animate([
   {transform:'translate(0,0)',offset:0},
   {transform:'translate('+a*16+'%,-71%) scale(1.23)',offset:.24},
   {transform:'translate('+a*20+'%,12%)',offset:.48},
   {transform:'translate('+a*13+'%,-24%) scale(1.1)',offset:.62},
   {transform:'translate('+a*6+'%,4%)',offset:.76},
   {transform:'translate(0,-7%)',offset:.87},
   {transform:'none',offset:1}
  ],duration)
 })
}
let contacts=[]
function rattle(speed){
 contacts=[]
 const ctx=Table.audio()
 if(!ctx)return
 // Pair short filtered noise bursts with a resonant knock for each contact.
 const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.06),ctx.sampleRate)
 const samples=buffer.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 ;[0,45,96,135,408,456,646,722,820,918].forEach((ms,i)=>{
  const t=ctx.currentTime+ms*speed/1000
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
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 state.id=crypto.getRandomValues(new Uint32Array(2)).join('-')
 state.until=Date.now()+(reduced?250:955)
 state.rolling=true;save();scheduleSettlement()
 buttons.forEach(b=>b.classList.remove('mark'))
 draw();say('Dice out','Bets locked')
 showDice(state.pair,!reduced)
 rattle(reduced?.24:1)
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
 for(const a of $('#dice').getAnimations({subtree:true}))a.finish()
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
