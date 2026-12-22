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
 const shine=gradient(screen.createLinearGradient(-315,-310,315,310),'fffacf08 ffffff29 fffbda04 18060233 00000008')
 const pearl=gradient(screen.createRadialGradient(-7,-9,2,0,0,22),'ffffff fffffa fcefcf ccbfaa 837369')
 let angle=0
 function paint(rotation,b,r){
   screen.drawImage(rim.canvas,-540,-540)
   screen.save();screen.rotate(rotation);screen.drawImage(disc.canvas,-540,-540);screen.restore()
   circle(screen,431,shine)
   screen.save();screen.translate(Math.sin(b)*r,-Math.cos(b)*r)
   circle(screen,24,'#0008',4,5);circle(screen,22,pearl);screen.restore()
 }
 paint(0,.32,480)
 function spin(n,tick){
   const view=document.getElementById('spinView'),skip=document.getElementById('skip')
   const home=canvas.parentNode
   view.prepend(canvas);view.showModal()
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
   const duration=reduced?1900:5300
   // Keep both rotations continuous. At pocket entry the ball couples to the rotor.
   const target=-order.indexOf(n)*arc
   const offset=((target-angle)%tau+tau)%tau
   const turn=(reduced?(offset<.6?1:0):2)*tau+offset
   const end=angle+turn
   const travel=(reduced?1:6)*tau
   const start=performance.now()
   let frameId,last=-1
   return new Promise(resolve=>{
     function finish(){
       cancelAnimationFrame(frameId)
       angle=target;paint(angle,0,320)
       home.prepend(canvas);view.close()
       resolve()
     }
     skip.onclick=finish
     view.oncancel=e=>{e.preventDefault();finish()}
     function frame(now){
       const p=Math.max(0,Math.min(1,(now-start)/duration))
       const rotor=angle+turn*(1-(1-p)**1.65)
       const drop=Math.max(0,Math.min(1,(p-.60)/.23))
       const approach=Math.max(0,1-p/.83)
       const bounce=Math.sin(drop*4*pi)*(1-drop)*drop*4
       const b=-travel*(1-approach**1.8)+(rotor-end)*drop*drop+.12*bounce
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
 return {spin,hue}
})()

