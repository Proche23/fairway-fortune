(()=>{
'use strict'
const $=id=>document.getElementById(id)
const id=new URLSearchParams(location.search).get('game')
const game=ArcadeGames.find(g=>g.id===id)||ArcadeGames[0]
const css=document.documentElement.style
const crown=game.id==='crown',key='slotHub.slot.'+game.id+'.1'
const cash=cents=>(cents/100).toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:cents%100?2:0})
const times=n=>Number((n/100).toFixed(2))+'×'
const rng=Reels.random()
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const bank={volume:50,muted:false}
const options=[1,2,5,10,25,50,100]
let bet=1,busy=false,skipping=false,last,frame,delay,ctx,output,pending
const runs=new Set()
const ratio=game.cols===3?1.45:game.rows===3?1.65:game.rows===4?1.38:game.id==='sugar'?1.1:1.24
css.setProperty('--ink',game.ink)
css.setProperty('--accent',game.color)
css.setProperty('--scene','url("art/'+game.atlas+'.webp")')
css.setProperty('--size',game.index<8?'200.5% 200.5%':'100% 200.5%')
css.setProperty('--offset',game.offset)
css.setProperty('--ratio',ratio)
css.setProperty('--atlas','url("art/icons-'+(game.index<5?'a':'b')+'.webp")')
document.title=game.title+' • Game Hub'
document.body.className=game.font
document.body.dataset.slot=game.id
const heading=document.querySelector('h1')
const words=game.id==='storm'?['Storm','smith']:game.title.split(' ')
heading.innerHTML=words.map(w=>'<span>'+w+'</span>').join(' ')
heading.setAttribute('aria-label',game.title)
$('feature').textContent=game.feature
$('what').textContent=game.hint
$('format').textContent=game.tag
const instructions={ways:'Match from the left',any:'Match anywhere',cluster:'Match along edges',lines:'Match from the left'}
$('mechanic').textContent=game.id==='heist'?'10 lines':game.id==='disco'?'5 lines':instructions[game.type]

