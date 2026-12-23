// Presentation only. The engine has already scored these cells and paths.
function createPrizePaths({atCell,show,ticker,animate,cash,sample,motion,skipping,bet}){
 const $=id=>document.getElementById(id)
 const still=()=>skipping()||motion.matches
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
  const id=document.body.dataset.slot
  const f=r.frames.at(-1)
  if(!f.paid)return
  const light=pulse&&r.units>100&&!still()
  if(id==='dragon'){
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
 return {breath,mirror,result}
}
