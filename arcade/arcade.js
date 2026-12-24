(()=>{
'use strict'
const $=id=>document.getElementById(id)
const id=new URLSearchParams(location.search).get('game')
const game=ArcadeGames.find(g=>g.id===id)||ArcadeGames[0]
// Keep the symbol sheet decoded while switching between the reels and review.
const symbolSheet=new Image()
symbolSheet.fetchPriority='high'
symbolSheet.src='art/icons-'+(game.index<5?'a':'b')+'.webp'
symbolSheet.decode().catch(()=>{})
const css=document.documentElement.style
const crown=game.id==='crown',key='slotHub.slot.'+game.id+'.1'
const cash=cents=>(cents/100).toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:cents%100?2:0})
const times=n=>Number((n/100).toFixed(2))+'×'
const rng=Reels.random()
const systemMotion=matchMedia('(prefers-reduced-motion: reduce)')
let motionSetting
try{motionSetting=localStorage.getItem('slotHub.arcadeMotion')}catch{}
const motion={get matches(){return motionSetting?motionSetting==='off':systemMotion.matches}}
const bank={volume:50,muted:false}
// Old spins retain their recorded stake, even above the new campaign limit.
const options=Bank.betSteps(Infinity)
let replaying=false
let bet=1,busy=false,skipping=false,last,frame,delay,ctx,output,pending
const runs=new Set(),voices=new Set()
const report=ArcadeReport
const ratio=game.cols===3?1.45:game.rows===3?1.65:game.rows===4?1.38:game.id==='sugar'?1.1:1.24
css.setProperty('--ink',game.ink)
css.setProperty('--accent',game.color)
css.setProperty('--scene','url("art/'+game.atlas+'.webp")')
css.setProperty('--size',game.index<8?'200.5% 200.5%':'100% 200.5%')
css.setProperty('--offset',game.offset)
css.setProperty('--ratio',ratio)
css.setProperty('--atlas','url("'+symbolSheet.src+'")')
document.title=game.title+' • Game Hub'
document.body.className=game.font
document.body.dataset.slot=game.id
const heading=document.querySelector('h1')
const words=game.id==='storm'?['Storm','smith']:game.title.split(' ')
heading.innerHTML=words.map(w=>'<span>'+w+'</span>').join(' ')
heading.setAttribute('aria-label',game.title)
$('feature').textContent=game.feature
$('what').textContent=game.hint
function header(f,stake=bet){
 if(!f)$('receipt').querySelector('.receiptSignal')?.remove()
 const [left,right]=report.headline(game,f)
 $('format').textContent=left
 $('mechanic').textContent=right
 const badge=$('emblem')
 badge.classList.toggle('pawTrail',f?.mode==='free')
 if(f?.mode==='special'){
  cabinet.guide(f)
  return
 }
 badge.querySelectorAll(':scope > i').forEach(dot=>dot.remove())
 if(f?.mode==='free'){
  const step=Number(f.label.match(/(\d+) of 5/)?.[1])
  badge.innerHTML=Array.from({length:5},(_,i)=>'<i class="'+(i<step?'lit':'')+'"></i>').join('')
  return
 }
 if(f?.mode==='hold'&&!f.paid)$('format').textContent=cash(report.totalCoins(f)*stake)+' locked'
 const levels=crown?3:game.id==='sugar'?5:game.id==='ember'?f?.mode==='hold'?3:4:0
 if(!levels)return
 const n=crown?f?report.count(f,11):0:game.id==='sugar'?f?.paid?report.factor(f):1:f?.mode==='hold'?f.left:f?report.count(f,10):0
 badge.classList.toggle('lives',f?.mode==='hold'&&f.left>0)
 if(f?.mode==='hold'&&!f.left){badge.replaceChildren();return}
 badge.innerHTML=Array.from({length:levels},(_,i)=>'<i class="'+(i<n?'lit':'')+'"></i>').join('')
}

