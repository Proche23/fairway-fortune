// A small orthographic renderer for the dealer's gloves. Units are millimetres,
// with the wrist at the origin, fingers towards +Y and the camera above +Z.
// A tapered capsule sweeps between each pair of joints. Blend the visible
// surfaces at the joints, then light them together so there are no sprite seams.
class Glove {
 constructor(scale=2){
  const c=document.createElement('canvas')
  this.scale=scale
  this.w=c.width=208*scale
  this.h=c.height=240*scale
  this.x0=112*scale
  this.y0=52*scale
  this.image=c
  this.ctx=c.getContext('2d')
  this.pixels=this.ctx.createImageData(this.w,this.h)
  this.depth=new Float32Array(this.w*this.h)
  this.cloth=new Float32Array(this.depth.length)
 }
 // Smooth the outside of the fabric across the knuckles. A masked moving
 // average keeps the open space between two fingers completely transparent.
 drape(){
  const {w,depth:d,cloth:b,scale:s}=this
  const r=4*s,start=this.y0+16*s,end=this.y0+117*s
  for(let y=start-r;y<=end+r;y++){
   let sum=0,count=0
   const row=y*w
   for(let x=-r;x<w;x++){
    if(x+r<w&&d[row+x+r]>-250){sum+=d[row+x+r];count++}
    if(x<0)continue
    if(x>r&&d[row+x-r-1]>-250){sum-=d[row+x-r-1];count--}
    b[row+x]=d[row+x]>-250&&count?sum/count:-500
   }
  }
  for(let x=1;x<w-1;x++){
   let sum=0,count=0
   for(let y=start-2*r;y<=end;y++){
    const i=y*w+x
    if(b[i+r*w]>-250){sum+=b[i+r*w];count++}
    if(y<start)continue
    if(y>start&&b[i-(r+1)*w]>-250){sum-=b[i-(r+1)*w];count--}
    if(d[i]<-250||!count)continue
    const blend=Math.min(.93,(y-start)/(s*16),(end-y)/(s*24))
    const delta=sum/count-d[i]
    // A fold which overlaps another finger must keep its own depth.
    d[i]+=blend*delta*Math.max(0,1-Math.abs(delta)/(s*6))
   }
  }
 }
 segment(a,b,r0,r1,smooth=2,thickness=1){
  const s=this.scale,depth=this.depth,w=this.w
  const x=a[0]*s+this.x0,y=a[1]*s+this.y0
  const dx=(b[0]-a[0])*s,dy=(b[1]-a[1])*s,dz=(b[2]-a[2])*s/thickness
  const z=a[2]*s,r=r0*s,dr=(r1-r0)*s,k=smooth*s
  const x1=Math.max(1,Math.floor(x-r+Math.min(0,dx-dr)))
  const x2=Math.min(w-2,Math.ceil(x+r+Math.max(0,dx+dr)))
  const y1=Math.max(1,Math.floor(y-r+Math.min(0,dy-dr)))
  const y2=Math.min(this.h-2,Math.ceil(y+r+Math.max(0,dy+dr)))
  const length=dx*dx+dy*dy-dr*dr
  // For each ray, find the point on the taper whose surface is closest
  // to the camera, including both round end caps.
  const slope=length>0?dz/Math.sqrt(length+dz*dz):0
  for(let j=y1;j<=y2;j++){
   const v=j-y,rv=r*r-v*v,dv=v*dy+r*dr
   for(let i=x1;i<=x2;i++){
    const u=i-x,dot=u*dx+dv,c=rv-u*u
    let t=0
    if(length>.001){
     const disc=dot*dot+c*length
     if(disc<0)continue
     t=Math.min(1,Math.max(0,(dot+slope*Math.sqrt(disc))/length))
    }else if(dz+dr>0)t=1
    const span=c+(2*dot-length*t)*t
    if(span<0)continue
    const at=j*w+i,old=depth[at],h=z+thickness*(dz*t+Math.sqrt(span))
    const blend=Math.max(0,k-Math.abs(old-h))
    depth[at]=Math.max(old,h)+blend*blend/(4*k)
   }
  }
 }
 // Project the prop into the same depth buffer. The back of the card can
 // hide the thumb while the index finger lies on the face of the card.
 occlude({object:o,mode,angle,side,scale,grip},pivot){
  if(!o||(mode!=='cup'&&grip<.25))return
  const {depth,w,x0,y0}=this,s=this.scale
  const u=scale/s,cs=Math.cos(angle)*u,sn=Math.sin(angle)*u
  const ox=x0+pivot[0]*s,oy=y0+pivot[1]*s
  const card=mode==='card',die=mode==='cup'
  const radius=o.width/2,half=card?o.height/2:radius
  const z0=pivot[2]*s+(die?o.dz/u:-(1-grip)*s*80)
  const ca=Math.cos(o.rotation||0),sa=Math.sin(o.rotation||0)
  // While held, the three pairs of parallel faces bound the depth of a
  // die at each fingertip. Use the same axes that draw its visible sides.
  const planes=die?o.basis.map(([x,y,z])=>{
   const d=Math.abs(z)<.00001?.00001:z
   return [-x/d,-y/d,radius/Math.abs(d)]
  }):null
  for(let j=1;j<this.h-1;j++){
   const base=(j-oy)
   for(let i=1;i<w-1;i++){
    const id=j*w+i
    if(depth[id]<-250)continue
    const x=(i-ox)*side,dx=x*cs-base*sn-o.dx,dy=x*sn+base*cs-o.dy
    let h
    if(die){
     let back=-Infinity
     h=Infinity
     for(let k=0;k<3;k++){
      const plane=planes[k],center=plane[0]*dx+plane[1]*dy
      h=Math.min(h,center+plane[2])
      back=Math.max(back,center-plane[2])
     }
     if(h<back)continue
    }else if(card){
     const a=dx*ca+dy*sa,b=dy*ca-dx*sa
     if(Math.abs(a)>radius||Math.abs(b)>half)continue
     h=0
    }else{
     const r2=radius*radius-dx*dx-dy*dy
     if(r2<0)continue
     h=Math.sqrt(r2)
    }
    if(depth[id]<z0+h/u)depth[id]=-500
   }
  }
 }
 light(angle,side){
  const {w,depth:d,pixels,scale:s}=this,p=pixels.data
  const cs=Math.cos(angle),sn=Math.sin(angle)
  const lx=side*(-.42*cs-.39*sn),ly=.42*sn-.39*cs
  const step=Math.round(s*6),row=step*w
  const keyX=lx>0?step:-step,keyY=ly>0?row:-row
  p.fill(0)
  for(let i=w+1;i<d.length-w-1;i++){
   const z=d[i]
   if(z<-250)continue
   const dx=Math.max(-12,Math.min(12,.5*(d[i-1]-d[i+1])))
   const dy=Math.max(-12,Math.min(12,.5*(d[i-w]-d[i+w])))
   const nz=1/Math.sqrt(1+dx*dx+dy*dy)
   const diffuse=Math.max(0,nz*(lx*dx+ly*dy+.82))
   // Crevice shading and soft occlusion from nearby fingers.
   const rise=Math.max(0,d[i-step]-z)+Math.max(0,d[i+step]-z)+
     Math.max(0,(d[i-row]??-500)-z)+Math.max(0,(d[i+row]??-500)-z)
   const occ=Math.min(.22,rise/(s*67))
   const shade=Math.min(.21,Math.max(0,((d[i+keyX+keyY]??-500)-z)/s-5)*.031)
   const sheen=diffuse*diffuse*diffuse
   const silk=(((i*1013)^(i>>3))&7)*.7
   const sun=diffuse*88+10*sheen*sheen
   const value=(160+sun+24*(1-nz)-silk)*(1-occ)*(1-shade)
   const o=i*4
   p[o]=value+6*diffuse
   p[o+1]=value+1
   p[o+2]=value+11-21*diffuse+10*occ
   p[o+3]=255
  }
  this.ctx.putImageData(pixels,0,0)
 }
 // Shared with objects carried by the hand, in wrist coordinates.
 static projection(roll,pitch){
  const cs=Math.cos(roll),sn=Math.sin(roll),cp=Math.cos(pitch),sp=Math.sin(pitch)
  return ([x,y,z])=>{
   const depth=z*cs-x*sn
   return [x*cs+z*sn,y*cp-depth*sp,y*sp+depth*cp]
  }
 }
 // Build the hand from the wrist forwards. Flexion at the second and
 // third knuckles is relative to the preceding phalanx, not the palm.
 pose(options){
  const {grip:g,mode,spread,roll,pitch,angle,side}=options
  this.depth.fill(-500)
  const point=Glove.projection(roll,pitch)
  const bone=(a,b,...r)=>this.segment(point(a),point(b),...r)
  const wrist=[0,-4,0]
  bone([0,-35,0],wrist,25,23,5,.69)
  bone(wrist,[0,41,0],23,33,5,.53)
  bone([-11,6,0],[-23,51,-2],14,16,7,.8)
  bone([12,5,-1],[22,50,-3],12,15,8,.74)
  bone([-21,63,0],[21,61,-1],17.5,16,7,.78)
  const cup=mode==='cup',card=mode==='card',knob=mode==='knob'
  if(cup){
   bone([-9,9,-5],[-22,43,-8],13,17,8,.82)
   bone([10,10,-4],[23,46,-5],13,15,7,.9)
  }
  const roots=[[-26,79,0],[-7,83,2],[12,79,1],[28,70,-3]]
  const lengths=[[35,21,15],[39,24,16],[37,22,15],[30,16,13]]
  const radius=[10.3,10.3,9.8,8.7]
  const tips=[]
  for(let i=3;i>=0;i--){
   const root=roots[i],r=radius[i]
   const base=[root[0]*.66,31,root[2]-.6]
   bone(base,root,15,r+.4,7.5,.99)
   const rest=[.09,.16,.25,.34][i],splay=[-.085,0,.07,.17][i]
   const joint=Glove.grips[mode][i]
   // Index and thumb lead. The other fingers settle in sequence and
   // the last two joints curl in slightly behind the base knuckle.
   const curl=g-i*.18*g*(1-g)
   const yaw=splay*(1+spread)*(1-curl)+joint[0]*curl
   let bend=0,a=root
   for(let j=0;j<3;j++){
    const flex=curl-j*.16*curl*(1-curl)
    bend+=rest*(1-flex)+joint[1+j]*flex
    const l=lengths[i][j],forward=Math.cos(bend)*l
    const b=[a[0]+forward*Math.sin(yaw),a[1]+forward*Math.cos(yaw),a[2]-l*Math.sin(bend)]
    const mid=a.map((v,n)=>v*.48+b[n]*.52)
    const start=r*[1,.91,.81][j],end=r*[.91,.81,.75][j]
    bone(a,mid,start,end*1.02,j===0?3.1:1.1)
    bone(mid,b,end*1.02,end,1.1)
    a=b
   }
   tips[i]=a
  }
  // Pinch the card or ball at the fingertips. For a pair of dice the thumb
  // folds across the side of the palm and the fingers curl around both.
  const index=tips[0],gap=card?7:knob?41:34
  const target=[index[0]-gap,index[1]-(card?18:0),index[2]-(card?18:1)]
  const thumb=[[-18,27,-4],[-44,51,-8],[-60,74,-14],[-64-9*spread,97,-18]]
  const closed=cup?[thumb[0],[-44,50,-12],[-57,71,-19],[-54,86,-29]]:
    [thumb[0],[-45,55,-7],[card?-48:-57,86,-21],target]
  for(let i=1;i<=3;i++){
   thumb[i]=thumb[i].map((n,k)=>n+(closed[i][k]-n)*g)
   bone(thumb[i-1],thumb[i],[0,17,13,10.5][i],[0,13,10.5,9.2][i],i===1?9:4)
  }
  const contact=cup?[-18,83,-33]:card?[index[0]-3,index[1]-2,index[2]-6]:
    [index[0]-gap*.5,index[1],index[2]-1]
  const pivot=point(contact)
  this.drape()
  if(cup){
   for(const object of options.object??[])this.occlude({...options,object},pivot)
  }else this.occlude(options,pivot)
  this.light(angle,side)
  // Raised stitched tucks run over the back of the glove with the wrist.
  const c=this.ctx,s=this.scale
  c.save()
  c.translate(this.x0,this.y0);c.scale(s,s)
  c.globalCompositeOperation='source-atop'
  c.globalAlpha=Math.max(0,Math.cos(roll))
  for(const x of [-15,0,15]){
   const a=point([x*.61,17,14]),b=point([x,68-Math.abs(x)*.31,13])
   for(const off of [0,-.95]){
    c.strokeStyle=off?'#ffffffa6':'#9587786b'
    c.beginPath();c.moveTo(a[0]+off,a[1])
    c.quadraticCurveTo((a[0]+b[0])*.5+off-1.2,46,b[0]+off,b[1])
    c.stroke()
   }
  }
  c.restore()
  return {pivot}
 }
 draw(c){
  c.drawImage(this.image,-this.x0/this.scale,-this.y0/this.scale,this.w/this.scale,this.h/this.scale)
 }
}
// [lateral spread, base flexion, middle flexion, tip flexion], in radians.
Glove.grips={
 card:[[.01,.08,.38,.32],[.08,.16,.43,.32],[.13,.28,.62,.44],[.19,.36,.74,.48]],
 cup:[[-.12,.54,1.35,.96],[.04,.63,1.34,1.02],[.13,.72,1.25,.93],[.21,.85,1.06,.88]],
 ball:[[.18,.19,1.04,.67],[.12,.24,.98,.61],[.11,.36,1.02,.66],[.12,.46,1.12,.62]],
 knob:[[.12,.27,.89,.72],[.04,.35,.99,.66],[-.03,.4,1.04,.78],[-.06,.50,1.1,.67]]
}
