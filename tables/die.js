// A die is a closed, convex mesh. The numbered faces, narrow bevels and
// triangular corner facets all use the same 24 vertices.
class CasinoDie {
 static mesh(){
  const vertices=[],panels=[]
  // Each bit selects the sign of a corner along X, Y or Z. Three vertices
  // sit at each corner, one on each of the adjoining numbered faces.
  const signs=k=>[1,2,4].map(bit=>k&bit?1:-1)
  const vertex=(corner,axis)=>3*corner+axis
  for(let k=0;k<8;k++){
   const normal=signs(k)
   for(let axis=0;axis<3;axis++){
    vertices.push(normal.map((v,i)=>v*(i===axis?.5:.476)))
   }
   panels.push({normal,points:[0,1,2].map(i=>vertex(k,i))})
  }
  for(let axis=0;axis<3;axis++){
   const u=(axis+1)%3,v=(axis+2)%3
   for(let k=0;k<8;k++){
    const normal=signs(k)
    if(!(k&(1<<axis))){
     // Bridge the two faces on either side of this edge.
     normal[axis]=0
     const end=k|(1<<axis)
     panels.push({normal,points:[vertex(k,u),vertex(end,u),vertex(end,v),vertex(k,v)]})
    }
   }
   for(let side=0;side<2;side++){
    const k=side<<axis,a=1<<u,b=1<<v,normal=[0,0,0]
    normal[axis]=side?1:-1
    const face=[[5,2],[3,4],[6,1]][axis][side]
    panels.push({normal,face,points:[k,k|a,k|a|b,k|b].map(c=>vertex(c,axis))})
   }
  }
  return {vertices,panels}
 }
 static shape=CasinoDie.mesh()
 static dots=['','5','19','159','1379','13579','134679']
 static angles=[[0,0],[0,-90],[-90,0],[90,0],[0,90],[0,180]]
 constructor(container,index){
  this.element=document.createElement('div')
  this.element.className='die'
  this.canvas=document.createElement('canvas')
  this.canvas.width=this.canvas.height=384
  this.ctx=this.canvas.getContext('2d')
  this.element.append(this.canvas)
  container.append(this.element)
  this.heading=index?-11:8
 }
 // The camera looks straight down. Heading only turns the square within
 // the felt plane, so only the rolled face and its bevel are visible at rest.
 rest(value,heading=this.heading){
  this.value=value
  this.heading=heading
  this.draw(...CasinoDie.angles[value-1])
 }
 draw(rx,ry,yaw=0,handRoll=0,handPitch=0,heading=this.heading){
  const c=this.ctx,deg=Math.PI/180
  const rotations=[[2,0,ry],[1,2,rx],[0,1,heading],
   [2,0,handRoll/deg],[1,2,handPitch/deg],[0,1,yaw]]
  this.element.style.setProperty('--heading',(heading+yaw)+'deg')
  const basis=[[1,0,0],[0,1,0],[0,0,1]]
  for(const [i,j,a] of rotations){
   const cs=Math.cos(a*deg),sn=Math.sin(a*deg)
   for(const p of basis){
    const x=p[i],y=p[j]
    p[i]=cs*x-sn*y
    p[j]=sn*x+cs*y
   }
  }
  this.basis=basis
  const [X,Y,Z]=basis
  const project=([x,y,z])=>[x*X[0]+y*Y[0]+z*Z[0],x*X[1]+y*Y[1]+z*Z[1],x*X[2]+y*Y[2]+z*Z[2]]
  const vertices=CasinoDie.shape.vertices.map(project)
  // Use the leading vertex of the spinning solid for contact with the rail.
  this.right=Math.max(...vertices.map(p=>p[0]))
  this.bottom=Math.max(...vertices.map(p=>p[1]))
  c.setTransform(192,0,0,192,192,192)
  c.clearRect(-1,-1,2,2)
  c.lineJoin='round'
  for(const {normal,points,face} of CasinoDie.shape.panels){
   const [x,y,z]=project(normal)
   if(z<.00001)continue
   const len=Math.hypot(x,y,z)
   const key=Math.max(0,(.8*z-.31*x-.51*y)/len)
   const light=.72*z/len+.28*key
   const glint=Math.max(0,(.925*z-.16*x-.345*y)/len)**18
   const pts=points.map(i=>vertices[i])
   c.beginPath()
   for(const p of pts)c.lineTo(p[0],p[1])
   c.closePath()
   const red=(r,g,b)=>'rgb('+r+' '+g+' '+b+')'
   if(face){
    const tint=c.createLinearGradient(-.43,-.62,.34,.59)
    const r=92+157*light,g=2+17*light,b=16+28*light
    tint.addColorStop(0,red(r+34,g+42+40*glint,b+27+30*glint))
    tint.addColorStop(.43,red(r+17,g+10*glint,b))
    tint.addColorStop(.91,red(r-33,g*.47,b*.56))
    tint.addColorStop(1,red(r,g+13,b+10))
    c.fillStyle=tint
   }else{
    const shine=36*key+115*glint+(points.length===3?26:0)
    c.fillStyle=red(128+126*light+shine,9+shine,20+shine)
   }
   // Overlap the subpixel antialiasing fringes at shared edges.
   c.lineWidth=.007
   c.strokeStyle=c.fillStyle
   c.stroke()
   c.fill()
   if(!face)continue
   c.lineWidth=.009
   c.strokeStyle='rgba(255,224,203,'+(.10+.31*key)+')'
   c.stroke()
   // Set the local basis of the face. Pips foreshorten with the solid.
   const [a,b,,d]=pts
   c.save()
   c.transform(b[0]-a[0],b[1]-a[1],d[0]-a[0],d[1]-a[1],a[0],a[1])
   for(const n of CasinoDie.dots[face]){
    const u=.5+((n-1)%3-1)*.286,v=.5+(Math.floor((n-1)/3)-1)*.286
    const pearl=c.createRadialGradient(u-.035,v-.044,.01,u,v,.112)
    pearl.addColorStop(0,'#ffffff')
    pearl.addColorStop(.75,'#fff9e9')
    pearl.addColorStop(1,'#d9c0af')
    c.beginPath();c.arc(u,v,.109,0,Math.PI*2)
    c.strokeStyle='#600010a1';c.lineWidth=.017;c.stroke()
    c.fillStyle=pearl;c.fill()
    c.fillStyle='rgba(63,15,22,'+(.36*(1-light))+')';c.fill()
   }
   c.restore()
  }
 }
}
