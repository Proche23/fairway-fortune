// A single transient particle layer per cabinet. Positions follow the real
// board. No game random stream is sampled here.
const ReelFX=(()=>{
 'use strict'
 const themes={
  titan: ['leaf','#6ff090','#ffd25e','#bcff60'],
  storm: ['bolt','#99edff','#c4a1ff','#fff7b3'],
  sugar: ['sweet','#ff76ae','#64ffef','#fff17f'],
  tide:  ['bubble','#82ebff','#cdfaff','#56f3de'],
  ember: ['fire','#ff753f','#ffdc56','#ffab44'],
  heist: ['gem','#63fbff','#bfa1ff','#ecfcff'],
  dragon:['petal','#ff849d','#ffd678','#ffcfda'],
  frost: ['snow','#8af8ff','#e2fdff','#93acff'],
  disco: ['tile','#ff5be2','#56fff2','#ffef5e'],
  crown: ['pearl','#c5faff','#ffce4a','#90f5cf'],
  pirate:['coin','#ffcb53','#ffea93','#fba34d'],
  golf:  ['grass','#baff60','#fff7bd','#69dd88'],
  egypt: ['ankh','#ffd15d','#6af9dc','#fff0ad']
 }
 const tau=2*Math.PI
 function sprite(shape,color){
  const node=document.createElement('canvas')
  node.width=node.height=72
  const g=node.getContext('2d')
  g.translate(36,36)
  const gradient=g.createLinearGradient(-13,-20,11,22)
  gradient.addColorStop(0,'white');gradient.addColorStop(.34,color)
  gradient.addColorStop(.77,color);gradient.addColorStop(1,'#252038')
  g.fillStyle=gradient;g.lineJoin=g.lineCap='round';g.strokeStyle='white';g.lineWidth=2
  g.shadowColor=color;g.shadowBlur=8
  function path(d,stroke=false){
   const p=new Path2D(d)
   if(stroke)g.stroke(p)
   else g.fill(p)
  }
  if(shape==='star'){
   path('M0 -31 Q2 -3 23 0 Q2 3 0 31 Q-2 3 -23 0 Q-2 -3 0 -31')
   g.fillStyle='#fff';g.beginPath();g.arc(0,0,5,0,tau);g.fill()
  }else if(shape==='bolt')path('M9 -28L-19 3H-3L-13 28L19 -6H3Z')
  else if(shape==='fire')path('M0 -29Q5 -11 14 -3Q24 15 0 23Q-20 18 -12 -5Q-6 6 0 -29')
  else if(shape==='grass')path('M0 22Q-2 -7 -22 -19Q-5 -14 0 0Q-2 -20 11 -28Q4 -10 7 0L17 -9Z')
  else if(shape==='leaf'||shape==='petal'){
   path(shape==='leaf'?'M-17 19Q-21 -10 16 -23Q23 15 -17 19':'M-12 17Q-29 -18 -1 -22L4 -13L9 -21Q30 -7 -12 17')
   path('M-12 14Q-3 7 9 -11',true)
  }else if(shape==='gem'){
   path('M-24 -5L-14 -16H14L24 -5L0 23Z')
   path('M-23 -5H23M-13 -16L0 22L13 -16',true)
  }else if(shape==='tile'){
   g.fillRect(-17,-16,34,32);path('M-15 0H15M0 -15V15',true)
  }else if(shape==='sweet'){
   path('M-27 -11L0 0L-27 11ZM27 -11L0 0L27 11Z')
   g.beginPath();g.arc(0,0,15,0,tau);g.fill();g.stroke()
   g.lineWidth=5;path('M-7 10L3 -12M2 11L10 -7',true)
  }else if(shape==='snow'||shape==='ankh'){
   g.strokeStyle=color;g.lineWidth=5
   if(shape==='ankh')path('M0 -1C-27 -23 27 -23 0 -1V24M-13 1H13',true)
   else for(let i=0;i<6;i++){g.rotate(tau/6);path('M0 0V-25M-7 -18L0 -12L7 -18',true)}
  }else{
   g.beginPath();g.arc(0,0,21,0,tau)
   if(shape!=='bubble')g.fill()
   g.strokeStyle=color;g.lineWidth=3;g.stroke()
   if(shape==='coin'){
    g.lineWidth=2;g.strokeStyle='#b06523';g.beginPath();g.arc(0,0,16,0,tau);g.stroke()
    path('M0 -12L8 0L0 12L-8 0Z',true)
   }
   g.strokeStyle='white';g.lineWidth=4;path('M-14 -5Q-12 -12 -6 -14',true)
  }
  return node
 }
 function create(id,board,columns,quiet){
  const [shape,...colors]=themes[id]
  const canvas=document.createElement('canvas')
  canvas.dataset.reelFx=id;canvas.setAttribute('aria-hidden','true')
  canvas.style.cssText='all:initial;display:block;position:fixed;inset:0;width:100%;height:100%;z-index:16;pointer-events:none;user-select:none'
  const g=canvas.getContext('2d')
  let seed=performance.now()*1000|0,icons,frame,scale,particles=[],quick=false,seal
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  // Decorative background motes use the theme's sprites at a low density.
  // Only transform and opacity animate while the reels are idle.
  function atmosphere(scene){
   scene.querySelector('.motes')?.remove()
   if(quiet())return
   const layer=document.createElement('div')
   layer.className='motes'
   const drift=['leaf','snow','petal'].includes(shape)?'fall':
    ['bubble','fire','pearl'].includes(shape)?'lift':'glint'
   const count=drift==='glint'?13:19
   for(let i=0;i<count;i++){
    const dot=sprite(i%4===0||drift==='glint'?'star':shape,colors[i%3])
    const span=drift==='glint'?3+rand()*5:7+rand()*6
    const size=(drift==='glint'?8:6)+rand()*(shape==='fire'?11:21)
    dot.style.cssText='left:'+rand()*100+'%;top:'+rand()*100+'%;width:'+size+'px;height:'+size+'px;--drift:'+(rand()-.5)*16+'vw;animation:slot-'+drift+' '+span+'s linear '+(-rand()*span)+'s infinite'
    layer.append(dot)
   }
   scene.append(layer)
  }
  function clear(){
   cancelAnimationFrame(frame);frame=0;canvas.remove();particles=[];seal=null
  }
  function disabled(){return !g||document.hidden||quiet()}
  function draw(time){
   frame=0
   if(disabled()||!particles.length)return clear()
   g.clearRect(0,0,canvas.width/scale,canvas.height/scale)
   particles=particles.filter(p=>{
    const t=(time-p.at)/p.life
    if(t<0)return true
    if(t>=1)return false
    const d=1-(1-t)**2
    const progress=p.bank?t*t:d
    const x=p.x+p.vx*progress,y=p.y+p.vy*progress+p.gravity*(p.bank?t*(1-t):t*t)
    const r=p.r*Math.min(1,t*10)*(1-t**3)
    g.save()
    g.globalAlpha=Math.min(1,4*(1-t))
    if(seal&&time<seal.until&&Math.abs(x-seal.x)<seal.w&&Math.abs(y-seal.y)<seal.h)g.globalAlpha*=.12
    g.translate(x,y)
    if(p.wave){
     g.scale(1,p.wave)
     g.lineWidth=3*(1-t)+.5;g.strokeStyle=colors[0];g.shadowBlur=7;g.shadowColor=colors[0]
     g.beginPath();g.arc(0,0,p.r*(.25+d*.85),0,tau);g.stroke()
    }else{
     g.rotate(p.angle+p.turn*t)
     if(shape==='coin'||shape==='tile'||shape==='petal')g.scale(.25+.75*Math.abs(Math.cos(p.turn*t)),1)
     g.drawImage(p.icon,-r,-r,r*2,r*2)
    }
    g.restore()
    return true
   })
   frame=requestAnimationFrame(draw)
  }
  function surface(){
   if(disabled())return
   if(!icons)icons=[...colors.map(c=>sprite(shape,c)),sprite('star',colors[1])]
   if(!canvas.isConnected)(document.fullscreenElement||document.body).append(canvas)
   scale=Math.max(.5,Math.min(devicePixelRatio,1.5,1650/innerWidth))
   const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale)
   if(canvas.width!==w||canvas.height!==h){
    canvas.width=w;canvas.height=h;g.setTransform(scale,0,0,scale,0,0)
   }
   if(!frame)frame=requestAnimationFrame(draw)
   return board.getBoundingClientRect()
  }
  function spray(x,y,size,count,kind,delay=0){
   const at=performance.now()+delay,pace=quick&&kind!=='prize'?.73:1
   const prize=kind==='prize',start=kind==='start'
   const float=shape==='bubble'||shape==='fire'||shape==='pearl'
   if(!start)particles.push({at,x,y,vx:0,vy:0,gravity:0,wave:prize?1:.19,r:size*.54,life:pace*(prize?420:300)})
   for(let i=0;i<count;i++){
    const angle=prize?tau*(i+rand())/count:Math.PI*(1.04+rand()*.92)
    const speed=size*(.34+rand()*.72)*(prize?1.36:start?1:.74)
    const skew=start?(.5-rand())*size*.75:0
    particles.push({x:x+skew,y,at:at+rand()*52,life:pace*(prize?700+rand()*410:415+rand()*250),
     vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-(float?.3:.08)*size,
     gravity:size*(float?-.5:prize?.73:start?1.25:.35),r:Math.min(23,Math.max(9,size*.14))*(.55+rand()*.69),
     icon:icons[i%3?Math.floor(rand()*3):3],angle:rand()*2-1,turn:(rand()-.5)*(shape==='ankh'?3:10)})
   }
   if(particles.length>175)particles.splice(0,particles.length-175)
  }
  function launch(fast){
   clear();quick=fast
   const box=surface()
   if(!box)return
   const w=box.width/columns
   for(let i=0;i<columns;i++)spray(box.left+w*(i+.5),box.top+4,Math.min(130,w),quick?4:7,'start',i*(quick?16:39))
  }
  function brake(i,special=false){
   const box=surface()
   if(!box)return
   const w=box.width/columns
   spray(box.left+w*(i+.5),box.bottom-4,Math.min(w,154),special?16:8,'brake')
  }
  function prize(cells=[],big=false,target){
   const box=surface()
   if(!box)return
   const dest=target?.getBoundingClientRect()
   const n=Math.min(6,cells.length),w=Math.min(box.width/columns,146)
   const at=performance.now()
   if(target?.id==='paid'){
    // Keep the rolling amount readable under the sparks on narrow phones.
    seal={until:at+(quick?545:1150),x:box.left+box.width*.5,y:box.top+box.height*.82,
     w:Math.min(box.width*.45,box.height*.4),h:box.height*.14}
   }
   for(let i=0;i<(n||3);i++){
    const spot=n?cells[Math.floor(i*cells.length/n)].getBoundingClientRect():null
    const x=spot?spot.left+spot.width/2:box.left+box.width*[.12,.5,.88][i]
    const y=spot?spot.top+spot.height/2:box.top+box.height*.52
    spray(x,y,spot?Math.min(w,spot.height*1.25):w,big?22:12,'prize',i*45)
    if(!dest||!dest.width||dest.bottom<0||dest.top>innerHeight)continue
    for(let j=0;j<4;j++){
     particles.push({bank:true,x,y,vx:dest.left+dest.width/2-x,vy:dest.top+dest.height/2-y,
      gravity:-Math.min(450,box.height),r:(j?9:18),icon:icons[j?3:i%3],
      at:at+(quick?30:110)+i*(quick?22:49)+j*23,life:quick?355:570,angle:0,turn:4.7})
    }
   }
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()})
  addEventListener('pagehide',clear)
  addEventListener('resize',clear)
  // Opt in per cabinet. Use its existing mixer and leave actions with their
  // own cues alone. These controls never sample the game's random stream.
  function interactions({bus,voiced,targets='',still=()=>false}){
   const [pitch,partial,tail]={golf:[680,1.53,.085],pirate:[935,2.42,.14],egypt:[438,3.01,.19]}[id]
   const reduce=matchMedia('(prefers-reduced-motion: reduce)')
   const resting=()=>disabled()||reduce.matches||still()||SlotPlay.still(false)
   let last=-Infinity
   function sound(factor){
    if(!window.AudioContext)return
    const output=bus()
    if(!output)return
    const ctx=output.context,t=ctx.currentTime
    for(const overtone of [false,true]){
     const tone=ctx.createOscillator(),gain=ctx.createGain()
     const end=t+(overtone?tail*.62:tail)
     const start=pitch*factor*(overtone?partial:1)
     tone.type=id==='golf'&&!overtone?'triangle':'sine'
     tone.frequency.setValueAtTime(start,t)
     tone.frequency.exponentialRampToValueAtTime(start*(id==='golf' ? .54 : .97),end)
     gain.gain.setValueAtTime(0,t)
     gain.gain.linearRampToValueAtTime(overtone ? .032 : .09,t+.004)
     gain.gain.exponentialRampToValueAtTime(.0001,end)
     tone.connect(gain).connect(output)
     tone.start(t);tone.stop(end)
    }
   }
   // A small, short-lived canvas works in the top layer of a native dialog
   // too. Never clear the moving reels or the win shower for a control tap.
   function spark(x,y,count){
    if(!icons)icons=[...colors.map(c=>sprite(shape,c)),sprite('star',colors[1])]
    const puff=document.createElement('canvas')
    puff.width=264;puff.height=216
    puff.setAttribute('aria-hidden','true')
    puff.dataset.controlFx=id
    const direction=y<54?-1:1,origin=direction<0?39:69
    puff.style.cssText='all:initial;position:fixed;width:132px;height:108px;pointer-events:none;z-index:2147483646;left:'+(x-66)+'px;top:'+(y-origin)+'px'
    const pen=puff.getContext('2d')
    if(!pen)return
    const surface=document.querySelector('dialog:modal')||document.fullscreenElement||document.body
    surface.append(puff)
    const started=performance.now()
    function paint(now){
     const t=Math.max(0,(now-started)/395)
     if(t>=1||resting()||!puff.isConnected){puff.remove();return}
     const spread=1-(1-t)**3
     pen.resetTransform()
     pen.clearRect(0,0,264,216)
     pen.globalAlpha=1-t*t
     for(let i=0;i<count;i++){
      const angle=Math.PI*(1.07+.86*i/(count-1)),r=spread*(i%2?36:52)
      const size=(i%2?15:23)*(1-t*t*.73)
      const dy=direction*(Math.sin(angle)*r+31*t*t)
      pen.setTransform(2,0,0,2,132+2*Math.cos(angle)*r,2*(origin+dy))
      pen.rotate((i%2?1:-1)*t*(id==='egypt'?1.4:4.6))
      pen.drawImage(icons[i%2?3:i/2%3],-size/2,-size/2,size,size)
     }
     requestAnimationFrame(paint)
    }
    paint(started)
   }
   function react(el,event){
    if(!el||el.matches(':disabled,[aria-disabled=true]')||document.hidden)return
    const now=performance.now(),slider=el.matches('input[type=range]')
    // Handle -> Spin and receipt -> Log are single actions.
    if(now-last<(slider?105:42))return
    const rect=el.getBoundingClientRect()
    if(!rect.width||!rect.height)return
    last=now
    const point=event?.detail>0
    const x=point?event.clientX:rect.left+rect.width*(slider?(+el.value-Number(el.min))/(Number(el.max||100)-Number(el.min)||1):.5)
    const y=point?event.clientY:rect.top+rect.height/2
    const hasSound=voiced(el)
    const low=el.matches('#minus,#less,.close,.guideBack,#leave,[aria-pressed=true],[aria-label^=Close],[aria-label=Cancel]')
    const high=el.matches('#plus,#more,#fast,#speed,[data-n],[data-hole],[aria-pressed=false]')
    const factor=slider ? .65+Number(el.value)/125 : low ? .72 : high ? 1.25 : el.matches('.cell') ? 1.47 : 1
    const count=slider?3:el.matches('#spin,.machinePull,[data-n]')?7:5
    // Observe the updated mute, motion and dialog states after the handler.
    requestAnimationFrame(()=>{
     if(document.hidden)return
     if(!hasSound)sound(factor)
     if(!resting())spark(x,y,count)
    })
   }
   const controls='button,a[href],summary,[role=button],input[type=checkbox],input[type=radio]'+(targets?','+targets:'')
   document.addEventListener('click',e=>react(e.target.closest?.(controls),e),true)
   document.addEventListener('input',e=>{if(e.target.matches?.('input[type=range],select'))react(e.target)},true)
   return react
  }
  return {launch,brake,prize,clear,atmosphere,interactions}
 }
 return {create}
})()
