const RouletteWheel=(()=>{
 const order=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26]
 const hue=n=>!n?'green':order.indexOf(n)%2?'red':'black'
 const pi=Math.PI, tau=2*pi, arc=tau/37
 const canvas=document.querySelector('#wheel')
 function layer(el=document.createElement('canvas')){
   el.width=el.height=1080
   const c=el.getContext('2d')
   c.translate(540,540)
   return c
 }
 const screen=layer(canvas),rim=layer(),disc=layer()
 function gradient(g,colors){
   colors.split(' ').forEach((color,i,a)=>g.addColorStop(i/Math.max(1,a.length-1),'#'+color))
   return g
 }
 function circle(c,r,fill,x=0,y=0){
   c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill()
 }
 function rings(c,...bands){
   for(const [r,colors] of bands)
     circle(c,r,gradient(c.createLinearGradient(-r*.7,-r*.72,r*.7,r*.72),colors))
 }
 const gold='805023 fffbba af702c ffeeab 975420 4c260e ffc661 fffed5 905020'
 const dark='351308 713317 29100a 130904 452013'
 rings(rim,[539,gold],[533,dark],[527,'4e190b c76a32 752b14 361008 9a4e1a'],[507,gold],[500,'1c0b08 6c341d 1e0c05'],[467,gold],[463,dark],[442,gold],[436,'100907'])
 for(let i=0;i<16;i++){
   rim.rotate(pi/8);rim.save();rim.translate(0,-453);rim.rotate(i%2?pi/2:0)
   rim.fillStyle=gradient(rim.createLinearGradient(-8,-6,8,6),gold)
   rim.beginPath();rim.moveTo(0,-16);rim.lineTo(8,0);rim.lineTo(0,16);rim.lineTo(-8,0);rim.fill();rim.restore()
 }
 rings(disc,[430,gold])
 order.forEach(n=>{
   const color={green:'#009761',red:'#cb1628',black:'#121319'}[hue(n)]
   disc.beginPath();disc.moveTo(0,0);disc.arc(0,0,424,-pi/2-arc/2,-pi/2+arc/2+.001)
   disc.fillStyle=color;disc.fill()
   disc.font='bold 42px Georgia';disc.textAlign='center';disc.fillStyle='#fffbea'
   disc.fillText(n,0,-371)
   disc.save();disc.rotate(-arc/2)
   disc.fillStyle='#ffdf9a';disc.fillRect(-1,-425,2,141)
   disc.fillStyle=gradient(disc.createLinearGradient(-5,0,5,0),gold)
   disc.fillRect(-5,-354,10,74);disc.restore()
   disc.rotate(arc)
 })
 disc.strokeStyle='#efc781';disc.lineWidth=6
 disc.beginPath();disc.arc(0,0,352,0,tau);disc.stroke()
 rings(disc,[287,gold],[278,dark],[272,gold],[269,'39150b a45222 35130b 63250c 391307'])
 for(let i=0;i<72;i++){
   disc.rotate(pi/36);disc.fillStyle=i%3?'#ffc97918':'#34150344';disc.fillRect(-1,-268,2,174)
 }
 const dome=gradient(disc.createRadialGradient(-50,-56,45,0,0,247),'2c1009 743816 d58345 69260d 431507')
 rings(disc,[252,gold],[248,dark]);circle(disc,245,dome)
 rings(disc,[139,gold],[132,dark],[118,gold],[100,dark])
 const knob=(r,y)=>circle(disc,r,gradient(disc.createRadialGradient(-r*.3,y-r*.42,1,0,y,r),'ffffff fff4a9 dea544 733811 411c06 dca852'),0,y)
 for(let i=0;i<4;i++){
   disc.rotate(pi/2)
   disc.fillStyle='#10070470';disc.fillRect(-10,-159,36,160);circle(disc,29,'#10070470',8,-159)
   disc.fillStyle=gradient(disc.createLinearGradient(-16,0,16,0),gold);disc.fillRect(-16,-165,32,165);knob(28,-165)
 }
 knob(68,0);knob(44,0)
 // Bake the rim marks once when bets change. The marks turn with their
 // pockets, and no animation callback changes the selected outcome.
 const marks=layer()
 function cover(numbers){
   marks.clearRect(-540,-540,1080,1080)
   marks.save()
   marks.lineWidth=13;marks.strokeStyle='#fff18a'
   marks.shadowBlur=12;marks.shadowColor='#ffc341'
   for(const n of numbers){
    const center=order.indexOf(n)*arc-pi/2
    marks.beginPath();marks.arc(0,0,419,center-arc*.4,center+arc*.4);marks.stroke()
   }
   marks.restore()
   paint(angle,ballAngle,ballRadius)
 }
 const shine=gradient(screen.createLinearGradient(-315,-310,315,310),'fffacf08 ffffff29 fffbda04 18060233 00000008')
 const pearl=gradient(screen.createRadialGradient(-7,-9,2,0,0,22),'ffffff fffffa fcefcf ccbfaa 837369')
 let angle=0,ballAngle=.32,ballRadius=480
 function paint(rotation,b,r,lift=0){
   screen.drawImage(rim.canvas,-540,-540)
   screen.save();screen.rotate(rotation);screen.drawImage(disc.canvas,-540,-540);screen.drawImage(marks.canvas,-540,-540);screen.restore()
   circle(screen,431,shine)
   screen.save();screen.translate(Math.sin(b)*r,-Math.cos(b)*r)
   if(lift){
     const shade=gradient(screen.createRadialGradient(0,0,3,0,0,27+lift*8),'000000a3 00000065 00000000')
     circle(screen,27+lift*8,shade,4+lift*12,5+lift*20)
     screen.scale(1+lift*.105,1+lift*.105)
   }else circle(screen,24,'#0008',4,5)
   circle(screen,22,pearl);screen.restore()
 }
 paint(angle,ballAngle,ballRadius)
 function spin(n,tick,launch){
   const view=canvas.parentNode,skip=document.getElementById('skip')
   const call=document.getElementById('spinCall')
   const reduced=!Table.animate
   const hands=new DealerHands(view)
   const {ease,sweep}=DealerHands
   if(!reduced)hands.start()
   const center=reduced?null:hands.center(canvas)
   const release=reduced?0:700,duration=reduced?1900:3230
   const withdraw=release+208
   // The right glove turns one of the four brass handles. Match its angular
   // velocity at release to the free-spinning wheel, ending at the chosen pocket.
   const target=-order.indexOf(n)*arc
   const offset=((target-angle)%tau+tau)%tau
   const turn=(reduced?(offset<.6?1:0):2)*tau+offset
   const end=angle+turn
   const knob=angle+Math.round((-.96-angle)/(pi/2))*pi/2
   const pushStart=reduced?0:330,pushTime=reduced?0:250
   const coast=release+duration-pushStart-pushTime
   const impulse=turn*(pushTime*.5)/(coast/1.65+pushTime*.5)
   const travel=(reduced?1:4)*tau,exit=reduced?0:.84
   // Match the speed of the fingers at the rail to the ball's initial
   // angular speed, then ease the wrist out of the throw.
   const speed=(travel+exit)*1.8/(duration*.83)
   const windup=1.43,flickTime=116,flickPower=speed*flickTime/(windup-exit)
   const start=performance.now()
   let frameId,last=-1,rolling,launched=false,finished=false
   function gesture(ms,rotor){
     const unit=center.width/1080
     const lift=ease(ms,224,362)-ease(ms,release-flickTime,release)
     hands.clear()
     function reach(side,a,r,amount,grip,tilt,roll){
       if(amount<=0)return
       const knobHand=side<0
       const size=unit*(knobHand?171:160*(1+lift*.105))
       const shoulder=center.x+side*unit*362
       const tx=center.x+Math.sin(a)*r*unit,ty=center.y-Math.cos(a)*r*unit
       const x=shoulder+(tx-shoulder)*amount,y=(ty+size*.85)*amount-size*.85
       hands.hand({
        x,y,mode:knobHand?'knob':'ball',roll,pitch:-.06-.13*(1-grip),
        side,angle:tilt,shoulder,size,grip,spread:.38*(1-grip),
        object:ms<(knobHand?pushStart+pushTime:release)?{dx:tx-x,dy:ty-y,width:unit*(knobHand?56:44*(1+lift*.105))}:null
       })
     }
     const swing=knob+rotor-angle
     const follow=ease(ms,513,704)
     const handTurn=Math.min(knob+impulse+.32,swing)
     reach(-1,handTurn,165,
       sweep(ms,50,250)-sweep(ms,588,798),
       ease(ms,187,310)-ease(ms,560,653),-.29-.38*Math.sin(handTurn+1.25)-.1*follow,
       -.26+.47*ease(ms,310,587))
     // Retrieve the ball from the previous pocket and sweep it along the rail.
     const carry=sweep(ms,242,release-flickTime)
     const flick=Math.max(0,Math.min(1,1+(ms-release)/flickTime))
     const a=ballAngle+(windup-ballAngle)*carry-(windup-exit)*flick**flickPower
     const r=ballRadius+(480-ballRadius)*sweep(ms,242,508)
     const followThrough=(speed*75/3)*(1-Math.min(1,Math.max(0,1-(ms-release)/75))**3)
     reach(1,a-followThrough,r,
       sweep(ms,0,169)-sweep(ms,release,withdraw),
       ease(ms,104,222)-ease(ms,682,754),.48-.73*carry+.72*ease(flick),
       -.18+.4*carry-.46*ease(flick))
     return {a,r,lift}
   }
   return new Promise(resolve=>{
     function escape(e){
       if(e.key==='Escape'&&!document.querySelector('dialog[open]'))finish()
     }
     function finish(){
       if(finished)return
       finished=true
       removeEventListener('keydown',escape)
       skip.onclick=null
       cancelAnimationFrame(frameId)
       rolling?.stop()
       hands.hide()
       marks.clearRect(-540,-540,1080,1080)
       angle=target;ballAngle=0;ballRadius=320
       paint(angle,ballAngle,ballRadius)
       // A fixed gold pocket at twelve o'clock, aligned with the stopped ball.
       screen.save()
       screen.strokeStyle='#fff599';screen.lineWidth=7
       screen.shadowColor='#ffc431';screen.shadowBlur=12
       screen.beginPath()
       screen.arc(0,0,427,-pi/2-arc/2,-pi/2+arc/2)
       screen.arc(0,0,285,-pi/2+arc/2,-pi/2-arc/2,true)
       screen.closePath();screen.stroke()
       screen.restore()
       canvas.setAttribute('aria-label','Single-zero roulette wheel. Landed on '+n+' '+hue(n))
       resolve()
     }
     skip.onclick=finish
     addEventListener('keydown',escape)
     function frame(now){
       const ms=Math.max(0,now-start)
       const p=Math.max(0,Math.min(1,(ms-release)/duration))
       const dt=Math.max(0,ms-pushStart)
       const rotor=dt<pushTime?angle+impulse*(dt/pushTime)**2:
         end-(turn-impulse)*Math.max(0,1-(dt-pushTime)/coast)**1.65
       const pose=!reduced&&ms<withdraw?gesture(ms,rotor):null
       if(ms<release){
         paint(rotor,pose.a,pose.r,pose.lift)
         frameId=requestAnimationFrame(frame)
         return
       }
       if(!launched){
         launched=true
         call.textContent='Ball in play'
         rolling=launch(duration/1000)
       }
       if(!pose&&hands.layer.isConnected)hands.hide()
       const drop=Math.max(0,Math.min(1,(p-.60)/.23))
       const approach=Math.max(0,1-p/.83)
       const bounce=Math.sin(drop*4*pi)*(1-drop)*drop*4
       const b=-travel+(travel+exit)*approach**1.8+(rotor-end)*drop*drop+.12*bounce
       const radius=480-160*drop*drop*(3-2*drop)+Math.abs(bounce)*27
       const beat=Math.floor((rotor-b)/(drop>0?arc:pi/4))
       if(beat!==last&&p<.83){last=beat;tick(p)}
       paint(rotor,b,radius)
       if(!reduced&&p<.6){
         screen.beginPath();screen.arc(0,0,radius,b-pi/2,b-pi/2+.27*(1-p))
         screen.strokeStyle='#fff9d950';screen.lineWidth=14;screen.stroke()
       }
       if(p<1)frameId=requestAnimationFrame(frame)
       else finish()
     }
     frameId=requestAnimationFrame(frame)
   })
 }
 function neighbors(n){
   const i=order.indexOf(n)
   return [order[(i+order.length-1)%order.length],n,order[(i+1)%order.length]]
 }
 return {spin,hue,cover,neighbors}
})()

