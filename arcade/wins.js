// Explain recorded awards directly from the symbols counted by the engine.
// Paths are indexed lazily so a 6-reel win never needs a list of all ways.
const WinViews=(()=>{
 const element=(parent,tag,text,cls)=>{
  const el=document.createElement(tag)
  el.textContent=text
  if(cls)el.className=cls
  parent.append(el)
  return el
 }
 function ways(f,hit){
  const cols=[]
  for(const k of hit.cells)(cols[Math.floor(k/10)]??=[]).push(k)
  const sizes=cols.map(c=>c.length)
  const count=sizes.reduce((a,b)=>a*b,1)
  const unit=Math.round((hit.amount-(hit.extra||0))/count)
  function path(index){
   const cells=cols.map(col=>{
    const key=col[index%col.length]
    index=Math.floor(index/col.length)
    return key
   })
   const boost=hit.extra?2**cells.filter(k=>f.b[Math.floor(k/10)][k%10]===9).length:1
   return {cells,boost}
  }
  return {formula:sizes.join(' × ')+' = '+count+(count===1?' way':' ways'),cols,count,unit,path}
 }
 // Count combinations per multiplier without enumerating every way.
 // Keep one mixed-radix index per tier for the existing path explorer.
 function lanterns(f){
  if(!f.hits.some(h=>h.extra))return []
  const totals=new Map()
  f.hits.forEach((h,hit)=>{
   const {cols}=ways(f,h)
   let stride=1,tiers=new Map([[1,{count:1,index:0}]])
   for(const col of cols){
    const next=new Map()
    col.forEach((k,digit)=>{
     const multiplier=f.b[Math.floor(k/10)][k%10]===9?2:1
     for(const [prior,{count,index}] of tiers){
      const boost=prior*multiplier
      if(!next.has(boost))next.set(boost,{count:0,index:index+digit*stride})
      next.get(boost).count+=count
     }
    })
    stride*=col.length
    tiers=next
   }
   for(const [boost,{count,index}] of tiers){
    if(!totals.has(boost))totals.set(boost,{boost,count:0,hit,index})
    totals.get(boost).count+=count
   }
  })
  return [...totals.values()].sort((a,b)=>a.boost-b.boost)
 }
 // Walk only exposed edges, clockwise around each tile. Shared edges
 // disappear and any enclosed hole gets a separate loop.
 function circuit(cells){
  const occupied=new Set(cells),edges=[]
  for(const k of cells){
   const x=Math.floor(k/10),y=k%10
   if(!occupied.has(k-1))edges.push([x,y,x+1,y])
   if(!occupied.has(k+10))edges.push([x+1,y,x+1,y+1])
   if(!occupied.has(k+1))edges.push([x+1,y+1,x,y+1])
   if(!occupied.has(k-10))edges.push([x,y+1,x,y])
  }
  let d=''
  while(edges.length){
   const [a,b,x,y]=edges.pop()
   d+='M'+a+' '+b+'L'+x+' '+y
   let u=x,v=y
   while(u!==a||v!==b){
    const i=edges.findIndex(e=>e[0]===u&&e[1]===v)
    if(i<0)break
    const edge=edges.splice(i,1)[0]
    u=edge[2];v=edge[3]
    d+='L'+u+' '+v
   }
   d+='Z'
  }
  return d
 }
 function explorer(parent,board,f,hit,bet,cash,start=0){
  const model=ways(f,hit)
  const panel=element(parent,'div','','wayView')
  parent.prepend(panel)
  const base=element(panel,'div',model.formula+' · '+cash(model.unit*bet)+' each before boosts')
  if(!hit.extra)base.textContent=model.formula+' at '+cash(model.unit*bet)+' each'
  if(model.count===1){
   if(hit.extra)base.textContent+=' · '+model.path(0).boost+'×'
   return
  }
  const controls=element(panel,'div','')
  const prev=element(controls,'button','Prev')
  const line=element(controls,'span','')
  const next=element(controls,'button','Next')
  line.setAttribute('aria-live','polite')
  let index=start
  function draw(){
   const {cells,boost}=model.path(index)
   for(const [x,c] of [...board.children].entries())for(const [y,cell] of [...c.children].entries()){
    cell.classList.toggle('win',cells.includes(x*10+y))
   }
   line.textContent='Way '+(index+1)+'/'+model.count+(boost>1?' · '+boost+'×':'')+' · '+cash(model.unit*bet*boost)
  }
  prev.onclick=()=>{index=(index+model.count-1)%model.count;draw()}
  next.onclick=()=>{index=(index+1)%model.count;draw()}
  draw()
 }
 function steps(r,game,view,cash){
  const wrap=document.createElement('div')
  wrap.id='trail'
  wrap.setAttribute('aria-label','Jump to a step')
  for(const [i,f] of r.frames.entries()){
   const n=f.mode==='hold'||f.mode==='free'?i:i+1
   const tag=({
    storm:f.paid?'Drop '+n+(f.mult>1?' · '+f.mult+'×':''):'Final reels',sugar:f.paid?'Gear '+(f.mult||1):'Final reels',frost:i?'Free '+n:'Base',titan:i?'Smash':'Before',
    ember:i?'Respin '+n:'Base',heist:i?'After':'Before',disco:i?'Wheel':'Lines'
   })[game.id]||'Step '+n
   const value=f.mode==='hold'?Object.values(f.values).reduce((a,b)=>a+b,0):f.paid
   const label=value?cash(value*r.bet)+(f.mode==='hold'&&!f.paid?' locked':''):''
   const btn=element(wrap,'button',tag)
   if(label)element(btn,'span',label)
   btn.dataset.step=i
   btn.onclick=()=>view(i)
  }
  return wrap
 }
 function coinHistory(r,key,cash){
  const i=r.frames.findIndex(f=>f.values?.[key])
  if(i<0)return ''
  const f=r.frames[i],sum=Object.values(f.values).reduce((a,b)=>a+b,0)
  return (i?'Respin '+i:'Opening spin')+' · '+cash(f.values[key]*r.bet)+' coin · '+cash(sum*r.bet)+' locked then'
 }
 function coins(r,f,board,breakdown,cash,click){
  const readout=element(breakdown,'div','Select a coin to see when it arrived.','coinHistory')
  readout.setAttribute('role','status')
  breakdown.prepend(readout)
  for(const k of Object.keys(f.values)){
   const cell=board.children[Math.floor(k/10)].children[k%10]
   const button=element(cell,'button','','readCoin')
   button.setAttribute('aria-label','Trace '+cash(f.values[k]*r.bet)+' coin on reel '+(1+Math.floor(k/10)))
   cell.removeAttribute('role')
   button.onclick=()=>{
    click()
    for(const el of board.querySelectorAll('.readCoin'))el.setAttribute('aria-pressed',String(el===button))
    readout.textContent=coinHistory(r,k,cash)
   }
  }
 }
 function lines(game,r,board,breakdown,cash,click,makeDeck){
  const box=element(breakdown,'div','','linePicker')
  breakdown.prepend(box)
  const paths=element(box,'div','')
  const text=element(box,'div','Pick a line to trace the result.')
  text.setAttribute('role','status')
  const first=r.frames[0]
  const deck=makeDeck(first,box)
  const original=[...board.querySelectorAll('.win')]
  let picked=-1
  for(const [i,path] of Reels.lines(game).entries()){
   const hit=first.hits.find(h=>h.line===i+1)
   const button=element(paths,'button','')
   button.setAttribute('aria-label','Line '+(i+1)+' · '+cash((hit?.amount||0)*r.bet))
   button.classList.toggle('linePaid',!!hit)
   const coords=[...path].map((y,x)=>[2+x*10,3+y*9].join(',')).join(' ')
   button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="'+coords+'"/></svg>'+(i+1)
   button.onclick=()=>{
    click()
    picked=picked===i?-1:i
    for(const [n,b] of [...paths.children].entries())b.setAttribute('aria-pressed',String(n===picked))
    for(const [n,c] of [...deck.children].entries())c.classList.toggle('selectedChannel',n===picked)
    for(const [x,col] of [...board.children].entries())for(const [y,cell] of [...col.children].entries()){
     cell.classList.toggle('win',picked===-1?original.includes(cell):false)
     cell.classList.toggle('routeCell',picked===i&&+path[x]===y)
    }
    board.classList.toggle('hasWin',picked===-1&&!!original.length)
    text.textContent=picked===-1?'Pick a line to trace the result.':
     [...path].map((y,x)=>game.symbols[first.b[x][+y]]||'Wild').join(' · ')+' — '+(hit?'Line pays '+cash(hit.amount*r.bet):'No match')
   }
  }
 }
 return {ways,lanterns,circuit,explorer,steps,coinHistory,coins,lines}
})()