// Bounding boxes in the two 1254 × 1254 transparent symbol sheets.
const bounds=[
 [[19,3,238,261],[269,14,255,248],[542,38,197,218],[757,16,231,244],[1006,27,234,235]],
 [[9,266,250,251],[267,268,238,249],[506,267,248,250],[774,296,204,208],[981,304,273,198]],
 [[8,549,269,184],[279,526,233,225],[525,522,197,234],[731,540,256,193],[995,528,250,222]],
 [[1,750,246,245],[261,754,246,243],[507,762,231,239],[751,754,249,243],[1029,747,179,251]],
 [[3,1007,256,237],[265,1002,231,232],[508,1001,230,229],[744,1023,263,201],[1014,999,237,250]],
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
const cabinet=createCabinet({game,icons,note,sample,still:()=>motion.matches||SlotPlay.still(motion.matches)})
function tile(s,value=0,stake=bet,boost=false){
 if(s<0)return ''
 if(s>=12)return cabinet.stamp(s)
 if(s===Reels.COIN)return '<span class="moneycoin">'+times(value||100)+'</span>'
 if(s===Reels.SCATTER)return '<span class="magic scatter">'+(crown?'DIVE':'FREE')+'</span>'
 if(s===Reels.WILD)return game.id==='dragon'||boost?'<span class="magic multi">WILD<br>2×</span>':'<span class="magic">WILD</span>'
 if(s<5)return icons[s]+(value?'<b class="fishValue">'+cash(value*stake)+'</b>':'')
 return '<span class="rank val'+s+'">'+game.symbols[s]+'</span>'
}
function cell(s,value,add='',stake=bet,x){
 const boost=game.id==='heist'&&x===2
 const name=game.symbols[s]||({12:game.symbols[game.special.icon]+' lit',13:'Unlit target',14:'Background',9:game.id==='dragon'||boost?'Wild 2×':'Wild',10:'Gold coin',11:crown?'DIVE':'FREE'})[s]||'Empty'
 return '<div role="img" aria-label="'+name+(value?' '+(game.id==='tide'?cash(value*stake):times(value)):'')+'" class="cell '+add+'">'+tile(s,value,stake,boost)+'</div>'
}
const reels=Array.from({length:game.cols},()=>{
 const column=document.createElement('div')
 column.className='reel'
 $('reels').append(column)
 return column
})
function show(f,stake=bet){
 endInspect()
 frame={...f,stake}
 cabinet.setup(f)
 if(game.id==='disco')$('field').parentElement.querySelector('.channelDeck')?.remove()
 $('effects').replaceChildren()
 $('lines').replaceChildren()
 $('reels').classList.remove('hasWin')
 $('field').classList.remove('paying','inGear')
 f.b.forEach((col,x)=>{
  reels[x].style.setProperty('--n',col.length)
  reels[x].classList.remove('turning','braking','charged')
  reels[x].classList.toggle('smashed',!!f.reels?.includes(x))
  reels[x].innerHTML='<div class="strip">'+col.map((s,y)=>cell(s,f.values?.[x*10+y],f.mode==='free'&&s===9?'ice':'',stake,x)).join('')+'</div>'
 })
}
function ticker(message,won=false){
 $('ticker').textContent=message
 $('ticker').classList.toggle('profit',won)
}
// The shared picker starts a finite set of paid spins. The plan lives in
// this page only. A stopped plan can never pass the wallet's lock later.
let fast=SlotPlay.speed(),plan=null
// Payout and feature presentations always use wall time.
let rolling=false
const pace=()=>rolling?SlotPlay.drums.scale(fast):1
const reelFX=ReelFX.create(game.id,$('field'),game.cols,()=>motion.matches||skipping)
const atmosphere=()=>reelFX.atmosphere(document.querySelector('.scene'))
atmosphere()
systemMotion.addEventListener('change',atmosphere)
function toggleSpeed(){
 fast=SlotPlay.setSpeed(!fast)
 $('fast').setAttribute('aria-pressed',String(fast))
 $('fast').title=fast?'Fast mode on · Switch to regular speed':'Fast mode off · Speed up spins'
 sound();cabinet.tap(fast?1.26:.91)
 return fast
}
function stopAuto(){
 if(!plan)return
 clearTimeout(plan.timer)
 plan=null
 hud()
}
function nextSpin(r){
 if(!plan)return
 if(!plan.left||SlotPlay.stopAt(r.units/100)||document.hidden||Bank.read()<bet*100)return stopAuto()
 // Keep a profitable result visible, especially the full-screen celebration.
 const delay=r.units?Celebration.timing.hold(r.units/100):(fast?175:405)
 const active=plan
 plan.timer=setTimeout(()=>{
  if(plan!==active)return
  if(busy||pending||document.hidden||document.querySelector('dialog[open]'))return stopAuto()
  start(active)
 },delay)
}
$('auto').onclick=()=>{
 if(plan)return stopAuto()
 if(busy||pending)return
 sound()
 SlotPlay.choose({bet,fast,toggle:toggleSpeed,
  note:crown?'A treasure dive stops the run so you can choose a chest.':'Optional reveals play automatically during the run.',
  start(count){plan={left:count,stake:bet};start(plan)}})
}
$('fast').onclick=toggleSpeed
addEventListener('pagehide',stopAuto)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAuto()})
addEventListener('keydown',e=>{if(e.key==='Escape')stopAuto()})
function hud(){
 const fixed=busy||!!plan
 $('auto').disabled=!plan&&(busy||!!pending)
 $('auto').setAttribute('aria-pressed',String(!!plan))
 $('auto').querySelector('span').textContent=plan?(plan.left?'Stop · '+plan.left:'Stop'):'Auto Spin'
 $('auto').setAttribute('aria-label',plan?'Stop Auto Spin, '+plan.left+' paid spins left':'Auto Spin')
 $('fast').setAttribute('aria-pressed',String(fast))
 endInspect()
 const max=Bank.maxBet()
 if(!busy)bet=Math.min(bet,max)
 $('betLabel').textContent=bet===max?'Max bet':'Bet'
 $('more').title='Maximum bet $'+max
 $('stake').textContent=cash(bet*100)
 $('less').disabled=fixed||bet===options[0]
 $('more').disabled=fixed||bet>=max
 $('receipt').disabled=fixed||!last
 for(const control of $('what').querySelectorAll('.resultTray button'))control.disabled=fixed||!last
 $('payLabel').textContent=replaying?'Replay · No bet':fixed?'Round payout':last?'Spin details':'Last payout'
 $('receipt').setAttribute('aria-label','Last payout '+$('paid').textContent+'. Review spin')
 $('rules').disabled=fixed
 if(manualCatch)manualCatch.disabled=fixed
 reveal.disable(fixed)
 if($('recordMix'))$('recordMix').disabled=fixed
 $('mechanic').disabled=fixed||!last
 $('mechanic').title=fixed||!last?'':'Inspect the last spin'
 $('spin').classList.toggle('busy',busy)
 $('spin').querySelector('span').textContent=busy?'Skip':'Spin'
 $('spin').setAttribute('aria-label',busy?'Skip animation':'Spin for '+cash(bet*100))
 $('spin').disabled=!!pending||(busy?skipping:!!plan)
}
function changeBet(d){
 if(busy||plan)return
 bet=Bank.betSteps()[options.indexOf(bet)+d]||bet
 if(game.id==='tide'&&!last)show(frame)
 sound();cabinet.tap(d>0?1.17:.87)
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
  const kit={disco:['kick','clack','flash'],tide:['fish','depth','pluck'],ember:['clack','chip','rush'],sugar:['clack','sugar'],storm:['clack','rush','spark'],dragon:['fire','spark'],heist:['mirror','clack'],crown:['depth','clack','spark','chip'],frost:['ice','frost'],titan:['chip']}
  window.PlayCues?.prime(ctx,[...new Set(['clack',...kit[game.id]])])
 }
 if(ctx.state==='suspended')ctx.resume()
}
function track(source){
 voices.add(source)
 source.addEventListener('ended',()=>voices.delete(source),{once:true})
}
function sample(name,gain=.4,rate=1,delay=0){
 if(!ctx||skipping||bank.muted||!bank.volume)return
 const src=window.PlayCues?.play(name,ctx,output,{gain,rate,delay})
 if(src)track(src)
}
function silence(){
 for(const source of voices)source.stop()
 voices.clear()
}
function note(freq,length,amp,kind='sine',end=freq,offset=0){
 if(!ctx||skipping||bank.muted||!bank.volume)return
 const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+offset
 osc.type=kind;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+length*.85)
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(amp,t+.006);gain.gain.exponentialRampToValueAtTime(.0001,t+length)
 osc.connect(gain).connect(output);osc.start(t);osc.stop(t+length+.01);track(osc)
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
 src.connect(filter).connect(gain).connect(output);src.start();track(src)
}
function cue(kind,gear=1){
 const root=[196,246.94,329.63,293.66,164.81,220,261.63,246.94,349.23,196][game.index]
 if(kind==='smash'){
  note(144,.62,.55,'triangle',30);noise(390,66,.71,1.12)
  note(108,.68,.18,'sawtooth',47,.07)
 }else if(kind==='bolt'){noise(3600,98,.63,.73);note(77,.5,.38,'triangle',39)}
 else if(kind==='hold'){sample('chip',.53,1.12);note(740,.23,.063,'sine',740,.065)}
 else if(kind==='turbo'){
  const pitch=330*2**((gear-1)*3/12)
  note(pitch,.16,.115,'triangle',pitch*1.5);note(pitch*1.5,.16,.08,'sine',pitch*2,.095)
 }
 else if(kind==='free'){sample('ice',.48);sample('frost',.25,1.17,.07)}
 else [0,4,7].forEach((n,i)=>note(root*2**(n/12),.3,.11,'triangle',root*2**(n/12),i*.045))
}
$('sound').onclick=()=>{bank.muted=!!bank.volume&&!bank.muted;bank.volume||=50;sound();levels();Bank.sound(bank);cabinet.tap(1.16)}
$('volume').oninput=e=>{bank.volume=+e.target.value;bank.muted=false;sound();levels();Bank.sound(bank)}
$('volume').onchange=()=>{cabinet.react($('volume'),'volume');cabinet.tap(.85+bank.volume*.005)}
document.addEventListener('visibilitychange',levels)
const animate=(el,keyframes,ms,easing='ease-out')=>{
 if(skipping||motion.matches)return Promise.resolve()
 const a=el.animate(keyframes,{duration:ms*pace(),easing})
 runs.add(a)
 return a.finished.catch(()=>{}).finally(()=>runs.delete(a))
}
function sleep(ms,interactive=false){
 if(skipping)return Promise.resolve()
 return new Promise(resolve=>{
  const timer=setTimeout(done,interactive?ms:(motion.matches?Math.min(ms,ms>=500?490:220):ms)*pace())
  function done(){delay=null;clearTimeout(timer);resolve()}
  delay=done
 })
}
function skip(){
 if(pending)return
 skipping=true
 reelFX.clear()
 stage.clear()
 silence()
 for(const a of runs)a.finish()
 delay?.()
 hud()
}
function mark(f,pulse=true){
 const wins=new Set(f.hits.flatMap(h=>h.cells))
 if(!wins.size)return
 if(pulse&&!skipping&&!motion.matches)$('field').classList.add('paying')
 $('reels').classList.add('hasWin')
 if(game.id==='sugar'&&f.mode!=='special')f.hits.forEach((h,i)=>h.cells.forEach(k=>atCell(k).classList.add('cluster'+(i%3+1))))
 wins.forEach(k=>{
  const el=reels[Math.floor(k/10)].firstElementChild.children[k%10]
  el.classList.add('win')
  if(pulse)el.style.setProperty('--beat',Math.round(Math.floor(k/10)*60*pace())+'ms')
 })
 const paths=f.hits.filter(h=>h.path)
 if(!paths.length)return
 const box=$('reels').getBoundingClientRect()
 $('lines').setAttribute('viewBox','0 0 '+box.width+' '+box.height)
 $('lines').setAttribute('preserveAspectRatio','none')
 $('lines').style.opacity=paths.length>4?'.52':'1'
 $('lines').innerHTML=paths.map(h=>'<polyline class="'+(h.reverse?'reverse':'forward')+'" pathLength="1" points="'+h.cells.map(k=>[(Math.floor(k/10)+.5)*box.width/game.cols,(k%10+.5)*box.height/game.rows].join(',')).join(' ')+'"/>').join('')
 if(pulse)for(const path of $('lines').children)animate(path,[{strokeDasharray:'0 1'},{strokeDasharray:'1 0'}],310)
}
const atCell=k=>reels[Math.floor(k/10)].firstElementChild.children[k%10]
const stage=createStage({game,atCell,sample,note,motion,animate,skipping:()=>skipping})
if(game.id==='disco'){
 const mix=document.createElement('button')
 mix.id='recordMix'
 mix.title='Change the sound and light mix'
 mix.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10v4m5-8v12m5-15v18m5-14v10m4-7v4"/></svg><span></span>'
 $('emblem').removeAttribute('aria-hidden')
 $('emblem').append(mix)
 let index=0
 try{index=Number(localStorage.getItem('slotHub.disco.mix'))}catch{}
 if(!Number.isInteger(index)||index<0||index>=stage.recordCount)index=0
 function changeMix(preview){
  const name=stage.mix(index,preview)
  mix.lastChild.textContent=name
  mix.setAttribute('aria-label','Change mix. Current mix is '+name)
 }
 mix.onclick=()=>{
  if(busy)return
  sound();silence()
  index=(index+1)%stage.recordCount
  try{localStorage.setItem('slotHub.disco.mix',String(index))}catch{}
  changeMix(true)
 }
 changeMix(false)
}
const PrizePaths=createPrizePaths({game,atCell,show,ticker,animate,cash,sample,motion,skipping:()=>skipping,bet:()=>bet,details})
// Players can stop one column at a time. Only the strip's active animation
// is finished. The engine already chose every cell before this runs.
const reveal=createReveal({game,tile,atCell,ticker,animate,sleep,sample,
 note(...args){sound();note(...args)},active:()=>busy&&!plan&&!replaying&&!skipping,advance:()=>delay?.()})
