const trial=$('trial'),stage=$('stage'),action=$('action'),score=$('score')
const challenges=[
 ['Tomb twins','Match four pairs in six turns.',pairs,4],
 ['Sun forge','Stop the sun inside the turquoise band three times.',forge,0],
 ['Echo of Ra','Repeat the glowing symbols in order. Each round adds one.',echo,3],
 ['Seal breaker','Light all nine tiles. Each press flips a tile and its four neighbors.',lights,5]
]
let round=0,prize=0
function shuffle(items){
 for(let j=items.length-1;j>0;j--){
   const k=Math.floor(Math.random()*(j+1))
   ;[items[j],items[k]]=[items[k],items[j]]
 }
 return items
}
function button(label,fn){
 const el=document.createElement('button')
 el.innerHTML=label
 el.onclick=fn
 stage.append(el)
 return el
}
function command(label,fn){
 action.hidden=false
 action.textContent=label
 action.onclick=fn
}
function resetStage(){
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
 resetStage()
 if(!trial.open)trial.showModal()
 prize=state.seals.length>=10?state.seals.slice(0,10).reduce((a,b)=>a+b,0)*5:0
 $('mode').textContent=prize?'10 seals • Win up to '+money(prize):'Free practice • No play dollars'
 $('title').textContent='Temple trials'
 $('goal').textContent=prize?'Pick a challenge for your bonus.':'Try any challenge. Fill the seal meter to play for a prize.'
 stage.className='menu'
 challenges.forEach(([title,goal,start,symbol],i)=>{
   button(art(symbol)+'<span>'+title+'</span>',()=>{
     resetStage()
     $('title').textContent=title
     $('goal').textContent=goal
     drum(0);bell(4+i,.09)
     start()
   })
 })
 bell(2);bell(4,.08);bell(7,.16)
}
$('trials').onclick=openTrials
$('exit').onclick=()=>trial.close()
trial.onclose=()=>{resetStage();refresh()}
function finish(points){
 const name=$('title').textContent
 resetStage()
 $('title').textContent=points===4?'Perfect trial!':'Trial complete'
 $('goal').textContent=name+'  •  '+points+' / 4 stars'
 stage.className='stars'
 stage.textContent='★'.repeat(points)+'☆'.repeat(4-points)
 if(prize){
   restore()
   if(state.seals.length<10)return trial.close()
   const award=Math.round(prize*(1+points)/5)
   state.seals.splice(0,10)
   state.cash+=award
   state.total+=award
   Bank.commit(state)
   save()
   hud()
   score.textContent='Bonus won  '+money(award)
   prize=0
   command('Back to temple',()=>trial.close())
 }else{
   score.textContent='Practice round'
   command('Choose another trial',openTrials)
 }
 flourish(points===4?1:0)
}
function pairs(){
 const token=round,deck=shuffle([0,0,1,1,3,3,5,5])
 let first=-1,matches=0,turns=6,locked=false
 stage.className='pairs'
 const update=()=>score.textContent=matches+' pairs • '+turns+' turns left'
 update()
 const cards=deck.map((v,i)=>button('☥',async()=>{
   if(locked||first===i)return
   bell(v+2)
   cards[i].innerHTML=art(v)
   if(first<0){first=i;return}
   locked=true
   turns--
   if(deck[first]===v){
     matches++
     cards[i].disabled=cards[first].disabled=true
     bell(9,.11)
   }else{
     await wait(700)
     if(token!==round)return
     cards[i].textContent=cards[first].textContent='☥'
     note(230,0,.18,.14,'triangle',95)
   }
   update()
   if(matches===4||!turns){
     await wait(450)
     if(token===round)finish(matches)
     return
   }
   locked=false
   first=-1
 }))
}
function forge(){
 let hits=0,shots=0
 stage.className='forge'
 stage.innerHTML='<div id="track"><div id="zone"></div><div id="sun"></div></div>'
 function launch(){
   const target=20+Math.random()*60
   $('zone').style.left=target+'%'
   const speed=1350-shots*170
   const path=$('sun').animate([{left:'0%'},{left:'100%'}],{duration:speed,direction:'alternate',iterations:Infinity})
   command('Strike',()=>{
     path.pause()
     const pos=100*(1-Math.abs(1-path.currentTime/speed%2))
     const hit=Math.abs(pos-target)<=12
     if(hit)hits++
     shots++
     drum(0)
     if(hit){bell(7+shots);bell(10+shots,.08)}
     else note(250,0,.32,.14,'triangle',65)
     score.textContent=(hit?'Bullseye!':'Missed')+' • '+hits+' hits in '+shots+' strikes'
     command(shots===3?'See result':'Next strike',shots===3?()=>finish(hits===3?4:hits):launch)
   })
 }
 score.textContent='3 strikes • Aim with the center of the sun'
 launch()
}
function echo(){
 const token=round,sequence=[]
 let index=0,listen=true
 stage.className='echo'
 function light(i){
   bell([0,2,4,7][i])
   pads[i].animate([{background:'#ffe092'},{background:'#ffd655'},{background:'#31211c'}],440)
 }
 const pads=[0,2,3,5].map((v,i)=>button(art(v),()=>{
   if(listen)return
   light(i)
   if(sequence[index++]!==i){
     listen=true
     score.textContent='The echo faded'
     note(330,.1,.42,.15,'triangle',90)
     setTimeout(()=>{if(token===round)finish(sequence.length-3)},700)
   }else if(index===sequence.length){
     listen=true
     if(index===6)return finish(4)
     score.textContent='Correct!'
     show()
   }else score.textContent=index+' / '+sequence.length
 }))
 async function show(){
   listen=true
   sequence.push(Math.floor(Math.random()*4))
   index=0
   await wait(550)
   if(token!==round)return
   score.textContent='Watch • Round '+(sequence.length-2)+' of 4'
   for(const i of sequence){
     light(i)
     await wait(610)
     if(token!==round)return
   }
   listen=false
   score.textContent='Your turn • '+sequence.length+' symbols'
 }
 sequence.push(1,Math.floor(Math.random()*4))
 command('Start',()=>{action.hidden=true;show()})
}
function lights(){
 let left=8
 stage.className='lights'
 const cells=Array(9).fill(true)
 function flip(i){
   for(let j=0;j<9;j++)if(Math.abs(i%3-j%3)+Math.abs(Math.floor(i/3)-Math.floor(j/3))<=1)cells[j]=!cells[j]
 }
 shuffle([0,1,2,3,4,5,6,7,8]).slice(0,3).forEach(flip)
 const tiles=cells.map((_,i)=>button('☀',()=>{
   flip(i)
   left--
   bell(i+1)
   const lit=render()
   if(lit===9||!left)finish(lit===9?4:Math.floor(lit/3))
 }))
 function render(){
   tiles.forEach((el,i)=>{
     el.classList.toggle('lit',cells[i])
     el.setAttribute('aria-pressed',cells[i])
   })
   const lit=cells.filter(Boolean).length
   score.textContent=lit+' lit • '+left+' moves left'
   return lit
 }
 render()
}
