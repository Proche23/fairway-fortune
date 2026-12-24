// Keep all amounts in cents, including the part paid before a bonus reload.
function recordRound(r,bet,bonus){
 if(!bonus||!state.receipt){
   state.receipt={stake:100*bet,carry:bonus?state.total:0,lines:0,twin:0,locks:0,gate:0,free:0}
 }
 const a=state.receipt
 const lines=r.hits.reduce((n,h)=>n+bet*h.rate,0)
 const locks=Temple.rowAwards.slice(r.count-r.promoted.length,r.count).reduce((n,v)=>n+v*bet,0)
 a.lines+=r.twin?lines/2:lines
 if(r.twin)a.twin+=lines/2
 a.locks+=locks
 a.gate+=r.win-lines-locks
 if(bonus)a.free++
 a.total=r.total
 a.pending=r.free
 a.last=r.capped?[]:r.hits.map(h=>({line:h.line,count:h.cells.length,amount:h.rate*bet}))
 a.lastWin=r.win
 a.doubled=r.twin
}
$('feature').onclick=()=>{
 stopAuto()
 unlock()
 bell(4)
 const a=state.receipt
 $('ledgerTitle').textContent=a?(a.pending?'Current':'Last')+' round'+(a.free?' · '+a.free+' free spin'+(a.free===1?'':'s')+' played':''):''
 $('lineReview').hidden=!a?.last?.length
 $('lineReview').open=false
 $('lineList').replaceChildren()
 if(a?.last?.length){
   $('lineReview').querySelector('summary').textContent='Last spin · '+money(a.lastWin)+(a.doubled?' · 2× lines':'')+' · Pin a paid line'
   for(const {line,count,amount} of a.last){
     const row=document.createElement('button')
     row.type='button'
     row.dataset.pin=String(line+1)
     row.setAttribute('aria-label','Pin line '+(line+1)+', '+count+' symbols, '+money(amount))
     row.setAttribute('aria-pressed',String($('frame').dataset.pinned===row.dataset.pin))
     row.innerHTML=lineMap(Temple.lines[line].slice(0,count))
     row.append('Line '+(line+1)+' · '+count+' symbols')
     const value=document.createElement('b')
     value.textContent=money(amount)
     row.append(value)
     row.onclick=()=>pinLine(a,line)
     $('lineList').append(row)
   }
 }
 const ledger=$('ledger')
 $('finalSpin')?.remove()
 ledger.textContent=a?'':'Play at the $'+state.bet+' bet to see its payout breakdown here.'
 if(a){
   for(const [label,value] of [['Bet',a.stake],['Earlier wins',a.carry],['Lines',a.lines],['Extra from 2× lines',a.twin],['Locked rows',a.locks],['Sun Gate top-up',a.gate],['Round total',a.total],['Net after bet',a.total-a.stake]]){
     if(!value&&!['Lines','Round total','Net after bet'].includes(label))continue
     const row=document.createElement('div')
     row.textContent=label
     const amount=document.createElement('b')
     amount.textContent=money(value)
     row.append(amount)
     ledger.append(row)
   }
   if(a.free&&!a.pending){
     const last=document.createElement('small')
     last.textContent='The round total includes '+money(a.lastWin)+' from the final free spin.'
     ledger.after(last)
     last.id='finalSpin'
   }
 }
 $('vault').showModal()
 $('vault').scrollTop=0
}
for(const btn of document.querySelectorAll('[data-scene]'))btn.onclick=()=>spectacle(btn.dataset.scene,true)
function spectacle(kind,preview=false){
 const scene=$('vision'),sun=kind==='sun'
 scene.className=kind
 $('omen').textContent=sun?'Sun Gate':'Twin guardians'
 scene.querySelector('strong').textContent=sun?'1,000×':'2× line wins'
 $('dismiss').textContent=preview?'Preview only · Close':'Continue'
 scene.showModal()
 drum(0)
 note(110,0,1,.24,'sine',55)
 const tones=sun?[0,2,4,7,9,11,14]:[0,4,7,9]
 tones.forEach((n,i)=>bell(n,.12*i))
 if(sun){drum(.48);drum(.72);note(147,.72,1.9,.15,'triangle')}
 return new Promise(resolve=>{
   const timer=setTimeout(()=>scene.close(),preview?4800:sun?3200:1350)
   scene.onclick=()=>scene.close()
   scene.onclose=()=>{clearTimeout(timer);resolve()}
 })
}
