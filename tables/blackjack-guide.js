// Six decks, stand on soft 17, dealer peek, one split, no surrender.
// The chart and live hints share the same total-dependent basic strategy.
// Inputs stop at the active hand, the upcard and available actions.
const BlackjackStrategy=(()=>{
 const names={hit:'Hit',stand:'Stand',double:'Double',split:'Split'}
 const ranks=['','A','2','3','4','5','6','7','8','9','10','J','Q','K']
 function value(cards){
  const low=cards.reduce((sum,c)=>sum+Math.min(c.rank,10),0)
  const soft=low<=11&&cards.some(c=>c.rank===1)
  return {total:low+(soft?10:0),soft}
 }
 function splitPair(rank,up,das){
  switch(rank){
   case 1:case 8:return true
   case 2:case 3:return up>=(das?2:4)&&up<=7
   case 4:return das&&(up===5||up===6)
   case 6:return up>=(das?2:3)&&up<=6
   case 7:return up<=7
   case 9:return up<=9&&up!==7
   default:return false
  }
 }
 function shouldDouble(total,soft,up){
  if(soft){
   if(total===13||total===14)return up===5||up===6
   if(total===15||total===16)return up>=4&&up<=6
   return (total===17||total===18)&&up>=3&&up<=6
  }
  if(total===9)return up>=3&&up<=6
  if(total===10)return up<=9
  return total===11&&up<=10
 }
 function drawOrStay(total,soft,up){
  if(soft)return total>=19||total===18&&up<=8?'stand':'hit'
  if(total>=17)return 'stand'
  if(total===12&&up>=4&&up<=6)return 'stand'
  return total>=13&&up<=6?'stand':'hit'
 }
 function advice(cards,dealerRank,options={}){
  const {total,soft}=value(cards)
  const pair=cards.length===2&&cards[0].rank===cards[1].rank?cards[0].rank:0
  const up=dealerRank===1?11:Math.min(10,dealerRank)
  const type=pair?'pair':soft?'soft':'hard'
  const pairName=({1:'aces',11:'jacks',12:'queens',13:'kings'})[pair]||ranks[pair]+'s'
  const hand=pair?'Pair of '+pairName:(soft?'Soft ':'Hard ')+total
  const base=drawOrStay(total,soft,up)
  const canDouble=cards.length===2&&options.double!==false
  const canSplit=options.split!==false
  const das=options.doubleAfterSplit!==false
  const fullPlay=pair&&splitPair(pair,up,true)?'split':shouldDouble(total,soft,up)?'double':base
  const play=canSplit&&pair&&splitPair(pair,up,das)?'split':
   canDouble&&shouldDouble(total,soft,up)?'double':base
  const row=pair?Math.min(pair,10):soft?total:Math.min(17,Math.max(8,total))
  const label=hand+' vs '+ranks[dealerRank]
  const reason=explain(play,total,soft,pair,up)
  let extra=play==='hit'?'Draw one more card.':'Keep your cards and end this turn.'
  if(fullPlay!==play){
   if(fullPlay==='split'&&canSplit&&!das)extra='Splitting would leave too little to double afterward.'
   else if(fullPlay==='split'&&options.alreadySplit)extra='This table allows one split per round.'
   else if(fullPlay==='double'&&cards.length!==2)extra='You can only double on two cards.'
   else extra=(fullPlay==='split'?'Splitting':'Doubling')+' needs another full bet.'
  }else if(play==='double'||play==='split'){
   const cost=options.cost?'Add '+options.cost:'Match your bet'
   extra=cost+(play==='double'?' for one final card.':' for a second hand.')+' Otherwise, '+base+'.'
  }
  return {play,action:names[play],type,row,up,label,reason,extra}
 }
 function explain(play,total,soft,pair,up){
  if(play==='split'){
   if(pair===1)return 'Each ace can start at 11. You get one more card on each ace.'
   if(pair===8)return 'Break up a weak 16. Each 8 can grow into a strong hand.'
   if(pair===9)return 'Two hands starting at 9 are worth more here than keeping 18.'
   if(pair===4)return 'Each 4 can make 9, 10 or 11 and give you a chance to double.'
   if(pair===6||pair===7)return 'Breaking up '+total+' lets each new hand take a card safely.'
   return 'Two low starting cards give you more chances to build a hand and double.'
  }
  if(play==='double'){
   if(pair===5)return 'Keep the 5s together. A ten-value card gives you 20.'
   if(soft)return 'The dealer shows a weak card. Your ace makes one more card safe.'
   if(total===9)return 'A 10 gives you 19, and the dealer has a weak starting card.'
   return 'One card can’t bust you. A ten-value card gives you '+(total+10)+'.'
  }
  if(play==='stand'){
   if(total===20)return 'Only an ace improves 20. Keep your strong hand.'
   if(total===19)return 'Only an ace or a 2 improves 19. Keep your strong hand.'
   if(soft)return 'Keep 18 here. Drawing can turn it into a much lower total.'
   if(total>=17)return 'Most cards would take you over 21. Keep your '+total+'.'
   return 'The dealer must draw below 17. Let the dealer risk going over 21.'
  }
  if(soft){
   if(total===18)return '18 is vulnerable here. Your ace can switch to 1, so one hit is safe.'
   return 'Your ace can switch to 1. Take another card without risking a bust.'
  }
  if(total<=11)return 'One card can’t put you over 21. Draw to improve your '+total+'.'
  if(total===12&&up<=3)return 'Only a ten-value card busts 12. Drawing has a small advantage here.'
  return 'To win with '+total+', you need a dealer bust. A hit gives you another way to win.'
 }
 return {advice,value}
})()

