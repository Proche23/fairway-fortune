// Distance is in cell pitches. The integrated smoothstep joins acceleration,
// constant speed and braking without velocity jumps at their boundaries.
function reelMotion(steps,bonus,kind=Math.floor(Math.random()*4),stopAt,focus=false,delay=0){
 const brake=stopAt??steps*(bonus?62:72)+185
 const spring=[
   [[0,0]],
   [[0,.075],[122,0]],
   [[0,.125],[91,-.029],[154,.009],[203,0]],
   [[0,.055],[82,-.016],[148,0]]
 ][kind]
 const duration=brake+spring.at(-1)[0]
 const travel=brake-delay
 const ramp=Math.min(154,travel*.21)
 const coast=focus?Math.min(885,travel*.68):Math.min(224,travel*.27)
 const speed=(steps+spring[0][1])/(travel-(ramp+coast)/2)
 const ease=t=>t*t*t*(1-t/2)
 const frames=[]
 function frame(ms,pos,easing='linear'){
   frames.push({offset:ms/duration,transform:'translateY('+((pos-steps-1)*100)+'%)',easing})
 }
 if(delay)frame(0,0)
 for(let i=0;i<=12;i++){
   const f=i/12
   frame(delay+f*ramp,speed*ramp*ease(f))
 }
 for(let i=0;i<24;i++){
   const f=1-i/24
   frame(brake-f*coast,steps+spring[0][1]-speed*coast*ease(f))
 }
 for(const [ms,displacement] of spring)frame(brake+ms,steps+displacement,'ease-in-out')
 return {frames,duration,brake,kind}
}
function reelPlan(r,old,bonus){
 const open=[0,1,2,3,4].filter(x=>!r.columns.some(c=>c.x===x&&!r.arrivals.includes(c)))
 const lateBonus=bonus&&Temple.rows(old).length>=2
 let seen=0,end=0
 return open.map((x,index)=>{
   const quick=lateBonus||(!bonus&&seen===2)
   const focus=quick&&x===open.at(-1)
   const start=lateBonus?Math.max(220,end):end
   const steps=quick?(focus?16:5+index*2):4+index
   const normal=steps*(bonus?74:88)+175
   const brake=quick?start+(focus?1180:92):Math.max(normal,end+80)
   const timing=reelMotion(steps,bonus,quick&&!focus?0:undefined,brake,focus)
   end=timing.duration
   seen+=r.added.filter(i=>i%5===x).length
   return {x,steps,focus,start,...timing}
 })
}
// Move the entire old grid down four rows before the reels coast independently.
// The first four steps share one clock, including the tile faces and seams.
function rowTravel(plan,lead){
 const {steps,frames,duration}=plan
 const total=duration+lead
 const start=-(steps+5)
 const poses=[
   {offset:0,transform:'translateY('+start*100+'%)',easing:'cubic-bezier(.42,0,.68,.50)'},
   {offset:lead/total,transform:'translateY('+((start+4)*100)+'%)'}
 ]
 for(const frame of frames){
   const ms=frame.offset*duration
   if(ms<155)continue
   poses.push({...frame,offset:(lead+ms)/total})
 }
 return {frames:poses,duration:total}
}
function guardianLabel(left){
 return 'WILD · '+left+(left===1?' turn':' turns')
}
function updateGuardians(retained,lead,reset){
 const exits=[]
 for(const pillar of Array.from($('columns').children)){
   const col=retained.find(c=>c.x===Number(pillar.dataset.x))
   if(col){
     if(!reset)pillar.querySelector('b').textContent=guardianLabel(col.left)
   }else{
     pillar.classList.add('departing')
     const queen=pillar.classList.contains('queen')
     if(motion()){
       sparks(pillar,22)
       note(queen?780:220,0,.42,.075,'triangle',queen?294:55)
     }
     const out=pillar.animate(motion()?[
       {transform:'none',opacity:1},
       {transform:'translateY(4%) scale(.97)',opacity:1,offset:.32},
       {transform:'translateY(101%) scale(.86)',opacity:0}
     ]:[{opacity:1},{opacity:0}],
       {duration:motion()?lead+210:120,easing:'ease-in',fill:'forwards'})
     exits.push(out.finished.then(()=>pillar.remove()))
   }
 }
 return exits
}
function spotlight(x,indexes,plan,bonus,reel){
 const board=$('board')
 const length=plan.duration-plan.start
 const opts={delay:plan.start,duration:length+240,easing:'ease-out'}
 const origin=(x*20+10)+'% '+(indexes.length===1?(Math.floor(indexes[0]/5)*25+12.5):50)+'%'
 const zoom='scale('+Math.min(1.065,1+(innerWidth/$('frame').offsetWidth-1)/2)+')'
 if(!$('columns').childElementCount&&!board.querySelector('.locked'))$('frame').animate([{transform:'none',transformOrigin:origin},{transform:zoom,transformOrigin:origin,offset:.23},
   {transform:zoom,transformOrigin:origin,offset:.84},{transform:'none',transformOrigin:origin}],opts)
 reel.style.transformOrigin=(x===4?'right':x===0?'left':'center')+' center'
 reel.animate([{transform:'none'},{transform:'scaleX(1.11)',offset:.21},
   {transform:'scaleX(1.11)',offset:.84},{transform:'none'}],{...opts,duration:length})
 const t=plan.start/1000
 for(let j=0;j<6;j++){
   const beat=t+j*length/6900
   note(95+j*21,beat,.18,.18,'triangle',55)
   bell(3+j,beat)
 }
 setTimeout(()=>{
   if(!reel.isConnected||!skipRoll)return
   gust=1
   $('status').textContent=bonus?'Last reel…':'2 of 3 beetles…'
   if(!bonus)$('bugs').innerHTML=art(8)+art(8)+'<span class="glyph jade dim"></span>'
   for(const i of indexes)board.children[i].classList.add('spotlit')
 },plan.start)
}
// Settlement and the saved board already exist before travel begins.
// Resolve the brake waits and finish the current reel animations together.
let skipRoll=null
async function roll(r,old,bonus){
 let stopped=false,finish
 const stop=new Promise(resolve=>{finish=resolve})
 const delay=ms=>Promise.race([wait(ms),stop])
 const button=$('spin')
 skipRoll=()=>{
   if(stopped)return
   stopped=true
   for(const a of $('frame').getAnimations({subtree:true})){
     if(a.constructor===Animation&&Number.isFinite(a.effect?.getComputedTiming().endTime))a.finish()
   }
   for(const source of reelTones)source.stop()
   note(320,0,.11,.115,'triangle',100)
   finish()
 }
 button.textContent='Skip'
 button.disabled=false
 try{await rollTravel(r,old,bonus,delay,()=>stopped)}
 finally{
   skipRoll=null
   reelTones.clear()
   button.disabled=true
   button.textContent=state.free?'Free spin':'Spin'
 }
 return stopped
}
async function rollTravel(r,old,bonus,delay,stopped){
 if(SlotPlay.still(!motion())){
   // Keep the result and landing cues without moving a full screen of reels.
   await delay(fast?90:200)
   $('board').innerHTML=r.landed.map(cell).join('')
   renderColumns(r.columns)
   note(700,0,.064,.16,'triangle',90)
   note(300,0,.14,.17,'triangle',105)
   if(r.added.length){bell(5);bell(9,.095)}
   return
 }
 reelFX.launch(fast)
 const cells=$('board').children
 const retained=r.columns.filter(c=>!r.arrivals.includes(c))
 // A guardian can outlast the bonus row underneath it.
 if(!bonus)for(const {x} of retained){
   for(let i=x;i<20;i+=5)if(old[i]===9)cells[i].outerHTML=cell(10)
 }

 const factor=SlotPlay.drums.scale(fast)
 const lead=bonus?340:400
 const board=$('board')
 const pitch=(board.clientHeight+2)/4
 const width=(board.clientWidth-8)/5
 board.classList.add('inMotion')
 const drums=document.createElement('div')
 drums.className='drums'
 drums.setAttribute('aria-hidden','true')
 $('board').append(drums)
 const guardians=updateGuardians(retained,lead*factor,r.arrivals.length)
 await Promise.all([...guardians,...reelPlan(r,old,bonus).map(async plan=>{
   const {x,steps,brake,kind,focus}=plan
   // Unobstructed paid rolls use the same continuous pitch as Blackwake.
   // Held rows, moving guardians and dramatic final stops retain their cues.
   const plain=!bonus&&!focus&&!r.arrivals.length&&!retained.length&&r.added.length<2
   const {frames,duration:baseDuration}=plain?
    {frames:SlotPlay.drums.frames(steps+4,1,1),duration:SlotPlay.drums.stop(x)}:rowTravel(plan,lead)
   const duration=baseDuration*factor
   // Extra symbols above and below keep the window filled through the rebound.
   const tape=Array.from({length:steps+10},()=>Math.floor(Math.random()*9))
   for(let y=0;y<4;y++){
     const i=x+5*y
     if(bonus&&old[i]===9){
       // Keep the held tile above the drum. Never feed copies of it down the strip.
       tape[y+1]=Math.floor(Math.random()*8)
       tape[y+steps+5]=Math.floor(Math.random()*8)
       continue
     }
     tape[y+1]=r.landed[i]
     tape[y+steps+5]=old[i]
   }
   const indexes=[]
   for(let y=0;y<4;y++){
     const i=x+y*5,slot=cells[i]
     slot.classList.remove('hit')
     if(bonus&&old[i]===9)continue
     indexes.push(i)
     slot.className='cell rolling'
     slot.replaceChildren()
   }
   // Only open windows show the moving strip.
   const reel=document.createElement('div')
   reel.className='drum'
   reel.style.gridColumn=x+1
   reel.append(makeStrip(tape,x,width,pitch))
   drums.append(reel)
   const travel=reel.firstChild.animate(frames,{duration,fill:'both'})
   // Follow the final four tiles through the stop and rebound as a single block.
   const arrival=r.arrivals.find(c=>c.x===x)
   if(arrival){
     renderColumns([arrival],true)
     const pillar=$('columns').lastElementChild
     const poses=frames.map(({transform,...frame})=>{
       const rows=parseFloat(transform.slice(11))/100+1
       return {...frame,transform:'translateY('+(rows*pitch)+'px)'}
     })
     const drop=pillar.animate(poses,{duration,fill:'backwards'})
     drop.startTime=travel.startTime=document.timeline.currentTime
   }
   if(motion()&&focus)spotlight(x,indexes,{...plan,start:(plan.start+lead)*factor,duration},bonus,reel)
   else if(x===0)for(let j=1;j<steps+4;j++)note(1300,j*(brake+lead)*factor/(steps+4)/1000,.034,.036,'triangle',360)
   await delay((plain?baseDuration*.95:brake+lead)*factor)
   if(!stopped())note(700+x*65,0,.064,.16,'triangle',90)
   if(kind&&!stopped()){
     note(1150,.075,.043,.062,'triangle',430)

   }
   await travel.finished
   reel.remove()
   for(const i of indexes)cells[i].outerHTML=cell(r.landed[i])
   if(stopped())return
   reelFX.brake(x,indexes.some(i=>r.landed[i]===8))
   note(300+x*50,0,.14,.17,'triangle',105+x*22)
   if(indexes.some(i=>r.landed[i]===8)){
     gust=.85
     bell(5+x);bell(9+x,.095)
   }
 })])
 drums.remove()
 board.classList.remove('inMotion')
 await delay(fast?30:65)
}
function guardianSky(anubis){
 const energy=anubis
   ? Array.from({length:6},(_,i)=>{
       const x=i%2?87:13
       let d='M50 70'
       for(let j=0;j<17;j++){
         const a=x+Math.sin(15*j+4*i)*10
         const b=62+16*j
         d+=' L'+a+' '+b+' l'+(i%2?-6:6)+' 8'
       }
       return '<path class="bolt" d="'+d+'" style="animation-delay:-'+i*.47+'s"/>'
     }).join('')
   : Array.from({length:8},(_,i)=>'<path class="silk" style="animation-delay:-'+i*.41+'s" d="M-12 300 Q144 215 50 161 T115 0" transform="'+(i%2?'translate(100 0) scale(-1 1)':'')+'"/>').join('')
 return '<div class="corona"></div><div class="solar"></div><div class="orb"></div>'+
   '<svg class="storm" viewBox="0 0 100 340" preserveAspectRatio="none">'+energy+'</svg>'+
   '<div class="rings"><u></u><u></u><u></u></div>'
}
function renderColumns(columns,append=false){
 const html=columns.map(({x,person,left})=>{
   const anubis=person===7
   const name=Temple.names[person]
   return '<div class="pillar '+(anubis?'jackal':'queen')+'" data-x="'+x+'" style="grid-column:'+(x+1)+'">'+
     '<div class="sanctum" aria-hidden="true">'+guardianSky(anubis)+
     Array.from({length:15},(_,i)=>'<div class="mote" style="left:'+((i*37)%99)+'%;animation-delay:-'+(i*.53)+'s;animation-duration:'+(2+i%5*.65)+'s"></div>').join('')+
     '</div><span>'+name+'</span><div class="portrait" role="img" aria-label="'+name+' full wild column"><div></div></div>'+
     '<b>'+guardianLabel(left)+'</b></div>'
 }).join('')
 if(!append)$('columns').replaceChildren()
 $('columns').insertAdjacentHTML('beforeend',html)
}
async function expandColumns(r){
 if(!r.arrivals.length)return
 gust=1
 const held=r.columns.filter(c=>!r.arrivals.includes(c))
 $('status').textContent=held.length?'Guardian timers restored':r.arrivals.length>1?'Guardians arrive':Temple.names[r.arrivals[0].person]+' • '+r.arrivals[0].left+' turns'
 for(const c of held){
   const label=$('columns').querySelector('[data-x="'+c.x+'"] b')
   label.textContent=guardianLabel(c.left)
   if(motion())label.animate([{background:'#076855',color:'#fff799'},{background:'#090815d9',color:'#70ffe0'}],{duration:800})
 }
 for(const c of r.arrivals){
   const pillar=$('columns').querySelector('[data-x="'+c.x+'"]')
   if(motion())pillar.querySelector('.sanctum').animate([
     {filter:'brightness(2.2)'},{filter:'brightness(1)'}
   ],{duration:650,easing:'ease-out'})
   sparks(pillar,26)
 }
 note(140,0,.64,.19,'triangle',590)
 drum(.48);bell(8,.52);bell(12,.64)
 await wait(880)
}
function sparks(parent,n){
 if(!motion())return
 for(let j=0;j<n;j++){
   const ember=document.createElement('div')
   ember.className='ember'
   parent.append(ember)
   const a=Math.random()*Math.PI*2,d=15+Math.random()*65
   ember.animate([{left:'50%',top:'50%',opacity:1},{left:50+Math.cos(a)*d+'%',top:50+Math.sin(a)*d+'%',opacity:0}],
      {duration:400+Math.random()*680,easing:'ease-out',fill:'forwards'}).onfinish=()=>ember.remove()
 }
}
async function awaken(spins){
 const scene=$('awaken'),frames=scene.querySelectorAll('.pose')
 const skip=$('skipAwaken')
 let skipped=false
 const shortcut=new Promise(resolve=>{
   skip.onclick=()=>{skipped=true;resolve()}
 })
 $('grant').textContent='+'+spins+' free spins'
 scene.hidden=false
 skip.focus({preventScroll:true})
 gust=1
 note(45,0,2.9,.29,'triangle',110)
 for(const [i,frame] of frames.entries()){
   if(!motion()&&i!==5)continue
   frame.style.opacity=1
   if(motion())frame.animate([{transform:'scale(1.01)'},{transform:'scale(1.1)'}],{duration:950,fill:'forwards'})
   if(i===1||i===3)drum(0)
   if(i===4){note(150,0,.6,.14,'triangle',1000);sparks(scene,48)}
   if(i===5){
     scene.classList.add('stare')
     document.body.classList.add('eclipsed')
     drum(0);drum(.16);note(98,0,1.3,.4,'triangle',37)
     for(let k=0;k<6;k++)bell(k+3,k*.07)
     sparks(scene,100)
   }
   await Promise.race([wait([540,290,260,500,400,1330][i]),shortcut])
   if(skipped)break
 }
 document.body.classList.add('eclipsed')
 if(motion()&&!skipped){
   const exit=scene.animate([{opacity:1},{opacity:0,transform:'scale(1.13)',transformOrigin:'center bottom'}],{duration:580,easing:'ease-in'})
   await Promise.race([exit.finished,shortcut])
   exit.cancel()
 }
 skip.onclick=null
 scene.hidden=true
 scene.classList.remove('stare')
 frames.forEach(frame=>{frame.style.opacity=0;frame.getAnimations().forEach(a=>a.cancel())})
}
async function collect(r){
 const cells=$('board').children
 if(r.added.length){
   $('status').textContent='+'+r.added.length+' free spin'+(r.added.length===1?'':'s')
   for(const i of r.added){
     const tip=document.createElement('strong')
     tip.className='oneUp'
     tip.textContent='+1'
     const pillar=$('columns').querySelector('[data-x="'+i%5+'"]')
     if(pillar){
       tip.style.bottom=(78-25*Math.floor(i/5))+'%'
       tip.innerHTML=art(8)+'+1'
       pillar.append(tip)
       setTimeout(()=>tip.remove(),650)
     }else cells[i].append(tip)
   }
   bell(10)
   await wait(610)
 }
 for(const i of r.singles){
   if(motion())cells[i].firstChild.animate([{transform:'none'},{transform:'translateY(-95%) scale(.35)',opacity:0}],{duration:340,fill:'forwards'})
 }
 if(r.singles.length)await wait(350)
 for(const i of r.singles)cells[i].outerHTML=cell(-1)
 for(const [j,row] of r.promoted.entries()){
   const level=r.count-r.promoted.length+j
   $('status').textContent='Row '+(row+1)+' locked · '+(level===3?'Sun Gate opens':'+'+Temple.rowAwards[level]/100+'×')
   $('frame').classList.add('summon')
   gust=1
   note(85,0,.72,.3,'triangle',390)
   for(let x=0;x<5;x++){
     const i=row*5+x
     cells[i].outerHTML=cell(9)
     sparks(cells[i],14)
     if(motion())cells[i].animate([{filter:'brightness(3)',transform:'scale(.7)'},{filter:'brightness(1)',transform:'none'}],400)
     bell(4+x*2)
     await wait(motion()?105:30)
   }
   drum(0)
   shower(12+level*6)
   await wait(430)
   $('frame').classList.remove('summon')
 }
}

