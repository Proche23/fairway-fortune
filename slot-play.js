// Shared slot controls. Only the speed preference survives navigation.
// Each game counts its own paid rounds so free spins and bonus picks stay local.
const SlotPlay=(()=>{
 'use strict'
 const speedKey='slotHub.fast.1'
 function speed(fallback=false){
  try{
   const saved=localStorage.getItem(speedKey)
   if(saved!==null)return saved==='1'
  }catch{}
  return !!fallback
 }
 function setSpeed(on){
  try{localStorage.setItem(speedKey,on?'1':'0')}catch{}
  return on
 }
 // Blackwake's strip travels in symbol pitches. The same lift, cruise,
 // brake and short spring return drive canvas, DOM and requestAnimationFrame.
 const drums=Object.freeze({
  first:730,interval:142,pitch:77,fastScale:.54,
  stop(i){return this.first+i*this.interval},
  scale(fast){return fast?this.fastScale:1},
  distance(t,n){
   const ramp=.09,brake=.14,v=n/(1-(ramp+brake)/2)
   if(t>=1)return n
   if(t>=.978)return n-.012*(1-t)/.022
   if(t>=.95)return n+.046-.058*(t-.95)/.028
   const p=Math.max(0,t/.95)
   if(p<ramp)return v*p*p/(2*ramp)
   if(p<1-brake)return v*(p-ramp/2)
   const u=(1-p)/brake
   return n-v*brake*u*u/2+.046*(1-u)**2
  },
  frames(n,span=n+3,extra=0){
   const frames=[]
   const key=offset=>frames.push({offset,transform:'translate3d(0,'+((this.distance(offset,n)-n-extra)*100/span)+'%,0)'})
   for(let j=0;j<=5;j++)key(.95*.09*j/5)
   for(let j=0;j<=8;j++)key(.95*(1-.14*(1-j/8)))
   key(.978);key(1)
   return frames
  }
 })
 // The user's explicit choice can override the system default for reel travel.
 let preference
 try{preference=localStorage.getItem('slotHub.drums.1')}catch{}
 const still=fallback=>preference==='classic'?false:preference==='still'?true:fallback
 function setMotion(next){
  preference=next
  try{localStorage.setItem('slotHub.drums.1',next)}catch{}
 }
 // An extra input for the existing Spin button. Only the button may start
 // a round. Pointer capture keeps one pull to a single native click.
 function fitHandle(){
  const spin=document.getElementById('spin')
  const board=document.querySelector('.edge,.wood,#window,#board')
  if(!spin||!board)return
  const pull=document.createElement('button')
  pull.type='button'
  pull.className='machinePull'
  pull.innerHTML='<i aria-hidden="true"></i><b aria-hidden="true"></b>'
  pull.title='Pull down or click to spin'
  document.body.append(pull)
  const sync=()=>{
   const blocked=spin.disabled||!!document.querySelector('dialog[open]')||/skip|stop|collect|refill|continue|take|bonus|win|reset/i.test(spin.textContent+' '+(spin.getAttribute('aria-label')||''))
   pull.disabled=blocked
   pull.setAttribute('aria-label','Pull handle · '+(spin.getAttribute('aria-label')||spin.textContent.trim()))
  }
  const fit=()=>{
   const r=board.getBoundingClientRect(),left=board.classList.contains('wood')
   const room=left?r.left:innerWidth-r.right
   pull.hidden=room<56||r.height<130||r.bottom<0||r.top>innerHeight
   pull.style.left=Math.round(left?r.left-51:r.right-1)+'px'
   pull.style.top=Math.round(r.top+r.height*.45-80)+'px'
   pull.classList.toggle('port',left)
  }
  const observer=new MutationObserver(sync)
  observer.observe(spin,{attributes:true,childList:true,subtree:true,characterData:true})
  new ResizeObserver(fit).observe(board)
  addEventListener('resize',fit);addEventListener('scroll',fit,{passive:true})
  document.fonts?.ready.then(fit)
  sync();fit()
  let y,drag=0
  pull.onpointerdown=e=>{
   if(e.button||pull.disabled||!e.isPrimary)return
   pull.setPointerCapture(e.pointerId);y=e.clientY;drag=0
   pull.classList.add('pulling')
  }
  pull.onpointermove=e=>{
   if(y===undefined||!pull.hasPointerCapture(e.pointerId))return
   drag=e.clientY-y
   pull.style.setProperty('--draw',Math.min(100,Math.max(0,drag))+'px')
  }
  pull.onlostpointercapture=()=>{pull.classList.remove('pulling');y=undefined;pull.style.removeProperty('--draw')}
  pull.onclick=e=>{
   sync()
   if(pull.disabled||e.detail&&drag< -10||!spin.getClientRects().length)return
   spin.click()
  }
  spin.addEventListener('click',()=>{
   if(pull.hidden||pull.disabled||still(matchMedia('(prefers-reduced-motion: reduce)').matches))return
   pull.querySelector('b').animate([{translate:'0 0'},{translate:'0 77px',offset:.32},{translate:'0 -5px',offset:.83},{translate:'0 0'}],365)
  },true)
 }
 addEventListener('DOMContentLoaded',fitHandle,{once:true})
 const price=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
 const presets=[5,10,25,50,100]
 let stopAtFive=false
 function choose({bet,fast,toggle,start,note=''}) {
  if(document.hidden||document.querySelector('dialog[open]'))return
  const box=document.createElement('dialog')
  box.id='spinPlan'
  box.setAttribute('aria-labelledby','planTitle')
  box.innerHTML='<div class="planHead"><h2 id="planTitle">Auto Spin</h2><button type="button" aria-label="Cancel" autofocus>×</button></div>'+
   '<p class="planBet"><strong>'+price.format(bet)+'</strong> per paid spin · Free spins don’t count</p>'+
   '<div class="planLabel">Choose a count to start</div>'+
   '<div id="counts">'+presets.map((n,i)=>'<button type="button" data-n="'+n+'" data-choice="'+i+'"><b>'+n+'</b><span>spins</span><small>'+price.format(n*bet)+' max</small></button>').join('')+'</div>'+
   '<div class="planSwitches"><button type="button" id="autoFast">Fast mode</button><button type="button" id="planLimit" aria-pressed="false">Stop on 5× or more</button></div>'+
   '<button type="button" id="classicDrums"></button><p class="planHelp">Fast changes the roll only. Win timing stays the same. Stop or Esc ends the run after the current spin. Leaving the tab or running low on funds also stops Auto Spin.'+(note?' '+note:'')+'</p>'
  document.body.append(box)
  const drumsBtn=box.querySelector('#classicDrums')
  const label=()=>{drumsBtn.textContent='Reel motion · '+({classic:'Classic',still:'Still'}[preference]||'System')}
  label()
  drumsBtn.onclick=()=>{setMotion(preference==='classic'?'still':preference==='still'?'system':'classic');label()}
  const fastBtn=box.querySelector('#autoFast'),limit=box.querySelector('#planLimit')
  fastBtn.setAttribute('aria-pressed',String(fast))
  fastBtn.onclick=()=>fastBtn.setAttribute('aria-pressed',String(toggle()))
  limit.onclick=()=>limit.setAttribute('aria-pressed',String(limit.getAttribute('aria-pressed')!=='true'))
  box.querySelector('[aria-label="Cancel"]').onclick=()=>box.close()
  box.onclose=()=>box.remove()
  for(const button of box.querySelectorAll('[data-n]')){
   button.onclick=()=>{
    if(!box.open||document.hidden)return
    stopAtFive=limit.getAttribute('aria-pressed')==='true'
    box.close()
    start(+button.dataset.n)
   }
  }
  box.showModal()
 }
 return {drums,still,setMotion,speed,setSpeed,choose,stopAt:payoutMultiple=>stopAtFive&&payoutMultiple>=5}
})()
