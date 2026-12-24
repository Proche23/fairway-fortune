(()=>{
'use strict'
const $=id=>document.getElementById(id)
// The controls share the in-game volume and mute switch. Start audio only on input.
const audioButton=$('hubAudio'),reduce=matchMedia('(prefers-reduced-motion: reduce)')
let audio,bus,settings
const cueNames=['chip','card','spark','clack','pluck']
function soundSettings(){
 let pref
 try{pref=JSON.parse(localStorage.getItem('slotHub.sound'))}catch{}
 settings={muted:!!pref?.muted,volume:Number.isFinite(pref?.volume)?Math.max(0,Math.min(100,pref.volume)):50}
 const on=!settings.muted&&settings.volume>0
 audioButton.setAttribute('aria-pressed',String(on))
 audioButton.title=on?'Mute sound':'Enable sound'
 if(bus)bus.gain.setTargetAtTime(on?settings.volume/100:0,audio.currentTime,.008)
}
soundSettings()
addEventListener('pageshow',soundSettings)
addEventListener('storage',e=>{if(!e.key||e.key==='slotHub.sound')soundSettings()})
function prime(){
 if(settings.muted||!settings.volume||!window.AudioContext||!window.PlayCues)return false
 if(!audio){
  try{
   audio=new AudioContext()
   bus=audio.createGain()
   bus.gain.value=settings.volume/100
   bus.connect(audio.destination)
   PlayCues.prime(audio,cueNames)
  }catch{return false}
 }
 if(audio.state==='suspended')audio.resume().catch(()=>{})
 return !!bus
}
function cue(name,rate=1){
 if(!prime())return
 if(PlayCues.play(name,audio,bus,{rate,gain:.34}))return
 // A very short plucked note covers the first click while samples decode.
 const note=audio.createOscillator(),env=audio.createGain(),now=audio.currentTime
 note.frequency.value=rate*740
 env.gain.setValueAtTime(.0001,now)
 env.gain.exponentialRampToValueAtTime(.085,now+.004)
 env.gain.exponentialRampToValueAtTime(.0001,now+.085)
 note.connect(env).connect(bus)
 note.onended=()=>{note.disconnect();env.disconnect()}
 note.start();note.stop(now+.09)
}
audioButton.onclick=()=>{
 settings.muted=audioButton.getAttribute('aria-pressed')==='true'
 settings.volume||=50
 Bank.sound(settings)
 soundSettings()
 if(!settings.muted)cue('pluck')
}
function glints(target,event,large=false){
 if(reduce.matches||document.hidden||!target?.isConnected)return
 const rect=target.getBoundingClientRect()
 const x=event?.detail?event.clientX:rect.left+rect.width/2
 const y=event?.detail?event.clientY:rect.top+rect.height/2
 const layer=document.createElement('div')
 layer.className='hubBurst'
 layer.setAttribute('aria-hidden','true')
 const host=document.querySelector('dialog[open]')||document.body
 const active=host.querySelectorAll('.hubBurst')
 if(active.length>=3)active[0].remove()
 host.append(layer)
 const count=large?18:8
 for(let i=0;i<count;i++){
  const fleck=document.createElement('i'),angle=i*2.4,radius=(large?60:24)+(i%5)*(large?16:7)
  fleck.style.left=(x-3)+'px'
  fleck.style.top=(y-3)+'px'
  layer.append(fleck)
  const pose=(k,scale)=>'translate('+Math.cos(angle)*radius*k+'px,'+(Math.sin(angle)*radius*k-14*k)+'px) rotate('+(45+i*24*k)+'deg) scale('+scale+')'
  fleck.animate([{transform:pose(.15,.55),opacity:1},{transform:pose(.7,1),offset:.34,opacity:1},{transform:pose(1,0),opacity:0}],{easing:'cubic-bezier(.15,.65,.35,1)',duration:(large?560:340)+i%3*50,fill:'forwards'})
 }
 setTimeout(()=>layer.remove(),large?710:470)
}
document.addEventListener('pointerdown',e=>{
 if(e.button!==0)return
 const link=e.target.closest('article a')
 if(link){glints(link,e);cue('chip',1.08)}
 else if(e.target.closest('button,summary,nav a'))prime()
},true)
document.addEventListener('click',e=>{
 const item=e.target.closest('a,button,summary')
 if(!item||item.disabled||e.detail&&item.matches('article a'))return
 glints(item,e)
 if(item===audioButton)return
 if(item.matches('#debugFunds,#refresh,article a'))cue('chip')
 else if(item.matches('.close,.cancel'))cue('card',.86)
 else if(item.matches('article button,#guide,summary'))cue('card',1.12)
 else cue('clack',item.matches('.scores')?1.16:1)
},true)
document.addEventListener('keydown',e=>{if(!e.repeat&&e.key==='Escape'&&document.querySelector('dialog[open]'))cue('card',.86)})
const money=n=>(n/100).toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:n%100?2:0})
const slot=(id,title,tag,art,path)=>({id,title,tag,art,path,group:'slots'})
const table=(id,title,tag,art=id+'.jpg')=>({id,title,tag,art:'tables/'+art,path:'tables/'+id+'.html',group:'tables'})
const catalog=[
 ...ArcadeGames.map(g=>({...slot(g.id,g.title,g.tag+' • '+g.feature,'arcade/art/'+g.atlas+'.webp','arcade/index.html?game='+g.id),font:g.font,offset:g.offset,size:g.atlas==='depths'?'100% 201%':'201% 201%'})),
 slot('golf','Fairway Fortune','25 courses • Share live bonuses','game/pine.jpg','Fairway Fortune.html'),
 slot('pirate','Blackwake Bounty','Four islands • Naval battles','Pirate Game/assets/0.jpg','Pirate Game/index.html'),
 slot('egypt','Scarab Ascension','Twin guardians • Sun Gate','Egypt/gates.webp','Egypt/index.html'),
 table('blackjack','Blackjack','Six decks • Perfect play'),
 table('roulette','Roulette','European • Single zero'),
 table('craps','Craps','Pass Line • Field • Place bets'),
 table('baccarat','Baccarat','Player, Banker or Tie','baccarat-cover.svg'),
 table('draw-poker','Draw Poker','Jacks or Better • Perfect play','draw-poker-cover.svg')
]
const game=id=>catalog.find(g=>g.id===id)
const lock='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>'
let choice,quote,lastList,submitting=false
function artwork(el,g){
 el.style.setProperty('--art','url("'+g.art+'")')
 el.style.setProperty('--position',g.offset||(g.group==='tables'?'center top':g.id==='egypt'?'left center':'center'))
 el.style.setProperty('--size',g.size||'cover')
}
// Keep the next row ready without downloading every off-screen cover.
const covers=window.IntersectionObserver&&new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(!isIntersecting||!target.isConnected)continue
  artwork(target,game(target.id))
  covers.unobserve(target)
 }
},{rootMargin:'180px 0px'})
function card(g,open){
 const el=document.createElement('article')
 el.id=g.id
 el.className=[g.font||'',g.group,open?'owned':'closed'].join(' ')
 const group=g.group==='slots'?'Slot':'Table game'
 el.innerHTML='<div class="cover"><h3>'+g.title+'</h3><small>'+g.tag+'</small></div><footer><span>'+group+'</span></footer>'
 if(covers&&!open)covers.observe(el)
 else artwork(el,g)
 const action=document.createElement(open?'a':'button')
 if(open){
  action.href=g.path+(g.path.includes('?')?'&':'?')+'v=councilpc'
  action.textContent='Play'
  action.className='gold'
  action.setAttribute('aria-label','Play '+g.title)
  action.onclick=()=>{try{sessionStorage.setItem('slotHub.return',g.id)}catch{}}
 }else{
  action.onclick=()=>preview(g)
  action.setAttribute('aria-haspopup','dialog')
 }
 el.lastChild.append(action)
 return el
}
function group(){return ['#tables','#slots','#leaderboards'].includes(location.hash)?location.hash.slice(1):'all'}
function render(){
 const p=Bank.progress(),category=group(),ready=p.swap||p.price&&p.cash>=p.price
 $('wallet').textContent=(p.cash/100).toLocaleString('en-US',{style:'currency',currency:'USD'})
 $('level').textContent=p.level
 $('max').textContent='$'+p.max
 $('tableLimit').textContent='$'+p.tableMax.toLocaleString('en-US')
 $('target').textContent=p.swap?'Choose a free replacement game':!p.next?'All games unlocked':ready?'Choose a game for '+money(p.price):'Next unlock at '+money(p.price)
 $('short').textContent=!p.next?'Level complete':ready?'Ready to unlock':money(p.price-p.cash)+' to go'
 $('meter').max=p.price||1
 $('meter').value=p.price?Math.min(p.cash,p.price):1
 $('refresh').textContent='Refresh Funds · '+money(p.refill)
 $('refresh').disabled=p.cash>=p.refill
 const scores=category==='leaderboards'
 $('rankings').hidden=!scores
 $('library').hidden=scores
 if(scores)Rankings.render(p)
 for(const a of document.querySelectorAll('.categories a[href^="#"]')){
  if(a.hash==='#'+category)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 }
 if(scores)return
 const matches=g=>category==='all'||g.group===category
 const playable=p.games.map(game).filter(matches)
 const closed=catalog.filter(g=>matches(g)&&!p.games.includes(g.id))
 const list=category+':'+p.games.join()
 if(list!==lastList){
  covers?.disconnect()
  $('play').replaceChildren(...playable.map(g=>card(g,true)))
  $('locked').replaceChildren(...closed.map(g=>card(g,false)))
  $('choose').hidden=!closed.length
  lastList=list
 }
 $('count').textContent=playable.length+' of '+(playable.length+closed.length)+' unlocked'
 $('price').textContent=p.swap?'Free':money(p.price)
 $('chooseHint').textContent=p.swap?'Your retired game unlock can be exchanged for any game below. Open stakes were returned.':ready?'Pick one game to unlock with your play dollars.':'Preview any game. Each unlock raises your refill, max bet and next unlock price.'
 for(const el of $('locked').children){
  const button=el.querySelector('button')
  button.classList.toggle('gold',!!ready)
  button.innerHTML=lock+(p.swap?'Claim free':(ready?'Unlock · ':'')+money(p.price))
  button.setAttribute('aria-label',(ready?'Unlock ':'Preview ')+game(el.id).title+' for '+money(p.price))
 }
 if($('unlock').open)offer(p)
 if($('levels').open)guide(p)
}
function guide(p){
 $('ladder').innerHTML=p.levels.map(row=>'<tr'+(p.level===row.level?' aria-current="step"':'')+'><td>'+row.level+'</td><td>'+money(row.refill)+'</td><td>$'+row.max+'</td><td>$'+row.tableMax.toLocaleString('en-US')+'</td><td>'+(row.price?money(row.price):'All open')+'</td></tr>').join('')
}
function offer(p){
 const owned=p.games.includes(choice.id)
 if(owned||!p.next){
  $('unlock').close()
  $('message').textContent=choice.title+' is unlocked.'
  return
 }
 const next=p.next,short=p.price-p.cash
 $('newLevel').textContent=p.swap?'Choose a replacement':'Level '+p.level+'  →  Level '+next.level
 $('name').textContent=choice.title
 $('offer').textContent=choice.tag
 $('upgrade').innerHTML=[['Free refill',money(p.refill),money(next.refill)],['Slot max','$'+p.max,'$'+next.max],['Table max',money(p.tableMax*100),money(next.tableMax*100)],['Next unlock',money(p.price),next.price?money(next.price):'All open']].map(([label,from,to])=>'<div><dt>'+label+'</dt><dd>'+from+' → <b>'+to+'</b></dd></div>').join('')
 $('upgrade').hidden=p.swap
 const remaining=Math.max(p.cash-p.price,next.refill)
 $('after').textContent=p.swap?'Replace your retired game for free. Your balance and level stay the same.':short>0?'You have '+money(p.cash)+'. Earn '+money(short)+' more to unlock this game.':'Spend '+money(p.price)+' play dollars. You’ll have '+money(remaining)+' to play after the unlock'+(remaining>p.cash-p.price?' and free refill.':'.')
 $('buy').textContent=p.swap?'Claim free':'Unlock for '+money(p.price)
 $('buy').disabled=short>0||submitting||quote!==p.price
 if(quote!==p.price)$('warning').textContent='The price changed in another tab. Close and reopen to review.'
}
function preview(g){
 const p=Bank.progress()
 if(p.games.includes(g.id))return render()
 choice=g;quote=p.price
 artwork($('preview'),g)
 $('warning').textContent=''
 offer(p)
 $('unlock').showModal()
 $('unlock').scrollTop=0
}
$('buy').onclick=async()=>{
 if(submitting)return
 submitting=true
 $('buy').disabled=true
 const g=choice
 const result=await Bank.purchase(g.id,quote)
 submitting=false
 if(result.error){render();$('warning').textContent=result.error;return}
 $('unlock').close()
 $('message').textContent='Level '+result.level+' reached. '+g.title+' is yours. Slots up to $'+result.max+' · Tables up to '+money(result.tableMax*100)+'.'
 render()
 const item=$(g.id)
 if(item){
  item.classList.add('new')
  cue('spark')
  glints(document.querySelector('.token'),null,true)
  item.querySelector('a').focus({preventScroll:true})
  item.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 }
}
$('guide').onclick=()=>{guide(Bank.progress());$('levels').showModal();$('levels').scrollTop=0}
$('refresh').onclick=async()=>{
 const now=await Bank.begin(()=>Bank.reset())
 $('message').textContent='Free refill applied. Your play balance is '+money(now)+'.'
 render()
}
addEventListener('hashchange',()=>{render();scrollTo(0,0)})
addEventListener('storage',e=>{if(!e.key||e.key===Bank.key)render()})
addEventListener('pageshow',e=>{
 render()
 try{
  const id=sessionStorage.getItem('slotHub.return')
  sessionStorage.removeItem('slotHub.return')
  if(!e.persisted&&id&&$(id)?.matches('article.owned')&&!$('unlock').open&&$(id).getBoundingClientRect().bottom>innerHeight){
   $(id).scrollIntoView({block:'center'})
   $(id).querySelector('a').focus({preventScroll:true})
  }
 }catch{}
})
render()
const url=new URL(location.href),locked=game(url.searchParams.get('locked'))
if(locked){
 url.searchParams.delete('locked')
 history.replaceState(null,'',url)
 preview(locked)
}
})()