// Bounding boxes in the two 1254 × 1254 transparent symbol sheets.
const bounds=[
 [[19,3,238,261],[269,14,255,248],[542,38,197,218],[757,16,231,244],[1006,27,234,235]],
 [[9,266,250,251],[267,268,238,249],[506,267,248,250],[774,296,204,208],[981,304,273,198]],
 [[8,549,269,184],[279,526,233,225],[525,522,197,234],[731,540,256,193],[995,528,250,222]],
 [[1,750,246,245],[261,754,253,243],[507,762,231,239],[751,754,249,243],[1029,747,179,251]],
 [[3,1007,256,237],[265,1002,231,232],[508,1001,230,229],[740,1023,277,201],[1004,999,250,247]],
 [[8,13,251,235],[267,43,233,201],[505,14,241,243],[754,29,242,207],[1010,15,228,235]],
 [[2,254,256,243],[263,277,238,195],[506,304,240,167],[767,257,216,248],[989,277,265,194]],
 [[10,499,241,251],[253,492,251,255],[510,510,232,232],[762,507,224,238],[1006,496,239,251]],
 [[11,759,236,225],[265,752,237,231],[512,751,230,231],[750,772,244,210],[1008,750,235,239]],
 [[2,994,256,247],[259,1000,244,222],[502,994,242,245],[749,996,242,240],[1006,988,233,252]]
]
const icons=bounds[game.index].map(([x,y,w,h],i)=>{
 const scale=89/Math.max(w,h)
 return '<span aria-hidden="true" class="art" style="width:'+w*scale+'cqmin;height:'+h*scale+'cqmin;background-size:'+125400/w+'% '+125400/h+'%;background-position:'+x*100/(1254-w)+'% '+y*100/(1254-h)+'%"></span>'
})
function tile(s,value=0){
 if(s<0)return ''
 if(s===Reels.COIN)return '<span class="moneycoin">'+times(value)+'</span>'
 if(s===Reels.SCATTER)return '<span class="magic scatter">'+(crown?'DIVE':'FREE')+'</span>'
 if(s===Reels.WILD)return game.id==='dragon'?'<span class="magic multi">WILD<br>2×</span>':'<span class="magic">WILD</span>'
 if(s<5)return icons[s]+(value?'<b class="fishValue">'+times(value)+'</b>':'')
 return '<span class="rank val'+s+'">'+game.symbols[s]+'</span>'
}
function cell(s,value,add=''){
 const name=game.symbols[s]||({9:'Wild',10:'Gold coin',11:crown?'Dive':'Aurora'})[s]||'Empty'
 return '<div role="img" aria-label="'+name+(value?' '+times(value):'')+'" class="cell '+add+'">'+tile(s,value)+'</div>'
}
const reels=Array.from({length:game.cols},()=>{
 const column=document.createElement('div')
 column.className='reel'
 $('reels').append(column)
 return column
})
function show(f){
 frame=f
 $('effects').replaceChildren()
 $('lines').replaceChildren()
 $('reels').classList.remove('hasWin')
 f.b.forEach((col,x)=>{
  reels[x].style.setProperty('--n',col.length)
  reels[x].innerHTML='<div class="strip">'+col.map((s,y)=>cell(s,f.values?.[x*10+y],f.mode==='free'&&s===9?'ice':'')).join('')+'</div>'
 })
}
function ticker(message,won=false){
 $('ticker').textContent=message
 $('ticker').classList.toggle('profit',won)
}
function hud(){
 $('stake').textContent=cash(bet*100)
 $('less').disabled=busy||bet===options[0]
 $('more').disabled=busy||bet===options.at(-1)
 $('receipt').disabled=busy||!last
 $('receipt').setAttribute('aria-label','Last payout '+$('paid').textContent+'. Review spin')
 $('rules').disabled=busy
 $('spin').classList.toggle('busy',busy)
 $('spin').querySelector('span').textContent=busy?'Skip':'Spin'
 $('spin').disabled=!!pending||busy&&skipping
}
function changeBet(d){
 if(busy)return
 bet=options[options.indexOf(bet)+d]||bet
 sound();note(d>0?815:630,.08,.06)
 hud()
 ticker(bet*100>Bank.read()?'Lower the bet or refresh funds in the Hub.':game.hint)
}
function levels(){
 const off=bank.muted||!bank.volume
 $('sound').setAttribute('aria-label',off?'Enable sound':'Mute sound')
 $('wave').setAttribute('d',off?'m17 10 5 5m0-5-5 5':'M16 9q3 3 0 6M19 6q6 6 0 12')
 $('volume').value=bank.volume
 if(output)output.gain.setTargetAtTime(off||document.hidden?0:bank.volume/100,ctx.currentTime,.012)
}
function sound(){
 if(!window.AudioContext||bank.muted||!bank.volume)return
 if(!ctx){
  ctx=new AudioContext()
  output=ctx.createGain();output.connect(ctx.destination);levels()
 }
 if(ctx.state==='suspended')ctx.resume()
}
function note(freq,length,amp,kind='sine',end=freq,offset=0){
 if(!ctx||skipping||bank.muted||!bank.volume)return
 const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+offset
 osc.type=kind;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+length*.85)
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(amp,t+.006);gain.gain.exponentialRampToValueAtTime(.0001,t+length)
 osc.connect(gain).connect(output);osc.start(t);osc.stop(t+length+.01)
}
function noise(freq,end,seconds,amp){
 if(!ctx||bank.muted||!bank.volume||skipping)return
 const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),t=ctx.currentTime
 const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*seconds),ctx.sampleRate),wave=buffer.getChannelData(0)
 for(let i=0;i<wave.length;i++)wave[i]=Math.random()*2-1
 src.buffer=buffer
 filter.type='bandpass';filter.Q.value=1.25
 filter.frequency.setValueAtTime(freq,t);filter.frequency.exponentialRampToValueAtTime(end,t+seconds)
 gain.gain.setValueAtTime(amp,t);gain.gain.exponentialRampToValueAtTime(.0001,t+seconds)
 src.connect(filter).connect(gain).connect(output);src.start()
}
function cue(kind){
 const root=[196,246.94,329.63,293.66,164.81,220,261.63,246.94,349.23,196][game.index]
 if(kind==='smash'){
  note(144,.62,.55,'triangle',30);noise(390,66,.71,1.12)
  note(108,.68,.18,'sawtooth',47,.07)
 }else if(kind==='bolt'){noise(3600,98,.63,.73);note(77,.5,.38,'triangle',39)}
 else if(kind==='hold'){note(1250,.27,.105,'sine',960);note(2030,.28,.09,'sine',1980,.07)}
 else if(kind==='wheel'){
  for(const t of [0,.036,.075,.115,.16,.21,.266,.33,.40,.48,.57,.67,.79,.94,1.13,1.38])note(1080,.043,.095,'triangle',385,t)
 }
 else if(kind==='catch'){noise(1500,360,.4,.33);note(380,.19,.09,'sine',940);note(640,.22,.09,'sine',1320,.13)}
 else if(kind==='breath'){noise(380,1600,.45,.18);[660,990,1320].forEach((f,i)=>note(f,.33,.065,'sine',f,i*.07))}
 else if(kind==='mirror'){note(250,.41,.11,'sine',1300);note(1540,.43,.085,'sine',280,.08)}
 else if(kind==='free'){noise(5000,1600,.5,.25);note(1660,.48,.07);note(2210,.53,.05,'sine',2180,.09)}
 else [0,4,7].forEach((n,i)=>note(root*2**(n/12),.3,.11,'triangle',root*2**(n/12),i*.045))
}
$('sound').onclick=()=>{bank.muted=!!bank.volume&&!bank.muted;bank.volume||=50;sound();levels();Bank.sound(bank);note(790,.1,.08)}
$('volume').oninput=e=>{bank.volume=+e.target.value;bank.muted=false;sound();levels();Bank.sound(bank)}
document.addEventListener('visibilitychange',levels)
const animate=(el,keyframes,ms,easing='ease-out')=>{
 if(skipping||motion.matches)return Promise.resolve()
 const a=el.animate(keyframes,{duration:ms,easing})
 runs.add(a)
 return a.finished.catch(()=>{}).finally(()=>runs.delete(a))
}
function sleep(ms){
 if(skipping)return Promise.resolve()
 return new Promise(resolve=>{
  const timer=setTimeout(done,motion.matches?Math.min(ms,125):ms)
  function done(){delay=null;clearTimeout(timer);resolve()}
  delay=done
 })
}
function skip(){
 if(pending)return
 skipping=true
 for(const a of runs)a.finish()
 delay?.()
 hud()
}
function mark(f){
 const wins=new Set(f.hits.flatMap(h=>h.cells))
 if(!wins.size)return
 $('reels').classList.add('hasWin')
 wins.forEach(k=>{
  const el=reels[Math.floor(k/10)].firstElementChild.children[k%10]
  el.classList.add('win')
  if(el.firstElementChild)animate(el.firstElementChild,[{scale:1},{scale:1.09,offset:.35},{scale:1}],380)
 })
 const paths=f.hits.filter(h=>h.path).slice(0,5)
 if(!paths.length)return
 const box=$('reels').getBoundingClientRect()
 $('lines').setAttribute('viewBox','0 0 '+box.width+' '+box.height)
 $('lines').innerHTML=paths.map(h=>'<polyline points="'+h.cells.map(k=>[(Math.floor(k/10)+.5)*box.width/game.cols,(k%10+.5)*box.height/game.rows].join(',')).join(' ')+'"/>').join('')
}
async function roll(f){
 const prev=frame
 show(f)
 if(skipping||motion.matches){note(240,.06,.09);await sleep(120);return}
 const free=f.mode==='free'
 noise(1030,180,.39,.25)
 await Promise.all(reels.map(async (r,x)=>{
  const strip=r.firstElementChild,n=f.b[x].length
  const extra=4+x
  const before=prev.b[x]
  for(let i=0;i<extra;i++)strip.insertAdjacentHTML('beforeend',cell(Math.floor(Math.random()*game.symbols.length)))
  strip.insertAdjacentHTML('beforeend',before.map((s,y)=>cell(s,prev.values?.[x*10+y])).join(''))
  for(const k of f.locks||[])if(Math.floor(k/10)===x){
   r.insertAdjacentHTML('beforeend',cell(9,0,'locked ice'))
   r.lastElementChild.style.setProperty('--y',k%10)
  }
  const dist=(n+extra)*100/n
  const t=free?335+x*46:525+x*90
  await animate(strip,[{transform:'translateY(-'+dist+'%)'},{transform:'translateY(-'+dist*.86+'%)',filter:'blur(2px)',offset:.22},{transform:'translateY(-13%)',filter:'blur(1.2px)',offset:.83},{transform:'translateY(3%)',offset:.94},{transform:'translateY(0)'}],t,'cubic-bezier(.34,.07,.48,1)')
  if(!skipping){note(184+x*10,.11,.19,'triangle',70);noise(2100,900,.065,.21)}
  while(strip.children.length>n)strip.lastElementChild.remove()
  r.querySelectorAll('.locked').forEach(el=>el.remove())
 }))
}
async function drop(f){
 const old=frame,cleared=new Set(old.hits.flatMap(h=>h.cells))
 const gone=[...cleared].map(k=>reels[Math.floor(k/10)].firstElementChild.children[k%10])
 await Promise.all(gone.map(el=>animate(el,[{scale:1},{scale:1.09,opacity:.85},{scale:.2,opacity:0}],195)))
 show(f)
 const falling=[]
 f.b.forEach((col,x)=>{
  const from=old.b[x].map((_,y)=>y).filter(y=>!cleared.has(x*10+y))
  const fresh=col.length-from.length
  col.forEach((s,y)=>{
   const offset=y<fresh?fresh:y-from[y-fresh]
   if(offset)falling.push(animate(reels[x].firstElementChild.children[y],[{translate:'0 -'+100*offset+'%'},{translate:'0 4%',offset:.87},{translate:'0'}],240+offset*34,'ease-in'))
  })
 })
 await Promise.all(falling)
 note(348,.1,.12,'triangle',153)
}
function impact(layer,x){
 if(skipping||motion.matches)return
 const w=layer.clientWidth,h=layer.clientHeight
 for(let i=0;i<18;i++){
  const shard=document.createElement('i'),angle=2*Math.PI*i/18
  shard.className='shard'
  shard.style.left=(x+.5)*20+'%'
  layer.append(shard)
  const dx=w*(.15+(i%4)*.055)*Math.cos(angle),dy=h*.53*Math.sin(angle)
  animate(shard,[{scale:.25},{scale:1.4,opacity:1,offset:.25},{translate:dx+'px '+dy+'px',rotate:(i%2?-280:240)+'deg',opacity:0}],445+i%4*40,'cubic-bezier(.08,.58,.36,1)').then(()=>shard.remove())
 }
}
async function collectFish(f,layer){
 const [captain,...fish]=f.hits.at(-1).cells
 const x=k=>(Math.floor(k/10)+.5)*layer.clientWidth/5
 const y=k=>(k%10+.5)*layer.clientHeight/3
 cue('catch')
 await Promise.all(fish.map(async(k,i)=>{
  const value=document.createElement('b')
  value.className='catch'
  value.textContent=times(f.values[k])
  layer.append(value)
  const at=(a,b)=>'translate(-50%,-50%) translate('+a+'px,'+b+'px)'
  await animate(value,[{transform:at(x(k),y(k)),scale:.65},{transform:at((x(k)+x(captain))/2,(y(k)+y(captain))*.42),offset:.48},{transform:at(x(captain),y(captain)),opacity:0}],500+i*72,'ease-in-out')
  value.remove()
  note(620*2**(i/12),.19,.09,'sine',920*2**(i/12))
 }))
}
async function effect(f){
 const layer=$('effects')
 if(game.id==='tide'&&f.label){
  await collectFish(f,layer)
 }else if(game.id==='dragon'&&f.paid){
  const wilds=[...new Set(f.hits.flatMap(h=>h.cells))].filter(k=>f.b[Math.floor(k/10)][k%10]===9)
  if(wilds.length){
   cue('breath')
   await Promise.all(wilds.map(k=>animate(reels[Math.floor(k/10)].firstElementChild.children[k%10].firstElementChild,[{scale:1},{scale:1.16,rotate:'20deg',filter:'brightness(1.65)',offset:.45},{scale:1}],450)))
  }
 }else if(f.mode==='wheel'){
  layer.innerHTML='<div class="wheelFrame"><div class="wheel">'+Reels.wheel.map((v,i)=>'<span style="--i:'+i+'">'+times(v)+'</span>').join('')+'</div></div>'
  const wheel=layer.querySelector('.wheel')
  wheel.style.transform='rotate('+(1440-f.wedge*45)+'deg)'
  cue('wheel')
  await animate(wheel,[{transform:'rotate(0deg)'},{transform:wheel.style.transform}],1590,'cubic-bezier(.12,.55,.22,1)')
  note(980,.45,.1);await sleep(550);layer.replaceChildren()
 }else if(f.mode==='smash'){
  cue('smash')
  layer.innerHTML=f.reels.map(x=>'<div class="roar" style="left:'+20*x+'%"><div class="badgeArt">'+icons[0]+'</div><b>WILD</b></div>').join('')
  for(const el of layer.children)animate(el,[{translate:'0 -100%',scale:1.6},{translate:'0',scale:1,offset:.63},{scale:1.1,offset:.78},{scale:1}],375,'ease-in')
  await sleep(235)
  for(const x of f.reels)impact(layer,x)
  noise(550,95,.42,.91);note(105,.43,.42,'triangle',36)
  await animate($('field').parentNode,[{translate:'0 0'},{translate:'-5px 9px'},{translate:'4px -4px'},{translate:'-2px 4px'},{translate:'0'}],340)
  await sleep(330);show(f)
 }else if(f.mode==='hold'||f.mode==='mirror'){
  if(f.mode==='hold'){
   const open=[...$('reels').querySelectorAll('.cell:empty')]
   await Promise.all(open.map(el=>animate(el,[{backgroundColor:'#ffc05e00'},{backgroundColor:'#ffc05e38',offset:.42},{backgroundColor:'#ffc05e00'}],245)))
  }
  if(f.targets.length)cue(f.mode)
  else note(180,.21,.15,'triangle',78)
  await Promise.all(f.targets.map(k=>animate(reels[Math.floor(k/10)].firstElementChild.children[k%10],[{transform:'rotateY(180deg) scale(.45)',opacity:0},{transform:'rotateY(0deg) scale(1.05)',offset:.8},{transform:'none'}],340)))
  await sleep(290)
 }else if(f.effect){
  cue(f.effect)
  if(f.effect==='bolt'){
   layer.innerHTML='<svg class="bolt" viewBox="0 0 600 500" preserveAspectRatio="none"><path d="M412 0 270 145 330 131 199 276 302 244 156 454 398 196 319 223 433 90 369 105Z" fill="#f4ffff"/><path d="M241 250 104 124 111 166 12 71 M288 302 511 130 489 185 590 110" stroke="#bff5ff" stroke-width="6" fill="none"/></svg>'
  }
  layer.insertAdjacentHTML('beforeend','<div class="burst">'+f.label+'</div>')
  await animate(layer,[{opacity:0,scale:1.5},{opacity:1,scale:1,offset:.25},{opacity:1,offset:.76},{opacity:0}],635)
  layer.replaceChildren()
 }
}
async function present(r){
 let subtotal=0
 for(const [index,f] of r.frames.entries()){
  if(skipping)break
  if(index)ticker(f.label||'New symbols')
  if(f.mode==='spin'||f.mode==='free')await roll(f)
  else if(f.mode==='drop')await drop(f)
  else if(f.mode!=='smash')show(f)
  if(skipping)break
  if(f.mode==='free'&&f.locks.length)cue('free')
  if(f.label)ticker(f.label)
  await effect(f)
  subtotal+=f.paid
  $('paid').textContent=cash(r.bet*subtotal)
  mark(f)
  if(f.paid){
   const result=(f.label||f.hits[0].label)+' · '+cash(f.paid*r.bet)
   ticker(result)
   if(index<r.frames.length-1){cue('match');await sleep(545)}
  }else if(f.mode==='free')await sleep(240)
  else if(!index&&r.frames.length>1)await sleep(220)
 }
}
function save(r){
 last=r
 try{localStorage.setItem(key,JSON.stringify(r))}catch{}
}
function read(){
 try{return JSON.parse(localStorage.getItem(key))||last}catch{return last}
}
function summary(r){
 const total=r.units*r.bet,net=total-100*r.bet
 const event=r.frames.find(f=>f.mode==='smash'||f.mode==='free'||f.mode==='hold'||f.mode==='wheel'||f.mode==='mirror'||f.effect)
 let label=event?game.feature:r.frames.length>1?'Cascade':r.frames[0].label||''
 if(r.treasure)label='Chest '+(r.treasure.index+1)+' · '+times(r.treasure.prize)
 const desc=net>0?'Net +'+cash(net):net===0?'Bet returned':total?'Net −'+cash(-net):'No payout'
 ticker((label?label+' · ':'')+desc,net>0)
 $('paid').textContent=cash(total)
 $('balance').textContent=cash(Bank.read())
}
function settle(r,celebrate=true){
 pending=null
 skipping=false
 busy=false
 const end=r.frames.at(-1)
 show(end);mark(end)
 summary(r)
 hud()
 if(celebrate&&r.units>100){
  Celebration.win({amount:(r.units-100)*r.bet/100,big:r.units>=800,context:ctx,output,balance:$('balance'),theme:game.color})
 }
}
function openPick(r){
 skipping=false;busy=true;pending=r;hud()
 const dialog=$('treasure'),chests=$('chests')
 $('pickTitle').textContent='Treasure dive'
 chests.replaceChildren()
 dialog.querySelector('p').textContent='Choose one chest to add its prize to this spin.'
 r.choice.forEach((prize,index)=>{
  const b=document.createElement('button')
  b.innerHTML='<div class="sample">'+icons[2]+'</div><span>Chest '+(index+1)+'</span>'
  b.onclick=()=>exclusive(async()=>{
   if(pending!==r||b.disabled)return
   const saved=read()
   if(saved?.serial!==r.serial||!saved.choice){dialog.close();return restore()}
   b.classList.add('chosen')
   Array.from(chests.children).forEach((el,i)=>{
    el.disabled=true
    el.querySelector('span').textContent=times(r.choice[i])
   })
   r.treasure={index,prize};r.units+=prize;r.choice=null
   Bank.sync('slots',bank)
   bank.cash+=r.bet*prize
   Bank.commit(bank);save(r)
   $('pickTitle').textContent='Chest '+(index+1)+' pays '+cash(prize*r.bet)
   dialog.querySelector('p').textContent='Your prize is in your balance.'
   sound();cue('match')
   await sleep(1000)
   dialog.close();settle(r)
  })
  chests.append(b)
 })
 if(!dialog.open)dialog.showModal()
}
$('treasure').oncancel=e=>e.preventDefault()
function exclusive(fn){
 if(navigator.locks)return navigator.locks.request(key,fn)
 return fn()
}
function start(){
 if(busy)return skip()
 sound()
 Celebration.clear()
 busy=true;hud()
 exclusive(()=>{
  const previous=read()
  if(previous?.choice){bet=previous.bet;return openPick(previous)}
  Bank.sync('slots',bank)
  if(bank.cash<bet*100){
   busy=false;hud()
   ticker(bank.cash<100?'Refresh funds in the Hub to play.':'Lower the bet to match your balance.')
   return
  }
  const r={...Reels.spin(game,rng),bet,serial:crypto.getRandomValues(new Uint32Array(2)).join('-')}
  // Commit the entire paid roll once, before playback, even if the page reloads.
  $('balance').textContent=cash(bank.cash-bet*100)
  bank.cash+=bet*(r.units-100)
  Bank.commit(bank);save(r)
  $('paid').textContent='$0'
  ticker('Reels spinning…')
  present(r).catch(err=>console.error('Roll display',err)).finally(()=>{
   if(!r.choice)return settle(r)
   show(r.frames[0]);mark(r.frames[0]);openPick(r)
  })
 })
}
// A fixed display for the first visit, before any stake has been placed.
const openings={
 titan:['0264','5317','1802','4625','3170'],
 storm:['31502','64813','50764','18032','62751','40578'],
 sugar:['316204','504163','241350','306425','152034','460312'],
 tide:['135','467','823','154','782'],
 ember:['402','173','603','581','240'],
 heist:['160','237','405','813','620'],
 dragon:['035','21486','6031','482','35210','7814'],
 frost:['0254','6137','2048','7135','3620'],
 disco:['123','304','213'],
 crown:['6302','1458','2073','5136','4201']
}
function restore(){
 pending=null;busy=false;skipping=false
 const saved=read()
 if(saved?.frames?.length){
  last=saved
  bet=saved.bet
  settle(saved,false)
  if(saved.choice)openPick(saved)
 }else{
  const b=openings[game.id].map(column=>Array.from(column,Number))
  show({b,values:game.id==='tide'?{0:100,21:50,30:125,42:25}:null})
  const tips={lines:'Follow the paylines in How to play.',ways:'Match across three or more reels in any row.',any:'Land eight of a kind to start a tumble.',cluster:'Match five or more along shared edges.'}
  const tip=document.createElement('span')
  tip.textContent=tips[game.type]
  const hint=document.createElement('span')
  hint.textContent=game.hint
  $('ticker').replaceChildren(tip,hint)
  $('paid').textContent='$0'
  $('balance').textContent=cash(Bank.read())
  hud()
 }
}
function modal(title,html){
 $('heading').textContent=title
 $('content').innerHTML=html
 $('info').showModal();$('info').scrollTop=0
}
function rules(){
 const types={
  lines:'Match at least three identical symbols on a marked line, starting at the '+(game.id==='heist'?'left or right edge':'left edge')+'. Only the longest match on each line pays in each direction.',
  ways:'Match a symbol across three or more consecutive reels from the left. Any row counts. Each combination pays once for the longest match.',
  any:'',cluster:''
 }
 const heads=game.type==='any'?['8–9','10–11','12+']:game.type==='cluster'?['5–6','7–8','9+']:Array.from({length:game.cols-2},(_,i)=>i+3)
 const col=(name,i)=>'<div class="sample">'+tile(i)+'</div>'+name
 let html='<p>Choose your bet and press Spin. Space also spins or skips. Skipping shows the same result.</p><h3>'+game.feature+'</h3><p>'+game.rule+'</p>'
 if(types[game.type]){
  html+='<p>'+types[game.type]+'</p><div class="samples">'+col('Substitutes for regular symbols',9)+'</div>'
 }
 if(game.id==='ember')html+='<div class="samples">'+col('Coins lock during Gold rush',10)+'</div>'
 if(['frost','crown'].includes(game.id))html+='<div class="samples">'+col('Three or more trigger the bonus',11)+'</div>'
 html+='<h3>Payouts by match size</h3><p>Each value multiplies the total bet. All winning matches add together.</p><table><thead><tr><th>Symbol</th>'+heads.map(n=>'<th>'+n+'</th>').join('')+'</tr></thead><tbody>'
 html+=game.pays.map((row,i)=>'<tr><td>'+col(game.symbols[i],i)+'</td>'+row.map(v=>'<td>'+times(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
 if(game.lines){
  html+='<h3>Paylines</h3><div class="routes">'+Reels.lines(game).map((path,i)=>{
   const points=[...path].map((y,x)=>[6+x*62/(game.cols-1),6+y*24/(game.rows-1)].join(',')).join(' ')
   return '<svg viewBox="0 0 74 39" role="img" aria-label="Line '+(i+1)+' rows '+[...path].map(y=>1+Number(y)).join(', ')+'"><polyline points="'+points+'" fill="none" stroke="#ffdc8e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  }).join('')+'</div>'
 }
 if(game.id==='disco')html+='<p>Wheel wedges pay '+Reels.wheel.map(times).join(', ')+'.</p>'
 html+='<p>Open Last payout to review your spin. These are shared play dollars with no cash value.</p>'
 modal(game.title,html)
}
function details(){
 if(!last)return
 const r=last
 let rows=''
 for(const [i,f] of r.frames.entries()){
  if(!f.paid&&!f.label&&i===0)continue
  if(f.label||r.frames.length>1)rows+='<tr><th colspan="2">'+(f.label||'Opening spin')+'</th></tr>'
  for(const h of f.hits)rows+='<tr><td>'+h.label+'</td><td>'+cash(h.amount*r.bet)+'</td></tr>'
  if(f.mode==='free'&&!f.paid)rows+='<tr><td>No match</td><td>$0</td></tr>'
 }
 if(r.treasure)rows+='<tr><td>Chest '+(r.treasure.index+1)+'</td><td>'+cash(r.treasure.prize*r.bet)+'</td></tr>'
 const net=(r.units-100)*r.bet
 modal('Last spin','<h3>'+game.title+'</h3><table><tbody><tr><td>Bet</td><td>'+cash(r.bet*100)+'</td></tr>'+rows+'<tr><th>Payout</th><td>'+cash(r.units*r.bet)+'</td></tr><tr><th>Net result</th><td>'+(net<0?'−':net>0?'+':'')+cash(Math.abs(net))+'</td></tr></tbody></table>')
}
$('less').onclick=()=>changeBet(-1)
$('more').onclick=()=>changeBet(1)
$('spin').onclick=start
$('receipt').onclick=details
$('rules').onclick=rules
addEventListener('keydown',e=>{
 if(e.code!=='Space'||e.target.matches('input,a')||document.querySelector('dialog[open]'))return
 if(e.target.matches('button:focus-visible:not(#spin)'))return
 e.preventDefault()
 if(!e.repeat&&!$('spin').disabled)start()
})
Bank.connect('slots',bank,()=>{if(!busy)$('balance').textContent=cash(Bank.read())})
addEventListener('storage',e=>{
 if(e.key===key&&pending&&read()?.choice==null){$('treasure').close();restore()}
})
addEventListener('pageshow',e=>{if(e.persisted&&pending){$('treasure').close();restore()}})
levels()
restore()
})()
