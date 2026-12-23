// Presentation only. All markings, including the five target sockets, come
// from the recorded board. This code never chooses a prize or changes a bet.
function createCabinet({game,icons,note,sample,still}){
 const field=document.getElementById('field'),edge=field.parentElement
 const {name,icon,spots,pays}=game.special
 const themes={
  titan:['#077858','#ffda74','M1 15 6 10V6H10L16 0 22 6H26V10L31 15 26 20V25H21L16 31 11 25H6V20ZM8 15 16 7 24 15 16 24ZM13 15 16 19 19 15 16 12Z','chip',196],
  storm:['#443c90','#e3f5ff','M18 1 4 18H14L11 31 28 12H18ZM2 10 7 5M25 26 30 21','spark',147],
  sugar:['#cc215b','#fff3bd','M16 1A15 15 0 1 0 16 31A15 15 0 1 0 16 1M16 16Q2 16 9 4Q14 19 29 9Q20 25 5 26Q17 28 16 16Z','sugar',330],
  tide:['#0e7187','#ffe0a5','M16 2A14 14 0 1 0 16 30A14 14 0 1 0 16 2M16 6 19 13 26 16 19 19 16 26 13 19 6 16 13 13Z','pluck',246],
  ember:['#7c2617','#fac771','M3 30V12L8 6H12V2H20V6H24L29 12V30L16 25ZM9 13H23V20H9ZM12 16H20','clack',110],
  heist:['#45102f','#ffc881','M1 11 8 4H24L31 11 16 29ZM2 11H30M8 5 11 11 16 5 21 11 24 5M11 11 16 28 21 11','mirror',174],
  dragon:['#940d2f','#fbe568','M16 1Q24 6 20 14Q27 8 31 11Q31 21 21 19Q28 22 26 29Q18 30 16 23Q14 30 6 29Q4 22 11 19Q1 21 1 11Q6 8 12 14Q8 6 16 1ZM13 17A3 3 0 1 1 19 17A3 3 0 1 1 13 17','fire',293],
  frost:['#125c81','#d5fcff','M16 1V31M3 8 29 24M3 24 29 8M11 4 16 10 21 4M11 28 16 22 21 28M2 15 9 12 8 5M24 27 23 20 30 17M24 5 23 12 30 15M2 17 9 20 8 27','ice',392],
  disco:['#ac175d','#fff497','M16 1 20 11 31 12 23 20 25 31 16 25 7 31 9 20 1 12 12 11ZM16 10 20 18 13 18Z','kick',220],
  crown:['#106674','#ffdca4','M2 12 8 5 16 2 24 5 30 12 21 26H11ZM16 3V26M8 6 14 26M24 6 18 26M10 30H22','depth',164]
 }
 const [enamel,metal,path,cue,base]=themes[game.id]
 document.body.style.setProperty('--enamel',enamel)
 document.body.style.setProperty('--brass',metal)
 const crest='<svg viewBox="0 0 32 32" focusable="false" aria-hidden="true"><path d="'+path+'"/></svg>'
 // Short, themed contact marks share a strict budget across button presses,
 // keyboard input and the review dialog. They never use the outcome stream.
 const marks=new Set()
 function clearMarks(){for(const mark of marks)mark.remove();marks.clear()}
 function tap(rate=1){
  sample(cue,.16,rate)
  note(base*2*rate,.079,.035,'triangle',base*1.4*rate)
 }
 function react(target,action,rect=target.getBoundingClientRect()){
  if(still()||document.hidden||!rect.width)return
  const host=document.querySelector('dialog[open]')||document.body
  const el=document.createElement('div')
  el.className='cabinetCue';el.dataset.action=action
  el.setAttribute('aria-hidden','true')
  const x=rect.left+rect.width*.5,y=rect.top+Math.min(rect.height*.42,25)
  const wide=action==='lever'||action==='spin'||action==='bonus'
  el.style.setProperty('--x',x+'px');el.style.setProperty('--y',y+'px')
  el.innerHTML=('<i>'+crest+'</i>')+'<i></i>'.repeat(wide?7:4)
  if(marks.size>=5){
   const oldest=marks.values().next().value
   oldest.remove();marks.delete(oldest)
  }
  host.append(el);marks.add(el)
  const drift=Array.from(el.children,(spark,i)=>{
   const angle=i?Math.PI*(1.05+.9*(i-1)/(el.children.length-2)):Math.PI*1.5
   const reach=(wide?58:37)*(i%2?.8:1)
   const dx=Math.cos(angle)*reach,dy=Math.sin(angle)*reach
   return spark.animate([
    {transform:'scale(.3)',opacity:0},
    {transform:'translate('+dx*.48+'px,'+dy*.54+'px) scale(1)',opacity:.95,offset:.22},
    {transform:'translate('+dx+'px,'+(dy+7)+'px) rotate('+((i%2?1:-1)*(i?104:18))+'deg) scale(.55)',opacity:0}
   ],{duration:(wide?425:320)-i*12,easing:'ease-out',fill:'both'}).finished.catch(()=>{})
  })
  Promise.all(drift).then(()=>{el.remove();marks.delete(el)})
 }
 const ornament=document.createElement('div')
 ornament.className='bezel';ornament.setAttribute('aria-hidden','true')
 ornament.innerHTML=('<i>'+crest+'</i>').repeat(4)
 const lights=Array.from({length:game.cols*3},(_,i)=>'<span style="--lamp:'+i+';left:'+((i+.5)*100/(game.cols*3))+'%"></span>').join('')
 ornament.insertAdjacentHTML('beforeend','<div>'+lights+'</div><div>'+lights+'</div>')
 edge.append(ornament)
 function stamp(s){
  if(s===14)return '<span class="imprint">'+crest+'</span>'
  return '<span class="socket '+(s===12?'lit':'dark')+'">'+icons[icon]+'</span>'
 }
 function setup(f){
  const prize=f?.mode==='special'
  edge.classList.toggle('isHunt',prize)
  document.body.classList.toggle('targetPlay',prize)
  if(prize)count(0)
  edge.classList.remove('running')
  for(const l of ornament.querySelectorAll('.set'))l.classList.remove('set')
  document.getElementById('feature').textContent=prize?name:game.feature
  document.getElementById('what').textContent=prize?'Light five '+game.symbols[icon].toLowerCase()+' symbols for '+pays[5]/100+'×.':game.hint
 }
 function count(n){
  document.getElementById('mechanic').textContent=n+' of 5 lit'
  // Keep the actual switches (and listeners) in place for the next ordinary board.
  const badge=document.getElementById('emblem')
  const bulbs=[...badge.querySelectorAll(':scope > i')]
  while(bulbs.length<5){
   const bulb=document.createElement('i')
   badge.append(bulb)
   bulbs.push(bulb)
  }
  bulbs.forEach((bulb,i)=>bulb.classList.toggle('lit',i<n))
 }
 function pull(f,speed){
  edge.classList.add('running')
  // A short ratchet winds up with the drums. No repeating timers to leak
  // across Skip, replay, autoplay or tab changes.
  for(let i=0;i<7;i++){
   const freq=base*(1.5+i*.23),at=(.018+i*.105-i*i*.003)*speed
   note(freq,.036,.035,'triangle',freq*.44,at)
  }
 }
 function stop(x,f,landed){
  ornament.querySelectorAll('div').forEach(rail=>{
   for(let i=x*3;i<x*3+3;i++)rail.children[i].classList.add('set')
  })
  if(f.mode!=='special')return
  const n=f.lit.filter(k=>landed.has(Math.floor(k/10))).length
  count(n)
  if(!f.b[x].includes(12))return
  sample(cue,.3,.95+n*.085)
  const pitch=base*2**([0,0,3,5,7,12][n]/12)
  note(pitch,.28,.09,'sine',pitch)
 }
 function guide(f){
  if(f.mode!=='special')return
  count(f.lit.length)
  const line=document.getElementById('lines')
  const centers=spots.map(k=>[(Math.floor(k/10)+.5)*100/game.cols,(k%10+.5)*100/game.rows])
  line.setAttribute('viewBox','0 0 100 100')
  line.setAttribute('preserveAspectRatio','none')
  line.style.opacity='1'
  line.innerHTML='<polyline class="route" points="'+centers.join(' ')+'"/>'
 }
 // Tilt only visible faces. Track the compositor's piecewise linear
 // position rather than querying layout or repainting the strip per frame.
 function wrap(strip,n,steps,before,duration,frames){
  const effects=[]
  // One translucent sweep follows the moving tape as it brakes. Its travel
  // finishes with the drum, including in Fast mode or on an early stop.
  const sweep=document.createElement('div')
  sweep.className='drumSweep'
  sweep.setAttribute('aria-hidden','true')
  strip.parentElement.append(sweep)
  effects.push(sweep.animate([
   {transform:'translateY(-100%)',opacity:0,offset:.59},
   {transform:'translateY(40%)',opacity:.56,offset:.72},
   {transform:'translateY(175%)',opacity:.34,offset:.85},
   {transform:'translateY(310%)',opacity:0}
  ],{duration,easing:'linear'}))
  const nodes=[...strip.children].slice(0,steps).concat([...strip.lastElementChild.children])
  const offsets=frames.map(k=>[k.offset,parseFloat(k.transform.split(',')[1])/100])
  nodes.forEach((el,i)=>{
   const center=i<steps?(i+.5)/n:steps/n+(i-steps+.5)/before
   const keys=[]
   for(let j=1;j<offsets.length;j++){
    const [a,y0]=offsets[j-1],[b,y1]=offsets[j]
    const samples=Math.max(1,Math.ceil(Math.abs(y1-y0)*7))
    for(let k=0;k<=samples;k++){
     if(j>1&&!k)continue
     const y=center+y0+(y1-y0)*k/samples
     if(y<-.45||y>1.45)continue
     const t=a+(b-a)*k/samples
     const slope=Math.max(-1,Math.min(1,(.5-y)*1.85))*Math.min(1,t*9,(1-t)*6)
     keys.push({offset:t,transform:'perspective(420px) rotateX('+slope*39+'deg) scaleX('+(1-.063*slope*slope)+')'})
    }
   }
   if(keys.length>1)effects.push(el.animate(keys,{duration,easing:'linear'}))
  })
  return ()=>{sweep.remove();effects.forEach(a=>a.cancel())}
 }
 return {setup,stamp,pull,stop,guide,wrap,react,tap,clearMarks}
}
