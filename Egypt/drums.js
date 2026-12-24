// Bake symbol-sized tiles once. Only the fast middle of the strip gets a vertical trail.
const reelImages=['royals.webp','jade.webp'].map(src=>{const img=new Image();img.src=src;return img})
const reelTiles=new Map()
const reelSheets=Array.from({length:5},()=>document.createElement('canvas'))
let tileSize=''
function reelTile(v,w,h,odd,trail){
 const key=[v,odd,trail].join(':')
 if(reelTiles.has(key))return reelTiles.get(key)
 const tile=document.createElement('canvas')
 tile.width=w;tile.height=h
 const c=tile.getContext('2d'),gold=v===8,held=v===9
 const colors=gold?['#fff397','#8f470a']:held?['#076770','#091825']:odd?['#413147','#1d1321']:['#544041','#24151e']
 const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,h*.68)
 g.addColorStop(0,colors[0]);g.addColorStop(1,colors[1])
 c.fillStyle=g;c.fillRect(0,0,w,h)
 c.lineWidth=Math.max(2,h/42);c.strokeStyle=gold||held?'#ffde71':'#996e35'
 if(gold||held)c.strokeRect(1,1,w-2,h-2)
 else {c.fillStyle='#986e35';c.fillRect(0,h-c.lineWidth,w,c.lineWidth)}
 const img=reelImages[gold||held?1:0]
 if(v<0||v===10){
   c.fillStyle='#b88b4e';c.textAlign='center';c.font=h*.48+'px Georgia';c.fillText('☥',w/2,h*.66)
 }else{
   const unit=img.naturalWidth/3
   const size=gold||held?img.naturalWidth:unit
   const sx=gold||held?0:(v%3)*unit
   const sy=gold||held?0:Math.floor(v/3)*unit-(v>=3&&v<6?8:0)
   const d=Math.min(w*.94,h*.9),left=(w-d)/2,top=(h-d)/2
   c.save()
   c.beginPath()
   c.rect(left,top,d*(v===7?.95:1),d*(v<=2||v===4?.94:1))
   c.clip()
   c.imageSmoothingQuality='high'
   c.drawImage(img,sx,sy,size,size,left,top,d,d)
   if(trail){
     c.globalAlpha=.21
     for(const i of [-2,-1,1,2])c.drawImage(img,sx,sy,size,size,left,top+i*d*.028,d,d)
   }
   c.restore()
 }
 reelTiles.set(key,tile)
 return tile
}
function makeStrip(tape,x,width,pitch){
 const strip=document.createElement('div')
 strip.className='strip'
 if(!reelImages.every(img=>img.naturalWidth)){
   strip.innerHTML=tape.map(v=>'<div class="tileFace symbol'+v+'">'+art(v)+'</div>').join('')
   return strip
 }
 const scale=Math.min(2,devicePixelRatio,190/pitch)
 const h=Math.round(pitch*scale),w=Math.round(width*scale)
 if(tileSize!==w+'x'+h){tileSize=w+'x'+h;reelTiles.clear()}
 const sheet=reelSheets[x]
 if(sheet.width!==w)sheet.width=w
 if(sheet.height!==h*tape.length)sheet.height=h*tape.length
 sheet.style.height=(tape.length*100)+'%'
 const c=sheet.getContext('2d',{alpha:false})
 tape.forEach((v,y)=>{
   const middle=y>=5&&y<tape.length-5
   c.drawImage(reelTile(v,w,h,(x+y)%2===0,middle&&motion()),0,y*h)
 })
 strip.append(sheet)
 return strip
}
// Warm the cache in small batches before the first pull, off the spin path.
Promise.all(reelImages.map(img=>img.decode())).then(()=>{
 const board=document.getElementById('board')
 const pitch=(board.clientHeight+2)/4
 const scale=Math.min(2,devicePixelRatio,190/pitch)
 const h=Math.round(pitch*scale),w=Math.round((board.clientWidth-8)*scale/5)
 const size=w+'x'+h
 if(tileSize||!w||!h)return
 tileSize=size
 let symbol=0
 function warm(){
   if(tileSize!==size||board.classList.contains('inMotion'))return
   for(const odd of [false,true]){
     reelTile(symbol,w,h,odd,false)
     reelTile(symbol,w,h,odd,true)
   }
   if(++symbol<10)requestAnimationFrame(warm)
 }
 requestAnimationFrame(warm)
}).catch(()=>{})
