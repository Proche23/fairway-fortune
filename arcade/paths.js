// Presentation only. The engine has already scored these cells and paths.
function createPrizePaths({game,atCell,show,ticker,animate,cash,sample,motion,skipping,bet,details}){
 const $=id=>document.getElementById(id)
 const still=()=>skipping()||motion.matches||SlotPlay.still(false)
 const svgNS='http://www.w3.org/2000/svg'
 function shape(parent,tag,attributes){
  const el=document.createElementNS(svgNS,tag)
  for(const [key,value] of Object.entries(attributes))el.setAttribute(key,value)
  parent.append(el)
  return el
 }
 function point(cell,area={left:0,top:0}){
  const box=cell.getBoundingClientRect()
  return {x:box.left-area.left+box.width/2,y:box.top-area.top+box.height/2,size:Math.min(box.width,box.height)}
 }
 function surface(parent,width,height,css){
  return shape(parent,'svg',{class:css,'aria-hidden':true,viewBox:'0 0 '+width+' '+height,preserveAspectRatio:'none'})
 }
 // Reuse the hint under the title. Setting up a fresh board restores the
 // hint and discards the old controls and their references to this result.
 function tray(kind,label,parent=$('what')){
  const bar=document.createElement('span')
  bar.className='resultTray '+kind
  bar.setAttribute('role','group')
  bar.setAttribute('aria-label',label)
  parent.replaceChildren(bar)
  return bar
 }
 function item(bar,text,hint,onClick){
  const button=document.createElement('button')
  button.type='button'
  button.textContent=text
  button.title=hint
  button.setAttribute('aria-label',hint)
  button.onclick=onClick
  bar.append(button)
  return button
 }
 function icon(button,d,box='0 0 24 24'){
  const svg=shape(button,'svg',{'aria-hidden':true,viewBox:box})
  shape(svg,'path',{d})
  button.prepend(svg)
  return svg
 }
 function clearFocus(){
  for(const button of $('what').querySelectorAll('[aria-pressed=true]'))button.setAttribute('aria-pressed','false')
  for(const node of $('field').querySelectorAll('.dimAward,.soloAward'))node.classList.remove('dimAward','soloAward')
 }
 function toggle(button,hits,indices){
  const select=button.getAttribute('aria-pressed')!=='true'
  clearFocus()
  if(!select)return false
  button.setAttribute('aria-pressed','true')
  const cells=new Set(indices.flatMap(i=>hits[i].cells))
  for(const k of new Set(hits.flatMap(h=>h.cells)))atCell(k).classList.toggle('dimAward',!cells.has(k))
  for(const path of $('lines').querySelectorAll('[data-award]')){
   const picked=indices.includes(+path.dataset.award)
   path.classList.add(picked?'soloAward':'dimAward')
  }
  return true
 }
 // The same polyline coordinates drive the line and its moving light.
 // Effects are disposable and run inside the existing result window.
 function beacon(line,i,train,pivot){
  if(still())return
  const points=Array.from(line.points)
  if(points.length<2)return
  const layer=$('lines')
  const marker=shape(layer,'g',{class:train?'engineLamp':'divePearl','data-award':i})
  if(train){
   shape(marker,'path',{d:'M-11 6V-6H-4V-1H1V-6H5V-1L9 1V6ZM-13-7H-3M-8 8H-6M2 8H4'})
   shape(marker,'circle',{cx:10,cy:1,r:3.5})
  }else{
   const p=points[pivot]
   const ring=shape(layer,'circle',{cx:p.x,cy:p.y,r:9,class:'sonarPulse','data-award':i})
   animate(ring,[{scale:.6,opacity:.89},{scale:3,opacity:0}],490).then(()=>ring.remove())
   shape(marker,'circle',{cx:0,cy:0,r:5})
  }
  const keys=points.map((p,j)=>({transform:'translate('+p.x+'px,'+p.y+'px)',offset:.84*j/(points.length-1),opacity:1}))
  keys.push({...keys.at(-1),offset:1,opacity:0})
  animate(marker,keys,670+Math.min(i,4)*69,'ease-in-out').then(()=>marker.remove())
 }
 function routes(f,stake,light){
  const hits=f.hits.filter(h=>h.path)
  if(!hits.length)return
  const paths=Array.from($('lines').querySelectorAll('polyline'))
  paths.forEach((line,i)=>line.dataset.award=i)
  if(game.id==='heist'){
   const bar=tray('vaultKeys','Trace the paid lines from each side')
   for(const reverse of [false,true]){
    const indices=hits.flatMap((h,i)=>!!h.reverse===reverse?[i]:[])
    if(!indices.length)continue
    const doubled=indices.filter(i=>ArcadeReport.double(hits[i])).length
    const label=(reverse?'Right':'Left')+' · '+indices.length+(indices.length===1?' line':' lines')
    const key=item(bar,label+(doubled?' · '+doubled+' at 2×':''),'Trace '+label+', '+doubled+' doubled',()=>toggle(key,hits,indices))
    key.setAttribute('aria-pressed','false')
    key.dataset.edge=reverse?'right':'left'
    key.dataset.doubled=doubled
    icon(key,'M10 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0M10 12H22V16M17 12V15'+(doubled?'M13 12V8M16 12V8':''))
   }
   return
  }
  const train=game.id==='ember'
  const bar=tray(train?'trainTickets':'sonarRoutes','Select a line to isolate its paying symbols')
  hits.forEach((hit,i)=>{
   const n=ArcadeReport.route(hit)
   const price=cash(hit.amount*stake)
   const label=hits.length<=2?hit.label:'Line '+n
   const button=item(bar,label+' · '+price,'Trace '+hit.label+' · '+price,()=>{
    if(toggle(button,hits,[i]))beacon(paths[i],i,train,pivot)
   })
   button.dataset.line=n
   button.setAttribute('aria-pressed','false')
   if(train)icon(button,'M4 9H20V16H4ZM6 9V4H12V9M17 9V5M3 20H21M7 16V20M17 16V20')
   else icon(button,'M20 12a8 8 0 1 1-8-8M12 12L20 4M14 12a2 2 0 1 1-4 0a2 2 0 1 1 4 0')
   const pivot=Math.max(0,hit.cells.findIndex(k=>hits.some(h=>h!==hit&&h.cells.includes(k))))
   if(light&&hits.length<=5)beacon(paths[i],i,train,pivot)
  })
 }
 function vines(f,stake,light){
  if(f.hits.length<2)return
  const bar=tray('vineKeys','Trace the combinations for one symbol')
  const layer=$('lines'),box=$('reels').getBoundingClientRect()
  layer.setAttribute('viewBox','0 0 '+box.width+' '+box.height)
  layer.setAttribute('preserveAspectRatio','none')
  layer.style.opacity=1
  const w=box.width/game.cols,h=box.height/game.rows
  f.hits.forEach((hit,i)=>{
   const tint=['#8effb9','#ffd786','#9ee1ff','#f2adff'][i]
   const {cols,count}=WinViews.ways(f,hit)
   const name=game.symbols[f.b[0][hit.cells[0]%10]]
   const label=name+' · '+count+(count===1?' way':' ways')
   const button=item(bar,label,'Trace '+label+' · '+cash(hit.amount*stake),()=>toggle(button,f.hits,[i]))
   button.setAttribute('aria-pressed','false')
   button.style.setProperty('--branch',tint)
   icon(button,'M3 21Q4 9 21 3Q21 20 8 18M3 21L15 10M10 14V10')
   // One fork at the seam between reels avoids drawing thousands of
   // overlapping paths. Dense boards show a branch only on selection.
   let d=''
   for(let x=1;x<cols.length;x++){
    const ends=[...cols[x-1],...cols[x]]
    const middle=ends.reduce((sum,k)=>sum+k%10+.5,0)*h/ends.length
    for(const k of ends){
     const side=Math.floor(k/10)<x?-1:1
     const y=(k%10+.5)*h
     d+='M'+w*x+' '+middle+' Q'+(w*(x+.17*side))+' '+y+' '+(w*(x+.39*side))+' '+y
    }
   }
   const vine=shape(layer,'path',{d,stroke:tint,'data-award':i,class:'payVine'+(f.hits.length>2?' onDemand':''),pathLength:1})
   if(light&&f.hits.length<=2)animate(vine,[{strokeDasharray:'0 1'},{strokeDasharray:'1 0'}],650)
  })
 }
 function tackle(f,stake,lookup=atCell){
  for(const k of Object.keys(f.values||{})){
   const cell=lookup(+k),tag=cell.querySelector('.fishValue')
   if(!tag)continue
   const caught=!!f.label
   tag.classList.add(caught?'landed':'unhooked')
   if(!caught)icon(tag,'M15 5a2 2 0 1 1-4 0a2 2 0 1 1 4 0M13 7V15a5 5 0 0 0 10 0v-4l-3 3')
   cell.title=(caught?'Captain collected ':'No Captain · Uncollected ')+cash(f.values[k]*stake)
   cell.setAttribute('aria-label',game.symbols[f.b[Math.floor(k/10)][k%10]]+' · '+cell.title)
  }
 }
 function lanterns(f,parent,select){
  const tiers=WinViews.lanterns(f)
  if(!tiers.length)return
  const bar=tray('lanterns','Paid ways by multiplier',parent)
  for(const tier of tiers){
   const label=tier.count+(tier.count===1?' way':' ways')+' at '+tier.boost+'×'
   const button=item(bar,label,'View '+label,()=>select(tier))
   button.dataset.boost=tier.boost
   icon(button,'M8 4H16M8 18H16M12 18V22M5 11a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 4Q5 11 12 18Q19 11 12 4')
  }
 }
 function frozen(r,index,complete=false,light=false){
  const f=r.frames[index]
  f.b.forEach((col,x)=>col.forEach((s,y)=>{
   if(s!==9)return
   const key=x*10+y,cell=atCell(key)
   let first=index
   while(first>1&&r.frames[first].locks?.includes(key))first--
   const ring=document.createElement('span')
   ring.className='iceRing'+(complete?' thawed':'')
   ring.dataset.age=index-first+1
   ring.style.setProperty('--age',ring.dataset.age)
   ring.setAttribute('aria-hidden','true')
   cell.title='Frozen on free spin '+first+' · '+(complete?'Lock cleared':first===index?'New wild':'Held wild')
   cell.setAttribute('aria-label',cell.title)
   cell.append(ring)
   if(light&&!still())animate(ring,[{opacity:1,scale:.93},{opacity:1,scale:1.04,offset:.35},{opacity:.34,scale:1}],610)
  }))
 }
 function cascade(r,through=r.frames.length-1,playing=false){
  const drops=r.frames.slice(0,through+1)
  if(!drops.some(f=>f.paid))return
  const forge=game.id==='storm'
  const bar=tray(forge?'forge':'raceTracks',forge?'Review paid drops':'Review paid clusters')
  const light=playing&&!still()&&r.units>100
  const ink=['#ffe998','#74ffff','#ffbafa','#afef96','#ffd3b2','#beb3ff','#ffabb2']
  for(const [step,f] of drops.entries()){
   if(!f.paid)continue
   const mult=ArcadeReport.factor(f)
   if(forge){
    const hint='Drop '+(step+1)+' · '+mult+'× · '+cash(f.paid*r.bet)
    const button=item(bar,cash(f.paid*r.bet),hint,()=>details({step}))
    button.dataset.step=step
    button.dataset.mult=mult
    const stamp=icon(button,'M2 6H22Q21 11 15 11L13 16H17V19H7V16H10L8 11H6Z')
    if(mult>1){
     const mark=document.createElement('b')
     mark.textContent=mult+'×'
     button.prepend(mark)
    }
    button.disabled=playing
    if(light&&step===through)animate(stamp,[{translate:'0 -6px'},{translate:'0 2px',offset:.55},{translate:'0'}],220)
   }else f.hits.forEach((hit,i)=>{
    const d=WinViews.circuit(hit.cells)
    const label=hit.label.split(' · ')[0]
    const button=item(bar,label,'Gear '+mult+' · '+label+' · '+cash(hit.amount*r.bet),()=>details({step,hit:i}))
    button.dataset.step=step
    button.dataset.cluster=i
    button.disabled=playing
    const svg=icon(button,d,'-.35 -.35 6.7 6.7')
    svg.style.color=ink[i%ink.length]
    if(!playing||step!==through)return
    const layer=$('lines')
    layer.setAttribute('viewBox','0 0 6 6')
    layer.setAttribute('preserveAspectRatio','none')
    layer.style.opacity=1
    const track=shape(layer,'path',{d,stroke:svg.style.color,class:'sugarTrack','vector-effect':'non-scaling-stroke'})
    if(light){
     const spark=track.cloneNode(false)
     spark.setAttribute('pathLength','1')
     spark.classList.add('checkered')
     layer.append(spark)
     animate(spark,[{strokeDashoffset:1},{strokeDashoffset:0}],mult>1?570:370,'linear').then(()=>spark.remove())
    }
   })
  }
  if(playing)bar.scrollLeft=bar.scrollWidth
 }
 function streak(svg,path,width,color,at){
  const band=shape(svg,'path',{d:path,stroke:color,'stroke-width':width,pathLength:1})
  // The leading edge reaches the award first, then the tail catches up.
  animate(band,[
   {strokeDasharray:'0 1',opacity:0},{strokeDasharray:'.36 1',opacity:1,offset:.29},
   {strokeDasharray:'1 1',strokeDashoffset:0,opacity:1,offset:.61},
   {strokeDasharray:'.01 1',strokeDashoffset:-1,opacity:0}
  ],at,'ease-in-out')
  band.style.opacity=0
 }
 function sparks(parent,p,count,size,kind,origin=p){
  for(let i=0;i<count;i++){
   const star=document.createElement('i')
   star.className='prizeFleck '+kind
   star.style.left=p.x+'px'
   star.style.top=p.y+'px'
   parent.append(star)
   const angle=i*2.4+.58+(p.x*.147+p.y*.094)%6.283,r=size*(.35+(i%3)*.21)
   const dx=Math.cos(angle)*r,dy=Math.sin(angle)*r
   animate(star,[
    {scale:.1,opacity:0,translate:(origin.x-p.x)+'px '+(origin.y-p.y)+'px'},
    {scale:1.35,opacity:1,translate:dx*.48+'px '+dy*.48+'px',offset:origin===p?.28:.64},
    {scale:.45,opacity:0,rotate:(i%2?-110:160)+'deg',translate:dx+'px '+(dy+size*.23)+'px'}
   ],320+i%4*42,'ease-out').then(()=>star.remove())
  }
 }
 async function breath(f,wilds,boost){
  const price=cash(boost*bet())
  $('mechanic').textContent='Wilds add '+price
  ticker('Golden wilds add '+price)
  if(still())return
  const win=f.paid>100
  if(!win){
   await Promise.all(wilds.map(k=>animate(atCell(k).firstElementChild,[{scale:1},{scale:1.08},{scale:1}],220)))
   return
  }
  // Scene and cells can be in different layout containers, especially on a phone.
  // Work in viewport coordinates for the brief flight from the dragon's mouth.
  const scene=document.querySelector('.scene').getBoundingClientRect()
  const mouth={x:scene.left+scene.width*.857,y:scene.top+scene.height*.365}
  const points=wilds.map(k=>point(atCell(k)))
  const fire=surface(document.body,innerWidth,innerHeight,'dragonStream')
  try{
   sample('fire',.64,1.08,0)
   sample('spark',.66,1.18,.32)
   const core=shape(fire,'circle',{cx:mouth.x,cy:mouth.y,r:Math.min(18,points[0].size*.24),fill:'#fff4bc',class:'dragonCore'})
   animate(core,[{opacity:0,scale:.22},{opacity:1,scale:1,offset:.21},{opacity:0,scale:.45}],550)
   const width=Math.max(4,Math.min(11,points[0].size*.12))
   for(const [i,p] of points.entries()){
    const bendX=mouth.x+(p.x-mouth.x)*.33,bendY=mouth.y+(p.y-mouth.y)*.28+Math.min(96,scene.width*.08)
    const route='M'+mouth.x+' '+mouth.y+' Q'+bendX+' '+bendY+' '+p.x+' '+p.y
    streak(fire,route,width*1.85,'#f54a11b8',540)
    streak(fire,route,width,'#ffb825',540)
    streak(fire,route,width*.36,'#fffacf',540)
    if(i<3){
     const arc='M'+mouth.x+' '+mouth.y+' Q'+bendX+' '+(bendY-width*5)+' '+p.x+' '+p.y
     streak(fire,arc,width*.22,'#ffe693',520)
    }
   }
   await animate(fire,[{opacity:0},{opacity:1,offset:.18},{opacity:1}],312)
   if(still())return
   const area=$('effects').getBoundingClientRect()
   for(const p of points)sparks($('effects'),{x:p.x-area.left,y:p.y-area.top},Math.min(10,Math.ceil(30/points.length)),p.size,'ember')
   await Promise.all(wilds.map(k=>animate(atCell(k).firstElementChild,[
    {scale:1},{scale:1.17,rotate:'15deg',filter:'brightness(1.5)',offset:.3},{scale:1}
   ],290)))
  }finally{fire.remove()}
 }
 async function mirror(f,layer){
  if(still()){show(f);return}
  const box=layer.getBoundingClientRect()
  const reflected=f.targets.map(k=>{
   const source=atCell((k>=30?10:30)+k%10)
   return {source,from:point(source,box),to:point(atCell(k),box)}
  })
  const beams=surface(layer,box.width,box.height,'mirrorFlight')
  sample('mirror',.8,1.09,0)
  const glints=reflected.map(({source,from,to})=>{
   const right=to.x>from.x
   const arc=from.size*.26,mid=box.width/2
   const ray='M'+from.x+' '+from.y+' Q'+mid+' '+(from.y-arc*2)+' '+to.x+' '+to.y
   streak(beams,ray,6,'#f3356e',475)
   streak(beams,ray,2,'#ffefdc',475)
   const wild=source.firstElementChild.cloneNode(true)
   const disc=document.createElement('div')
   disc.className='mirrorCopy'
   disc.style.cssText='left:'+from.x+'px;top:'+from.y+'px;width:'+from.size+'px'
   disc.append(wild)
   layer.append(disc)
   animate(source.firstElementChild,[{scale:1},{scale:1.13,offset:.29},{scale:1}],345)
   return animate(disc,[
    {transform:'translate(0,0) scale(.55)',opacity:.2},
    {transform:'translate('+(to.x-from.x)/2+'px,-'+arc+'px) scale(.88) rotateY('+(right?310:-310)+'deg)',opacity:1,offset:.54},
    {transform:'translate('+(to.x-from.x)+'px,0) scale(1) rotateY(360deg)',opacity:1}
   ],420,'cubic-bezier(.32,0,.44,1)')
  })
  await Promise.all(glints)
  show(f)
  if(still())return
  sample('clack',.37,1.25,0)
  if(f.paid>100)for(const {to} of reflected)sparks(layer,to,8,to.size,'ruby')
  await Promise.all(f.targets.map(k=>animate(atCell(k).firstElementChild,[
   {scale:1.13,rotate:'15deg'},{scale:.94,offset:.63},{scale:1}
  ],214)))
 }
 function result(r,pulse){
  const id=game.id
  const f=r.frames.at(-1)
  const light=pulse&&r.units>100&&!still()
  if(id==='storm'||id==='sugar')return cascade(r)
  if(id==='tide')return tackle(f,r.bet)
  if(id==='frost'&&f.mode==='free')return frozen(r,r.frames.length-1,true,light)
  if(!f.paid)return
  if(id==='titan')return vines(f,r.bet,light)
  if(id==='ember'||id==='crown'||id==='heist')routes(f,r.bet,light)
  if(id==='dragon'){
   lanterns(f,$('what'),tier=>details({step:0,hit:tier.hit,path:tier.index}))
   const extra=f.hits.reduce((sum,h)=>sum+(h.extra||0),0)
   if(extra)$('mechanic').textContent='Wilds add '+cash(extra*r.bet)
   if(light){
    const area=$('effects').getBoundingClientRect()
    const keys=[...new Set(f.hits.flatMap(h=>h.cells))]
    const points=new Map(keys.map(k=>[k,point(atCell(k),area)]))
    const wilds=keys.filter(k=>f.b[Math.floor(k/10)][k%10]===9)
    for(const key of keys.slice(0,12)){
     const p=points.get(key)
     // Only a wild that shares this award can send petals to a match.
     const source=wilds.find(w=>f.hits.some(h=>h.cells.includes(w)&&h.cells.includes(key)))
     sparks($('effects'),p,keys.length>8?2:4,p.size,'petal',points.get(source))
    }
   }
  }else if(id==='heist'){
   const right=f.hits.reduce((sum,h)=>sum+(h.reverse?h.amount:0),0)
   const left=f.paid-right
   $('format').textContent='Left → '+cash(left*r.bet)
   $('mechanic').textContent=cash(right*r.bet)+' ← Right'
   if(!light)return
   for(const [label,amount,color] of [[$('format'),left,'#ffb45e'],[$('mechanic'),right,'#6bffff']]){
    if(amount)animate(label,[{textShadow:'none'},{textShadow:'0 0 8px '+color,color,offset:.3},{textShadow:'none'}],610)
   }
   // Trace the same paths as the receipt. Cyan winnings travel from the right.
   const layer=$('lines')
   const paths=Array.from(layer.children)
   for(const line of paths){
    const flash=line.cloneNode(false)
    flash.classList.add('vaultTrace')
    layer.append(flash)
    const reverse=line.classList.contains('reverse')
    animate(flash,[
     {strokeDashoffset:.12,opacity:0},
     {strokeDashoffset:0,opacity:1,offset:.14},
     {strokeDashoffset:-.82,opacity:1,offset:.88},
     {strokeDashoffset:-1,opacity:0}
    ],reverse&&left?735:590,'ease-in-out').then(()=>flash.remove())
   }
  }
 }
 return {breath,mirror,result,cascade,lanterns,clearFocus,frozen,tackle}
}
