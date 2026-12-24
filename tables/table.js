const Table=(()=>{
 const state={muted:false,volume:50}
 const head=document.createElement('header')
 head.className='table-header'
 head.innerHTML=`<a href="../index.html?v=councilpc#tables" aria-label="Back to Game Hub">‹ Hub</a>
 <div class="table-title"><div class="brand">${document.body.dataset.game}</div><span id="tableMax" role="status"></span></div>
 <div class="purse"><small>Play balance</small><b></b></div>
 <button class="speaker"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 9H7L12 5V19L7 15H3Z"/><path/></svg></button>
 <input type="range" aria-label="Volume" min="0" max="100">
 <button>Rules</button>`
 document.body.prepend(head)
 const balance=head.querySelector('b'),speaker=head.querySelector('button'),slider=head.querySelector('input')
 const rules=document.querySelector('#rules')
 const limitNote=document.createElement('p')
 rules.querySelector('h2').after(limitNote)
 const maxLabel=head.querySelector('#tableMax')
 const tray=document.querySelector('#chips')
 const additive=tray.hasAttribute('data-additive')
 const denominations=Object.freeze([1,5,10,25,100,500])
 let maxShown,locked=false,selected=1
 function lock(disabled){
   locked=disabled
   for(const button of tray.children){
     const value=Number(button.dataset.value)
     const over=value>maxShown
     button.hidden=over
     button.disabled=locked||over
     button.classList.toggle('above-limit',over)
     button.title=over?'Over the current $'+maxShown+' maximum':''
     if(!additive)button.setAttribute('aria-pressed',value===selected)
   }
 }
 function syncLimit(){
   const max=Bank.tableMaxBet()
   if(maxShown===max)return false
   maxShown=max
   tray.classList.toggle('high',max>=500)
   if(selected>max)selected=1
   maxLabel.textContent='Max bet $'+max
   limitNote.textContent='Your current maximum is $'+max+
    (document.body.dataset.game==='Blackjack'?' on the opening bet. Doubles and splits can take the total higher.':
     document.body.dataset.game==='Craps'?' across new bets and chips already in play. You can always roll to settle existing bets.':
     ' in total for each round.')
   lock(locked)
   return true
 }
 function checkLevel(){
   if(syncLimit())dispatchEvent(new Event('balancechange'))
 }
 syncLimit()
 function canAdd(current,amount){
   const max=Bank.tableMaxBet()
   if(current+amount<=max)return true
   say('Max bet $'+max+'. '+(current<max?'Choose a chip of $'+(max-current)+' or less.':'No room for another chip.'))
   return false
 }
 function doubleButton(current,last,busy){
   const button=document.getElementById('doubleBet')
   const amount=2*(current||last)
   const reason=!amount?'Place a bet first':amount>maxShown?'Above the table limit':amount>Bank.read()/100?'Above your balance':''
   button.disabled=busy||!!reason
   button.title=reason||'Double '+(current?'these bets':'the last round')+' to $'+amount.toLocaleString('en-US')
   button.setAttribute('aria-description',button.title)
 }
 function cleared(){
   say('Max bet $'+Bank.tableMaxBet()+'. Unplayed bets above the limit were cleared.')
 }
 rules.insertAdjacentHTML('afterbegin','<button class="dismiss">Close</button>')
 rules.querySelector('.dismiss').onclick=()=>rules.close()
 head.lastElementChild.onclick=()=>rules.showModal()
 const currency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
 function render(){balance.textContent=currency.format(state.cash/100);syncLimit()}
 function refresh(){Bank.sync('tables',state);render();dispatchEvent(new Event('balancechange'))}
 Bank.connect('tables',state,refresh)
 addEventListener('pageshow',checkLevel)
 addEventListener('balancechange',syncLimit)
 render()
 function change(amount,sign){
   const cents=Math.round(amount*100)
   Bank.sync('tables',state)
   if(!Number.isSafeInteger(cents)||cents<0||state.cash+cents*sign<0)return false
   state.cash+=cents*sign
   Bank.commit(state);render();return true
 }
 let ctx,output,audioSerial=0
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
 slider.onchange=()=>{sparks(slider,'ui');click()}
 function audio(){
   if(state.muted||!state.volume||!window.AudioContext)return null
   audioSerial++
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
 const hosts=['Naomi','Ruby','Mei','Sofia','Brooke']
 const bar=document.createElement('aside')
 bar.className='dealer-bar'
 bar.innerHTML='<button class="dealer" aria-haspopup="dialog"><span class="portrait"></span><span><small>Dealer ▾</small><b></b></span></button><span class="call"></span><button class="fast" hidden>Skip</button>'
 head.after(bar)
 const picker=document.createElement('dialog')
 picker.id='dealers'
 picker.setAttribute('aria-label','Choose your dealer')
 picker.innerHTML='<form method="dialog"><button>Close</button></form><h2>Choose your dealer</h2><div></div><p>A random dealer greets you each time you open a table.</p><label><input type="checkbox" id="showDealer"> Show dealer animations</label>'
 document.body.append(picker)
 const motion=picker.querySelector('#showDealer')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const motionKey='slotHub.dealerMotion'
 let preference
 try{preference=localStorage.getItem(motionKey)}catch{}
 function syncMotion(){motion.checked=preference==null?!reduced.matches:preference==='on'}
 syncMotion()
 reduced.addEventListener('change',syncMotion)
 motion.onchange=()=>{
   preference=motion.checked?'on':'off'
   try{localStorage.setItem(motionKey,preference)}catch{}
 }
 const fast=bar.querySelector('.fast')
 function skip(fn){
   fast.hidden=!fn
   fast.onclick=fn
 }
 function host(i){
   document.body.style.setProperty('--pos',i*25+'%')
   bar.querySelector('b').textContent=hosts[i]
   picker.querySelectorAll('[data-host]').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
   picker.close()
 }
 hosts.forEach((name,i)=>{
   const b=document.createElement('button')
   b.dataset.host=i
   b.innerHTML='<span class="portrait" style="--pos:'+i*25+'%"></span>'+name
   b.onclick=()=>host(i)
   picker.querySelector('div').append(b)
 })
 bar.querySelector('.dealer').onclick=()=>picker.showModal()
 host(Math.floor(Math.random()*hosts.length))
 function say(message){bar.querySelector('.call').textContent=message}
 say({Roulette:'Place your bets. Lines and crossings are in play.',Blackjack:'Place your bet and I’ll deal.',Craps:'Place your bets for the next roll.'}[document.body.dataset.game])
 const styles={
   Blackjack:['#ff839b','#ffda91',293.66],
   Baccarat:['#65efd2','#ff9e9e',329.63],
   'Draw Poker':['#dc94ff','#94fbd8',392],
   Craps:['#88d5ff','#fff1bc',220],
   Roulette:['#73ebbd','#ffde8e',261.63]
 }
 const [accent,glint,key]=styles[document.body.dataset.game]
 const bursts=new Set()
 // One short, pointer-transparent response, limited even during rapid betting.
 function sparks(target,kind='action',event){
   if(reduced.matches||document.hidden||!target)return
   const box=target.getBoundingClientRect()
   if(!box.width||!box.height)return
   const pointer=event?.detail>0||event?.button===2
   const x=pointer?event.clientX:box.left+box.width/2
   const y=pointer?event.clientY:box.top+box.height/2
   const burst=document.createElement('span')
   burst.className='table-fx'
   burst.dataset.action=kind
   burst.setAttribute('aria-hidden','true')
   burst.style.left=x+'px'
   burst.style.top=y+'px'
   const undo=kind==='undo',small=kind==='ui',count=small?5:8
   for(let j=0;j<count;j++){
     const shard=document.createElement('i')
     const angle=(j+.12)*Math.PI*2/count
     const reach=(small?16:26)+j%3*7
     shard.style.setProperty('--dx',Math.cos(angle)*reach+'px')
     shard.style.setProperty('--dy',Math.sin(angle)*reach+'px')
     shard.style.setProperty('--twist',Math.round(angle*57.3)+'deg')
     shard.style.color=j%2?accent:glint
     burst.append(shard)
   }
   if(bursts.size>=6)bursts.values().next().value()
   const dispose=()=>{burst.remove();bursts.delete(dispose)}
   bursts.add(dispose)
   const dialog=target.closest('dialog[open]')
   ;(dialog||document.body).append(burst)
   setTimeout(dispose,undo?300:460)
 }
 function feedback(event){
   const target=event.target.closest?.('button,a[href],input,[role=button]')
   if(!target||target===slider||target.disabled||target.getAttribute('aria-disabled')==='true')return
   const kind=target.matches('#undo,#undobet,#clear,#clearbet,#release')?'undo':
     target.closest('#chips,#layout,#spots')?'chip':
     target.closest('header,aside,dialog')||target.matches('input,#hints')?'ui':'action'
   sparks(target,kind,event)
   // Give recorded chips, cards, spin and dice sounds first choice.
   const serial=audioSerial
   setTimeout(()=>{
     if(serial!==audioSerial||document.hidden||!audio())return
     const pitch=key*(kind==='undo'?.75:kind==='ui'?1.5:1)
     note(pitch,0,.095,.064,'triangle')
     note(pitch*2.01,.009,.07,.024)
   },0)
 }
 document.addEventListener('click',feedback,true)
 let undoing=false,chipSerial=0
 function onUndo(el,undo){
   function remove(e){
     e.preventDefault()
     if(el.disabled||e.repeat)return
     const prior=chipSerial
     undoing=true
     try{undo()}finally{undoing=false}
     if(chipSerial!==prior)sparks(el,'undo',e)
   }
   el.addEventListener('contextmenu',remove)
   el.addEventListener('keydown',e=>{if(['Backspace','Delete'].includes(e.key))remove(e)})
 }
 let chipBuffer
 function click(){
   chipSerial++
   if(!audio())return
   if(!chipBuffer){
     // Mono 44.1 kHz signed 16-bit PCM, layered hard clicks and a damped knock.
     const bytes=atob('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')
     chipBuffer=ctx.createBuffer(1,bytes.length/2,44100)
     const samples=chipBuffer.getChannelData(0)
     for(let i=0;i<samples.length;i++){
       const v=bytes.charCodeAt(i*2)+256*bytes.charCodeAt(i*2+1)
       samples[i]=(v>=32768?v-65536:v)/32768
     }
   }
   const src=ctx.createBufferSource(),level=ctx.createGain()
   src.buffer=chipBuffer;src.playbackRate.value=(undoing?.76:.92)+Math.random()*.16
   level.gain.value=.82
   src.connect(level).connect(output);src.start()
 }
 function chips(values,callback){
   tray.replaceChildren()
   values.forEach((v,i)=>{
     const b=document.createElement('button')
     b.type='button';b.style.setProperty('--ink',['#42607a','#b5213c','#1859ac','#087452','#271e36','#692c89'][i])
     b.innerHTML='<span>$'+v+'</span>'
     b.dataset.value=v
     if(additive)b.setAttribute('aria-label','Add $'+v)
     b.onclick=()=>{
       if(locked||!canAdd(0,v))return
       if(!additive){
         selected=v
         for(const item of tray.children)item.setAttribute('aria-pressed',item===b)
       }
       click();callback(v)
     }
     tray.append(b)
   })
   lock(locked)
 }
 function win(profit,big=false){
   if(!Number.isFinite(profit)||profit<=0)return
   const context=audio()
   if(window.Celebration){
     const theme={Craps:'#4eb3ff',Blackjack:'#ee527a',Roulette:'#42dfb4',Baccarat:'#37ada9','Draw Poker':'#a063ec'}[document.body.dataset.game]
     window.Celebration.win({amount:profit,big,context,output,balance,theme})
   }else if(context){
     note(523,0,.26,.09);note(784,.09,.38,.08)
   }
 }
 return {say,skip,onUndo,sparks,get dealer(){return bar.querySelector('b').textContent},get animate(){return motion.checked},
 cash:()=>Bank.read()/100,credit:v=>change(v,1),audio,get output(){return output},click,chips,denominations,win,lock,
 get chip(){return selected},get maxBet(){return Bank.tableMaxBet()},canAdd,cleared,doubleButton,
 // Cap the opening stake only. Blackjack may match a paid bet on a double or split.
 pay:(v,carried=0)=>canAdd(carried,v)&&change(v,-1),matchStake:v=>change(v,-1)}
})()


