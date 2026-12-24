// Short, cancellable effects on the reel surface. All positions come from
// the recorded frame. This module never draws symbols or changes a payout.
function createStage({game,atCell,sample,note,motion,animate,skipping}){
 const field=document.getElementById('field')
 const tau=Math.PI*2,alive=new Set()
 const still=()=>motion.matches||skipping()||document.hidden
 const tones={
  sugar:['#ff4297','#fff4a2','#31ffd7','#fafbff','#ad7cff'],
  tide:['#d6ffff','#4fd4ff','#4ff2ed','#ffffff'],
  storm:['#ece7ff','#97beff','#fafbff','#bd87ff'],
  disco:['#ff4fb9','#6eeeff','#fded73','#fefff8','#ba7aff'],
  ember:['#fff8c3','#fba226','#ff7920','#fffdf0']
 }
 // Sound and stage lighting only. A different record can also be played
 // over the same saved spin without touching the reel stream.
 const records=[
  {name:'Disco',steps:[0,7,12,16],spacing:.094,tone:'triangle',tune:1,colors:tones.disco},
  {name:'Funk',steps:[0,12,10,5,7],spacing:.118,tone:'triangle',tune:.75,colors:['#ff9229','#98ff55','#ffe07c','#fff9d4','#ff5861']},
  {name:'Synth',steps:[0,3,7,14,19,15],spacing:.073,tone:'sine',tune:1.25,colors:['#41e5f7','#ae75ff','#75aaff','#fff','#ff7cf8']}
 ]
 let record=records[0]
 function mix(index,preview=false){
  record=records[index]
  tones.disco=record.colors
  const css=document.documentElement.style
  css.setProperty('--accent',record.colors[0])
  css.setProperty('--club',record.colors[1])
  document.body.dataset.mix=record.name
  if(preview){
   sample('kick',.32,record.tune)
   riff(196,.58)
  }
  return record.name
 }
 function riff(root,volume=1){
  for(const [i,n] of record.steps.entries()){
   const hz=root*record.tune*2**(n/12),start=i*record.spacing
   note(hz,record.tone==='sine'?.33:.21,.087*volume,record.tone,hz,start)
   note(hz/2,.23,.085*volume,'sine',hz/2,start)
  }
 }
 function point(k){
  const a=atCell(k).getBoundingClientRect(),b=field.getBoundingClientRect()
  return {x:a.left-b.left+a.width/2,y:a.top-b.top+a.height/2,r:Math.min(a.height,a.width)}
 }
 function surface(type,ms,paint){
  if(still())return
  const w=field.clientWidth,h=field.clientHeight
  if(!w||!h)return
  const el=document.createElement('canvas')
  const ratio=Math.min(1.75,devicePixelRatio||1)
  el.width=Math.round(w*ratio);el.height=Math.round(h*ratio)
  el.className='playTrail '+type
  el.setAttribute('aria-hidden','true')
  const c=el.getContext('2d')
  if(!c)return
  c.scale(ratio,ratio)
  field.append(el)
  let frame=0
  const start=performance.now()
  function end(){
   cancelAnimationFrame(frame)
   alive.delete(end);el.remove()
  }
  function draw(now){
   const t=Math.max(0,(now-start)/ms)
   if(t>=1||still()||!el.isConnected)return end()
   c.clearRect(0,0,w,h)
   c.save();paint(c,t,w,h);c.restore()
   frame=requestAnimationFrame(draw)
  }
  alive.add(end);draw(start)
  return end
 }
 function clear(){for(const cancel of alive)cancel()}
 function spark(c,x,y,r){
  c.beginPath()
  c.moveTo(x-r,y)
  for(let a=Math.PI;a<tau+Math.PI-.1;a+=Math.PI*.5){
   const d=a+Math.PI*.25
   c.quadraticCurveTo(x+Math.cos(d)*r*.14,y+Math.sin(d)*r*.14,x+Math.cos(a+Math.PI*.5)*r,y+Math.sin(a+Math.PI*.5)*r)
  }
  c.fill()
 }
 function burst(keys,theme=game.id,count=10){
  if(still()||!keys.length)return
  const colors=tones[theme],water=theme==='tide',fire=theme==='ember',candy=theme==='sugar'
  if(!colors)return
  const anchors=keys.map(point),n=Math.min(count,Math.max(3,Math.floor(130/anchors.length)))
  const particles=anchors.flatMap(({x,y,r},j)=>Array.from({length:n},(_,i)=>{
   const angle=i*tau/n+j*2.31+.27*Math.random(),speed=r*(.45+Math.random()*.88)
   const rad=Math.max(1.7,Math.min(7,r*(.02+Math.random()*.042)))
   return {x,y,r,rad,angle,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed*(water?.58:.9)-(water||fire?.48:.11)*r,
    spin:(Math.random()-.5)*13,color:colors[(i+j)%colors.length],shape:i%4,lag:Math.random()*.12}
  }))
  surface('spray',water?685:game.id==='disco'?800:570,(c,t)=>{
   for(const p of particles){
    const u=(t-p.lag)/(1-p.lag)
    if(u<0)continue
    const d=u*(2-u),x=p.x+p.vx*d,y=p.y+p.vy*d+u*u*p.r*(water?.36:candy?.82:.46)
    const r=p.rad*Math.min(1,u*15)*(1-u**3)
    c.save();c.translate(x,y);c.rotate(p.angle+u*p.spin)
    c.globalAlpha=Math.min(1,(1-u)*2.7);c.fillStyle=p.color
    if(water){
     c.strokeStyle=p.color;c.lineWidth=Math.max(.8,r*.24)
     c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
     c.fillStyle='#fff';c.beginPath();c.arc(-r*.3,-r*.35,r*.26,0,tau);c.fill()
    }else if(!p.shape){
     c.shadowColor=p.color;c.shadowBlur=6
     spark(c,0,0,r*2.1)
    }else if(theme==='storm'||fire){
     c.rotate(-u*p.spin)
     c.fillRect(-r*1.2,-r*.25,r*3,r*.5)
    }else{
     c.scale(.28+.72*Math.abs(Math.cos(u*p.spin)),1)
     c.beginPath();c.roundRect(-r,-r*.78,r*2,r*1.56,candy?r*.58:r*.11);c.fill()
     c.fillStyle='#ffffffaa';c.fillRect(-r*.8,-r*.72,r*1.6,r*.33)
    }
    c.restore()
   }
  })
 }
 // The float and the curved fishing line share the same curve and travel time.
 function cast(from,to,delay,duration){
  if(still())return
  const a=point(from),b=point(to)
  const height=Math.min(field.clientHeight*.3,Math.max(25,Math.abs(a.x-b.x)*.35))
  const crest=Math.max(5,Math.min(a.y,b.y)-height)
  const cx=(a.x+b.x)*.5+(Math.abs(a.x-b.x)<10?(a.x>field.clientWidth*.5?-1:1)*a.r*.68:0)
  const xy=t=>({x:(1-t)**2*a.x+2*(1-t)*t*cx+t*t*b.x,y:(1-t)**2*a.y+2*(1-t)*t*crest+t*t*b.y})
  surface('lineCast',delay+duration,(c,t)=>{
   const u=Math.max(0,(t*(delay+duration)-delay)/duration)
   const d=u*u*(3-2*u),v=xy(d)
   c.globalAlpha=Math.min(1,4*(1-u))
   c.strokeStyle='#082e52';c.lineWidth=3.4;c.beginPath();c.moveTo(v.x,v.y)
   c.quadraticCurveTo((1-d)*cx+d*b.x,(1-d)*crest+d*b.y,b.x,b.y)
   c.stroke();c.lineWidth=1.6;c.strokeStyle='#c5ffff';c.stroke()
   const r=Math.min(9,a.r*.1)
   c.fillStyle='#fff';c.beginPath();c.arc(v.x,v.y,r,0,tau);c.fill()
   c.fillStyle='#ff4641';c.beginPath();c.arc(v.x,v.y,r,Math.PI,tau);c.fill()
   for(let i=1;i<7;i++){
    const q=xy(Math.max(0,d-.036*i))
    c.fillStyle='#b8fcff';c.globalAlpha=(1-i/7)*(1-u*u)
    c.beginPath();c.arc(q.x,q.y,r*.57*(1-i/8),0,tau);c.fill()
   }
  })
  return Array.from({length:19},(_,i)=>{
   const t=i/18,q=xy(t*t*(3-2*t))
   return {transform:'translate(-50%,-50%) translate('+q.x+'px,'+(q.y-.18*a.r)+'px)',opacity:Math.min(1,(1-t)*6,t*8),offset:(delay+t*duration)/(delay+duration)}
  })
 }
 function lightning(keys){
  const targets=keys.map(point)
  const forks=targets.map(({x,y,r},i)=>{
   const origin=i?targets.slice(0,i).reduce((a,b)=>Math.hypot(a.x-x,a.y-y)<Math.hypot(b.x-x,b.y-y)?a:b):{x:field.clientWidth*.5,y:-5}
   return Array.from({length:9},(_,j)=>{
    const p=j/8,noise=()=>j&&j<8?(Math.random()-.5)*r*.41:0
    return [origin.x+(x-origin.x)*p+noise(),origin.y+(y-origin.y)*p+noise()]
   })
  })
  surface('conduction',480,(c,t)=>{
   c.lineJoin='round';c.lineCap='round'
   c.shadowColor='#55baff';c.shadowBlur=10
   for(const [i,fork] of forks.entries()){
    const progress=Math.max(0,Math.min(1,t*5-i/forks.length*1.45))
    if(!progress)continue
    c.globalAlpha=Math.min(1,(1-t)*2)
    c.beginPath();c.moveTo(...fork[0])
    for(let j=1;j<=Math.floor(8*progress);j++)c.lineTo(...fork[j])
    c.strokeStyle='#40a1ffb0';c.lineWidth=5;c.stroke()
    c.strokeStyle='#f5ffff';c.lineWidth=1.55;c.stroke()
   }
  })
 }
 function cascade(f,profit){
  const keys=[...new Set(f.hits.flatMap(h=>h.cells))]
  if(game.id==='storm'){
   if(f.effect==='bolt')lightning(keys)
   if(profit)burst(keys,'storm',7)
   sample('clack',.26,.78)
  }else{
   if(profit)burst(keys,'sugar',9)
   const speed=.89+.085*f.mult
   sample('sugar',.42,speed)
   if(profit)sample('sugar',.33,speed*1.29,.064)
   if(f.mult>1)sample('clack',.35,.94,.11)
  }
 }
 // Five channels follow the three rows and two diagonals. Keep the meter
 // in the frame so the lowest row remains visible through every beat.
 function deck(f,parent,pulse=false){
  const deck=document.createElement('div')
  deck.className='channelDeck'
  deck.setAttribute('aria-hidden','true')
  const paid=f.hits.filter(h=>h.path).map(ArcadeReport.route)
  for(let n=1;n<=5;n++){
   const channel=document.createElement('i')
   channel.dataset.line=n
   deck.append(channel)
   const i=paid.indexOf(n)
   if(i===-1)continue
   channel.className='paidChannel'
   if(!pulse||still()||SlotPlay.still(false))continue
   const lag=i*record.spacing*1000
   animate(channel,[
    {scale:'1 .28',opacity:.62,offset:lag/(lag+530)},
    {scale:'1 1',opacity:1,offset:(lag+85)/(lag+530)},
    {scale:'1 .45',opacity:.74,offset:(lag+245)/(lag+530)},
    {scale:'1 1',opacity:1}
   ],lag+530,'linear')
  }
  parent.append(deck)
  return deck
 }
 function beat(f,power=true){
  // Downbeat and chord colour follow the paying symbols. The music does
  // not drive the reels or alter the wheel's stop.
  const wheel=f.mode==='wheel',hits=f.hits.filter(h=>h.path)
  const symbol=hits.length?f.b[0][hits[0].cells[0]%10]:0
  const base=[146.83,196,164.81,220,246.94][symbol]||146.83
  sample('kick',power?.52:.29,1.08)
  if(!power)return
  sample('kick',.31,1.16,record.spacing*4)
  if(wheel)sample('flash',.4,1.25)
  riff(base)
  // Let each paid route catch a separate note of the current mix.
  if(!wheel&&!still()){
   for(const [i,path] of Array.from(field.querySelectorAll('#lines polyline')).entries()){
    const start=i*record.spacing*1000
    const rest={strokeWidth:'3.4',stroke:'#fff1a0',opacity:.84}
    animate(path,[
     {...rest,offset:start/(start+350)},
     {strokeWidth:'7',stroke:record.colors[i%record.colors.length],opacity:1,offset:(start+80)/(start+350)},
     rest
    ],start+350,'linear')
   }
  }
  const keys=[...new Set(f.hits.flatMap(h=>h.cells))]
  burst(keys,'disco',19)
  const anchors=keys.map(point)
  surface('dance',1020,(c,t,w,h)=>{
   c.globalCompositeOperation='lighter'
   const fade=Math.min(1,t*9,(1-t)*3)
   const beat=.5+.5*Math.cos(t*tau*4)
   // Tilted cones cast from the rail, with narrow specular edges.
   for(let i=0;i<4;i++){
    const origin=w*(i%2?.97:.03),top=w*(.49+.53*Math.sin(2.4*t+i*2.22))
    const color=tones.disco[i===3?4:i]
    const light=c.createLinearGradient(origin,h,top,0)
    light.addColorStop(0,color);light.addColorStop(.5,color+'87');light.addColorStop(1,color+'00')
    c.fillStyle=light;c.globalAlpha=fade*(.15+.08*beat)
    c.beginPath();c.moveTo(origin,h);c.lineTo(top-w*.15,0);c.lineTo(top+w*.15,0);c.fill()
   }
   for(const [i,a] of anchors.entries()){
    const u=t*4-i*.56
    if(u<0||u>2.6)continue
    const r=a.r*(.25+u*.18)
    c.globalAlpha=Math.max(0,1-u/2.6)*fade;c.lineWidth=2
    c.strokeStyle=tones.disco[i%5]
    c.beginPath();c.arc(a.x,a.y,r,0,tau);c.stroke()
    c.fillStyle='#fff';spark(c,a.x+r*Math.cos(u*3),a.y+r*Math.sin(u*3),a.r*.105)
   }
  })
 }
 function reel(x){
  if(game.id==='disco'){
   sample(x===0?'kick':'clack',x===0?.35:.31,(1+x*.16)*record.tune)
   const root=record.tune*[164.81,196,246.94][x]
   note(root,.18,.055,record.tone,root)
   const column=field.querySelectorAll('.reel')[x]
   animate(column,[{filter:'brightness(1.28)'},{filter:'brightness(1)'}],230)
  }else if(game.id==='ember')sample('clack',.24,.81+x*.036)
 }
 return {clear,burst,cast,cascade,beat,deck,reel,mix,recordCount:records.length}
}
