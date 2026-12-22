const cardArt = (() => {
 const suits = ['♠','♥','♣','♦']
 const faces = ['A','2','3','4','5','6','7','8','9','10','J','Q','K']
 const layouts = {
  1:[[50,70]], 2:[[50,24],[50,116]], 3:[[50,70]],
  4:[[30,24],[70,24],[30,116],[70,116]], 5:[[50,70]],
  6:[[30,70],[70,70]], 7:[[50,47]], 8:[[50,93]],
  9:[[30,54],[70,54],[30,86],[70,86],[50,70]],
  10:[[30,54],[70,54],[30,86],[70,86],[50,39],[50,101]]
 }
 const parts = [[],[1],[2],[2,3],[4],[4,5],[4,6],[4,6,7],[4,6,7,8],[4,9],[4,10]]
 function court(rank,suit) {
  const hat=rank===11?'<path fill="#277491" d="M32 32Q42 5 64 21L67 32Z"/><path fill="currentColor" d="M57 25Q78 0 75 16Z"/>':
   '<path fill="#efba44" d="M35 32L29 14L40 23L48 12L56 23L67 14L62 32Z"/><circle cx="48" cy="25" r="3" fill="currentColor"/>'
  const half=`<g stroke="#202032" stroke-width="1.4"><path fill="#213864" d="M21 70V62L50 46L79 62V70"/>
   <path fill="#f8d19c" d="M36 31H62V47L51 58L40 50L41 44H35L39 39Z"/>
   <path d="M43 38h4m-5 10h6" stroke-width="2.5"/>
   <path fill="#bf393c" d="M23 70L31 56L48 70M52 70L70 54L79 70Z"/>
   <path fill="#eab339" d="M56 31Q60 50 50 53L58 64Q79 47 62 30Z"/>
   ${rank===13?'<path fill="#eab339" d="M38 49L50 51L55 44L51 61L40 57Z"/>':''}
   ${hat}<path fill="#f6ca58" d="M33 29H65V34H33Z"/></g>
   <text x="31" y="47" font-size="15">${suit}</text>`
  return '<rect x="21" y="10" width="58" height="120" fill="#ffedbe" stroke="currentColor"/>'+half+'<g transform="rotate(180 50 70)">'+half+'</g>'
 }
 return function(card,hidden=false) {
  if(hidden) return '<div class="bjcard back" role="img" aria-label="Face down"><span>♠</span></div>'
  const {rank,suit}=card, symbol=suits[suit]
  const index=`<text x="11" y="19" font-size="${rank===10?17:21}" font-weight="bold">${faces[rank-1]}</text><text x="11" y="36" font-size="19">${symbol}</text>`
  const body=rank>10?court(rank,symbol):parts[rank].flatMap(i=>layouts[i]).map(([x,y])=>`<text x="${x}" y="${y}" dy=".33em" transform="rotate(${y>70?180:0} ${x} ${y})" font-size="${rank===1?63:25}">${symbol}</text>`).join('')
  return `<div class="bjcard" role="img" aria-label="${faces[rank-1]} of ${['spades','hearts','clubs','diamonds'][suit]}"><svg viewBox="0 0 100 140" style="color:${suit%2?'#bc122a':'#16192b'}" fill="currentColor" text-anchor="middle" font-family="Georgia,serif">${index}<g transform="rotate(180 50 70)">${index}</g>${body}</svg></div>`
 }
})()
