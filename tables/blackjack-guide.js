// Six decks, stand on soft 17, dealer peek, one split, no surrender.
// The hint glow and automatic actions use the same basic strategy.
// Inputs stop at the active hand, the upcard and available actions.
const BlackjackStrategy=(()=>{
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
  const base=drawOrStay(total,soft,up)
  const canDouble=cards.length===2&&options.double!==false
  const canSplit=options.split!==false
  const das=options.doubleAfterSplit!==false
  const play=canSplit&&pair&&splitPair(pair,up,das)?'split':
   canDouble&&shouldDouble(total,soft,up)?'double':base
  return {play}
 }
 return {advice,value}
})()

const BlackjackGuide=(()=>{
 const hints=document.getElementById('hints')
 const actions=document.getElementById('actions').children
 const key='slotHub.blackjack.hints'
 let enabled=true,move=null,automatic=false
 try{enabled=localStorage.getItem(key)!=='off'}catch{}
 function highlight(){
  hints.setAttribute('aria-checked',enabled)
  for(const button of actions){
   const best=(enabled||automatic)&&move===button.id&&!button.disabled
   button.classList.toggle('bjgold',best)
   if(best)button.setAttribute('aria-description','Recommended move')
   else button.removeAttribute('aria-description')
  }
 }
 hints.onclick=()=>{
  enabled=!enabled
  try{localStorage.setItem(key,enabled?'on':'off')}catch{}
  highlight()
 }
 function update(turn,auto){
  automatic=auto
  move=turn?BlackjackStrategy.advice(turn.cards,turn.upcard.rank,turn).play:null
  highlight()
  return move
 }
 return {update}
})()
