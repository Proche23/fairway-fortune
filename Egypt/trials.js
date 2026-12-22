const trial=$('trial'),stage=$('stage'),action=$('action'),score=$('score')
const reveals=[
 ['Tomb treasure',4,'The vault opens…',vault],
 ['Sun wheel',0,'The sun chooses a prize…',wheel],
 ['Echo of Ra',3,'The temple sings…',echo],
 ['Golden seals',5,'The seals awaken…',seals]
]
let round=0
function clearStage(){
 round++
 stage.replaceChildren()
 stage.className=''
 action.hidden=true
 score.textContent=''
}
function openTrials(){
 if(busy)return
 unlock()
 restore()
 clearStage()
 if(!trial.open)trial.showModal()
 const paid=state.seals.length>=10
 // Older saves may have ten seals but no roll yet.
 if(paid&&!state.tier)save()
 const tier=paid?state.tier:rollTier()
 $('mode').textContent=paid?'10 seals • Bonus ready':'Free preview • No play dollars'
 $('title').textContent='Temple treasures'
 $('goal').textContent='Your prize is randomly set. Choose how to reveal it. Every option pays the same.'
 stage.className='menu'
 reveals.forEach(([name,symbol],i)=>{
   const button=document.createElement('button')
   button.innerHTML=art(symbol)+'<span>'+name+'</span>'
   button.onclick=()=>reveal(i,paid,tier)
   stage.append(button)
 })
 bell(2);bell(4,.08);bell(7,.16)
}
$('trials').onclick=openTrials
$('exit').onclick=()=>trial.close()
trial.onclose=()=>{clearStage();refresh()}
async function reveal(index,paid,tier){
 if(stage.className!=='menu')return
 clearStage()
 const token=round
 let award=0
 if(paid){
   restore()
   if(state.seals.length<10||state.tier!==tier)return trial.close()
   // Bets are in dollars. Each tier awards 10% of the ten-bet average in cents.
   award=state.seals.splice(0,10).reduce((sum,bet)=>sum+bet,0)*tier
   state.tier=0
   state.cash+=award
   state.total+=award
   Bank.commit(state)
   save()
   hud()
 }
 const [name,,story,animate]=reveals[index]
 $('title').textContent=name
 $('mode').textContent=paid?'Bonus credited':'Free preview • No play dollars'
 $('goal').textContent=story
 drum(0)
 await animate(tier,token)
 if(token!==round)return
 $('goal').textContent=tier*10+'% of the average bet'
 score.textContent=paid?'Bonus won  '+money(award):'Preview only'
 action.hidden=false
 action.textContent=paid?'Back to temple':'Preview another'
 action.onclick=paid?()=>trial.close():openTrials
 flourish(tier>=4?1:0)
}
function faces(kind,html){
 stage.className='reels '+kind
 stage.innerHTML=html.map(s=>'<div>'+s+'</div>').join('')
 return Array.from(stage.children)
}
async function vault(tier,token){
 const doors=faces('vault',[0,1,2].map(()=>art(4)))
 for(const [i,door] of doors.entries()){
   if(round!==token)return
   if(motion())door.animate([{transform:'rotateY(90deg)'},{transform:'none'}],360)
   door.innerHTML=art([1,0,2,3,6][tier-1])
   bell(3+i*2)
   await wait(380)
 }
}
async function wheel(tier){
 stage.className='wheel'
 stage.innerHTML='<div>'+[1,2,3,4,5].map(n=>'<span style="transform:rotate('+(n-1)*72+'deg) translateY(-283%)">'+n*10+'%</span>').join('')+'</div>'
 const end='rotate('+(1440-(tier-1)*72)+'deg)'
 stage.firstChild.style.transform=end
 if(motion())stage.firstChild.animate([{transform:'rotate(0deg)'},{transform:end}],{duration:2100,easing:'cubic-bezier(.12,.6,.15,1)'})
 for(let i=0;i<13;i++)note(360+i*40,i*i*.012,.1,.11,'triangle')
 await wait(2150)
}
async function echo(tier,token){
 const pads=faces('echoes',[0,2,3,5,6].map(art))
 for(let j=0;j<8;j++){
   if(round!==token)return
   const i=j===7?tier-1:[0,2,4,3,1,0,2][j]
   pads.forEach((p,k)=>p.classList.toggle('gold',i===k))
   bell([2,4,5,7,9][i])
   await wait(195)
 }
}
async function seals(tier,token){
 const tiles=faces('seals',Array(5).fill('☀'))
 for(const tile of tiles.slice(0,tier)){
   if(round!==token)return
   tile.classList.add('gold')
   bell(4+tiles.indexOf(tile))
   drum(.08)
   await wait(290)
 }
}

