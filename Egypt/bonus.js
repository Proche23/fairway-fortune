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
 const open=[0,1,2,3,4].filter(x=>!r.columns.some(c=>c.x===x&&c.left<3))
 const lateBonus=bonus&&Temple.rows(old).length>=2
 let seen=0,end=0
 return open.map((x,index)=>{
   const quick=lateBonus||(!bonus&&seen===2)
   const focus=quick&&x===open.at(-1)
   const start=lateBonus?Math.max(220,end):end
   const steps=quick?(focus?28:10+index*3):8+index*3
   const normal=steps*(bonus?62:72)+185
   const brake=quick?start+(focus?1180:92):Math.max(normal,end+80)
   const timing=reelMotion(steps,bonus,quick&&!focus?0:undefined,brake,focus,index*(quick?10:24))
   end=timing.duration
   seen+=r.added.filter(i=>i%5===x).length
   return {x,steps,focus,start,...timing}
 })
}
function spotlight(x,indexes,plan,bonus,reel){
 const board=$('board')
 const length=plan.duration-plan.start
 const opts={delay:plan.start,duration:length+240,easing:'ease-out'}
 const origin=(x*20+10)+'% '+(indexes.length===1?(Math.floor(indexes[0]/5)*25+12.5):50)+'%'
 const zoom='scale('+Math.min(1.065,1+(innerWidth/$('frame').offsetWidth-1)/2)+')'
 $('frame').animate([{transform:'none',transformOrigin:origin},{transform:zoom,transformOrigin:origin,offset:.23},
   {transform:zoom,transformOrigin:origin,offset:.84},{transform:'none',transformOrigin:origin}],opts)
 reel.style.transformOrigin=(x===4?'right':x===0?'left':'center')+' center'
 reel.animate([{transform:'none'},{transform:'scaleX(1.11)',offset:.21},
   {transform:'scaleX(1.11)',offset:.84},{transform:'none'}],{...opts,duration:length})
 const t=plan.start/1000
 for(let j=0;j<6;j++){
   note(95+j*21,t+j*.16,.18,.18,'triangle',55)
   bell(3+j,t+j*.16)
 }
 setTimeout(()=>{
   gust=1
   $('status').textContent=bonus?'Last reel…':'2 of 3 beetles…'
   if(!bonus)$('bugs').innerHTML=art(8)+art(8)+'<span class="glyph jade dim"></span>'
   for(const i of indexes)board.children[i].classList.add('spotlit')
 },plan.start)
}
async function roll(r,old,bonus){
 const cells=$('board').children
 const retained=r.columns.filter(c=>c.left<3)
 renderColumns(retained)
 const spinning=motion()
 const drums=document.createElement('div')
 drums.className='drums'
 drums.setAttribute('aria-hidden','true')
 $('board').append(drums)
 await Promise.all(reelPlan(r,old,bonus).map(async plan=>{
   const {x,steps,frames,duration,brake,kind,focus}=plan
   // Extra symbols above and below keep the window filled through the rebound.
   const tape=Array.from({length:steps+6},()=>Math.floor(Math.random()*9))
   for(let y=0;y<4;y++){
     const i=x+5*y
     tape[y+1]=r.landed[i]
     tape[y+steps+1]=old[i]
   }
   const indexes=[]
   for(let y=0;y<4;y++){
     const i=x+y*5,slot=cells[i]
     slot.classList.remove('hit')
     if(bonus&&old[i]===9)continue
     indexes.push(i)
     slot.className='cell rolling'
     if(spinning)slot.replaceChildren()
   }
   // Each moving reel is one continuous layer behind any locked symbols.
   const reel=document.createElement('div')
   let travel
   if(spinning){
     reel.className='drum'
     reel.style.gridColumn=x+1
     reel.innerHTML='<div class="strip">'+tape.map(v=>'<div>'+art(v)+'</div>').join('')+'</div>'
     drums.append(reel)
     travel=reel.firstChild.animate(frames,{duration,fill:'both'})
   }
   if(spinning&&focus)spotlight(x,indexes,plan,bonus,reel)
   else if(spinning&&x===0)for(let j=1;j<steps;j++)note(1300,j*brake/steps/1000,.034,.036,'triangle',360)
   await wait(spinning?brake:120+x*55)
   note(700+x*65,0,.064,.16,'triangle',90)
   if(spinning&&kind){
     note(1150,.075,.043,.062,'triangle',430)

   }
   if(travel)await travel.finished
   reel.remove()
   for(const i of indexes)cells[i].outerHTML=cell(r.landed[i])
   note(300+x*50,0,.14,.17,'triangle',105+x*22)
   if(indexes.some(i=>r.landed[i]===8)){
     gust=.85
     bell(5+x);bell(9+x,.095)
   }
 }))
 drums.remove()
 await wait(120)
}
function renderColumns(columns){
 $('columns').innerHTML=columns.map(({x,person,left})=>{
   const anubis=person===7
   const name=Temple.names[person]
   const id='cut'+x
   // The two staffs and robe hems cross the midpoint of the original illustration.
   const boundary='542 0 542 1240 490 1340 490 1536'
   const poly=anubis?'0 0 '+boundary+' 0 1536':'1024 0 '+boundary+' 1024 1536'
   return '<div class="pillar '+(anubis?'jackal':'queen')+'" data-x="'+x+'" style="grid-column:'+(x+1)+'">'+
     '<div class="sanctum" aria-hidden="true"><div class="solar"></div>'+
     Array.from({length:15},(_,i)=>'<div class="mote" style="left:'+((i*37)%99)+'%;animation-delay:-'+(i*.53)+'s;animation-duration:'+(2+i%5*.65)+'s"></div>').join('')+
     '</div><span>'+name+'</span><svg role="img" aria-label="'+name+' full wild column" viewBox="'+(anubis?-4:486)+' -14 552 1564" preserveAspectRatio="xMidYMid meet">'+
     '<clipPath id="'+id+'"><polygon points="'+poly+'"/></clipPath><image href="guardians.png" width="1024" height="1536" clip-path="url(#'+id+')"/></svg>'+
     '<b>WILD · '+left+(left===1?' turn':' turns')+'</b></div>'
 }).join('')
}
async function expandColumns(r){
 if(!r.arrivals.length)return
 await wait(280)
 renderColumns(r.columns)
 $('status').textContent=r.arrivals.map(c=>Temple.names[c.person]).join(' + ')+' • 3 turns'
 for(const c of r.arrivals){
   const pillar=$('columns').querySelector('[data-x="'+c.x+'"]')
   if(motion())pillar.animate([
     {transform:'translateY('+(c.offset?25:-25)+'%)',opacity:.15},
     {transform:'translateY('+(c.offset?-2:2)+'%)',opacity:1,offset:.82},
     {transform:'none'}
   ],{duration:630,easing:'ease-out'})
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
 $('grant').textContent='+'+spins+' free spins'
 scene.hidden=false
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
     drum(0);drum(.16);note(98,0,1.3,.4,'triangle',37)
     for(let k=0;k<6;k++)bell(k+3,k*.07)
     sparks(scene,100)
   }
   await wait([540,290,260,500,400,1330][i])
 }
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
     cells[i].append(tip)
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
   $('status').textContent='Beetles lock row '+(row+1)+'  •  +'+[1,2,5,100][level]+'×'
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
 clearTimeout(lineTimer)
 $('wins').replaceChildren()
}
function showLines(hits,bet){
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
       points.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="1.08" fill="'+color+'" stroke="#30140a" stroke-width=".32"/>').join('')+'</g>'
   }).join('')
 }
 draw(hits)
 if(hits.length===1||!motion())return
 let i=0
 function next(){
   if(i===hits.length){
     $('result').textContent=summary
     draw(hits)
     i=0
   }else{
     const hit=hits[i++]
     draw([hit])
     $('result').textContent='Line '+(hit.line+1)+'  •  '+money(hit.rate*bet)
   }
   lineTimer=setTimeout(next,1250)
 }
 lineTimer=setTimeout(next,1300)
}

