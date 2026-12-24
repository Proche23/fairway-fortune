;(()=>{
 const $=id=>document.getElementById(id)
 const layout=$('layout'),wheel=RouletteWheel
 let bets=[],previous=[],spinning=false,lastCall=''
 const money=n=>'$'+n.toLocaleString('en-US',{maximumFractionDigits:2})
 const total=()=>bets.reduce((a,b)=>a+b.value,0)
 const numbers=[],spots=[]
 function info(head,line){
   $('result').querySelector('b').textContent=head
   $('result').querySelector('span').textContent=line
   $('betFeedback').textContent=head==='Bets open'?line:head+' · '+line
 }
 function update(){
   const max=Table.maxBet
   const reset=!spinning&&total()>max
   if(reset){
     bets=[];map.dialog.close()
     info('Max bet '+money(max),'Unplayed bets cleared')
     Table.cleared()
   }
   const sum=total()
   if(!reset&&!spinning)Table.say(lastCall||(sum===max?'Maximum reached. Spin or undo a chip.':
    sum?money(sum)+' on the table. The maximum is '+money(max)+'.':'Place your bets. Lines and crossings are in play.'))
   $('total').textContent=money(sum)
   $('neighbors').disabled=$('coverage').disabled=spinning
   $('spin').hidden=spinning
   $('skip').hidden=!spinning
   const backed=new Set(bets.flatMap(b=>b.el.covers))
   for(const n of numbers){
     n.classList.toggle('backed',backed.has(n))
     if(backed.has(n))n.setAttribute('aria-description','Covered by your bets')
     else n.removeAttribute('aria-description')
   }
   layout.dataset.count=backed.size
   if(!spinning&&bets.length)wheel.cover(numbers.flatMap((el,n)=>backed.has(el)?[n]:[]))
   else if(!spinning&&!layout.querySelector('.landed'))wheel.cover([])
   layout.classList.toggle('inPlay',spinning)
   if(!spinning)hint()
   $('spin').disabled=spinning||!sum||sum>Math.min(max,Table.cash())
   $('clear').disabled=$('undo').disabled=spinning||!sum
   const last=previous.reduce((s,b)=>s+b.value,0)
   Table.doubleButton(sum,last,spinning)
   $('repeat').disabled=spinning||sum>0||!last||last>Math.min(max,Table.cash())
   $('repeat').title=last>max?'Last bet exceeds your '+money(max)+' maximum':'Put back the last round’s chips'
   const amounts=new Map()
   for(const b of bets)amounts.set(b.el,(amounts.get(b.el)||0)+b.value)
   for(const el of spots){
     el.disabled=spinning
     const amount=amounts.get(el)||0
     if(el.amount===amount)continue
     el.amount=amount
     el.setAttribute('aria-label',el.description+(amount?', '+money(amount)+' placed':''))
     el.querySelector('i')?.remove()
     if(amount){
       const tag=document.createElement('i')
       tag.textContent=amount
       el.append(tag)
     }
   }
 }
 function place(items,doubling=false,message=''){
   if(spinning)return
   const extra=items.reduce((s,b)=>s+b.value,0)
   if(!Table.canAdd(total(),extra)){
     info('Max bet '+money(Table.maxBet),total()>=Table.maxBet?'Undo a chip or spin':'Choose a smaller chip')
     return
   }
   if(total()+extra>Table.cash()){
     info('Balance too low','Choose a smaller bet');return
   }
   layout.querySelector('.landed')?.classList.remove('landed')
   layout.classList.remove('profit')
   layout.querySelectorAll('.paidSpot').forEach(el=>el.classList.remove('paidSpot'))
   lastCall=''
   bets.push(...items)
   Table.click();update()
   info('Bets open',message||(doubling?'Doubled to '+money(total()):items.length===1?money(items[0].el.amount)+' on '+items[0].el.description:'Previous bets restored'))
 }
 function remove(el){
   if(spinning)return
   const i=bets.findLastIndex(b=>b.el===el)
   if(i<0)return
   const [chip]=bets.splice(i,1)
   Table.click();update();info(money(chip.value)+' removed',el.description)
 }
 function hint(){
   const count=Number(layout.dataset.count)||0
   $('hint').textContent=count?count+' of 37 covered · Gold marks your numbers':'Dots mark splits and crossings • Right-click to remove a chip'
 }
 function preview(el){
   if(spinning)el=null
   for(const n of numbers)n.classList.toggle('covered',!!el?.covers.includes(n))
   if(el)$('hint').textContent=el.description
   else hint()
 }
 // Boundary targets share the adjacent cell's grid area.
 function spot(label,style,x,y,values,w=1,h=1,name=label){
   const el=document.createElement('button')
   el.className=style
   el.textContent=label
   Object.entries({x,y,w,h}).forEach(([k,v])=>el.style.setProperty('--'+k,v))
   const multiplier=Fair.roulette(values.length)
   el.betName=values.length===1?'Straight '+label:
    values.length===6?'Six line '+values[0]+'–'+values.at(-1):String(name).replaceAll(' / ','/')
   el.description=name+' · '+(Number.isInteger(multiplier*100)?'':'≈')+Number((multiplier-1).toFixed(3))+' to 1'
   el.covers=values.map(n=>numbers[n]).filter(Boolean)
   el.onpointerenter=()=>preview(el)
   el.onpointerleave=()=>preview()
   el.onfocus=()=>{if(el.matches(':focus-visible'))preview(el)}
   el.onblur=()=>preview()
   Table.onUndo(el,()=>remove(el))
   el.ticket=value=>({el,value,match:n=>values.includes(n),multiplier})
   el.onclick=()=>place([el.ticket(Table.chip)])
   layout.append(el);spots.push(el)
   return el
 }
 const range=(start,count)=>Array.from({length:count},(_,i)=>start+i)
 const all=range(1,36)
 numbers[0]=spot('0','green zero',1,1,[0],1,3)
 for(const n of all)numbers[n]=spot(n,wheel.hue(n),2+Math.floor((n-1)/3),3-(n-1)%3,[n])
 numbers.forEach((el,n)=>{el.covers=[el];el.dataset.pocket=n})
 for(let r=1;r<=3;r++)spot('C'+r,'outside column',14,4-r,all.filter(n=>n%3===r%3),1,1,'Column '+r)
 function seam(type,x,y,values,axis){
   spot('','joint '+axis,x,y,values,1,1,type+' '+values.join(' / '))
 }
 for(let i=0;i<12;i++){
   const x=2+i,base=1+3*i
   for(let j=0;j<3;j++){
     const n=base+j,y=3-j
     seam('Split',x,y,[i?n-3:0,n],'vertical')
     if(j<2){
       seam('Split',x,y,[n,n+1],'horizontal')
       if(i)seam('Corner',x,y,[n-3,n-2,n,n+1],'cross')
       else seam('Trio',x,y,[0,n,n+1],'cross')
     }
   }
   spot(base+'–'+(base+2),'street',x,4,range(base,3),1,1,'Street '+base+'–'+(base+2))
   const start=i?base-3:0
   seam(i?'Six line':'First four',x,4,range(start,i?6:4),'cross line')
 }
 for(let i=0;i<3;i++)spot((1+12*i)+'–'+(12+12*i),'outside dozen',2+4*i,5,range(1+12*i,12),4)
 ;['1–18','Even','Red','Black','Odd','19–36'].forEach((label,i)=>{
   const match=[n=>n<=18,n=>!(n%2),n=>wheel.hue(n)==='red',n=>wheel.hue(n)==='black',n=>n%2,n=>n>=19][i]
   spot(label,(i===2?'red':i===3?'black':'outside')+' side',2+2*i,6,all.filter(match),2)
 })
 preview()
 Table.chips(Table.denominations,n=>{
   $('betFeedback').textContent=money(n)+' chip selected · Click the table to bet'
 })
 $('undo').onclick=()=>remove(bets.at(-1)?.el)
 $('clear').onclick=()=>{bets=[];Table.click();update();info('Bets open','Choose a chip, then click a bet')}
 $('repeat').onclick=()=>{if(!bets.length&&previous.length)place(previous)}
 $('doubleBet').onclick=()=>{
   if(bets.length)place(bets.slice(),true)
   else if(previous.length)place(previous.concat(previous),true)
 }
 const map=TableCoach.panel('betMap','Roulette bet map')
 const adjacent=TableCoach.panel('neighborPicker','Wheel neighbors')
 const {body:picker,dialog:neighborDialog}=adjacent
 const make=TableCoach.add
 make(picker,'div','Choose a center pocket. Preview one straight bet on each of three adjacent wheel numbers.','coachMeta')
 const choices=make(picker,'div','','neighborChoices')
 const ribbon=make(picker,'div','','neighborRibbon')
 const quote=make(picker,'div','','neighborQuote')
 quote.setAttribute('role','status')
 const confirm=make(picker,'button','','coachNext')
 confirm.id='addNeighbors'
 let selection=[]
 function markNeighbors(){
   numbers.forEach((cell,n)=>cell.classList.toggle('neighborPreview',selection.includes(n)))
 }
 function priceNeighbors(){
   const price=3*Table.chip,next=total()+price
   const blocked=next>Table.maxBet?'Above your '+money(Table.maxBet)+' limit':next>Table.cash()?'Above your balance':''
   quote.textContent='3 × '+money(Table.chip)+' · New total '+money(next)
   confirm.textContent=blocked||'Add three bets · '+money(price)
   confirm.disabled=!!blocked||selection.length!==3||spinning
 }
 function selectCenter(n){
   selection=n==null?[]:wheel.neighbors(n)
   markNeighbors()
   Array.from(choices.children).forEach((button,i)=>button.setAttribute('aria-pressed',n===i))
   ribbon.replaceChildren()
   if(!selection.length)ribbon.textContent='Select a number above'
   for(const pocket of selection)make(ribbon,'span',pocket,wheel.hue(pocket))
   priceNeighbors()
 }
 numbers.forEach((_,n)=>{
   const button=make(choices,'button',n,wheel.hue(n))
   button.dataset.center=n
   button.onclick=()=>selectCenter(n)
 })
 $('neighbors').onclick=()=>{
   if(spinning)return
   selectCenter(null)
   adjacent.show()
 }
 neighborDialog.onclose=()=>{selection=[];markNeighbors()}
 confirm.onclick=()=>{
   priceNeighbors()
   if(confirm.disabled||!neighborDialog.open)return
   const chip=Table.chip
   const items=selection.map(n=>numbers[n].ticket(chip))
   const summary=money(chip)+' each · '+selection.join(' / ')
   neighborDialog.close()
   place(items,false,summary)
 }
 $('coverage').onclick=()=>{
   if(spinning)return
   const {body}=map,{add}=TableCoach
   const sample=!bets.length
   const stake=sample?1:total()
   // Use the same pocket predicates as settlement. Leave cent rounding to the actual spin.
   const placed=sample?[{value:1,match:n=>wheel.hue(n)==='red',multiplier:Fair.roulette(18),el:{description:'Red'}}]:bets
   const pockets=numbers.map((_,n)=>{
     const hits=placed.filter(b=>b.match(n))
     const paid=hits.reduce((s,b)=>s+b.value*b.multiplier,0)
     const net=Math.abs(paid-stake)<1e-8?0:paid-stake
     return {n,hits,paid,net}
   })
   const profit=pockets.filter(p=>p.net>0).length
   const covered=pockets.filter(p=>p.hits.length).length
   const signed=n=>n>0?'+'+money(n):n<0?'−'+money(-n):money(0)
   body.replaceChildren()
   const meta=add(body,'div','','coachMeta')
   add(meta,'strong',sample?'Example · $1 on red':money(stake)+' staked')
   add(meta,'span',covered+' covered · '+profit+' profitable')
   const grid=add(body,'div','','pocketMap')
   const readout=add(body,'div','','pocketReadout')
   readout.setAttribute('aria-live','polite')
   function previewPocket(pocket){
     for(const cell of grid.children)cell.setAttribute('aria-pressed',cell===grid.children[pocket.n])
     readout.replaceChildren()
     const net=add(readout,'div','','coachLine')
     add(net,'strong',pocket.n+' '+wheel.hue(pocket.n)+' · '+money(pocket.paid)+' returned')
     add(net,'strong',signed(pocket.net)+' net',pocket.net>0?'coachGood':pocket.net<0?'coachBad':'')
     const matches=[...new Set(pocket.hits.map(b=>b.el.description.split(' · ')[0]))]
     add(readout,'div',matches.length?'Hits '+matches.join(', '):'No chips cover this pocket.')
   }
   for(const p of pockets){
     const b=add(grid,'button',String(p.n),wheel.hue(p.n))
     b.dataset.result=p.net>0?'gain':p.net===0?'even':p.hits.length?'partial':'miss'
     b.setAttribute('aria-label',p.n+', '+wheel.hue(p.n)+', '+signed(p.net)+' net')
     b.onclick=()=>previewPocket(p)
   }
   previewPocket(pockets.reduce((best,p)=>p.net>best.net?p:best))
   add(body,'p','Select any pocket. + marks a profit, − a partial loss and = an even return. Each pocket has a 1 in 37 chance. Amounts are rounded.','coachNote')
   map.show()
 }
 addEventListener('balancechange',()=>{
   update()
   if(neighborDialog.open)priceNeighbors()
   if(!spinning&&total()>Table.cash())info('Balance changed','Reduce your bets to spin')
 })
 function tick(p){
   const ctx=Table.audio()
   if(!ctx)return
   const t=ctx.currentTime
   for(const hz of [360,1140,2440]){
     const osc=ctx.createOscillator(),g=ctx.createGain()
     osc.frequency.value=hz*(1.1-.45*p+Math.random()*.15)
     g.gain.setValueAtTime((p>.62?.046:.016)*580/hz,t)
     g.gain.exponentialRampToValueAtTime(.0001,t+.032)
     osc.connect(g).connect(Table.output);osc.start();osc.stop(t+.035)
   }
 }
 function roll(seconds){
   const c=Table.audio()
   if(!c||!Table.animate)return
   const b=c.createBuffer(1,Math.ceil(c.sampleRate*seconds),c.sampleRate),a=b.getChannelData(0)
   for(let i=0;i<a.length;i++)a[i]=(Math.random()-.5)*(.7+.3*Math.cos(i*.017))
   const src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain(),t=c.currentTime
   src.buffer=b;filter.type='bandpass';filter.Q.value=3
   filter.frequency.setValueAtTime(1800,t);filter.frequency.exponentialRampToValueAtTime(250,t+seconds)
   gain.gain.setValueAtTime(.01,t);gain.gain.linearRampToValueAtTime(.16,t+.11);gain.gain.exponentialRampToValueAtTime(.005,t+seconds)
   src.connect(filter).connect(gain).connect(Table.output);src.start();return src
 }
 $('spin').onclick=async()=>{
   const stake=total()
   if(spinning||!stake)return
   if(stake>Table.maxBet){update();return}
   if(!Table.pay(stake)){
     update();info('Balance changed','Reduce your bets to spin');return
   }
   spinning=true;Table.lock(true);preview();update();info('No more bets','Wheel spinning…')
   Table.say('No more bets. The ball is in play.')
   const n=Math.floor(Math.random()*37)
   const payout=Fair.cents(100*bets.reduce((s,b)=>s+(b.match(n)?b.value*b.multiplier:0),0))/100
   let settled=false
   function settle(){
     if(!settled&&payout)Table.credit(payout)
     settled=true
   }
   addEventListener("pagehide",settle,{once:true})
   await wheel.spin(n,tick,roll)
   removeEventListener("pagehide",settle)
   settle()
   tick(1)
   const history=$('history'),badge=document.createElement('span')
   badge.className=wheel.hue(n);badge.textContent=n
   history.prepend(badge)
   if(history.children.length>7)history.lastChild.remove()
   numbers[n].classList.add('landed')
   for(const b of bets)if(b.match(n))b.el.classList.add('paidSpot')
   const net=payout-stake
   layout.classList.toggle('profit',net>0)
   info(n+' '+wheel.hue(n),'Bet '+money(stake)+' · Returned '+money(payout))
   const paid=layout.querySelectorAll('.paidSpot')
   const count=new Set(bets.map(b=>b.el)).size
   const winners=paid.length===1?paid[0].betName+' paid':paid.length?paid.length+' spots paid':count===1?bets[0].el.betName+' missed':'No hits'
   const hits=count>1&&paid.length?' · '+paid.length+' of '+count+' hit':''
   const delta=net>0?'+'+money(net):net<0?'−'+money(-net):'Even'
   const detail=count>1&&!paid.length?'0 of '+count+' hit':winners+hits
   lastCall=n+' '+wheel.hue(n)+' · '+detail+' · '+(net?'Net '+delta:delta)
   $('betFeedback').textContent=lastCall
   previous=bets;bets=[];spinning=false;Table.lock(false);update()
   $('hint').textContent=n+' '+wheel.hue(n)+(payout?' · Winning spots marked in gold':' · No bets covered this number')
   if(net>0)Table.win(net,net>=stake*5)
 }
 update()
})()




