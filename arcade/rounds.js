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
 function headline(g,f){
  if(f?.mode==='special')return [g.special.name,f.lit.length+' of 5 lit']
  switch(g.id){
   case 'titan':return ['1,024 ways',f?.mode==='smash'?f.label:'3+ reels from left']
   case 'storm':return ['8+ anywhere',f?.paid?'Drop pays '+factor(f)+'×':'Lightning up to 5×']
   case 'sugar':return ['5+ touching',f?.paid?'Gear '+factor(f)+' · '+factor(f)+'×':'Up to 5×']
   case 'tide':return ['10 lines',f?.label?collected(f)+' fish caught':'3+ from left']
   case 'ember':return f?.mode==='hold'?[collected(f)+' locked',f.label]:['10 lines','3+ from left']
   case 'heist':return ['10 lines',f?.mode==='mirror'?'Wilds mirrored':'3+ from either edge']
   case 'dragon':return [f?ways(f):'Changing reels','3+ reels from left']
   case 'frost':return f?.mode==='free'?[f.label,count(f,9)+' frozen']:['15 lines','3+ from left']
   case 'disco':return ['5 lines',f?.mode==='wheel'?'Wheel · '+f.paid/100+'×':'3 in a row']
   case 'crown':return ['15 lines',f?.label?'Treasure dive':'3+ from left']
  }
 }
 function title(g,f,i){
  if(f.mode==='special')return g.special.name+' · '+f.lit.length+' of 5'
  if(f.mode==='free')return f.label+' · '+count(f,9)+' frozen'
  if(f.mode==='hold')return 'Respin '+i+' · '+(f.paid?f.label:collected(f)+' locked')
  if(f.mode==='smash')return f.label+' · '+(f.reels.length>1?'Reels ':'Reel ')+f.reels.map(x=>x+1).join(' & ')
  if(f.mode==='wheel')return 'Wheel · '+f.paid/100+'×'
  if(g.type==='cluster'||g.type==='any')return f.paid?'Drop '+(i+1)+' · '+factor(f)+'×':'Final reels'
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
   case 'titan':return [last.mode==='smash'?last.label:'',last.paid?plural(matchingWays(last),'way'):''].filter(Boolean).join(' · ')
   case 'storm':
   case 'sugar':{
    if(!paid.length)return ''
    const high=Math.max(...paid.map(factor))
    return plural(paid.length,'drop')+(high>1?' · '+(g.id==='sugar'?'Turbo ':'Lightning ')+high+'×':'')
   }
   case 'tide':if(last.label)return linePart+(regular?'catch ':collected(last)+' fish · ')+money(totalCoins(last)*r.bet);break
   case 'ember':if(last.mode==='hold'||collected(last)===15)return collected(last)===15?'Full train · 25× extra':collected(last)+' coins collected';break
   case 'heist':{
    const doubled=last.hits.some(h=>h.double||h.label.includes('2×'))
    if(doubled)return 'Center wild · 2×'
    if(last.mode==='mirror')return 'Mirror vault'
    break
   }
   case 'dragon':if(last.paid)return plural(matchingWays(last),'way')+(last.hits.some(h=>h.extra)?' · Wild boost':'');break
   case 'frost':if(last.mode==='free')return '5 free spins · '+count(last,9)+' frozen';break
   case 'disco':if(last.mode==='wheel')return linePart+'Wheel '+money(last.paid*r.bet);break
   case 'crown':if(r.treasure)return linePart+(regular?'chest ':'Chest '+(r.treasure.index+1)+' · ')+money(r.treasure.prize*r.bet)
  }
  return hits===1?last.hits.find(h=>h.path).label.split(' · ')[0]:hits?plural(hits,'line'):''
 }
 return {headline,reason,title,count,factor,matchingWays,totalCoins}
})()
