;(()=>{
 const $=id=>document.getElementById(id)
 const layout=$('layout'), wheel=RouletteWheel
 let value=1,bets=[],previous=[],spinning=false
 const money=n=>'$'+n.toLocaleString('en-US',{maximumFractionDigits:2})
 const total=()=>bets.reduce((a,b)=>a+b.value,0)
 function info(head,line){
   $('result').querySelector('b').textContent=head
   $('result').querySelector('span').textContent=line
 }
 function update(){
   const sum=total()
   $('total').textContent=money(sum)
   $('spin').disabled=spinning||!sum||sum>Table.cash()
   $('clear').disabled=$('undo').disabled=spinning||!sum
   $('repeat').disabled=spinning||sum>0||!previous.length
   for(const el of layout.children){
     el.disabled=spinning
     el.querySelector('i')?.remove()
     const amount=bets.reduce((s,b)=>b.el===el?s+b.value:s,0)
     if(amount){
       const tag=document.createElement('i')
       tag.textContent=amount
       el.append(tag)
     }
   }
 }
 function place(items){
   if(spinning)return
   if(total()+items.reduce((s,b)=>s+b.value,0)>Table.cash()){
     info('Balance too low','Choose a smaller bet');return
   }
   layout.querySelector('.landed')?.classList.remove('landed')
   bets.push(...items)
   Table.click();update()
   info('Bets open','Add chips or spin the wheel')
 }
 function spot(label,style,multiplier,match){
   const el=document.createElement('button')
   el.className=style
   el.textContent=label
   el.onclick=()=>place([{el,value,match,multiplier}])
   layout.append(el)
   return el
 }
 const straight=n=>spot(n,wheel.hue(n)+(n?'':' zero'),36,x=>x===n)
 const numbers=[straight(0)]
 for(let r=3;r>=1;r--){
   for(let i=0;i<12;i++)numbers[3*i+r]=straight(3*i+r)
   const col=spot('2:1','outside column c'+r,3,x=>x&&x%3===r%3)
   col.setAttribute('aria-label','Column starting at '+r+' pays 2 to 1')
 }
 for(let i=0;i<3;i++)spot((1+12*i)+'–'+(12+12*i),'outside dozen'+(i===1?'':' wide'),3,x=>Math.ceil(x/12)===i+1)
 spot('1–18','outside side edge',2,x=>x&&x<=18)
 spot('Even','outside side',2,x=>x&&!(x%2))
 spot('Red','red side',2,x=>wheel.hue(x)==='red')
 spot('Black','black side',2,x=>wheel.hue(x)==='black')
 spot('Odd','outside side',2,x=>x%2)
 spot('19–36','outside side edge',2,x=>x>18)
 Table.chips([1,5,10,25,100],n=>value=n)
 $('undo').onclick=()=>{bets.pop();Table.click();update();info('Bets open','Last chip removed')}
 $('clear').onclick=()=>{bets=[];Table.click();update();info('Bets open','Choose a chip, then tap a bet')}
 $('repeat').onclick=()=>place(previous)
 addEventListener('balancechange',()=>{
   update()
   if(!spinning&&total()>Table.cash())info('Balance changed','Reduce your bets to spin')
 })
 function tick(p){
   const ctx=Table.audio()
   if(!ctx)return
   const t=ctx.currentTime
   for(const hz of [580,1490,3690]){
     const osc=ctx.createOscillator(),g=ctx.createGain()
     osc.frequency.value=hz*(1.1-.45*p+Math.random()*.15)
     g.gain.setValueAtTime((p>.62?.067:.034)*580/hz,t)
     g.gain.exponentialRampToValueAtTime(.0001,t+.032)
     osc.connect(g).connect(Table.output);osc.start();osc.stop(t+.035)
   }
 }
 function roll(){
   const c=Table.audio()
   if(!c||matchMedia('(prefers-reduced-motion: reduce)').matches)return
   const b=c.createBuffer(1,c.sampleRate*4,c.sampleRate),a=b.getChannelData(0)
   for(let i=0;i<a.length;i++)a[i]=(Math.random()-.5)*(.7+.3*Math.cos(i*.017))
   const src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain(),t=c.currentTime
   src.buffer=b;filter.type='bandpass';filter.Q.value=3
   filter.frequency.setValueAtTime(1800,t);filter.frequency.exponentialRampToValueAtTime(250,t+3.5)
   gain.gain.setValueAtTime(.01,t);gain.gain.linearRampToValueAtTime(.26,t+.14);gain.gain.exponentialRampToValueAtTime(.005,t+3.55)
   src.connect(filter).connect(gain).connect(Table.output);src.start()
 }
 $('spin').onclick=async()=>{
   const stake=total()
   if(spinning||!stake||!Table.pay(stake))return
   spinning=true;Table.lock(true);update();info('No more bets','Wheel spinning…')
   const n=Math.floor(Math.random()*37)
   const payout=bets.reduce((s,b)=>s+(b.match(n)?b.value*b.multiplier:0),0)
   let settled=false
   function settle(){
     if(!settled&&payout)Table.credit(payout)
     settled=true
   }
   addEventListener("pagehide",settle,{once:true})
   roll()
   await wheel.spin(n,tick)
   removeEventListener("pagehide",settle)
   settle()
   tick(1)
   const history=$('history'),badge=document.createElement('span')
   badge.className=wheel.hue(n);badge.textContent=n
   history.prepend(badge)
   if(history.children.length>7)history.lastChild.remove()
   numbers[n].classList.add('landed')
   const net=payout-stake
   info(n+' '+wheel.hue(n),net>0?'Won +'+money(net):net<0?'Lost −'+money(-net):'Even • Bet returned')
   previous=bets;bets=[];spinning=false;Table.lock(false);update()
   if(net>0)Table.win(net,net>=stake*5)
 }
 update()
})()

