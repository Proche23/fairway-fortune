// Shared play-money win cues. No game state, result generation or balance writes.
window.Celebration=(()=>{
 'use strict'
 // All durations in ms. Neither autoplay nor Fast mode changes these.
 // Long themed counts may follow a recorded song or a bonus scene.
 const timing=Object.freeze({
  small:1220,big:2480,count:510,partial:670,
  hold(multiple){return multiple>=8?this.big:multiple>1?this.small:this.partial},
  tally(multiple){return multiple>=100?12000:multiple>=50?9000:multiple>=25?6500:multiple>=10?4000:this.big}
 })
 const tau=2*Math.PI
 const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let active=null,variation=0
 const limit=x=>Math.min(1,Math.max(0,x))
 function ease(x){x=limit(x);return x*x*(3-2*x)}

 // Damped partials model the strike, body and bell-like tail separately.
 // Synthesize reusable stereo cues locally, then play through the game's gain.
 const sounds=new WeakMap()
 const phrases=[[0,7,11,14,19],[4,7,12,16,19],[0,4,9,12,16],[7,12,16,19,24]]
 function cue(ctx,big,index){
  if(!sounds.has(ctx))sounds.set(ctx,[])
  const bank=sounds.get(ctx),id=index+(big?phrases.length:0)
  if(bank[id])return bank[id]
  const hz=ctx.sampleRate
  const clip=ctx.createBuffer(2,Math.ceil(hz*(big?2.32:1.12)),hz)
  const left=clip.getChannelData(0),right=clip.getChannelData(1)
  const root=big?293.665:329.628
  const note=n=>root*2**(n/12)
  function ring(time,freq,duration,gain,pan=0,attack=.004){
   if(freq>hz*.46)return
   const start=Math.round(time*hz),last=Math.min(clip.length,start+Math.ceil(hz*duration))
   const w=tau*freq/hz,r=Math.exp(-7/(hz*duration))
   const a=2*r*Math.cos(w),b=r*r
   const l=gain*Math.sqrt(1-pan),h=gain*Math.sqrt(1+pan)
   let p=0,q=-Math.sin(w)/r
   for(let i=start;i<last;i++){
    const v=p*Math.min(1,(i-start)/(hz*attack))
    left[i]+=v*l
    right[i]+=v*h
    const next=a*p-b*q
    q=p;p=next
   }
  }
  function key(t,n,d,g,p){
   const f=note(n)
   ring(t,f,d,g,p)
   ring(t+.001,f*1.003,d*.87,g*.39,-p,.006)
   ring(t,f*2.01,d*.46,g*.20,p,.001)
   ring(t,f*3.99,d*.22,g*.12,p,.001)
   ring(t,f*.5,d*1.06,g*.48,p,.011)
  }
  function coin(t,f,g,p){
   for(const [ratio,amp,len] of [[1,1,.17],[1.44,.54,.12],[2.31,.39,.07],[3.14,.31,.05]]){
    ring(t,f*ratio,len,g*amp,p,.0008)
    ring(t+.024,f*ratio*.975,len*.54,g*amp*.52,-p,.0005)
   }
   ring(t,f*.23,.052,g*1.7,p,.001)
  }
  const line=phrases[index]
  line.forEach((n,i)=>key(i*(big?.069:.058),n,.74,.109-i*.007,(i-2)*.21))
  key(0,-12,.76,.11,0)
  coin(.03,2260,.031,-.46)
  coin(.164,2840,.026,.44)
  if(big){
   // Low drum, rising brush and sustained chord at the emblem's arrival.
   let phase=0,noise=0,seed=173
   for(let i=0;i<.62*hz;i++){
    const t=i/hz
    phase+=tau*(62+102*Math.exp(-25*t))/hz
    seed=(seed*16807)%2147483647
    const high=seed/1073741824-1
    noise+=.48*(high-noise)
    const v=.29*Math.sin(phase)*Math.exp(-10*t)*Math.min(1,t*150)
     +.065*(high-noise)*ease(t/.26)*Math.exp(-9*Math.max(0,t-.26))
    left[i]+=v;right[i]+=v
   }
   for(const [t,base] of [[.27,5],[.64,7],[.98,12]]){
    const d=t>.9?1.08:.57
    for(const delta of [-36,-24,-17,-8,0]){
     ring(t,note(base+delta),d,.075,delta%2?.34:-.31,.028)
     ring(t,note(base+delta)*1.995,d*.92,.023,.36,.033)
    }
   }
   ;[12,16,19,21,24].forEach((n,i)=>key(.64+.084*i,n,.85,.065,(i-2)*.26))
   for(let i=0;i<11;i++)coin(.36+i*.075,1800+((i*937+index*491)%1570),.021,i%2?.62:-.62)
   key(.98,-12,1.22,.12,0)
  }
  // Short, cross-fed reflections give the notes some room without a long echo.
  const echo=Math.round(.089*hz)
  for(let i=echo;i<left.length;i++){
   left[i]+=right[i-echo]*.16
   right[i]+=left[i-echo]*.16
  }
  bank[id]=clip
  return clip
 }
 function play(ctx,output,big,index){
  if(!ctx||!output||ctx.state==='closed')return
  const source=ctx.createBufferSource(),mix=ctx.createGain()
  source.buffer=cue(ctx,big,index)
  source.connect(mix).connect(output)
  source.onended=()=>{source.disconnect();mix.disconnect()}
  source.start()
  return ()=>{
   if(ctx.state==='closed')return
   const t=ctx.currentTime
   mix.gain.setTargetAtTime(0,t,.005)
   source.stop(t+.025)
  }
 }

 function sheet(w,h=w){
  const canvas=document.createElement('canvas')
  canvas.width=Math.ceil(w);canvas.height=Math.ceil(h)
  return canvas.getContext('2d')
 }
 function ramp(g,stops){
  stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color))
  return g
 }
 const metal=['#fffed0','#f7bd32','#fff5a2','#e48a0e','#fff267']
 function paint(c,path,fill,edge,line){
  if(edge){c.strokeStyle=edge;c.lineWidth=line;c.stroke(path)}
  c.fillStyle=fill
  c.fill(path,'evenodd')
 }
 function star(x,y,r){
  const path=new Path2D()
  for(let i=0;i<10;i++){
   const a=tau*i/10,k=i%2?.46*r:r
   path.lineTo(x+k*Math.sin(a),y-k*Math.cos(a))
  }
  path.closePath()
  return path
 }

 // A solid beveled wordmark keeps the silhouette consistent across cabinets.
 const letters=[
  [0,'M0 0H58L73 14V41L64 49L76 58V86L61 100H0ZM27 20V40H45V20ZM27 60V80H47V60Z'],
  [85,'M0 0H32V100H0Z'],
  [127,'M16 0H67L82 15V33H52V23H30V77H53V64H42V44H82V85L67 100H16L0 84V16Z'],
  [237,'M0 0H29L35 62L49 0H74L87 62L94 0H123L103 100H72L61 51L49 100H19Z'],
  [369,'M0 0H32V100H0Z'],
  [412,'M0 0H28L57 51V0H85V100H58L28 51V100H0Z']
 ]
 function award(label,scale,gear){
  const c=sheet(800*scale,420*scale)
  c.scale(scale,scale)
  c.lineJoin='round'
  const vertical=(y,h,colors)=>ramp(c.createLinearGradient(0,y,0,y+h),colors)
  const gold=vertical(26,66,metal)
  c.shadowColor='#16051acc';c.shadowBlur=8*scale;c.shadowOffsetY=6*scale
  if(Number.isInteger(gear)&&gear>=1&&gear<=5){
   paint(c,new Path2D('M145 21H655L637 82H127Z'),'#481642',gold,7)
   c.shadowColor='transparent'
   c.save();c.transform(1,0,-.28,1,0,0)
   for(const x of [159,517]){
    for(let i=0;i<8;i++)for(let j=0;j<3;j++){
     c.fillStyle=(i+j)%2?'#180c25':'#fff5e8'
     c.fillRect(x+i*17,26+j*17,18,18)
    }
   }
   c.font='58px Bold,Impact,sans-serif'
   c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff6ce'
   c.fillText('GEAR '+gear,405,52,183)
   c.restore()
  }else{
   for(const side of [1,-1]){
    c.save()
    if(side<0){c.translate(800,0);c.scale(-1,1)}
    paint(c,new Path2D('M68 42L283 72L128 82ZM132 22L269 60L175 49Z'),gold,'#64270a',5)
    paint(c,star(308,47,29),gold,'#64270a',6)
    c.restore()
   }
   paint(c,new Path2D('M335 22L377 45L400 5L423 45L465 22L446 81H354Z'),gold,'#60280b',7)
   c.shadowColor='transparent'
   paint(c,new Path2D('M400 35L418 55L400 75L382 55Z'),'#92133c','#fffb9e',4)
   paint(c,new Path2D('M400 35L400 58L382 55Z'),'#ffa590')
   paint(c,new Path2D('M400 35L400 58L418 55Z'),'#f73844')
   paint(c,new Path2D('M400 75L400 58L418 55Z'),'#ff5670')
  }
  const face=new Path2D()
  for(const [x,d] of letters)face.addPath(new Path2D(d),new DOMMatrix([1.35,0,-.12,1.33,70+x*1.35,93]))
  const extrusion=vertical(110,145,['#401838','#932717','#c1580c','#742409','#431019'])
  c.shadowColor='#1f001ccb';c.shadowBlur=14*scale;c.shadowOffsetY=9*scale
  c.save();c.translate(0,15);paint(c,face,'#642503','#421125',22);c.restore()
  c.shadowColor='transparent'
  for(let i=14;i>=0;i-=2){
   c.save();c.translate(0,i)
   paint(c,face,extrusion,extrusion,18);c.restore()
  }
  paint(c,face,'#682300',vertical(85,146,metal),12)
  const shine=ramp(c.createLinearGradient(0,93,0,226),['#ffffed','#fff6c1','#ffde6a','#ffc826','#ef8507','#ffc031','#ffed7d'])
  shine.addColorStop(.515,'#ed7e06')
  paint(c,face,shine,'#7b360a',6)
  c.strokeStyle='#fff5bb';c.lineWidth=1.8;c.stroke(face)
  const tag=new Path2D('M97 258H703L761 319L703 380H97L39 319Z')
  c.shadowColor='#1b0815cc';c.shadowBlur=10*scale;c.shadowOffsetY=9*scale
  paint(c,tag,'#311105','#4b1a04',21);c.shadowColor='transparent'
  paint(c,tag,vertical(257,127,['#1d5b54','#07302f','#061c23','#0e363e']),vertical(257,127,metal),13)
  paint(c,new Path2D('M102 266H698L749 319L698 372H102L51 319Z'),'#0526296b','#eaca73',2)
  for(const x of [98,702])paint(c,star(x,319,21),vertical(298,42,metal),'#200f05',5)
  c.font='100px Bold, score, B, Impact, sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  c.lineWidth=5;c.strokeStyle='#090d16';c.strokeText(label,400,323,526)
  c.fillStyle=vertical(278,78,['#fffef4','#fffde4','#ffe28c']);c.fillText(label,400,320,526)
  return c.canvas
 }

 let coinFrames,flare
 function sprites(){
  if(coinFrames)return
  coinFrames=Array.from({length:20},(_,i)=>{
   const c=sheet(112)
   const angle=tau*i/20,tilt=Math.cos(angle),side=Math.sin(angle)
   const edge=ramp(c.createLinearGradient(0,7,0,105),['#9e4900','#fff682','#e38907','#b85509','#ffbe33','#692900'])
   function disc(x,r,color){
    c.beginPath();c.ellipse(x,56,r*Math.max(.035,Math.abs(tilt)),r,0,0,tau)
    c.fillStyle=color;c.fill()
   }
   for(let j=-6;j<7;j+=2)disc(56+j*side,49,j%4?edge:'#8a3d08')
   c.translate(56+6*side,56);c.scale(Math.max(.035,Math.abs(tilt)),1)
   const plate=ramp(c.createLinearGradient(-34,-35,36,38),metal)
   const ring=new Path2D()
   ring.arc(0,0,46,0,tau)
   paint(c,ring,plate,'#fff4a0',5)
   ring.closePath()
   c.scale(.82,.82)
   paint(c,ring,plate,'#b95b00',4)
   c.lineWidth=2;c.strokeStyle='#fffacb';c.setLineDash([2,4]);c.stroke(ring)
   c.setLineDash([])
   paint(c,star(0,1,34),plate,'#ae5703',5)
   c.translate(0,-2);c.lineWidth=1.5;c.stroke(star(0,0,34))
   return c.canvas
  })
  const c=sheet(88)
  c.fillStyle=ramp(c.createRadialGradient(44,44,0,44,44,44),['#fff8d1','#ffc24392','#ffbb2100'])
  c.fillRect(0,0,88,88)
  paint(c,new Path2D('M44 0L48 39L85 44L48 49L44 88L40 49L3 44L40 39Z'),'#fffde7')
  flare=c.canvas
 }

 function backdrop(theme){
  const c=sheet(800)
  c.translate(400,400)
  c.fillStyle=ramp(c.createRadialGradient(0,0,0,0,0,520),['#ffc658','#cc6910bc','#24112bbc','#020419ce'])
  c.fillRect(-400,-400,800,800)
  c.strokeStyle=theme;c.globalAlpha=.3;c.lineWidth=115;c.beginPath();c.arc(0,0,240,0,tau);c.stroke()
  c.globalAlpha=1
  const glow=c.createRadialGradient(0,0,0,0,0,550)
  glow.addColorStop(0,'#fffda1cc');glow.addColorStop(.45,'#ffd46770');glow.addColorStop(1,'#ffe99500')
  for(let i=0;i<35;i++){
   c.rotate(tau/35)
   const w=i%2?32:16
   c.beginPath();c.moveTo(0,0);c.lineTo(-w,580);c.lineTo(w,580);c.closePath()
   c.fillStyle=glow;c.fill()
  }
  return c.canvas
 }
 function launch(big,label,theme,still,gear){
  const canvas=document.createElement('canvas')
  canvas.setAttribute('aria-hidden','true')
  canvas.dataset.celebration=label
  canvas.style.cssText='all:initial;display:block;position:fixed;inset:0;width:100%;height:100%;z-index:2147483646;pointer-events:none;user-select:none'
  const c=canvas.getContext('2d')
  if(!c)return ()=>{}
  ;(document.fullscreenElement||document.body).append(canvas)
  sprites()
  const light=big?backdrop(theme):null
  let seed=performance.now()*1000|0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const count=innerWidth<580?36:66
  const drops=Array.from({length:big?count:14},(_,i)=>({
   rain:big&&i%3===0,delay:rand()*(big?.43:.2),side:i%2?1:-1,turn:rand()*Math.PI,
   x:rand(),y:rand(),speed:13+rand()*29,size:.035+rand()*.069
  }))
  const sparks=Array.from({length:big?count*3:26},()=>({
   v:rand(),angle:rand()*tau,delay:rand()*.45,size:.006+rand()*.024
  }))
  let w,h,r,stamp,frame
  const started=performance.now(),duration=(big?timing.big:timing.small)/1000
  function draw(now){
   const t=still?.79:Math.max(0,(now-started)/1000)*(big?2.28:1.05)/duration
   const wi=canvas.clientWidth,hi=canvas.clientHeight
   const density=Math.min(2,devicePixelRatio||1,Math.sqrt(2600000/Math.max(1,wi*hi)))
   if(w!==wi||h!==hi||r!==density){
    w=wi;h=hi;r=density
    canvas.width=Math.round(w*r);canvas.height=Math.round(h*r)
    if(big)stamp=award(label,Math.max(.8,Math.min(2,r*w/800,r*h/570)),gear)
   }
   const unit=Math.min(w,h),cx=w*.5,cy=h*.477
   c.setTransform(r,0,0,r,0,0)
   c.clearRect(0,0,w,h)
   if(big){
    c.globalAlpha=ease(t/.17)*(1-ease((t-1.64)/.61))
    c.drawImage(light,0,0,w,h)
   }
   for(const p of sparks){
    const elapsed=t-p.delay
    if(elapsed<0)continue
    const travel=1-Math.exp(-elapsed*(big?2.2:5))
    const fade=1-ease((elapsed-(big?.94:.21))/(big?.88:.42))
    if(!fade)continue
    const side=Math.cos(p.angle)>0?1:-1
    const x=big?cx+(.14+.51*p.v)*w*travel*Math.cos(p.angle):cx+side*w*(.48-p.v*.31*travel)
    const y=big?cy+(.12+.61*p.v)*h*travel*Math.sin(p.angle)+h*.1*elapsed**2:h*(.87+.22*elapsed-(.12+p.v*.56)*travel)
    const size=p.size*unit*(.98+.4*Math.sin(t*7+p.angle))
    c.globalAlpha=fade*.9
    c.drawImage(flare,x-size/2,y-size/2,size,size)
   }
   for(const p of drops){
    const elapsed=t-p.delay
    if(elapsed<=0)continue
    const drift=1-Math.exp(-elapsed*2.5)
    let x,y
    if(!big){
     x=cx+w*p.side*(.47-(.05+p.x*.25)*drift)
     y=h*(.96-elapsed*(.95+.79*p.y)+elapsed*elapsed*1.1)
    }else if(p.rain){
     x=cx+w*p.side*(p.x*.47+.07*Math.sin(elapsed*3+p.turn))
     y=h*(-.17+elapsed*(.26+p.y*.56)+elapsed*elapsed*.37)
    }else{
     x=cx+w*p.side*(.02+(.18+p.x*.48)*drift)
     y=cy+h*(elapsed*(.44-1.88*p.y)+elapsed*elapsed*.8)
    }
    const s=unit*p.size*(big?.45+.82*drift:.64)
    const fade=1-ease((elapsed-(big?1.27:.4))/(big?.54:.42))
    if(!fade||y>h+s||y<-s||x<-s||x>w+s)continue
    const coin=coinFrames[Math.floor((elapsed*p.speed+p.turn*7)%coinFrames.length)]
    c.save();c.globalAlpha=fade*ease(elapsed/.09)
    c.translate(x,y);c.rotate(p.turn+elapsed*p.side*2.1)
    c.drawImage(coin,-s/2,-s/2,s,s)
    c.restore()
   }
   if(big){
    const enter=limit(t/.34)-1,out=ease((t-1.71)/.37)
    const scale=(1+2.25*enter**3+1.25*enter**2)*(1+.012*Math.sin((t-.34)*4))
    const width=Math.min(w*.97,h*1.27)*scale
    const unit=width/800
    c.save()
    c.globalAlpha=ease(t/.13)*(1-out)
    c.translate(cx,cy-unit*(202+32*out));c.scale(unit,unit)
    c.drawImage(stamp,-400,0,800,420)
    for(const [x,y,delay] of [[-291,99,.19],[10,41,.39],[271,163,.58],[314,303,.89],[-240,374,1.08],[-170,131,1.36]]){
     const d=84*Math.sin(Math.PI*limit((t-delay)/.53))
     if(d>.1)c.drawImage(flare,x-d/2,y-d/2,d,d)
    }
    c.restore()
   }
   if(!still&&now-started<duration*1000)frame=requestAnimationFrame(draw)
  }
  draw(started)
  const timer=setTimeout(()=>{cancelAnimationFrame(frame);canvas.remove()},duration*1000)
  return ()=>{clearTimeout(timer);cancelAnimationFrame(frame);canvas.remove()}
 }
 // The canvas is transparent to input so Stop, mute and volume stay usable.
 // Guard a large win's *whole* dismissal gesture, even if the player holds
 // the pointer or Space past the point where the animation disappears.
 function consume(e){
  e.preventDefault()
  e.stopImmediatePropagation()
 }
 function dismiss(e){
  if(!active)return
  const key=e.type==='keydown'
  if(key&&!['Enter',' ','Escape'].includes(e.key))return
  const protect=active.big&&e.key!=='Escape'&&
   !e.target.closest?.('.speaker,#sound,#volume,input[type="range"],#auto[aria-pressed="true"],#autoPerfect[aria-pressed="true"]')
  clear()
  if(!protect)return
  consume(e)
  if(e.type==='click')return
  const gesture=new AbortController()
  const opts={capture:true,signal:gesture.signal}
  const end=()=>gesture.abort()
  addEventListener('pagehide',end,opts)
  addEventListener('blur',end,{signal:gesture.signal})
  if(key){
   addEventListener('keydown',next=>{
    if(next.code===e.code){if(next.repeat)consume(next);else end()}
   },opts)
   addEventListener('keyup',up=>{if(up.code===e.code){consume(up);end()}},opts)
  }else{
   addEventListener('pointerdown',end,opts)
   addEventListener('pointercancel',end,opts)
   addEventListener('click',click=>{if(click.detail)consume(click);end()},opts)
   addEventListener('contextmenu',menu=>{consume(menu);end()},opts)
  }
 }
 function clear(){
  if(!active)return
  const {stop,remove,pulse,timer}=active
  active=null
  clearTimeout(timer);remove?.();pulse?.cancel();stop?.()
  for(const type of ['pointerdown','keydown','click'])removeEventListener(type,dismiss,true)
  removeEventListener('pagehide',clear)
  reduced.removeEventListener('change',clear)
 }
 function win({amount,big=false,context,output=context?.destination,balance,theme='#37ada9',quietMotion=false,gear}={}){
  if(!Number.isFinite(amount)||Math.round(amount*100)<=0)return
  clear()
  const still=quietMotion||reduced.matches
  const index=variation++%phrases.length
  const stop=play(context,output,big,index)
  const remove=(!still||big)?launch(big,'+'+dollars.format(amount),theme,still,gear):null
  const pulse=still?null:balance?.animate?.([{color:'#fff9e5',textShadow:'0 0 14px #ffc254'},{color:'#ffda8b',offset:.65},{}],{duration:970})
  active={big,stop,remove,pulse,timer:setTimeout(clear,big?timing.big:timing.small)}
  for(const type of ['pointerdown','keydown','click'])addEventListener(type,dismiss,true)
  addEventListener('pagehide',clear)
  reduced.addEventListener('change',clear)
 }
 return {win,clear,timing}
})()