const BlackjackGuide=(()=>{
 const $=id=>document.getElementById(id)
 const dialog=$('guide'),chart=$('strategyChart'),hints=$('hints')
 const types=[...dialog.querySelectorAll('[data-type]')]
 const rows={
  hard:[8,9,10,11,12,13,14,15,16,17],
  soft:[13,14,15,16,17,18,19,20],
  pair:[1,2,3,4,5,6,7,8,9,10]
 }
 const descriptions={
  hard:'A hard hand has no ace worth 11.',
  soft:'An ace counts as 11. Ace + 7 is soft 18.',
  pair:'Check matching ranks first. You can split once.'
 }
 const upcards=[2,3,4,5,6,7,8,9,10,11]
 const letters={hit:'H',stand:'S',double:'D',split:'P'}
 const key='slotHub.blackjack.hints'
 let enabled=false,current=null,selected=null
 try{enabled=localStorage.getItem(key)==='on'}catch{}
 function displayHints(){
  hints.setAttribute('aria-checked',enabled)
  const tip=enabled&&current?.tip
  for(const button of $('actions').children){
   const best=tip?.play===button.id
   button.classList.toggle('bjgold',best)
   if(best)button.setAttribute('aria-description','Suggested move. '+tip.reason)
   else button.removeAttribute('aria-description')
  }
  if(!current)return
  const more=tip&&(tip.play==='double'||tip.play==='split')?' for '+current.cost+' more':''
  $('bjstatus').textContent=(tip?tip.action+more:current.prompt)+' · '+current.tip.label
  Table.say(tip?tip.action+more+'. '+tip.reason:current.prompt)
 }
 function update(turn,busy){
  current=turn?{...turn,tip:BlackjackStrategy.advice(turn.cards,turn.upcard.rank,turn)}:null
  $('playGuide').disabled=hints.disabled=busy
  displayHints()
  if(dialog.open)openChart()
 }
 hints.onclick=()=>{
  enabled=!enabled
  try{localStorage.setItem(key,enabled?'on':'off')}catch{}
  displayHints()
  if(!current)Table.say(enabled?'Hints on. I’ll explain the suggested move on your turn.':$('bjstatus').dataset.call)
 }
 function sample(type,row,up){
  const values=type==='pair'?[row,row]:type==='soft'?[1,row-11]:
   row<=11?[row-3,3]:[10,row-10]
  const cards=values.map((rank,suit)=>({rank,suit}))
  const upcard={rank:up===11?1:up,suit:3}
  return {cards,upcard,tip:BlackjackStrategy.advice(cards,upcard.rank)}
 }
 function showChoice(hand,button){
  const {cards,upcard,tip}=hand
  const live=hand===current
  if(selected){
   selected.tabIndex=-1
   selected.setAttribute('aria-pressed','false')
  }
  chart.querySelectorAll('.axis').forEach(cell=>cell.classList.remove('axis'))
  selected=button
  const column=button.parentNode.cellIndex
  button.setAttribute('aria-pressed','true')
  button.tabIndex=0
  button.closest('tr').firstElementChild.classList.add('axis')
  for(const row of chart.rows)row.cells[column].classList.add('axis')
  $('myHand').hidden=!current||live
  $('preview').innerHTML='<div>'+cards.map(c=>cardArt(c)).join('')+'</div><span>vs</span>'+cardArt(upcard)
  $('preview').style.setProperty('--count',cards.length)
  $('matchup').textContent=(live?(current.title||'Your hand'):'Example')+' · '+tip.label
  $('suggestion').textContent=tip.action
  $('reason').textContent=tip.reason
  $('alternative').textContent=tip.extra
 }
 function openChart(type=current?.tip.type||'hard'){
  types.forEach(button=>button.setAttribute('aria-pressed',button.dataset.type===type))
  $('handType').textContent=descriptions[type]
  const body=chart.tBodies[0],live=current?.tip.type===type
  const first=live?current.tip.row:{hard:16,soft:18,pair:8}[type]
  const dealer=current?.tip.up||10
  body.replaceChildren()
  let choice
  selected=null
  for(const row of rows[type]){
   const line=body.insertRow()
   const title=document.createElement('th')
   title.scope='row'
   title.textContent=type==='pair'?(row===1?'A,A':row+','+row):
    type==='hard'&&row===8?'≤8':type==='hard'&&row===17?'17+':row
   line.append(title)
   for(const up of upcards){
    const isSelected=first===row&&up===dealer
    const hand=live&&isSelected?current:sample(type,row,up)
    const button=document.createElement('button')
    const {play,action,label}=hand.tip
    button.type='button'
    button.dataset.move=play
    button.textContent=letters[play]
    button.tabIndex=-1
    button.setAttribute('aria-label',label+', '+action)
    button.setAttribute('aria-pressed','false')
    button.onclick=()=>showChoice(hand,button)
    line.insertCell().append(button)
    if(isSelected)choice={hand,button}
   }
  }
  showChoice(choice.hand,choice.button)
 }
 const heading=chart.tHead.insertRow()
 for(const name of ['You',...upcards]){
  const th=document.createElement('th')
  th.scope='col'
  th.textContent=name===11?'A':name
  heading.append(th)
 }
 chart.onkeydown=e=>{
  const delta={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[e.key]
  if(!delta)return
  e.preventDefault()
  const {parentNode:cell}=e.target
  const next=chart.rows[cell.parentNode.rowIndex+delta[0]]?.cells[cell.cellIndex+delta[1]]?.querySelector('button')
  if(next){next.click();next.focus()}
 }
 types.forEach(b=>b.onclick=()=>openChart(b.dataset.type))
 $('myHand').onclick=()=>{openChart();selected.focus({preventScroll:true})}
 $('playGuide').onclick=()=>{
  openChart()
  dialog.showModal()
  dialog.scrollTop=0
 }
 return {update}
})()
