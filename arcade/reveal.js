// These controls only advance the presentation of a recorded result. No
// score, timer bonus, extra bet or replacement draw depends on a tap.
function createReveal({game,tile,atCell,ticker,animate,sleep,note,sample,active,advance}){
 const $=id=>document.getElementById(id)
 const id=game.id
 const modes={
  titan:['Smash reels','Break the marked reels to uncover their wilds.','Smash',0,'clack'],
  storm:['Call lightning','Select a winning group to call down its lightning multiplier.','Strike',1,'spark'],
  sugar:['Pop clusters','Pop the winning candy groups in any order.','Pop',2,'sugar'],
  ember:['Turn coins','Select the outlined bags to reveal each coin.','Turn',1,'chip'],
  heist:['Open the vault','Turn the keys to reveal the reflected wilds.','Unlock',4,'mirror'],
  dragon:['Light lanterns','Light the lanterns to reveal the doubling wilds.','Light',3,'fire'],
  frost:['Break the ice','Crack the ice to reveal each newly frozen wild.','Crack',3,'ice'],
  disco:['Launch wheel','Select the disco ball to spin the prize wheel.','Spin wheel',0,'kick']
 }
 if(!modes[id])return {explanation:'',disable(){},reset(){},async show(){}}
 const [name,hint,action,symbol,clip]=modes[id]
 const key='slotHub.reveal.'+id
 const mode=document.createElement('button')
 mode.id='revealMode'
 mode.title=hint
 mode.setAttribute('role','switch')
 mode.innerHTML='<span>'+name+'</span><i aria-hidden="true"></i>'
 document.querySelector('.brand').append(mode)
 let enabled=false,timedOut=false
 try{enabled=sessionStorage.getItem(key)==='on'}catch{}
 mode.setAttribute('aria-checked',String(enabled))
 mode.onclick=()=>{
  enabled=!enabled
  mode.setAttribute('aria-checked',String(enabled))
  try{sessionStorage.setItem(key,enabled?'on':'off')}catch{}
  ticker(enabled?hint+' Auto after 4s.':'Automatic reveals on')
  note(enabled?660:440,.12,.065)
 }
 function targets(f){
  if(id==='disco'&&f.mode==='wheel')return [[]]
  if(id==='titan'&&f.mode==='smash')return f.reels.map(x=>[10*x])
  if(id==='storm'&&f.effect==='bolt')return [f.hits.flatMap(h=>h.cells)]
  if(id==='sugar')return f.hits.map(h=>h.cells)
  if(id==='ember'){
   if(f.mode==='hold')return f.targets.map(k=>[k])
   if(Object.keys(f.values||{}).length>=4)return Object.keys(f.values).map(k=>[+k])
  }
  if(id==='heist'&&f.mode==='mirror')return f.targets.map(k=>[k])
  if(id==='dragon'||id==='frost'&&f.mode==='free'){
   const cells=id==='dragon'?[...new Set(f.hits.flatMap(h=>h.cells))]:f.b.flatMap((c,x)=>c.map((_,y)=>x*10+y))
   return cells.filter(k=>f.b[Math.floor(k/10)][k%10]===9&&!f.locks?.includes(k)).map(k=>[k])
  }
  return []
 }
 async function show(f){
  if(!enabled||timedOut||!active())return
  const groups=targets(f)
  if(!groups.length)return
  const shell=document.createElement('div')
  shell.className='revealLayer'
  let left=groups.length
  const total=()=>ticker(action+' · '+left+' left · Auto reveal on')
  function bind(btn,i){
   btn.type='button'
   btn.dataset.group=i
   btn.setAttribute('aria-label',action+' '+(i+1)+' of '+groups.length)
   btn.onclick=()=>{
    if(!active()||!btn.isConnected)return
    for(const spot of shell.querySelectorAll('[data-group="'+i+'"]'))spot.remove()
    sample(clip,.39,1+(groups.length-left)*.067)
    for(const k of groups[i]){
     const cell=atCell(k)
     // Flip arrivals in place before the normal respin/transfer animation.
     if(id==='ember')cell.innerHTML=tile(10,f.values[k])
     if(id==='heist')cell.innerHTML=tile(9)
     if(id==='titan')for(let j=0;j<game.rows;j++)atCell(k+j).innerHTML=tile(9)
     animate(cell,[{scale:.74,filter:'brightness(1.6)'},{scale:1}],260)
    }
    if(--left===0)advance()
    else total()
   }
   shell.append(btn)
  }
  const field=$('field')
  if(id==='disco'){
   shell.classList.add('launchWheel')
   const btn=document.createElement('button')
   btn.innerHTML='<span class="badgeArt">'+tile(symbol)+'</span>'+action
   bind(btn,0)
  }else groups.forEach((cells,i)=>{
   cells.forEach((k,j)=>{
    const btn=document.createElement('button'),x=Math.floor(k/10),y=k%10,rows=f.b[x].length
    btn.style.cssText='left:'+x*100/game.cols+'%;top:'+y*100/rows+'%;width:'+100/game.cols+'%;height:'+(id==='titan'?100:100/rows)+'%'
    if(id==='sugar'||id==='storm'){
     btn.className='litGroup'
     if(j)btn.tabIndex=-1
    }else{
     btn.innerHTML='<div class="badgeArt">'+tile(symbol)+'</div>'+(id==='titan'?'<span>Smash</span>':id==='heist'?'<span class="keyHint">Open</span>':'')
     if(id==='titan')btn.className='smashTarget'
    }
    bind(btn,i)
   })
  })
  field.append(shell)
  if(id==='ember')$('mechanic').textContent='Gold rush'
  ticker((id==='disco'?'Select the wheel to spin.':hint)+' Auto after 4s.')
  try{await sleep(4000,true)}finally{shell.remove()}
  if(left)timedOut=true
  if(id==='ember'&&f.mode==='spin')for(const k of Object.keys(f.values))atCell(+k).innerHTML=tile(10,f.values[k])
 }
 return {show,manual:()=>enabled&&!timedOut&&active(),reset(){timedOut=false},disable(v){mode.disabled=v},explanation:'<p>Turn on '+name+' for manual reveals. '+hint+' After four seconds the rest of the spin plays automatically. Your choices only control the animation.</p>'}
}
