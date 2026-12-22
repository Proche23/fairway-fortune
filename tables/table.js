const Table=(()=>{
 const state={muted:false,volume:50}
 const head=document.createElement('header')
 head.className='table-header'
 head.innerHTML=`<a href="../index.html#tables" aria-label="Back to Game Hub">‹ Hub</a>
 <div class="brand">${document.body.dataset.game}</div>
 <div class="purse"><small>Play balance</small><b></b></div>
 <button class="speaker"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 9H7L12 5V19L7 15H3Z"/><path/></svg></button>
 <input type="range" aria-label="Volume" min="0" max="100">
 <button>Rules</button>`
 document.body.prepend(head)
 const balance=head.querySelector('b'),speaker=head.querySelector('button'),slider=head.querySelector('input')
 const rules=document.querySelector('#rules')
 rules.insertAdjacentHTML('afterbegin','<button class="dismiss">Close</button>')
 rules.querySelector('.dismiss').onclick=()=>rules.close()
 head.lastElementChild.onclick=()=>rules.showModal()
 const currency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
 function render(){balance.textContent=currency.format(state.cash/100)}
 function refresh(){Bank.sync('tables',state);render();dispatchEvent(new Event('balancechange'))}
 Bank.connect('tables',state,refresh)
 render()
 function change(amount,sign){
   const cents=Math.round(amount*100)
   Bank.sync('tables',state)
   if(!Number.isSafeInteger(cents)||cents<0||state.cash+cents*sign<0)return false
   state.cash+=cents*sign
   Bank.commit(state);render();return true
 }
 let ctx,output
 function sound(){
   const off=state.muted||!state.volume
   speaker.title=off?'Enable sound':'Mute sound'
   speaker.setAttribute('aria-label',speaker.title)
   speaker.querySelector('path:last-child').setAttribute('d',off?'M16 10l5 5m0-5l-5 5':'M16 8q4 4 0 8M19 5q7 7 0 14')
   slider.value=state.volume
   if(output)output.gain.setTargetAtTime(off?0:state.volume/100,ctx.currentTime,.012)
 }
 sound()
 speaker.onclick=()=>{state.muted=!(state.muted||!state.volume);state.volume||=50;Bank.sound(state);sound();click()}
 slider.oninput=()=>{state.volume=+slider.value;state.muted=!state.volume;Bank.sound(state);sound()}
 slider.onchange=()=>click()
 function audio(){
   if(state.muted||!state.volume||!window.AudioContext)return null
   if(!ctx){
     ctx=new AudioContext()
     output=ctx.createGain();output.gain.value=state.volume/100
     output.connect(ctx.destination)
   }
   if(ctx.state==='suspended')ctx.resume()
   return ctx
 }
 function note(freq,delay,length,level,type='sine'){
   const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain()
   o.type=type;o.frequency.value=freq
   g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(level,t+.002)
   g.gain.exponentialRampToValueAtTime(.0001,t+length)
   o.connect(g).connect(output);o.start(t);o.stop(t+length)
 }
 function click(){
   if(!audio())return
   const f=950+Math.random()*160
   note(f,0,.047,.22,'triangle');note(f*2.51,.012,.055,.1);note(f*.42,.015,.04,.22)
 }
 function chips(values,callback){
   const tray=document.querySelector('#chips')
   tray.replaceChildren()
   values.forEach((v,i)=>{
     const b=document.createElement('button')
     b.type='button';b.style.setProperty('--ink',['#42607a','#b5213c','#1859ac','#087452','#271e36'][i%5])
     b.innerHTML='<span>$'+v+'</span>'
     const additive=tray.hasAttribute('data-additive')
     if(!additive)b.setAttribute('aria-pressed',i===0)
     else b.setAttribute('aria-label','Add $'+v)
     b.onclick=()=>{
       if(!additive)for(const item of tray.children)item.setAttribute('aria-pressed',item===b)
       click();callback(v)
     }
     tray.append(b)
   })
 }
 function win(profit,big=false){
   if(!(profit>0))return
   if(audio()){
     const scale=big?[0,4,7,12,16,19,24]:[[0,7,12,16],[4,7,14,19],[0,9,12,19]][Math.floor(Math.random()*3)]
     scale.forEach((n,i)=>{
       const f=392*2**(n/12),t=i*.066
       note(f,t,.7,.13);note(f*2.01,t,.25,.033);note(f/2,t,.45,.07,'triangle')
     })
     if(big)[196,294,392,494].forEach(f=>note(f,.38,1.4,.07))
   }
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
   balance.animate([{color:'#fff',textShadow:'0 0 16px #ffca51'},{color:'#ffda8b',offset:.68},{}],{duration:1050})
   const layer=document.createElement('div')
   layer.style.cssText='position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:999'
   document.body.append(layer)
   if(big){
     layer.animate([{boxShadow:'inset 0 0 0 transparent'},{boxShadow:'inset 0 0 60px #ffd66d88',offset:.22},{boxShadow:'inset 0 0 0 transparent'}],1100)
     const award=document.createElement('div')
     award.textContent='+'+currency.format(profit)
     award.style.cssText='position:absolute;top:11%;width:100%;text-align:center;font:clamp(42px,7vw,84px) Club;color:#fff2b5;text-shadow:0 3px 0 #864309,0 5px 7px #1a1007,0 0 22px #fba92a'
     layer.append(award)
     award.animate([{opacity:0,transform:'translateY(25px) scale(.5)'},{opacity:1,transform:'scale(1.12)',offset:.19},{transform:'scale(1)',opacity:1,offset:.34},{transform:'scale(1)',opacity:1,offset:.75},{opacity:0,transform:'translateY(-50px) scale(.75)'}],{duration:1450,fill:'both'})
   }
   for(let i=0;i<(big?100:36);i++){
     const p=document.createElement('i'),side=i%2,dx=(side?-1:1)*(5+Math.random()*62),dy=25+Math.random()*(big?68:40)
     p.style.cssText=`position:absolute;bottom:5%;left:${side?98:2}%;width:10px;height:${i%3?6:10}px;border-radius:${i%3?1:50}%;background:linear-gradient(135deg,#fffbe6,#ffc549 60%,#cb740b);box-shadow:0 0 6px #ffe38988`
     layer.append(p)
     p.animate(Array.from({length:21},(_,j)=>{
       const t=j/20
       return {transform:`translate(${dx*t}vw,${dy*4*t*(t-1)}vh) rotate(${t*800}deg) rotateY(${t*1300}deg)`,opacity:Math.min(1,4*(1-t))}
     }),{duration:750+dy*9,delay:Math.random()*180,fill:'both'})
   }
   setTimeout(()=>layer.remove(),1900)
 }
 return {cash:()=>Bank.read()/100,pay:v=>change(v,-1),credit:v=>change(v,1),audio,get output(){return output},click,chips,win,
 lock:disabled=>document.querySelectorAll('#chips button').forEach(b=>b.disabled=disabled)}
})()

