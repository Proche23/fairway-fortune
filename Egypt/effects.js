let gust=0
function desert(){
 const canvas=document.querySelector('canvas'),c=canvas.getContext('2d')
 const grains=Array.from({length:500},()=>[Math.random(),Math.random(),Math.random()])
 const cloud=document.createElement('canvas')
 cloud.width=512;cloud.height=128
 const brush=cloud.getContext('2d')
 for(let i=0;i<75;i++){
   const x=55+Math.random()*400,y=38+Math.random()*52
   const g=brush.createRadialGradient(x,y,0,x,y,32)
   g.addColorStop(0,'#ffdb8c44');g.addColorStop(1,'#ffc77a00')
   brush.fillStyle=g;brush.fillRect(x-32,y-32,64,64)
 }
 let t=0,last=-100
 function sweep(now){
   if(motion())requestAnimationFrame(sweep)
   const rolling=$('board').classList.contains('inMotion')
   if(now-last<(rolling?48:32))return
   const night=document.body.classList.contains('eclipsed')
   last=now
   const scale=Math.min(1,1440/innerWidth)
   const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale)
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   c.clearRect(0,0,w,h)
   t+=.0016+gust*.004+(night ? .0015 : 0)
   gust*=.94
   for(let i=0;i<(rolling?5:10);i++){
     c.globalAlpha=(night ? .22 : .4)+gust*.26
     c.drawImage(cloud,((t*(1+i%3*.2)+i*.37)%2-1)*w,(.23+.06*i+.04*Math.sin(t*12+i))*h,w,h*.3)
   }
   c.fillStyle=night?'#aafffb':'#ffe5a2'
   for(const [x,y,z] of grains){
     c.globalAlpha=.2+z*.6
     const drift=Math.sin(27*t+x*66)
     if(night){
       const u=(x+.06*drift+1)%1,v=1-(1-y+t*(.3+z))%1
       c.fillRect(u*w,v*h,1+z,2+z*4+gust*10)
     }else c.fillRect(((x+t*(1+z*2))%1)*w,(y+.04*drift)*h,1+z*2+gust*8,1+z)
   }
   // Gold embers spiral up through the turquoise storm on both sides.
   if(night){
     c.fillStyle='#ffe38f'
     for(let i=0;i<140;i++){
       const f=(t*1.3+i*.377)%1
       const a=f*10+i%3*2.1+t*17
       const u=.12+Math.sin(a)*(.04+.085*f)
       c.globalAlpha=(.45+.4*Math.cos(a))*Math.sin(f*Math.PI)
       c.fillRect((i%2?u:1-u)*w,h*(1-f),2+i%5,2)
     }
   }
 }
 sweep(0)
}
desert()
function shower(count){
 if(!motion())return
 for(let j=0;j<count;j++){
   const coin=document.createElement('i')
   $('frame').append(coin)
   const x=Math.random()*90-45
   coin.animate([{opacity:0},{opacity:1,top:Math.random()*35+'%',left:50+x+'%',offset:.4},
     {opacity:0,top:'94%',left:50+x+'%',transform:'rotateY(720deg)'}],
     {duration:950,delay:j*24,fill:'both'}).onfinish=()=>coin.remove()
 }
}
function showPayout(amount,label,duration){
 const panel=document.createElement('button')
 panel.id='payout'
 panel.setAttribute('aria-label',label+' '+money(amount)+'. Dismiss')
 panel.innerHTML='<span>'+label+'</span><strong>'+money(amount)+'</strong>'
 $('frame').append(panel)
 if(motion())panel.animate([
   {opacity:0,transform:'scale(.85)'},
   {opacity:1,transform:'scale(1.05)',offset:.16},
   {opacity:1,transform:'scale(1)',offset:.27},
   {opacity:1,transform:'scale(1)',offset:.83},
   {opacity:0,transform:'scale(.98)'}
 ],{duration,easing:'ease-out'})
 return new Promise(resolve=>{
   const timer=setTimeout(dismiss,duration)
   function dismiss(){
     clearTimeout(timer)
     panel.remove()
     resolve()
   }
   panel.onclick=dismiss
 })
}

// All winnings have already settled in the wallet. Only the display counts up.
async function countWin(amount,bet,full,summary){
 const ratio=amount/(bet*100)
 const duration=ratio>=100?14000:ratio>=50?11000:ratio>=25?8000:ratio>=10?4600:2500
 const stages=ratio>=100?5:ratio>=50?4:ratio>=25?3:ratio>=10?2:1
 const names=['Big win','Mega win','Massive win','Royal treasure','Pharaoh’s fortune']
 const title=full?'Sun Gate · 1,000×':summary?'Bonus total':names[stages-1]
 banner.innerHTML='<button id="countPrize" aria-label="Skip counting"><span></span><strong></strong><small>Skip count ›</small></button>'
 banner.hidden=false
 const button=$('countPrize'),label=button.querySelector('span'),digits=button.querySelector('strong')
 const start=performance.now()
 let beat=0,next=0,level=-1,skip=!motion()
 button.onclick=()=>{skip=true}
 const finish=e=>{
   if(e.code==='Space'||e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();skip=true}
 }
 addEventListener('keydown',finish,true)
 try{
   while(!skip){
     const elapsed=performance.now()-start
     const t=Math.min(1,elapsed/duration)
     if(t>=1)break
     // Ease into the count, build speed and linger on the last few dollars.
     const fraction=t*t*(3-2*t)
     const shown=Math.min(amount-1,Math.floor(amount*fraction))
     const stage=Math.min(stages-1,Math.floor(t*stages))
     if(stage!==level){
       level=stage
       label.textContent=stage===stages-1?title:names[stage]
       button.style.setProperty('--hue',String([38,164,274,353,42][stage]))
       if(motion())label.animate([{transform:'scale(.75)',opacity:.2},{transform:'scale(1.09)',offset:.64},{transform:'none',opacity:1}],430)
       gust=.9
       shower(13+stage*4)
       drum(0)
     }
     digits.textContent=money(shown)
     $('win').textContent=money(state.total-amount+shown)
     if(elapsed>=next){
       const step=[0,2,4,7,5,4,7,9][beat%8]+level
       bell(step)
       if(beat%4===0)note(beat%8?110:147,0,.38,.15,'triangle')
       if(beat%8===0){drum(0);shower(6+level*2)}
       if(level>=2&&beat%4===2)note(2500,0,.054,.04,'triangle',550)
       next=elapsed+165-102*t
       beat++
     }
     await wait(32)
   }
   label.textContent=title
   digits.textContent=money(amount)
   $('win').textContent=money(state.total)
   $('cash').textContent=money(state.cash)
   button.querySelector('small').textContent='✦  '+Number(ratio.toFixed(2))+'× bet  ✦'
   shower(24+stages*5)
   drum(0)
   for(const [i,hz] of [147,294,441,588,740,882].entries())note(hz,i*.043,1.32,.126,'triangle')
   if(motion())digits.animate([{transform:'scale(1)'},{transform:'scale(1.1)'},{transform:'scale(1)'}],530)
   const until=performance.now()+(skip?460:stages>=3?2100:1100)
   button.onclick=()=>{skip=true}
   do{await wait(60)}while(performance.now()<until&&!skip)
   if(skip)await wait(350)
 }finally{
   removeEventListener('keydown',finish,true)
   banner.hidden=true
   banner.replaceChildren()
 }
}