let lineTimer
function clearLines(){
 closeGlyph()
 clearTimeout(lineTimer)
 delete $('frame').dataset.pinned
 for(const tile of $('board').querySelectorAll('.pinnedCell'))tile.classList.remove('pinnedCell')
 $('result').disabled=true
 $('result').onclick=null
 $('result').removeAttribute('title')
 $('result').removeAttribute('aria-label')
 $('wins').replaceChildren()
}
// The saved receipt already counted the paid symbols. A later beetle
// collection or wild column must never change the route during inspection.
function pinLine(receipt,line){
 if(busy||receipt!==state.receipt)return
 const hits=receipt.last.map(h=>({
  line:h.line,amount:h.amount,cells:Temple.lines[h.line].slice(0,h.count)
 }))
 $('vault').close()
 $('payout')?.click()
 $('result').textContent=(receipt.free?'Last spin · ':'Paid ')+money(receipt.lastWin)
 showLines(hits,state.bet,line)
 $('result').focus({preventScroll:true})
}
function showLines(hits,bet,pin=-1){
 clearLines()
 if(!hits.length)return
 const colors=['#ffe069','#50fff2','#ff9ad3','#bcff75','#a8c7ff']
 const svg=$('wins')
 const summary=$('result').textContent
 const point=i=>[10+i%5*20,10+Math.floor(i/5)*20]
 function draw(group){
   svg.innerHTML=group.map(({cells,line})=>{
     const points=cells.map(point),color=colors[line%colors.length]
     const path=points.map(p=>p.join(',')).join(' ')
     return '<g data-line="'+(line+1)+'"><polyline points="'+path+'" stroke="#221222" stroke-width="1.45"/>'+
       '<polyline points="'+path+'" stroke="'+color+'" stroke-width=".78"/>'+
       (group.length<=4?'<polyline class="runner" points="'+path+'" pathLength="100" stroke="#fffbe1" stroke-width="1.1"/>':'')+
       points.map(([x,y],j)=>'<circle style="animation-delay:'+j*85+'ms" cx="'+x+'" cy="'+y+'" r="1.08" fill="'+color+'" stroke="#30140a" stroke-width=".32"/>').join('')+'</g>'
   }).join('')
 }
 const result=$('result')
 const pinned=hits.find(h=>h.line===pin)
 if(pinned){
   clearTimeout(lineTimer)
   $('frame').dataset.pinned=String(pin+1)
   for(const i of pinned.cells)$('board').children[i].classList.add('pinnedCell')
   draw([pinned])
   const action=hits.length>1&&motion()?'Resume':'Unpin'
   const label='Line '+(pin+1)+' · '+money(pinned.amount)
   result.textContent=label+' · '+action
   result.disabled=false
   result.title=action==='Resume'?'Resume cycling through paid lines':'Unpin this line'
   result.setAttribute('aria-label',label+'. '+result.title)
   result.onclick=()=>{
     result.textContent=summary
     showLines(hits,bet)
     if(result.disabled)$('feature').focus({preventScroll:true})
   }
   return
 }
 if(hits.length<=4)draw(hits)
 else draw([hits[0]])
 if(hits.length===1)return
 result.disabled=false
 result.title='Show next winning line'
 let i=0
 function next(cycle=true){
   if(i===hits.length&&hits.length<=4){
     $('result').textContent=summary
     draw(hits)
     i=0
   }else{
     const hit=hits[i++%hits.length]
     draw([hit])
     $('result').textContent='Line '+(hit.line+1)+'  •  '+money(hit.amount??hit.rate*bet)
   }
   if(cycle)lineTimer=setTimeout(next,1800)
 }
 result.onclick=()=>{clearTimeout(lineTimer);$('payout')?.click();next(false)}
 if(hits.length>4)next(motion())
 else if(motion())lineTimer=setTimeout(next,1800)
}




