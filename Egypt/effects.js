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
   if(now-last<32)return
   last=now
   const w=innerWidth,h=innerHeight
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   c.clearRect(0,0,w,h)
   t+=.0012+gust*.004
   gust*=.94
   for(let i=0;i<10;i++){
     c.globalAlpha=.4+gust*.26
     c.drawImage(cloud,((t*(1+i%3*.2)+i*.37)%2-1)*w,(.23+.06*i+.04*Math.sin(t*12+i))*h,w,h*.3)
   }
   c.fillStyle='#ffe5a2'
   for(const [x,y,z] of grains){
     c.globalAlpha=.2+z*.6
     c.fillRect(((x+t*(1+z*2))%1)*w,(y+.04*Math.sin(27*t+x*66))*h,1+z*2+gust*8,1+z)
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
async function celebrate(title,tier){
 banner.innerHTML=title
 banner.hidden=false
 shower(tier*24)
 await wait(flourish(tier))
 banner.hidden=true
}

