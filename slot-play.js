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
   '<p class="planHelp">Stop or Esc ends the run after the current spin. Leaving the tab or running low on funds also stops Auto Spin.'+(note?' '+note:'')+'</p>'
  document.body.append(box)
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
 return {speed,setSpeed,choose,stopAt:payoutMultiple=>stopAtFive&&payoutMultiple>=5}
})()
