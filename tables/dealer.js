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
 hand({x,y,size,angle=0,side=1,grip=0,spread=0,cup=false,shoulder=this.width*.5+side*size}){
   const c=this.ctx,s=size/100
   const dx=-24*side*s,dy=(149-34*grip)*s
   const wx=x-dx*Math.cos(angle)+dy*Math.sin(angle)
   const wy=y-dx*Math.sin(angle)-dy*Math.cos(angle)
   const elbow=Math.atan2(shoulder-wx,Math.max(size,wy+size*2))
   const sleeve=angle+Math.max(-.61,Math.min(.61,elbow-angle))
   c.save()
   c.translate(wx,wy)
   c.scale(s,s)
   c.rotate(angle)
   c.scale(side,1)
   DealerHands.glove(c,grip,spread,cup)
   c.scale(side,1)
   c.rotate(sleeve-angle)
   DealerHands.sleeve(c,side,Math.max(120,(wy/s+120)/Math.cos(sleeve)))
   c.restore()
 }
 static gradient(c,x1,y1,x2,y2,colors){
   const g=c.createLinearGradient(x1,y1,x2,y2)
   colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
   return g
 }
 static sleeve(c,side,length){
   const grad=(width,...colors)=>this.gradient(c,-width,0,width,0,colors)
   c.fillStyle='rgba(27,22,25,.28)'
   c.fill(new Path2D('M-42 -16 L42 -16 L40 11 Q0 21 -40 11 Z'))
   c.fillStyle=grad(43,'#867f7c','#e7e2da','#fffdf3','#f3eee7','#bebbbd','#837f81')
   c.fill(new Path2D('M-44 -37 L44 -37 L41 8 Q0 18 -41 8 Z'))
   c.strokeStyle='#aea79d'
   c.lineWidth=1
   c.stroke(new Path2D('M-40 5 Q0 14 40 5'))
   const coat=new Path2D('M-51 -'+length+' L51 -'+length+' Q61 -91 49 -62 Q55 -46 49 -35 L47 -18 Q-4 -6 -48 -18 L-50 -35 Q-55 -57 -49 -69 Q-55 -101 -51 -'+length+'Z')
   c.fillStyle=grad(53,'#090b13','#303644','#242937','#161a24','#10131b','#04060d')
   c.fill(coat)
   c.save()
   c.clip(coat)
   c.strokeStyle='#69728045'
   c.lineWidth=1.3
   c.stroke(new Path2D('M-39 -'+length+' Q-35 -68 -40 -15 M-48 -22 Q0 -11 49 -22'))
   c.fillStyle=grad(50,'#03050ba6','#05081361','#02050800')
   c.fill(new Path2D('M-52 -67 Q-3 -56 28 -83 Q-16 -53 -52 -49 M51 -46 Q26 -46 -39 -27 Q10 -48 51 -61'))
   c.restore()
   c.scale(side,1)
   c.translate(25,-5)
   const metal=grad(10,'#704214','#ffdb75','#fff2bd','#b77730','#653211')
   c.fillStyle='#31201688';c.beginPath();c.arc(1,2,9,0,Math.PI*2);c.fill()
   c.fillStyle=metal;c.beginPath();c.arc(0,0,8.5,0,Math.PI*2);c.fill()
   c.fillStyle='#162330';c.beginPath();c.arc(0,0,6.3,0,Math.PI*2);c.fill()
   c.fillStyle=metal;c.fill(new Path2D('M0 -5 L3.5 0 L0 5 L-3.5 0 Z'))
 }
 static glove(c,grip,spread,cup){
   const grad=this.gradient
   // Foreshorten the distal joints first as the fingertips curl under.
   function finger(x,y,length,width,angle,bend){
     c.save()
     c.translate(x,y)
     c.rotate(angle)
     const end=length*(1-.47*bend),w=width/2
     const joint=end*(.49+.16*bend),tip=end-w*.83
     c.beginPath()
     c.moveTo(-w*1.12,-5)
     c.bezierCurveTo(-w*1.08,8,-w*.9,joint-7,-w,joint)
     c.bezierCurveTo(-w*.96,joint+8,-w*.82,tip-5,-w*.8,tip)
     c.bezierCurveTo(-w*.67,end+2,w*.66,end+2,w*.8,tip)
     c.quadraticCurveTo(w*.84,(joint+tip)/2,w,joint)
     c.quadraticCurveTo(w*1.1,joint*.4,w*1.12,-5)
     c.closePath()
     c.fillStyle=grad(c,-w,0,w,0,['#999698','#e6e4dd','#fffdf2','#f6f4eb','#d4d3d1','#8c8889'])
     c.fill()
     c.clip()
     c.fillStyle=grad(c,0,joint-4,0,end+3,['#fffdf600','#746e7420','#524e57a8'])
     c.fillRect(-w*2,joint-4,w*4,end)
     c.strokeStyle='#88808448';c.lineWidth=.8
     c.beginPath()
     c.moveTo(-w,joint-1);c.quadraticCurveTo(0,joint+3,w*.72,joint)
     c.moveTo(-w,joint+2);c.lineTo(-w*.12,joint+4)
     c.stroke()
     c.restore()
   }
   // Thumb, then the four fingers from little finger to index.
   finger(-34,45,92,29,.62+.22*spread-(cup?.12:.44)*grip,.33*grip)
   finger(34,76,73,20,-.20-.20*spread+.19*grip,Math.min(1,grip+.16))
   finger(12,83,88,22,-.07-.11*spread+.15*grip,Math.min(1,grip+.08))
   finger(-10,86,96,23,.04+.07*spread+.1*grip,grip)
   finger(-33,82,89,23,.14+.17*spread-.09*grip,grip*.85)
   const palm=new Path2D('M-32 -12 C-30 24 -47 30 -48 65 L-46 85 Q-38 101 -22 95 Q-10 106 2 97 Q13 103 24 91 Q36 92 45 81 C49 50 31 28 32 -12 Z')
   c.fillStyle=grad(c,-46,48,46,38,['#b1afb1','#f6f3ea','#fffdf3','#faf8f2','#e5e4e0','#bcbac0'])
   c.fill(palm)
   c.save()
   c.clip(palm)
   c.fillStyle=grad(c,0,5,0,34,['#352e374d','#756d7510','#fffef300'])
   c.fillRect(-50,0,100,38)
   // Three raised seams on the back of a dress glove.
   for(const x of [-20,0,20]){
     for(const [offset,color] of [[0,'#a5a0a045'],[-1.4,'#ffffffac']]){
       c.strokeStyle=color;c.lineWidth=1.45
       c.beginPath();c.moveTo(x*.62+offset,25)
       c.quadraticCurveTo(x*.78+offset,53,x+offset,76-Math.abs(x)*.28);c.stroke()
     }
   }
   c.restore()
 }
}
