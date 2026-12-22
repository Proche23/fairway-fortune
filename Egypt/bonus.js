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
   const steps=quick?(focus?24:6+index*3):4+index*2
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
function rollGuardian(pillar,lead){
 const copy=pillar.cloneNode(true)
 copy.querySelector('[id^=cut]')?.remove()
 copy.setAttribute('aria-hidden','true')
 pillar.after(copy)
 const opts={duration:lead+235,fill:'both',easing:'cubic-bezier(.28,0,.23,1)'}
 const run=(el,y)=>el.animate([0,103,100].map((p,i)=>({
   offset:[0,.82,1][i],transform:'translateY('+(p+y)+'%)'
 })),opts)
 const exit=run(copy,0)
 const enter=run(pillar,-100)
 return enter.finished.then(()=>{exit.cancel();copy.remove();enter.cancel()})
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
 const lead=motion()?(bonus?440:620):750
 const drums=document.createElement('div')
 drums.className='drums'
 drums.setAttribute('aria-hidden','true')
 $('board').append(drums)
 const guardians=Array.from($('columns').children).map(pillar=>rollGuardian(pillar,lead))
 await Promise.all([...guardians,...reelPlan(r,old,bonus).map(async plan=>{
   const {x,steps,brake,kind,focus}=plan
   const {frames,duration}=rowTravel(plan,lead)
   // Extra symbols above and below keep the window filled through the rebound.
   const tape=Array.from({length:steps+10},()=>Math.floor(Math.random()*9))
   for(let y=0;y<4;y++){
     const i=x+5*y
     tape[y+1]=r.landed[i]
     tape[y+steps+5]=old[i]
   }
   const indexes=[]
   for(let y=0;y<4;y++){
     const i=x+y*5,slot=cells[i]
     slot.classList.remove('hit')
     indexes.push(i)
     slot.className='cell rolling'
     slot.replaceChildren()
   }
   // Locked beetles ride the strip and land in their original positions.
   const reel=document.createElement('div')
   reel.className='drum'
   reel.style.gridColumn=x+1
   reel.innerHTML='<div class="strip">'+tape.map(v=>'<div class="tileFace symbol'+v+'">'+art(v)+'</div>').join('')+'</div>'
   drums.append(reel)
   const travel=reel.firstChild.animate(frames,{duration,fill:'both'})
   if(motion()&&focus)spotlight(x,indexes,{...plan,start:plan.start+lead,duration},bonus,reel)
   else if(x===0)for(let j=1;j<steps+4;j++)note(1300,j*(brake+lead)/(steps+4)/1000,.034,.036,'triangle',360)
   await wait(brake+lead)
   note(700+x*65,0,.064,.16,'triangle',90)
   if(kind){
     note(1150,.075,.043,.062,'triangle',430)

   }
   await travel.finished
   reel.remove()
   for(const i of indexes)cells[i].outerHTML=cell(r.landed[i])
   note(300+x*50,0,.14,.17,'triangle',105+x*22)
   if(indexes.some(i=>r.landed[i]===8)){
     gust=.85
     bell(5+x);bell(9+x,.095)
   }
 })])
 drums.remove()
 await wait(120)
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
function renderColumns(columns){
 $('columns').innerHTML=columns.map(({x,person,left})=>{
   const anubis=person===7
   const name=Temple.names[person]
   const id='cut'+x
   // The two staffs and robe hems cross the midpoint of the original illustration.
   const boundary='542 0 542 1240 490 1340 490 1536'
   const poly=anubis?'0 0 '+boundary+' 0 1536':'1024 0 '+boundary+' 1024 1536'
   return '<div class="pillar '+(anubis?'jackal':'queen')+'" data-x="'+x+'" style="grid-column:'+(x+1)+'">'+
     '<div class="sanctum" aria-hidden="true">'+guardianSky(anubis)+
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


