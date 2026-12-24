// Derive the display from the recorded result, including rounds saved before
// the visual review was added. Nothing in this module makes a draw or pays a bet.
const ArcadeReport=(()=>{
 const count=(f,v)=>f.b.flat().filter(s=>s===v).length
 const plural=(n,word)=>n+' '+word+(n===1?'':'s')
 const ways=f=>f.b.reduce((a,c)=>a*c.length,1).toLocaleString('en-US')+' ways'
 const matchingWays=f=>f.hits.reduce((n,h)=>n+(h.ways||Number(h.label.match(/(\d+) way/)?.[1]||0)),0)
 const factor=f=>f.mult||Number(f.label?.match(/(\d+)×/)?.[1]||1)
 const collected=f=>Object.keys(f.values||{}).length
 const totalCoins=f=>Object.values(f.values||{}).reduce((a,b)=>a+b,0)
 const lines=f=>f.hits.filter(h=>h.path)
 const symbol=(g,f,h)=>g.symbols[f.b[0][h.cells[0]%10]]
 const double=h=>h.double??h.label.includes('2×')
 const route=h=>h.line||Number(h.label.match(/Line (\d+)/)?.[1])
 function routes(f){
  const paid=lines(f)
  return paid.length<=4&&paid.every(route)?'Lines '+paid.map(route).join(', '):plural(paid.length,'line')
 }
 // Counts come from scored cells, excluding unrelated symbols on the same reel.
 function reelCounts(f){
  if(f.hits.length!==1||matchingWays(f)<2)return ''
  const counts=f.b.map((_,x)=>f.hits[0].cells.filter(k=>Math.floor(k/10)===x).length).filter(Boolean)
  return counts.join('×')+' = '+matchingWays(f)
 }
 function cascades(g,r){
  const hits=r.frames.flatMap(f=>f.hits)
  const tiles=hits.reduce((sum,h)=>sum+h.cells.length,0)
  if(g.id==='storm'&&hits.length===1)return hits[0].label.split(' · ')[0]
  return plural(hits.length,'group')+' · '+tiles+' tiles'
 }
 const smashed=f=>(f.reels.length>1?'Reels ':'Reel ')+f.reels.map(x=>x+1).join(' & ')
 const stageName=(g,f,i)=>g.id==='sugar'?'Gear '+factor(f):'Drop '+(i+1)
 function headline(g,f){
  if(f?.mode==='special')return [g.special.name,f.lit.length+' of 5 lit']
  switch(g.id){
   case 'titan':return ['1,024 ways',f?.mode==='smash'?f.label:(f&&reelCounts(f))||'3+ reels from left']
   case 'storm':return ['8+ anywhere',f?.paid?'Drop pays '+factor(f)+'×':'Lightning up to 5×']
   case 'sugar':return ['5+ touching',f?.paid?'Gear '+factor(f)+' · '+factor(f)+'×':'Up to 5×']
   case 'tide':return ['10 lines',f?.label?collected(f)+' fish caught':f&&collected(f)?'No captain':'3+ from left']
   case 'ember':return f?.mode==='hold'?[collected(f)+' locked',f.label]:['10 lines',f?(count(f,10)>=4?'Gold rush':count(f,10)+' of 4 coins'):'3+ from left']
   case 'heist':return ['10 lines',f?.mode==='mirror'?'Wilds mirrored':'3+ from either edge']
   case 'dragon':return [f?ways(f)+' possible':'Changing reels','3+ reels from left']
   case 'frost':return f?.mode==='free'?[f.label,count(f,9)+' frozen']:['15 lines',f&&count(f,11)?'3 FREE = 5 spins':'3+ from left']
   case 'disco':return ['5 lines',f?.mode==='wheel'?'Wheel · '+f.paid/100+'×':'Rows + diagonals']
   case 'crown':return ['15 lines',f?.label?'Treasure dive':'3+ from left']
  }
 }
 function title(g,f,i){
  if(f.mode==='special')return g.special.name+' · '+f.lit.length+' of 5'
  if(f.mode==='free')return f.label+' · '+count(f,9)+' frozen'
  if(f.mode==='hold')return 'Respin '+i+' · '+(f.paid?f.label:collected(f)+' locked')
  if(f.mode==='smash')return f.label+' · '+smashed(f)
  if(f.mode==='wheel')return 'Wheel · '+f.paid/100+'×'
  if(g.type==='cluster'||g.type==='any')return f.paid?stageName(g,f,i)+' · '+factor(f)+'×':'Final reels'
  if(g.id==='dragon')return f.b.map(col=>col.length).join(' × ')+' = '+ways(f)
  if(f.mode==='mirror')return 'Mirror vault · '+f.targets.length+(f.targets.length===1?' copy':' copies')
  return f.label||'Opening spin'
 }
 function reason(g,r,money){
  const last=r.frames.at(-1),paid=r.frames.filter(f=>f.paid)
  if(last.mode==='special')return title(g,last)
  const hits=lines(last).length
  const regular=r.frames[0].hits.reduce((v,h)=>v+(h.path?h.amount:0),0)
  const linePart=regular?'Lines '+money(regular*r.bet)+' + ':''
  switch(g.id){
   case 'titan':{
    if(last.mode==='smash')return [smashed(last)+' smashed',last.paid?plural(matchingWays(last),'way'):''].filter(Boolean).join(' · ')
    if(last.hits.length===1)return last.hits[0].label
    return last.paid?plural(matchingWays(last),'way'):''
   }
   case 'storm':{
    const strikes=paid.filter(f=>factor(f)>1)
    if(!strikes.length)return paid.length?plural(paid.length,'drop'):''
    if(strikes.length<paid.length){
     const bolts=strikes.reduce((sum,f)=>sum+f.paid,0)
     return plural(paid.length-strikes.length,'drop')+' '+money((r.units-bolts)*r.bet)+' + '+plural(strikes.length,'strike')+' '+money(bolts*r.bet)
    }
    if(strikes.length>1)return plural(strikes.length,'strike')+' · Peak '+Math.max(...strikes.map(factor))+'×'
    const f=strikes[0]
    return 'Drop '+(r.frames.indexOf(f)+1)+(factor(f)===2?' doubled to ':' ×'+factor(f)+' paid ')+money(f.paid*r.bet)
   }
   case 'sugar':return paid.length?plural(paid.length,'cascade')+' · Gear '+Math.max(...paid.map(factor)):''
   case 'tide':if(last.label)return linePart+(regular?'catch ':collected(last)+' fish · ')+money(totalCoins(last)*r.bet);break
   case 'ember':
    if(last.mode==='hold'||collected(last)===15)return collected(last)===15?'Full train · 25× extra':collected(last)+' coins collected'
    if(hits)return hits===1?lines(last)[0].label:routes(last)
    break
   case 'heist':{
    const doubled=lines(last).filter(double).length
    if(doubled)return (last.mode==='mirror'?'Mirror · ':'')+'Center wild · '+doubled+' of '+hits+' at 2×'
    if(last.mode==='mirror')return 'Mirror · '+(hits?plural(hits,'line'):'No match')
    break
   }
   case 'dragon':{
    const extra=last.hits.reduce((n,h)=>n+(h.extra||0),0)
    return last.paid?plural(matchingWays(last),'paid way')+(extra?' · Base '+money((last.paid-extra)*r.bet):''):''
   }
   case 'frost':if(last.mode==='free')return '5 free spins complete';break
   case 'disco':{
    if(last.mode==='wheel')return linePart+'Wheel '+money(last.paid*r.bet)
    const paidLines=lines(last)
    const names=[...new Set(paidLines.map(h=>symbol(g,last,h)))]
    if(names.length===1&&paidLines.every(h=>h.line))return names[0]+' · '+(hits===1?'Line ':'Lines ')+paidLines.map(h=>h.line).join(', ')
    if(hits)return (names.length===2?names.join(' + ')+' · ':'')+plural(hits,'line')
    break
   }
   case 'crown':{
    if(r.treasure)return linePart+'Dive pick '+money(r.treasure.prize*r.bet)
    if(hits===1&&symbol(g,last,lines(last)[0])==='Chest')return lines(last)[0].label.split(' · ')[0]+' · Chest'
    if(hits>1)return routes(last)
    break
   }
  }
  return hits===1?last.hits.find(h=>h.path).label.split(' · ')[0]:hits?plural(hits,'line'):''
 }
 return {headline,reason,title,count,factor,matchingWays,totalCoins,stageName,cascades,double,route}
})()