const board=$('reels')
board.tabIndex=0
board.setAttribute('role','group')
board.setAttribute('aria-label','Reels. Use arrows to inspect symbols. Keys 1 through '+game.cols+' stop individual reels during a spin.')
let selectedX=0,selectedY=0,readTimer
const matchSizes=game.type==='any'?['8–9','10–11','12+']:game.type==='cluster'?['5–6','7–8','9+']:Array.from({length:game.cols-2},(_,i)=>i+3)
const inspector=document.createElement('div')
inspector.id='symbolInfo'
inspector.setAttribute('role','status')
inspector.hidden=true
$('ticker').after(inspector)
function endInspect(){
 clearTimeout(readTimer)
 inspector.hidden=true
 board.classList.remove('oneMatch')
 board.querySelectorAll('.studied,.pointed').forEach(el=>el.classList.remove('studied','pointed'))
}
function inspect(x,y){
 if(busy)return
 endInspect()
 PrizePaths.clearFocus()
 selectedX=x;selectedY=y
 const s=frame.b[x][y]
 if(s<0)return
 const names=game.symbols
 const row=game.pays[s]
 let info
 if(frame.mode==='special'){
  info=game.special.name+' · '+frame.lit.length+' of 5 lit · '+times(frame.paid)
  for(const k of game.special.spots)atCell(k).classList.add('studied')
 }else if(row){
  info=names[s]+' · '+row.map((pay,i)=>matchSizes[i]+' = '+times(pay)).join('   ')
  if(game.id==='sugar'){
   const group=new Set(),search=[x*10+y]
   while(search.length){
    const k=search.pop()
    if(group.has(k)||frame.b[Math.floor(k/10)]?.[k%10]!==s)continue
    group.add(k)
    search.push(k-1,k+1,k-10,k+10)
   }
   group.forEach(k=>atCell(k).classList.add('studied'))
   info=group.size+' connected · '+info
  }else{
   let count=0
   frame.b.forEach((col,i)=>col.forEach((v,j)=>{
    if(v===s){atCell(i*10+j).classList.add('studied');count++}
   }))
   if(game.id==='storm')info=count+' in view · '+info
  }
 }else if(s===Reels.WILD){
  const doubled=game.id==='dragon'||game.id==='heist'&&x===2
  info=doubled?'Wild · Doubles each match that uses it':'Wild · Stands in for any regular symbol'
  if(game.id==='frost'&&frame.mode==='free')info=atCell(x*10+y).title||'Frozen wild · Locks cleared'
  if(game.id==='heist'&&[1,3].includes(x))info='Mirror pair · Wilds copy between reels 2 and 4.'
 }else if(s===Reels.COIN)info=frame.mode==='hold'?WinViews.coinHistory(last,10*x+y,cash):'Four gold coins start three respins.'
 else info=crown?'Three DIVE symbols unlock a chest.':'Three FREE symbols start five free spins.'
 const key=x*10+y
 if(game.id==='titan'&&s===0)info+=' · Smashes happen at random.'
 if(game.id==='disco'&&s===0)info+=' on a line · 3 anywhere spin the wheel.'
 if(game.id==='tide'&&frame.mode==='spin'&&frame.values?.[key]){
  const lines=frame.hits.filter(h=>h.path&&h.cells.includes(key)).reduce((sum,h)=>sum+h.amount,0)
  const amount=cash(frame.values[key]*frame.stake)
  info=(frame.label?'Caught '+amount:'No Captain · '+amount+' uncollected')+' · Lines using this fish '+cash(lines*frame.stake)+' · '+info
 }
 if(game.id==='heist'&&s===9&&(x===1||x===3))atCell((4-x)*10+y).classList.add('studied')
 const way=frame.mode!=='special'&&game.type==='ways'&&frame.hits.find(h=>h.cells.includes(key))
 if(way){
  const m=WinViews.ways(frame,way)
  board.classList.add('oneMatch')
  for(const k of way.cells)atCell(k).classList.add('studied')
  info=game.symbols[frame.b[0][way.cells[0]%10]]+' · '+m.formula+' at '+cash(m.unit*frame.stake)+(way.extra?' + '+cash(way.extra*frame.stake)+' wild boost':'')+' · '+cash(way.amount*frame.stake)
  if(s===0&&game.id==='titan')info+=' · Random smash'
 }
 atCell(key).classList.add('pointed')
 cabinet.react(atCell(key),'inspect')
 inspector.textContent=info
 inspector.hidden=false
 sound()
 const cueName={titan:'chip',storm:'spark',sugar:'sugar',tide:'pluck',ember:'clack',heist:'mirror',dragon:'fire',frost:'ice',disco:['kick','clack','flash','kick','clack'][s]||'flash',crown:'depth'}[game.id]
 sample(cueName,.22,1.32-s*.045)
 note(196*2**([0,2,4,7,9,12,14,16,19,21,24,26,12,5,0][s]/12),.18,.064)
 readTimer=setTimeout(endInspect,4200)
}
function brake(x){
 const strip=reels[x]?.firstElementChild
 if(!strip||!reels[x].classList.contains('turning'))return
 for(const a of strip.getAnimations())if(runs.has(a))a.finish()
}
board.addEventListener('click',e=>{
 const reel=e.target.closest('.reel')
 if(!reel)return
 const x=reels.indexOf(reel)
 if(busy){brake(x);return}
 const item=e.target.closest('.cell')
 if(!item)return
 const y=Array.from(reel.firstElementChild.children).indexOf(item)
 if(y<0)return
 if(!inspector.hidden&&x===selectedX&&y===selectedY){
  endInspect();cabinet.react(item,'inspect');cabinet.tap(.84)
 }
 else inspect(x,y)
})
board.addEventListener('keydown',e=>{
 if(busy||!['Enter','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Escape'].includes(e.key))return
 e.preventDefault()
 if(e.key==='Escape'){
  if(!inspector.hidden){cabinet.react(atCell(selectedX*10+selectedY),'inspect');cabinet.tap(.84)}
  return endInspect()
 }
 const x=(selectedX+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)+game.cols)%game.cols
 const rows=frame.b[x].length
 const y=(selectedY+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0)+rows)%rows
 inspect(x,y)
})
addEventListener('keydown',e=>{
 if(busy&&!pending&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&/^[1-6]$/.test(e.key)&&!document.querySelector('dialog[open]'))brake(+e.key-1)
})
board.addEventListener('blur',endInspect)
// Feed the old board out of the bottom, then cruise through the tape.
// End on the exact saved board with a short, damped mechanical rebound.
const featureMeter={
 crown:[11,3,'DIVE'],frost:[11,3,'FREE'],ember:[10,4,'coins'],disco:[0,3,'disco balls']
}
const colorCues={
 titan:['chip',.76],storm:['spark',.94],sugar:['sugar',1.19],tide:['pluck',1.03],
 heist:['mirror',1.16],dragon:['fire',1.25],frost:['ice',1.38],crown:['depth',1.35]
}
function brakeSound(x,special){
 stage.reel(x)
 if(!['disco','ember'].includes(game.id))sample('clack',.2,.85+x*.067)
 note(170+game.index*5+x*13,.105,game.id==='disco'?.068:.13,'triangle',65)
 if(special){
  const key=[0,3,5,7,10,12][x],pitch=392*2**(key/12)
  note(pitch,.32,.06,'sine',pitch)
  note(pitch*1.5,.21,.035,'sine',pitch*1.5,.04)
  const [name,rate]=colorCues[game.id]||['chip',1]
  sample(name,.26,rate+x*.06)
 }
}
async function roll(f){
 rolling=true
 try{await travel(f)}
 finally{rolling=false;document.querySelector('.edge').classList.remove('running')}
}
async function travel(f){
 const prev=frame
 show(f)
 if(game.id==='ember'&&reveal.manual()&&Object.keys(f.values||{}).length>=4){
  for(const k of Object.keys(f.values))atCell(+k).innerHTML=tile(1)
 }
 if(skipping||SlotPlay.still(motion.matches)){note(240,.06,.09);await sleep(190);return}
 const free=f.mode==='free',hunt=f.mode==='special'
 const [symbol,goal,label]=!hunt&&!free&&featureMeter[game.id]||[-1,0,'']
 const count=col=>col.filter(s=>s===symbol).length
 // Only a threshold on already-landed reels changes the pacing. The
 // remaining symbols, and whether they trigger a bonus, never influence it.
 let seen=0,charged=-1
 if(goal)for(let x=0;x<game.cols-1;x++){
  seen+=count(f.b[x])
  if(seen>=goal-1){if(seen===goal-1)charged=x;break}
 }
 const landed=new Set()
 reelFX.launch(fast)
 cabinet.pull(f,pace())
 $('field').classList.add('inGear')
 noise(1450,185,(free?.42:.72)*pace(),.21)
 sample('clack',.24,.74)
 const [clip,rate]=colorCues[game.id]||[game.id==='disco'?'kick':'rush',1]
 sample(clip,.15,rate*(fast?1.15:1),.05)
 await Promise.all(reels.map(async (r,x)=>{
  const strip=r.firstElementChild,n=f.b[x].length
  const stretch=charged>=0&&x>charged?x-charged:0
  const duration=SlotPlay.drums.stop(x)+stretch*(game.special.brake+105)
  const steps=Math.max(n+4,Math.round(duration/SlotPlay.drums.pitch))
  const extra=steps-n
  const before=prev.b[x]
  // Presentational symbols are deliberately separate from the engine.
  let prior=-1
  const stream=Array.from({length:extra},()=>{
   const symbol=(prior+1+Math.floor(Math.random()*(game.symbols.length-1)))%game.symbols.length
   prior=symbol
   return cell(hunt?[12,13,14][symbol%3]:symbol,0,'flyby')
  })
  strip.insertAdjacentHTML('beforeend',stream.join(''))
  const oldStrip=document.createElement('div')
  oldStrip.className='departing'
  oldStrip.style.setProperty('--old-count',before.length)
  oldStrip.style.top=(100+100*extra/n)+'%'
  oldStrip.innerHTML=before.map((s,y)=>cell(f.locks?.includes(x*10+y)?-1:s,prev.values?.[x*10+y],'',prev.stake||bet,x)).join('')
  strip.append(oldStrip)
  for(const k of f.locks||[])if(Math.floor(k/10)===x){
   atCell(k).style.visibility='hidden'
   r.insertAdjacentHTML('beforeend',cell(9,0,'locked ice'))
   r.lastElementChild.style.setProperty('--y',k%10)
  }
  const keys=SlotPlay.drums.frames(steps,n)
  r.classList.add('turning')
  const flatten=cabinet.wrap(strip,n,steps,before.length,duration*pace(),keys)
  try{await animate(strip,keys,duration,'linear')}finally{flatten()}
  r.classList.remove('turning','charged')
  while(strip.children.length>n)strip.lastElementChild.remove()
  for(const k of f.locks||[])if(Math.floor(k/10)===x)atCell(k).style.visibility=''
  r.querySelectorAll('.locked').forEach(el=>el.remove())
  if(skipping)return
  landed.add(x)
  cabinet.stop(x,f,landed)
  const special=hunt?f.b[x].includes(12):!!count(f.b[x])||f.b[x].includes(9)
  r.classList.add('braking')
  reelFX.brake(x,special)
  brakeSound(x,special&&!hunt)
  if(goal){
   const n=[...landed].reduce((sum,i)=>sum+count(f.b[i]),0)
   f.b[x].forEach((s,y)=>{if(s===symbol)atCell(x*10+y).classList.add('orbit')})
   if(crown||game.id==='ember'){
    for(const [i,dot] of [...$('emblem').children].entries())dot.classList.toggle('lit',i<n)
   }
   if(n)$('mechanic').textContent=n>=goal?game.feature+' unlocked':n+' of '+goal+' '+label
   if(n===goal-1&&landed.size<game.cols){
    for(const pending of reels)if(pending.classList.contains('turning'))pending.classList.add('charged')
   }else for(const reel of reels)reel.classList.remove('charged')
  }
 }))
 $('field').classList.remove('inGear')
 for(const tile of $('reels').querySelectorAll('.orbit'))tile.classList.remove('orbit')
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
let manualCatch
if(game.id==='tide'){
 const badge=$('emblem')
 badge.removeAttribute('aria-hidden')
 manualCatch=document.createElement('button')
 manualCatch.id='tapFish'
 manualCatch.setAttribute('role','switch')
 manualCatch.setAttribute('aria-label','Select fish to reel them in')
 manualCatch.innerHTML='<span>Pick fish</span><i></i>'
 badge.append(manualCatch)
 const pref='slotHub.tide.tap'
 let enabled=false
 try{enabled=sessionStorage.getItem(pref)==='on'}catch{}
 manualCatch.setAttribute('aria-checked',String(enabled))
 manualCatch.onclick=()=>{
  if(busy)return
  enabled=!enabled
  manualCatch.setAttribute('aria-checked',String(enabled))
  try{sessionStorage.setItem(pref,enabled?'on':'off')}catch{}
  sound();note(enabled?590:410,.095,.063,'sine',enabled?860:320)
  ticker(enabled?'Select fish when the Captain appears. The rest reel in automatically.':'The Captain reels in every fish automatically.')
 }
}
// Select the order of the catch, never the value. Every fish is already
// included in this round. Unselected fish follow after a short timeout.
async function collectFish(f,layer,profit){
 const captain=f.hits.at(-1).cells[0],fish=Object.keys(f.values).map(Number)
 const lines=f.hits.reduce((n,h)=>n+(h.path?h.amount:0),0)
 const hero=atCell(captain)
 hero.classList.add('trigger')
 let caught=0,haul=0
 $('mechanic').textContent=fish.length+' on the line'
 function tally(k){
  haul+=f.values[k]*bet
  caught++
  const tag=atCell(k).querySelector('.fishValue')
  if(tag){
   tag.classList.add('landed')
   animate(tag,[{boxShadow:'0 0 0 0 #7fffe8'},{boxShadow:'0 0 0 12px transparent'}],320)
  }
  $('mechanic').textContent=caught+' caught'
  ticker(caught+' of '+fish.length+' caught · '+cash(haul))
  $('paid').textContent=cash(lines*bet+haul)
 }
 async function reel(k,lag=0){
  if(skipping)return
  const value=document.createElement('b')
  value.className='catch reeling'
  value.textContent=cash(f.values[k]*bet)
  layer.append(value)
  const frames=stage.cast(k,captain,lag,590)
  if(frames)await animate(value,frames,590+lag,'linear')
  value.remove()
  if(skipping)return
  tally(k)
  stage.burst([captain],'tide',fish.length>3?9:19)
  if(profit&&caught<=6)sample('pluck',.31,2**([0,2,4,7,9,12][caught-1]/12))
  if(frames)animate(hero.firstElementChild,[{scale:1},{scale:1.12,offset:.26},{scale:1}],240)
 }
 const manual=!plan&&!replaying&&manualCatch?.getAttribute('aria-checked')==='true'
 const left=new Set(fish),flying=[]
 sample('fish',.4,1.09)
 if(manual){
  ticker('Select a fish · Auto catch in 4 seconds')
  const targets=document.createElement('div')
  targets.className='fishTargets'
  $('field').append(targets)
  for(const k of fish){
   const b=document.createElement('button')
   b.style.left=Math.floor(k/10)*20+'%'
   b.style.top=(k%10)*100/3+'%'
   b.setAttribute('aria-label','Reel in '+cash(f.values[k]*bet)+' fish')
   b.onclick=()=>{
    if(!left.delete(k)||skipping)return
    b.remove()
    sample('depth',.22,1.52)
    flying.push(reel(k))
    if(!left.size)delay?.()
   }
   targets.append(b)
  }
  await sleep(4000,true)
  targets.remove()
 }else ticker('Captain’s catch · '+fish.length+' fish')
 if(skipping)return
 const stride=Math.min(185,950/Math.max(1,left.size-1))
 await Promise.all([...flying,...Array.from(left,(k,i)=>reel(k,i*stride))])
 if(skipping)return
 sample('depth',.25,1.34)
 await sleep(350)
}
// The ball and click track use the same easing curve. Solve for the crossing
// time of each wedge so ticks slow down with the pointer.
function wheelTicks(wedges){
 if(skipping||motion.matches)return
 const bezier=(t,p,q)=>3*t*(1-t)**2*p+3*t*t*(1-t)*q+t**3
 for(let i=.5;i<wedges;i++){
  let lo=0,hi=1
  for(let j=0;j<15;j++){
   const mid=(lo+hi)/2
   if(bezier(mid,.55,1)<i/wedges)lo=mid
   else hi=mid
  }
  note(1130,.034,.072,'triangle',405,1.59*pace()*bezier(hi,.12,.22))
 }
}
function highlight(f,symbol){
 const cells=[]
 f.b.forEach((col,x)=>col.forEach((s,y)=>{
  if(s===symbol){
   const tile=atCell(x*10+y)
   tile.classList.add('trigger')
   cells.push(animate(tile.firstElementChild,[{scale:1},{scale:1.12,offset:.4},{scale:1}],390))
  }
 }))
 return Promise.all(cells)
}
async function effect(f,profit){
 const layer=$('effects')
 if(game.id==='tide'&&f.label){
  await collectFish(f,layer,profit)
 }else if(game.id==='dragon'&&f.paid){
  const wilds=[...new Set(f.hits.flatMap(h=>h.cells))].filter(k=>f.b[Math.floor(k/10)][k%10]===9)
  if(wilds.length){
   const boost=f.hits.reduce((sum,h)=>sum+(h.extra||0),0)
   await PrizePaths.breath(f,wilds,boost)
  }
 }else if(f.mode==='wheel'){
  $('mechanic').textContent='Disco wheel'
  layer.innerHTML='<div class="wheelFrame"><div class="wheel">'+Reels.wheel.map((v,i)=>'<span style="--i:'+i+'">'+times(v)+'</span>').join('')+'</div><div class="badgeArt">'+icons[0]+'</div></div>'
  const wheel=layer.querySelector('.wheel')
  wheel.style.transform='rotate('+(1440-f.wedge*45)+'deg)'
  wheelTicks(32-f.wedge)
  await animate(wheel,[{transform:'rotate(0deg)'},{transform:wheel.style.transform}],1590,'cubic-bezier(.12,.55,.22,1)')
  header(f)
  wheel.children[f.wedge].classList.add('picked')
  ticker('Wheel · '+times(f.paid)+' pays '+cash(f.paid*bet))
  if(!skipping)stage.beat(f,profit)
  await sleep(800);layer.replaceChildren()
 }else if(f.mode==='smash'){
  cue('smash')
  ticker(f.label)
  const flashes=[]
  for(const [i,x] of f.reels.entries()){
   const column=document.createElement('div')
   column.className='roar'
   column.style.left=20*x+'%'
   column.innerHTML='<div class="badgeArt">'+icons[0]+'</div><b>WILD</b>'
   layer.append(column)
   animate(column,[{translate:'0 -100%',scale:1.6},{translate:'0',scale:1,offset:.63},{scale:1.1,offset:.78},{scale:1}],375,'ease-in')
   await sleep(235)
   impact(layer,x)
   noise(550,95,.42,.91);note(i?124:105,.43,.42,'triangle',36)
   flashes.push(animate($('field').parentNode,[{translate:'0 0'},{translate:'-5px 9px'},{translate:'4px -4px'},{translate:'-2px 4px'},{translate:'0'}],225))
  }
  await Promise.all(flashes);await sleep(360);show(f)
 }else if(f.mode==='hold'){
  const open=[...$('reels').querySelectorAll('.cell:empty')]
  if(!f.targets.length)sample('clack',.24,.79)
  // Roll only empty Gold Rush positions. Locked coins stay on the board.
  if(!motion.matches&&!skipping)await Promise.all(open.map((el,index)=>{
   el.innerHTML='<div class="holdRoll"><i><b></b></i></div>'
   return animate(el.firstChild.firstChild,[{translate:'0 -100%'},{translate:'0 100%'}],295+(index%5)*49,'ease-in-out')
  }))
  else await sleep(160)
  show(f)
  header(f)
  const reset=f.targets.length&&!f.paid?' · Reset to 3 respins':''
  ticker((f.targets.length?'+'+cash(f.targets.reduce((n,k)=>n+f.values[k],0)*bet)+' · ':'')+cash(report.totalCoins(f)*bet)+' locked'+reset)
  if(f.targets.length)stage.burst(f.targets,'ember',16)
  if(f.targets.length)cue('hold')
  else note(180,.21,.15,'triangle',78)
  if(!f.paid){
   for(let i=0;i<f.left;i++)sample('clack',.16,.94+.06*i,.09*i)
   if(reset){
    note(532,.25,.042,'sine',645,.08)
    note(655,.24,.027,'sine',774,.095)
   }
  }
  await Promise.all(f.targets.map(k=>animate(atCell(k),[{transform:'rotateY(180deg) scale(.45)',opacity:0},{transform:'rotateY(0deg) scale(1.05)',offset:.8},{transform:'none'}],310)))
  await sleep(f.targets.length?470:185)
 }else if(f.mode==='mirror'){
  await PrizePaths.mirror(f,layer)
 }else if(f.mode==='free'){
  const arrived=[]
  f.b.forEach((c,x)=>c.forEach((s,y)=>{if(s===9&&!f.locks.includes(x*10+y))arrived.push(atCell(x*10+y))}))
  if(arrived.length){
   cue('free')
   ticker(arrived.length+(arrived.length===1?' new frozen wild':' new frozen wilds'))
   await Promise.all(arrived.map(el=>animate(el,[{filter:'brightness(2)'},{filter:'brightness(1)'}],370)))
  }
 }else if(f.effect){
  if(profit)cue(f.effect,f.mult)
  // Storm's forks already travel to the scored cells in stage.cascade.
  if(f.effect==='turbo'&&profit&&!motion.matches){
   const lamp=$('emblem').children[report.factor(f)-1]
   if(lamp&&lamp.previousElementSibling&&lamp.offsetWidth){
    const start=lamp.previousElementSibling.getBoundingClientRect().left-lamp.getBoundingClientRect().left
    const car=document.createElement('span')
    car.className='gearCar'
    car.innerHTML=icons[0]
    lamp.append(car)
    animate(car,[{translate:start+'px 0',opacity:0},{opacity:1,offset:.15},{translate:'0 -2px',opacity:1,offset:.74},{translate:'0',opacity:0}],385).then(()=>car.remove())
   }
  }
  const boost=f.effect==='turbo'?'Gear '+report.factor(f)+' · '+report.factor(f)+'×':f.label
  const badge=document.createElement('div')
  badge.className='burst'
  badge.textContent=boost
  layer.append(badge)
  if(!placeAward(badge,f))badge.remove()
  await animate(layer,[{opacity:0},{opacity:1,offset:.25},{opacity:1,offset:.76},{opacity:0}],f.effect==='bolt'?555:385)
  layer.replaceChildren()
 }
}
async function present(r){
 let subtotal=0
 reveal.reset()
 const profit=r.units>100
 header()
 for(const [index,f] of r.frames.entries()){
  if(skipping)break
  if(f.mode==='special'){
   $('format').textContent=game.special.name
   ticker(game.special.name+' · Light the five targets')
   await roll(f)
   if(skipping)return
   header(f)
   if(f.paid){
    mark(f)
    $('paid').textContent=cash(f.paid*r.bet)
    await sleep(Celebration.timing.count)
   }
   return
  }
  const next=r.frames[index+1]
  if(index)ticker(f.mode==='drop'?(f.paid?report.stageName(game,f,index):'Refilling reels…'):f.mode==='hold'?'Respin '+index:f.label)
  if(f.mode==='spin'||f.mode==='free')await roll(f)
  else if(f.mode==='drop')await drop(f)
  else if(f.mode==='hold'){
   // Only the coins from the previous frame are locked before a respin.
   if(index===1)show({...frame,b:frame.b.map(c=>c.map(v=>v===10?v:-1))})
  }else if(f.mode!=='smash'&&f.mode!=='mirror')show(f)
  if(skipping)break
  const tumble=game.type==='cluster'||game.type==='any'
  const covered=f.effect==='bolt'&&reveal.manual?.()
  if(covered)$('mechanic').textContent='Lightning ready'
  else if(f.mode!=='hold'&&f.mode!=='wheel'&&(!tumble||f.paid||!index))header(f)
  if(tumble&&f.paid){
   mark(f)
   const groups=game.id==='sugar'&&f.hits.length>1?f.hits.length+' clusters':f.hits.map(h=>h.label.split(' · ')[0]).join(' + ')
   ticker(groups+' · '+cash(f.paid*r.bet/f.mult)+(f.mult>1&&!covered?' × '+f.mult:''))
   await sleep(250)
  }
  if(skipping)break
  await reveal.show(f)
  if(skipping)break
  if(covered)header(f)
  if(tumble&&f.paid){
   PrizePaths.cascade(r,index,true)
   stage.cascade(f,profit)
   if(profit)reelFX.prize([...$('reels').querySelectorAll('.win')],f.mult>=3)
  }
  await effect(f,profit)
  if(skipping)break
  if(f.mode==='free')PrizePaths.frozen(r,index)
  subtotal+=f.paid
  if(f.mode==='hold'&&f.paid&&!replaying)$('payLabel').textContent='Round payout'
  $('paid').textContent=cash(r.bet*subtotal)
  if(!tumble)mark(f)
  if(f.paid&&next){
   ticker((f.mode==='free'?f.label:tumble?report.stageName(game,f,index):'Line payout')+' · '+cash(f.paid*r.bet))
   if(!f.effect&&profit&&!tumble)cue('match')
   await sleep(tumble?250:475)
  }else if(f.mode==='free')await sleep(270)
  if(next&&index===0){
   if(next.mode==='free'||next.mode==='hold'||next.mode==='wheel'){
    const [message,symbol]=next.mode==='free'?['5 free spins unlocked',11]:next.mode==='hold'?['Gold rush · 3 respins',10]:['Disco wheel unlocked',0]
    ticker(message)
    if(next.mode==='hold'){
     // Only show the opening coins until the next respin has landed.
     header({...f,mode:'hold',left:3,label:'3 respins left',paid:0},r.bet)
     if(!replaying)$('payLabel').textContent='Lines paid'
     sample('rush',.38,1.28)
    }
    if(next.mode==='wheel')sample('flash',.4)
    const triggers=f.b.flatMap((c,x)=>c.flatMap((s,y)=>s===symbol?[atCell(10*x+y)]:[]))
    reelFX.prize(triggers,true)
    await highlight(f,symbol)
    await sleep(280)
   }else if(!f.paid)await sleep(225)
  }
 }
}
let localOnly=false
function save(r){
 last=r
 try{
  localStorage.setItem(key,JSON.stringify(r))
  localOnly=false
  $('storageNote').hidden=true
 }catch{
  localOnly=true
  $('storageNote').textContent='Spin history is temporary. Finish any bonus before leaving.'
  $('storageNote').hidden=false
 }
}
function read(){
 if(localOnly)return last
 try{
  const r=JSON.parse(localStorage.getItem(key))
  if(!r||!options.includes(r.bet)||!Number.isSafeInteger(r.units)||r.units<0||!Array.isArray(r.frames)||!r.frames.length)return last
  if(!r.frames.every(f=>Array.isArray(f.b)&&f.b.length===game.cols&&f.b.every(col=>Array.isArray(col)&&col.length>=2&&col.length<=game.rows&&col.every(Number.isInteger))&&Array.isArray(f.hits)))return last
  if(r.frames.some(f=>f.mode==='special'&&(!Array.isArray(f.lit)||r.choice||r.frames.length!==1||f.lit.length>5||f.lit.some(k=>!game.special.spots.includes(k)))))return last
  if(r.choice&&(!crown||r.choice.length!==3||!r.choice.every(n=>[200,300,500,800,1200,2500].includes(n))))return last
  return r
 }catch{return last}
}
function summary(r){
 const total=r.units*r.bet,net=total-100*r.bet
 const label=report.reason(game,r,cash)
 const desc=net>0?'Net +'+cash(net):net===0?'Bet returned':total?'Net −'+cash(-net):'No payout'
 ticker((label?label+' · ':'')+desc,net>0)
 $('paid').textContent=cash(total)
 $('balance').textContent=cash(Bank.read())
}
// Measure the final text once. Keep the badge off scored cells, bonus clues,
// and the route between targets, even on reels with unequal heights.
function placeAward(badge,f){
 const area=$('effects').getBoundingClientRect()
 const size=badge.getBoundingClientRect()
 if(!size.width||badge.scrollWidth>badge.clientWidth||size.width>area.width*.96||size.height>area.height*.98)return false
 const protectedAreas=[]
 f.b.forEach((col,x)=>col.forEach((s,y)=>{
  const cell=atCell(10*x+y)
  if(cell.classList.contains('win')||s>=Reels.WILD&&s!==14||f.values?.[10*x+y]||game.id==='disco'&&s===0)
   protectedAreas.push(cell.getBoundingClientRect())
 }))
 for(const line of $('lines').querySelectorAll('polyline:not(.vaultTrace)')){
  const matrix=line.getScreenCTM()
  if(!matrix)continue
  const points=Array.from(line.points,p=>p.matrixTransform(matrix))
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i]
   protectedAreas.push({left:Math.min(a.x,b.x),right:Math.max(a.x,b.x),top:Math.min(a.y,b.y),bottom:Math.max(a.y,b.y)})
  }
 }
 for(const branch of $('lines').querySelectorAll('.payVine'))protectedAreas.push(branch.getBoundingClientRect())
 for(const align of [.5,0,1])for(const top of [false,true]){
  const x=area.left+area.width*.02+(area.width*.96-size.width)*align
  const y=top?area.top+area.height*.01:area.bottom-area.height*.01-size.height
  if(protectedAreas.some(c=>c.left<x+size.width+4&&c.right>x-4&&c.top<y+size.height+4&&c.bottom>y-4))continue
  badge.style.left=(2+96*align)+'%'
  badge.style.transform='translateX(-'+(align*100)+'%)'
  badge.style[top?'top':'bottom']='1%'
  return true
 }
 return false
}
// The payout and wallet already show the final amount. Larger wins have
// their own screen. A packed board gets a ring around Spin details.
function winSeal(r,gear){
 if(motion.matches||r.units>=800)return
 const net=(r.units-100)*r.bet
 const seal=document.createElement('div')
 seal.className='winSeal edgeCount'
 seal.setAttribute('aria-hidden','true')
 seal.innerHTML='<div class="sealArt">'+icons[0]+'</div><div><span>Net win</span><b></b></div>'
 if(gear){
  seal.classList.add('finishStripe')
  seal.querySelector('span:not(.art)').textContent='Gear '+gear+' · Net win'
 }
 $('effects').append(seal)
 const text=seal.querySelector('b'),start=performance.now(),ms=Celebration.timing.count
 const currency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
 function count(now){
  if(!seal.isConnected)return
  const progress=Math.max(0,Math.min(1,(now-start)/ms))
  text.textContent='+'+currency.format(Math.round(net*(1-(1-progress)**3))/100)
  if(progress<1)requestAnimationFrame(count)
 }
 text.textContent='+'+currency.format(net/100)
 if(placeAward(seal,r.frames.at(-1)))count(start)
 else{
  seal.className='winSeal receiptSignal'
  seal.replaceChildren()
  $('receipt').append(seal)
 }
 animate(seal,[{opacity:0},{opacity:1,offset:.14},{opacity:1,offset:.76},{opacity:0}],Celebration.timing.small,'linear').then(()=>seal.remove())
}
function settle(r,celebrate=true){
 const pulse=celebrate&&!skipping
 pending=null
 skipping=false
 busy=false
 const end=r.frames.at(-1)
 show(end,r.bet)
 // The wheel uses the original board. Keep both the line win and the
 // disco balls lit when it stops, without crediting either a second time.
 mark(end.mode==='wheel'?{...end,hits:[...r.frames[0].hits,...end.hits]}:end,pulse)
 const cascade=end.mode!=='special'&&(game.type==='cluster'||game.type==='any')
 const best=cascade?r.frames.filter(f=>f.paid).sort((a,b)=>b.mult-a.mult)[0]:null
 header(best||end,r.bet)
 const gear=best&&game.id==='sugar'?report.factor(best):null
 if(best)$('mechanic').textContent=report.cascades(game,r)
 if(end.mode==='free'){
  const earned=r.frames.reduce((sum,f)=>sum+(f.mode==='free'?f.paid:0),0)
  const frozen=report.count(end,9)
  $('format').textContent=frozen+' wild'+(frozen===1?'':'s')+' · Locks cleared'
  $('mechanic').textContent='Free spins · '+cash(earned*r.bet)
 }
 if(crown&&r.treasure){
  $('mechanic').textContent=report.count(end,11)+' DIVE · Chest '+(r.treasure.index+1)
  end.b.forEach((col,x)=>col.forEach((s,y)=>{if(s===11)atCell(x*10+y).classList.add('divePaid')}))
 }
 if(crown&&end.mode!=='special'&&report.count(end,11)<3)$('mechanic').textContent=report.count(end,11)+' of 3 DIVE'
 summary(r)
 if(end.mode!=='special')PrizePaths.result(r,pulse)
 if(game.id==='disco'&&end.mode!=='special')stage.deck(r.frames[0],$('field').parentElement,pulse&&r.units>100)
 if(replaying){
  replaying=false
  ticker('Replay finished · '+$('ticker').textContent,r.units>100)
 }
 hud()
 if(pulse&&r.units>100){
  const tiles=crown&&end.mode!=='special'?[...document.querySelectorAll('.bezel i')]:[...$('reels').querySelectorAll('.win')]
  reelFX.prize(tiles,r.units>=500,$('paid'))
  winSeal(r,gear)
  if(game.id==='disco'&&!['special','wheel'].includes(end.mode))stage.beat(end)
  const edge=$('field').parentElement
  animate(edge,[{boxShadow:'0 0 0 1px '+game.color},{boxShadow:'0 0 38px 3px '+game.color+'aa',offset:.26},{boxShadow:getComputedStyle(edge).boxShadow}],730)
  animate($('paid'),[{scale:.86},{scale:1.14,offset:.32},{scale:1}],475)
 }
 if(celebrate&&r.units>100){
  Celebration.win({amount:(r.units-100)*r.bet/100,big:r.units>=800,context:ctx,output,balance:$('balance'),theme:game.color,quietMotion:motion.matches,gear})
 }
 if(celebrate)nextSpin(r)
}
function openPick(r){
 stopAuto()
 const existing=read()
 if(existing?.serial!==r.serial||!existing?.choice)return restore()
 skipping=false;busy=true;pending=r;hud()
 const dialog=$('treasure'),chests=$('chests')
 $('pickTitle').textContent='Treasure dive'
 ticker('Treasure dive · Choose a chest')
 sample('depth',.46)
 chests.replaceChildren()
 dialog.querySelector('p').textContent='Choose one chest to add its prize to this spin.'
 r.choice.forEach((prize,index)=>{
  const b=document.createElement('button')
  b.innerHTML=Diving.chest(index)+'<span class="chestLabel">Chest '+(index+1)+'</span>'
  b.onclick=()=>exclusive(()=>{
   if(pending!==r||b.disabled)return
   const saved=read()
   if(saved?.serial!==r.serial||!saved.choice){dialog.close();return restore()}
   b.classList.add('chosen')
   Array.from(chests.children).forEach((el,i)=>{
    el.disabled=true
    el.querySelector('.chestLabel').textContent=i===index?times(prize)+' · '+cash(prize*r.bet):'Chest '+(i+1)
   })
   r.treasure={index,prize};r.units+=prize;r.choice=null
   Bank.sync('slots',bank)
   bank.cash+=r.bet*prize
   Bank.commit(bank);save(r)
   $('pickTitle').textContent='Chest '+(index+1)+' pays '+cash(prize*r.bet)
   dialog.querySelector('p').textContent='Your prize is in your balance.'
   sound();sample('clack',.55,.82);sample('chip',.41,1.14,.24);sample('spark',.46,1.08,.32)
   reveal(b)
  })
  chests.append(b)
 })
 async function reveal(b){
  cabinet.react(b,'bonus')
  if(!motion.matches)Diving.rise(b,$('pickTitle'),animate)
  await animate(b,[{scale:1},{scale:1.06,offset:.5},{scale:1}],290)
  await sleep(875)
  if(pending===r){
   dialog.close()
   settle(r)
  }
 }
 if(!dialog.open)dialog.showModal()
}
$('treasure').oncancel=e=>e.preventDefault()
function exclusive(fn){
 // The ten games share one wallet. Never hold its lock during playback.
 return Bank.begin(fn)
}
function start(scheduled=null){
 if(busy){
  cabinet.clearMarks()
  cabinet.react($('spin'),'skip')
  return skip()
 }
 if(scheduled!==plan)return
 sound()
 stage.clear();reelFX.clear();silence();Celebration.clear()
 if(!scheduled)cabinet.react(pullSource||$('spin'),pullSource?'lever':'spin')
 busy=true;hud()
 exclusive(()=>{
  if(scheduled&&(scheduled!==plan||document.hidden||!scheduled.left||bet!==scheduled.stake||document.querySelector('dialog[open]'))){
   busy=false;skipping=false;stopAuto();hud();return
  }
  const previous=read()
  if(previous?.choice){bet=previous.bet;return openPick(previous)}
  Bank.sync('slots',bank)
  if(bet>Bank.maxBet()||!Bank.has(game.id)){
   busy=false;skipping=false;stopAuto();hud();ticker('Check your new level limit before spinning.')
   return
  }
  if(bank.cash<bet*100){
   busy=false;skipping=false;stopAuto();hud()
   ticker(bank.cash<100?'Refresh funds in the Hub to play.':'Lower the bet to match your balance.')
   return
  }
  const r={...Reels.spin(game,rng),bet,serial:crypto.getRandomValues(new Uint32Array(2)).join('-')}
  // Commit the entire paid roll once, before playback, even if the page reloads.
  $('balance').textContent=cash(bank.cash-bet*100)
  bank.cash+=bet*(r.units-100)
  Bank.commit(bank);save(r)
  if(plan){plan.left--;hud()}
  $('paid').textContent='$0'
  ticker('Click a reel or press 1–'+game.cols+' to stop it early')
  present(r).catch(err=>{stopAuto();console.error('Roll display',err)}).finally(()=>{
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
 dragon:['035','21486','6031','982','35210','7814'],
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
  show({b,hits:[],values:game.id==='tide'?{0:100,21:50,30:125,42:25}:null})
  header(game.id==='dragon'?frame:null)
  const tips={lines:game.id==='heist'?'Center wilds double a line payout.':'Match on a payline. See the patterns in How to play.',ways:'Each matching combination pays, in any row.',any:'Eight of a kind pay together, then new symbols fall.',cluster:'Matching symbols must touch along an edge.'}
  const tip=document.createElement('span')
  tip.textContent=tips[game.type]+' Select a symbol for payouts.'
  const hint=document.createElement('span')
  hint.textContent=crown?'Three DIVE symbols open the chests.':game.id==='heist'?'Wilds copy between reels 2 and 4.':'Select symbols for payouts · Click reels to stop'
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
 const heads=matchSizes
 const col=(name,i)=>'<div class="sample">'+tile(i)+'</div>'+name
 let html='<p>Your maximum bet is $'+Bank.maxBet()+'. It increases with each new game you unlock in the Hub.</p><p>Choose your bet and press Spin. Space also spins or skips. Skipping shows the same result. Click a spinning reel or press 1–'+game.cols+' to stop a reel early. Between spins, click a symbol or focus the reels and use the arrow keys to see payouts.</p><h3>'+game.feature+'</h3><p>'+game.rule+'</p>'
 const prize=game.special
 html+='<h3>'+prize.name+'</h3><p>On 1 in 10 paid spins on average, five '+game.symbols[prize.icon].toLowerCase()+' targets replace the regular game. Each independently lights with a 1 in 3 chance. Only the lit targets count. This round has no extra cost, paylines or other features.</p><p>'+prize.pays.map((v,i)=>i+' lit = '+times(v)).join(' · ')+'</p>'
 html+='<p>Fast mode shortens the roll. Wins keep their regular timing. Auto Spin plays a set number at your selected bet. Stop or Esc ends the run after the current spin. Free spins cost nothing and never use up your count.</p><button id="motionMode" aria-pressed="'+!SlotPlay.still(motion.matches)+'">Reel motion · '+(SlotPlay.still(motion.matches)?'Off':'On')+'</button>'
 html+=reveal.explanation
 if(types[game.type]){
  html+='<p>'+types[game.type]+'</p><div class="samples">'+col('Wilds replace regular symbols',9)+'</div>'
 }
 if(game.id==='tide')html+='<p>Turn on Pick fish above the reels to choose the order of a catch. Select any fish when the Captain lands. After four seconds, the remaining fish reel in automatically. The order and timing never change the amount.</p>'
 if(game.id==='ember')html+='<div class="samples">'+col('Four numbered coins start Gold rush',10)+'</div>'
 if(['frost','crown'].includes(game.id))html+='<div class="samples">'+col(crown?'Three DIVE symbols unlock the chests':'Three FREE symbols start five spins',11)+'</div>'
 html+='<h3>Payouts by match size</h3><p>Each value multiplies the total bet. All winning matches add together.</p><table><thead><tr><th>Symbol</th>'+heads.map(n=>'<th>'+n+'</th>').join('')+'</tr></thead><tbody>'
 html+=game.pays.map((row,i)=>'<tr><td>'+col(game.symbols[i],i)+'</td>'+row.map(v=>'<td>'+times(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
 if(game.lines){
  html+='<h3>Paylines</h3><div class="routes">'+Reels.lines(game).map((path,i)=>{
   const points=[...path].map((y,x)=>[6+x*62/(game.cols-1),6+y*24/(game.rows-1)].join(',')).join(' ')
   return '<figure><svg viewBox="0 0 74 39" role="img" aria-label="Line '+(i+1)+' rows '+[...path].map(y=>1+Number(y)).join(', ')+'"><polyline points="'+points+'" fill="none" stroke="#ffdc8e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><figcaption>Line '+(i+1)+'</figcaption></figure>'
  }).join('')+'</div>'
 }
 if(game.id==='disco')html+='<p>Select the mix above the reels to switch between Disco, Funk and Synth sounds and lights. Spin details lets you trace all five lines. Wheel wedges pay '+Reels.wheel.map(times).join(', ')+'.</p>'
 html+='<h3>Play-dollar return</h3><p>The long-run target is 100% of paid bets, including all bonus awards. '+(game.type==='cluster'||game.type==='any'?'This target is estimated by simulation. ':'')+'Individual spins and sessions can gain or lose credits.</p>'
 html+='<p>Open Spin details to review the reels and payouts. The net result is the payout minus the bet. These are shared play dollars with no cash value.</p>'
 modal(game.title,html)
 $('motionMode').onclick=()=>{
  motionSetting=SlotPlay.still(motion.matches)?'on':'off'
  SlotPlay.setMotion(motionSetting==='on'?'classic':'still')
  try{localStorage.setItem('slotHub.arcadeMotion',motionSetting)}catch{}
  $('motionMode').setAttribute('aria-pressed',String(!motion.matches))
  $('motionMode').textContent='Reel motion · '+(motion.matches?'Off':'On')
  atmosphere()
  if(motion.matches){stage.clear();reelFX.clear();cabinet.clearMarks()}
 }
}
function replay(r){
 if(busy||pending||r.choice)return
 $('info').close();sound();stage.clear();silence();Celebration.clear()
 // All overlays and coin labels must use the original bet during a replay.
 const selected=bet
 bet=r.bet
 replaying=true;busy=true;hud()
 ticker('Replay · No bet')
 $('paid').textContent='$0'
 present(r).catch(err=>console.error('Replay display',err)).finally(()=>{bet=selected;settle(r,false)})
}
function details(jump=false){
 if(!last||busy)return
 const r=last,frames=r.frames
 const total=r.units*r.bet,net=total-r.bet*100
 const signed=(net<0?'−':net>0?'+':'')+cash(Math.abs(net))
 const nav=frames.length>1?'<div class="stepper"><button id="prevFrame" aria-label="Previous step">Back</button><strong id="step"></strong><button id="nextFrame" aria-label="Next step">Next</button></div>':''
 modal('Spin details','<div class="figures"><div><small>Bet</small>'+cash(r.bet*100)+'</div><div><small>Payout</small>'+cash(total)+'</div><div><small>Net result</small>'+signed+'</div></div>'+nav+
  '<section class="review" aria-label="Recorded spin"><h3 id="stepTitle" aria-live="polite"></h3><div id="stepFocus"></div><div id="reviewBoard"></div><div id="breakdown"></div></section>')
 const watch=document.createElement('button')
 watch.id='replay';watch.textContent='Replay reels · No bet'
 watch.onclick=()=>replay(r)
 $('content').querySelector('.figures').after(watch)
 let index=0
 for(const [i,f] of frames.entries())if(f.paid||f.mode==='smash'||f.mode==='mirror')index=i
 if(jump===true&&(game.type==='any'||game.type==='cluster')){
  index=frames.reduce((best,f,i)=>f.paid&&(f.mult>frames[best].mult||f.mult===frames[best].mult&&f.paid>frames[best].paid)?i:best,0)
 }
 if(Number.isInteger(jump.step))index=jump.step
 if(nav){
  $('stepTitle').before(WinViews.steps(r,game,i=>{index=i;display()},cash))
  $('prevFrame').onclick=()=>{if(index>0){index--;display()}}
  $('nextFrame').onclick=()=>{if(index<frames.length-1){index++;display()}}
 }
 function display(){
  const f=frames[index],picks=f.hits.map(h=>h.cells)
  if(nav){
   for(const button of $('trail').children)button.setAttribute('aria-pressed',String(+button.dataset.step===index))
   const tab=$('trail').querySelector('[aria-pressed=true]')
   if(tab){
    const strip=$('trail').getBoundingClientRect(),box=tab.getBoundingClientRect()
    if(box.left<strip.left||box.right>strip.right)$('trail').scrollLeft+=box.left-strip.left+(box.width-strip.width)/2
   }
   $('step').textContent=(index+1)+' of '+frames.length
   $('prevFrame').disabled=index===0
   $('nextFrame').disabled=index===frames.length-1
  }
  $('stepTitle').textContent=report.title(game,f,index)
  const board=$('reviewBoard'),breakdown=$('breakdown')
  board.style.setProperty('--wide',game.cols)
  board.style.setProperty('--tall',game.rows)
  board.innerHTML=f.b.map((col,x)=>'<div class="miniReel" style="--n:'+col.length+'">'+col.map((s,y)=>cell(s,f.values?.[10*x+y],f.mode==='free'&&s===9?'ice':'',r.bet,x)).join('')+'</div>').join('')
  breakdown.replaceChildren()
  const focus=$('stepFocus')
  focus.replaceChildren()
  if(f.mode==='wheel'){
   const wedge=Number.isInteger(f.wedge)?'Wedge '+(f.wedge+1):'Wheel'
   focus.textContent=wedge+' · '+times(f.paid)+' pays '+cash(r.bet*f.paid)
  }else if(f.mode==='mirror'){
   const routes=new Set()
   for(const k of f.targets){
    const y=k%10,to=Math.floor(k/10),from=to===1?3:1
    const copy=board.children[to].children[y]
    copy.classList.add('mirrorTarget')
    copy.setAttribute('aria-label','Wild copied from reel '+(from+1))
    board.children[2].children[y].classList.add(to===1?'mirrorLeft':'mirrorRight')
    routes.add((from+1)+' → '+(to+1))
   }
   focus.textContent='Reels '+[...routes].join(' · ')
  }
  function row(title,amount,action=false){
   const el=document.createElement(action?'button':'div')
   el.className='payoutRow'
   const label=document.createElement('span'),value=document.createElement('strong')
   label.textContent=title;value.textContent=amount
   el.append(label,value);breakdown.append(el)
   return el
  }
  function highlightHit(i,start=0){
   const cells=new Set(i===-1?picks.flat():picks[i])
   breakdown.querySelector('.wayView')?.remove()
   board.classList.toggle('hasWin',!!cells.size)
   Array.from(board.children).forEach((c,x)=>Array.from(c.children).forEach((el,y)=>el.classList.toggle('win',cells.has(x*10+y))))
   breakdown.querySelectorAll('.payoutRow:is(button)').forEach((b,j)=>b.setAttribute('aria-pressed',i===j?'true':'false'))
   const hit=f.hits[i===-1&&picks.length===1?0:i]
   if(hit&&f.mode!=='special'&&game.type==='ways')WinViews.explorer(breakdown,board,f,hit,r.bet,cash,start)
  }
  let current=-1
  if(f.hits.length>1)row('Select a match to see its symbols.','').classList.add('instruction')
  f.hits.forEach((hit,i)=>{
   if(f.mode==='wheel')return // The wheel prize is already beside the step title.
   let label=hit.label
   if(game.id==='sugar'&&f.mode!=='special')label='Group '+(i+1)+' · '+label
   const el=row(label,cash(hit.amount*r.bet),picks.length>1)
   if(picks.length>1)el.onclick=()=>{
    if(game.id==='disco'&&hit.line){
     breakdown.querySelectorAll('.linePicker button')[hit.line-1].click()
     const dialog=$('info')
     dialog.scrollTop+=board.getBoundingClientRect().top-dialog.querySelector('.bar').getBoundingClientRect().bottom-8
     return
    }
    current=current===i?-1:i
    highlightHit(current)
    if(breakdown.querySelector('.wayView')){
     const dialog=$('info')
     dialog.scrollTop+=board.getBoundingClientRect().top-dialog.querySelector('.bar').getBoundingClientRect().bottom-10
    }
   }
   if(hit.extra)row('Base '+cash((hit.amount-hit.extra)*r.bet)+' + wilds '+cash(hit.extra*r.bet),'').classList.add('detail')
   if(f.mult>1)row('Base '+cash(hit.amount*r.bet/f.mult)+' × '+f.mult,'').classList.add('detail')
  })
  if(f.mode==='wheel'&&frames[0].paid)row('Lines before the wheel',cash(frames[0].paid*r.bet))
  if(f.mode==='hold'&&f.targets.length&&!f.paid)row('New coins reset the count to 3.','').classList.add('detail')
  if(f.mode==='free'){
   const gained=report.count(f,9)-f.locks.length
   row('New frozen wilds',gained)
  }
  if(game.id==='tide'&&f.label){
   for(const [key,value] of Object.entries(f.values||{})){
    const x=Math.floor(key/10),fish=game.symbols[f.b[x][key%10]]
    row('Reel '+(x+1)+' · '+fish,cash(value*r.bet)).classList.add('detail')
   }
  }
  if(game.id==='tide'&&f.mode==='spin')PrizePaths.tackle(f,r.bet,k=>board.children[Math.floor(k/10)].children[k%10])
  if(game.id==='ember'&&!index&&frames[1]?.mode==='hold')row(report.count(f,10)+' coins · Respins unlocked',cash(report.totalCoins(f)*r.bet)+' locked')
  else if(game.id==='frost'&&!index&&frames[1]?.mode==='free')row('Five free spins unlocked','')
  else if(game.id==='disco'&&!index&&frames[1]?.mode==='wheel')row('Disco wheel unlocked','')
  else if(game.id==='ember'&&f.mode==='hold'&&!f.paid)row('Locked · '+f.label,cash(report.totalCoins(f)*r.bet))
  else if(!index&&['smash','mirror'].includes(frames[1]?.mode))row('Matches pay after the wilds change.','')
  else if(!f.hits.length)row(r.treasure?'Line payout':'No match',cash(0))
  if(r.treasure)row('Chest '+(r.treasure.index+1)+' · '+times(r.treasure.prize),cash(r.treasure.prize*r.bet))
  if(nav){
   const soFar=frames.slice(0,index+1).reduce((sum,d)=>sum+d.paid,0)
   if(f.hits.length>1)row(game.id==='sugar'?'This gear paid':game.type==='any'?'This drop paid':'This step paid',cash(f.paid*r.bet))
   row('Paid through this step',cash(soFar*r.bet)).classList.add('subtotal')
  }
  if(game.id==='dragon'&&f.mode==='spin')PrizePaths.lanterns(f,focus,tier=>{
   current=tier.hit
   highlightHit(current,tier.index)
  })
  current=jump.hit??-1
  highlightHit(current,jump.path)
  jump=false
  if(game.id==='disco'&&f.mode==='spin')WinViews.lines(game,r,board,breakdown,cash,()=>{sound();sample('kick',.3,1.04)},stage.deck)
  if(game.id==='ember'&&Object.keys(f.values||{}).length>=4)WinViews.coins(r,f,board,breakdown,cash,()=>{sound();sample('chip',.35,1.14)})
 }
 display()
}
$('less').onclick=()=>changeBet(-1)
$('more').onclick=()=>changeBet(1)
$('spin').onclick=()=>start()
$('receipt').onclick=()=>details()
$('mechanic').onclick=()=>details(true)
$('rules').onclick=rules
// Capture the user control before a reveal removes it or a dialog closes.
// The lever forwards one click to Spin. React to that single request in start.
let pullSource=null
document.addEventListener('click',event=>{
 const control=event.target.closest('button:enabled,header a')
 if(!control)return
 if(control.classList.contains('machinePull')){
  pullSource=control.querySelector('b')
  requestAnimationFrame(()=>{pullSource=null})
  return
 }
 if(control.id==='spin'||control.closest('#chests'))return
 if(!event.isTrusted&&control.closest('.linePicker'))return
 const bonus=control.closest('.revealLayer,.fishTargets')
 const box=control.getBoundingClientRect()
 const type=bonus?'bonus':control.id||(control.dataset.n?'auto-count':'control')
 // Wait a paint for the active dialog and motion setting, never for gameplay.
 requestAnimationFrame(()=>cabinet.react(control,type,box))
 if(bonus||control.matches('#more,#less,#fast,#autoFast,#recordMix,#revealMode,#tapFish,#sound,#replay,#counts button,.linePicker button,.readCoin,[data-slot=disco] .payoutRow'))return
 sound();cabinet.tap(control.closest('dialog')?.95:1.04)
},true)
document.addEventListener('cancel',event=>{
 if(event.target.matches('dialog:not(#treasure)')){
  cabinet.react(event.target.querySelector('button')||event.target,'close')
  sound();cabinet.tap(.87)
 }
},true)
addEventListener('keydown',e=>{
 if(e.code!=='Space'||e.target.matches('input,a')||document.querySelector('dialog[open]'))return
 if(e.target.matches('button:focus-visible:not(#spin)'))return
 e.preventDefault()
 if(!e.repeat&&!$('spin').disabled)start()
})
Bank.connect('slots',bank,()=>{if(!busy){$('balance').textContent=cash(Bank.read());hud()}})
addEventListener('storage',e=>{
 if(e.key===key&&pending&&read()?.choice==null){$('treasure').close();restore()}
})
addEventListener('pageshow',e=>{if(e.persisted&&pending){$('treasure').close();restore()}})
levels()
restore()
})()
