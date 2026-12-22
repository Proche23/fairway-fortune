// Overhead view. Place the grip in table coordinates, then solve back to the
// wrist and sleeve. The card, die or wheel handle supplies the grip position.
class DealerHands {
 constructor(table){
   this.table=table
   this.layer=document.createElement('canvas')
   this.layer.className='dealer-hands'
   this.layer.setAttribute('aria-hidden','true')
   this.ctx=this.layer.getContext('2d')
 }
 start(){
   this.table.append(this.layer)
   const {width,height}=this.layer.getBoundingClientRect()
   const ratio=Math.min(2,devicePixelRatio||1)
   this.layer.width=Math.round(width*ratio)
   this.layer.height=Math.round(height*ratio)
   this.ctx.setTransform(ratio,0,0,ratio,0,0)
   this.width=width
   this.height=height
 }
 center(el){
   const rect=el.getBoundingClientRect(),base=this.layer.getBoundingClientRect()
   return {x:rect.left-base.left+rect.width/2,y:rect.top-base.top+rect.height/2,width:rect.width}
 }
 clear(){
   this.ctx.clearRect(0,0,this.width,this.height)
 }
 hide(){
   this.layer.remove()
 }
 // Skip resolves the same promise as a normal finish. No game logic is
 // scheduled from an animation frame after the player has moved on.
 play(duration,paint){
   const start=performance.now()
   return new Promise(resolve=>{
     let id
     this.finish=()=>{
       cancelAnimationFrame(id)
       this.finish=null
       this.hide()
       resolve()
     }
     const frame=now=>{
       const t=Math.max(0,(now-start)/duration)
       if(t>=1)return this.finish()
       this.clear()
       paint(t)
       id=requestAnimationFrame(frame)
     }
     frame(start)
   })
 }
 static ease(t,a=0,b=1){
   const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
   return u*u*(3-2*u)
 }
 // Minimum-jerk motion. Start and finish at rest, with the speed
 // concentrated in the middle of the stroke.
 static sweep(t,a=0,b=1){
   const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
   return u*u*u*(10+u*(-15+6*u))
 }
 hand({x,y,size,angle=0,side=1,mode='card',grip=0,spread=0,roll=0,pitch=0,shoulder=this.width*.5+side*size,object=null}){
   const c=this.ctx,s=size/80
   // Use the smaller depth buffer on compact tables. Reuse the same
   // buffers for both hands and every frame of the round.
   const glove=this.glove??=new Glove(size<65?1:size<125?1.5:2)
   const {pivot}=glove.pose({mode,grip,spread,roll,pitch,angle,side,object,scale:s})
   // Lock the contact between the pads to the prop. Solve wrist position and
   // the direction of the forearm independently of the hand's orientation.
   const dx=side*pivot[0]*s,dy=pivot[1]*s,cs=Math.cos(angle),sn=Math.sin(angle)
   const wx=x-dx*cs+dy*sn,wy=y-dx*sn-dy*cs
   const forearm=Math.atan2(shoulder-wx,Math.max(size,wy+size*1.65))
   const sleeve=angle+.43*Math.tanh((forearm-angle)/.43)
   c.save()
   c.translate(wx,wy)
   c.scale(s,s)
   c.rotate(sleeve)
   c.beginPath();c.rect(-180,-11,360,240);c.clip()
   c.rotate(angle-sleeve)
   c.scale(side,1)
   glove.draw(c)
   c.restore()
   c.save()
   c.translate(wx,wy)
   c.scale(s,s)
   c.rotate(sleeve)
   c.scale(side,1)
   this.sleeve(c,Math.max(100,(wy/s+95)/Math.cos(sleeve)),roll*side,side)
   c.restore()
 }
 sleeve(c,len,roll,side){
   const shade=(width,...colors)=>clothGradient(c,-side*width,0,side*width,0,colors)
   const put=(path,color)=>{c.fillStyle=color;c.fill(new Path2D(path))}
   const stitch=(path,color,width=1)=>{
     c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(path))
   }
   // A fitted shirt cuff wraps the extended portion of the wrist.
   const tilt=Math.sin(roll)*5
   c.save()
   c.transform(1,tilt/58,0,1,0,0)
   put('M-27 -11 Q0 -3 27 -11 L26 4 Q0 12 -26 4Z','#37293a2a')
   put('M-30 -31 L30 -31 L28 0 Q0 7 -28 0Z',shade(31,'#a19996','#e9e4dc','#fffdf6','#f9f6f2','#e8e6e3','#b1adb1','#756f74'))
   stitch('M-28 -3 Q0 4 28 -3 M-28 -21 Q0 -15 29 -21','#877f807d',.7)
   stitch('M8 -24 Q10 -12 9 2','#aca8a6',.7)
   c.save()
   c.translate(16+tilt,-8)
   const gold=shade(7,'#8c5117','#f4b949','#fff3bb','#ce9132','#85511a')
   function stud(r,fill,y=0){
     c.fillStyle=fill;c.beginPath();c.arc(0,y,r,0,Math.PI*2);c.fill()
   }
   stud(7,'#1c17165c',1.3);stud(6.7,gold);stud(5,'#0c1a27')
   put('M0 -3.9 L2.8 0 L0 3.9 L-2.8 0Z',gold)
   c.restore()
   const L=Math.max(108,len)
   const path=new Path2D('M-46 -'+L+' Q-43 -87 -36 -68 C-33 -61 -40 -58 -36 -48 L-34 -21 Q-1 -12 34 -21 L36 -44 Q39 -51 36 -57 Q41 -63 39 -72 L47 -'+L+'Z')
   c.fillStyle=shade(44,'#080c15','#273041','#323b4b','#242b39','#1b2230','#121826','#080a10','#06070c')
   c.fill(path)
   c.clip(path)
   c.fillStyle=clothGradient(c,0,-75,0,-16,['#07081300','#10111c90','#29324138','#020513ba'])
   c.fillRect(-46,-76,92,60)
   for(let i=-40;i<=40;i+=3){
     stitch('M'+i+' -'+L+' Q'+i+' -89 '+(i*.78)+' -13','#a4b0c20f',.5)
   }
   const fold=shade(39,'#050715c2','#0d101c55','#15182400','#0b0d18a0')
   put('M-42 -70 Q-10 -52 24 -77 Q-3 -51 -39 -56 M42 -51 Q23 -55 -31 -33 Q13 -45 39 -42',fold)
   stitch('M-36 -25 Q0 -16 35 -25','#515c6a80',.8)
   stitch('M28 -24 L'+(33+tilt)+' -'+L,'#060818',1.5)
   for(let k=0;k<3;k++){
     const x=23+k*1.5+tilt,y=-31-k*11
     c.fillStyle='#070911'
     c.beginPath();c.ellipse(x,y,4,4.6,.1,0,Math.PI*2);c.fill()
     c.strokeStyle='#535c66';c.lineWidth=.85;c.stroke()
     c.fillStyle='#5b5d66';c.fillRect(x-1.5,y-1,3,1)
   }
   c.restore()
 }
}
function clothGradient(c,x1,y1,x2,y2,colors){
 const g=c.createLinearGradient(x1,y1,x2,y2)
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
 return g
}
