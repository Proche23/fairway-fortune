// Read the line receipt that paid this board. A spent beetle may have
// contributed to a win before it was collected, so do not re-score the grid.
let selectedGlyph=-1
function closeGlyph(){
 selectedGlyph=-1
 $('glyphView').hidden=true
 delete $('frame').dataset.inspect
 for(const tile of $('board').querySelectorAll('.chosen,.related'))tile.classList.remove('chosen','related')
}
function inspectGlyph(index){
 if(busy||automatic)return
 closeGlyph()
 const board=$('board'),cell=board.children[index]
 if(!cell)return
 $('payout')?.click()
 selectedGlyph=index
 const value=state.board[index],c=state.columns.find(c=>c.x===index%5)
 const receipt=state.receipt
 const used=(receipt?.last||[]).filter(hit=>Temple.lines[hit.line].slice(0,hit.count).includes(index))
 const lines=used.length?(used.length===1?'Line '+(used[0].line+1):used.length+' lines')+' · '+money(used.reduce((sum,h)=>sum+h.amount,0)):''
 const view=$('glyphView')
 const name=c?Temple.names[c.person]+' wild':value===-1?'Collected beetle':Temple.names[value]||'Guardian'
 let detail
 if(c){
  detail='Wild reel · '+Math.max(0,c.left-1)+' more spin'+(c.left===2?'':'s')+' at this bet'
  if(value===9)detail+=' · Row locked'
 }else if(value===9)detail=state.free?'Row stays wild · No extra spins':'Locked row · Bonus complete'
 else if(value===-1)detail='Scored as wild · Collected for one free spin'
 else if(value===8)detail='Wild · Three or more start free spins'
 else{
  const rates=receipt?.free?[5,10,25]:Temple.pays[value]
  const scale=state.bet*(receipt?.doubled?2:1)
  detail=rates.map((rate,i)=>(i+3)+' → '+money(rate*scale)).join('　')
 }
 for(const hit of used)for(const i of Temple.lines[hit.line].slice(0,hit.count))board.children[i].classList.add('related')
 cell.classList.add('chosen')
 $('frame').dataset.inspect=String(index)
 $('glyphText').innerHTML='<b>'+name+'</b> <span>'+(lines||(receipt?'No paid line':'Match from the left'))+'</span><div>'+detail+'</div>'
 view.classList.toggle('above',index>=10)
 view.hidden=false
 if(motion())view.animate([{opacity:.4,transform:'translateY('+(index>=10?-6:6)+'px)'},{opacity:1,transform:'none'}],145)
 unlock();note(530+(index%5)*48,0,.12,.042,'triangle',275)
}
document.addEventListener('DOMContentLoaded',()=>{
 const board=$('board')
 board.onclick=e=>{
  if(skipRoll)return skipRoll()
  const tile=e.target.closest('.cell')
  if(!tile)return
  const i=Array.prototype.indexOf.call(board.children,tile)
  if(i===selectedGlyph)closeGlyph()
  else inspectGlyph(i)
 }
 board.onkeydown=e=>{
  const directions={ArrowLeft:-1,ArrowRight:1,ArrowUp:-5,ArrowDown:5}
  if(e.key==='Escape'){closeGlyph();return}
  const enter=e.key==='Enter'||e.code==='Space'
  if(!enter&&!(e.key in directions))return
  e.stopPropagation();e.preventDefault()
  if(skipRoll){if(enter&&!e.repeat){templeTap(board);skipRoll()}return}
  if(enter&&selectedGlyph>=0){templeTap($('closeGlyph'));return closeGlyph()}
  const next=selectedGlyph<0?0:(20+selectedGlyph+(directions[e.key]||0))%20
  if(!busy&&!automatic)templeTap(board.children[next])
  inspectGlyph(next)
 }
 $('closeGlyph').onclick=()=>{closeGlyph();board.focus({preventScroll:true})}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&selectedGlyph>=0)closeGlyph()})
})
