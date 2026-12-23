// The chest is decorative. Only the button's existing .chosen state opens it.
// Nothing here reads a prize or advances the game's random stream.
const Diving=(()=>{
 const gems=[
  ['#97faff','#1298fc','#1936c5'],
  ['#ffadb9','#ff2961','#b20052'],
  ['#a4fff0','#09dbad','#006873']
 ]
 function chest(index){
  const id='dive-'+index+'-',paint=name=>'url(#'+id+name+')'
  const [light,mid,dark]=gems[index%3]
  const grad=(key,colors,horizontal=false)=>`<linearGradient id="${id+key}" ${horizontal?'':'x2="0" y2="1"'}>${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
  const gold=paint('gold'),band=paint('band'),wood=paint('wood'),dome=paint('dome')
  const use=(piece,x,y,scale=1)=>`<use href="#${id+piece}" transform="translate(${x} ${y}) scale(${scale})"/>`
  const jewel=(x,y,size,angle=0)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">
   <path d="M-15 0 -7-10H7L15 0 0 13Z" fill="${dark}" stroke="#34112c" stroke-width="2"/>
   <path d="M-15 0 -7-10H7L15 0Z" fill="${light}"/>
   <path d="M-7-10 0 0 7-10ZM-15 0 0 13 -7 0ZM7 0 0 13 15 0Z" fill="${mid}"/>
   <path d="M-7 0H7L0 13Z" fill="${light}"/><path d="M-7-10 -13 0 -3-5Z" fill="#fff"/>
  </g>`
  const straps=[50,140].map(x=>`<g transform="translate(${x} 0)">
   <path d="M0 86H16V136H0Z" fill="${band}" stroke="#602305" stroke-width="2"/>
   ${[94,111,128].map(y=>use('stud',8,y)).join('')}
  </g>`).join('')
  const hoops=[50,140].map(x=>`<g transform="translate(${x} 0)">
   <path d="M-18 29H-2Q15 30 16 56V78H0V56Q0 32-18 29Z" fill="${gold}" stroke="#642305" stroke-width="2"/>
   <path d="M-14 30Q1 35 2 54V74" stroke="#fffea1" stroke-width="2" fill="none"/>
   ${use('stud',3,39,.75)}${use('stud',8,60)}
  </g>`).join('')
  const bubbles=[[15,101,6],[29,78,3],[9,133,3],[162,70,7],[169,111,4],[141,41,3],[69,29,4],[111,55,3]]
   .map(([x,y,r],n)=>`<g transform="translate(${x} ${y})"><g class="dive-bubble" style="--i:${n}">
    <circle r="${r}" fill="#58f5ff" fill-opacity=".2" stroke="#b9fffc" stroke-width=".85"/>
    <circle cx="${-r*.32}" cy="${-r*.38}" r="${r*.26}" fill="white"/>
   </g></g>`).join('')
  const glitter=[[19,45],[35,0],[60,22],[93,5],[151,25],[168,57],[116,-5],[5,95],[173,107],[137,71],[46,58]]
   .map(([x,y],n)=>`<g transform="translate(${x} ${y})"><g class="dive-spark" style="--i:${n};--dx:${91-x}px;--dy:${73-y}px">
    ${n%3===1?jewel(0,0,.5):use('star',0,0,n%2?.8:1)}
   </g></g>`).join('')
  return `<span class="dive-box" aria-hidden="true" style="--gem:${mid};--slot:${index}">
  <svg viewBox="0 0 180 154" focusable="false">
   <defs>
    ${grad('gold',['#ffffeb','#ffdf75','#ffac22','#ac4409','#ffd355'])}
    ${grad('band',['#8f3804','#ffb629','#fffee2','#fdb72b','#8d3307'],true)}
    ${grad('wood',['#692312','#c65719','#882310','#be4816','#521327'])}
    ${grad('dome',['#7c1b12','#ff9b46','#c3511a','#a12b0d','#621423'])}
    ${grad('velvet',[dark,'#070c28','#1c1226'])}
    <radialGradient id="${id}glow"><stop stop-color="white"/><stop offset=".22" stop-color="#fffbac"/><stop offset=".55" stop-color="#ffce47" stop-opacity=".62"/><stop offset="1" stop-color="#ffc408" stop-opacity="0"/></radialGradient>
    <g id="${id}stud"><circle cy="1" r="3.7" fill="#5e2608"/><circle r="3" fill="${gold}"/><circle cx="-1" cy="-1" r="1.1" fill="#fff9bb"/></g>
    <g id="${id}star"><path d="M0-13 2-3 10 0 2 3 0 13 -2 3 -10 0 -2-3Z" fill="#ffde68"/><path d="M0-10 1-1 8 0 1 1 0 10 -1 1 -8 0 -1-1Z" fill="white"/></g>
    <g id="${id}coin"><ellipse rx="13" ry="6" cy="3" fill="#be5902" stroke="#723606" stroke-width="1.5"/><ellipse rx="13" ry="5" fill="${gold}" stroke="#ffec60" stroke-width="1.75"/></g>
   </defs>
   <ellipse cx="91" cy="136" rx="82" ry="13" fill="#00081c" opacity=".64"/>
   <g transform="matrix(1 -.075 0 1 0 7)">
    <g class="dive-back">
     <path d="M15 68V20Q15 7 28 7H125Q137 7 137 20V68Z" fill="${gold}" stroke="#3b1612" stroke-width="3"/>
     <rect x="23" y="15" width="106" height="45" rx="7" fill="${paint('velvet')}" stroke="#803706" stroke-width="3"/>
     <path d="M33 35H54L76 21 98 35H119" stroke="#fbb850" fill="none" stroke-width="2"/>
    </g>
    <path d="M15 64H136L164 81V138L43 142 15 124Z" fill="#452013" stroke="#321011" stroke-width="4"/>
    <g class="dive-hoard">
     <path d="M15 65H137L164 81H43Z" fill="${gold}"/>
     ${[[39,64],[55,57],[74,62],[70,51],[94,53],[117,58],[134,62],[53,72],[84,73],[115,68],[140,74]].map(([x,y])=>use('coin',x,y)).join('')}
     ${jewel(47,60,.69,-19)}${jewel(95,51,1.25,9)}${jewel(122,69,.82,20)}
     <g class="dive-flare">
      <circle cx="90" cy="65" r="97" fill="${paint('glow')}"/>
      <path d="M74 74 11 13 79 58 55-2 93 49 113-8 104 49 164 7 112 69Z" fill="#fffed3" opacity=".65"/>
     </g>
    </g>
    <path d="M15 65 43 81V141L15 124Z" fill="#782314" stroke="#492314" stroke-width="3"/>
    <path d="M15 84 43 101M15 101 43 118" stroke="#3c1021" stroke-width="3"/>
    <path d="M16 67 24 71V122L42 131V142L15 125Z" fill="${band}" stroke="#6d3108" stroke-width="2"/>
    <path d="M43 81H164V141H43Z" fill="${wood}" stroke="#401020" stroke-width="3"/>
    <path d="M43 102H164M43 119H164" stroke="#4f0c11" stroke-width="3"/>
    <path d="M43 104H164M43 121H164" stroke="#f2873b" stroke-width="1"/>
    ${straps}
    <path d="M42 132H164V142H42Z" fill="${gold}" stroke="#692707" stroke-width="2"/>
    <g class="dive-lid">
     <path d="M15 66V49Q15 29 26 29H145Q164 29 164 58V79H43Z" fill="${dome}" stroke="#34121b" stroke-width="4"/>
     <path d="M30 34H155M41 47H163M43 62H163" stroke="#79200c" stroke-width="2"/>
     <path d="M43 49H163M43 64H163" stroke="#f69541" stroke-width="1"/>
     <path d="M15 65V49Q15 28 26 29Q43 31 43 57V81Z" fill="#70201a" stroke="${band}" stroke-width="6"/>
     <path d="M22 49 38 59M22 59 38 69" stroke="#411522" stroke-width="3"/>
     ${hoops}
     <path d="M15 59 43 74H164V81H43L15 66Z" fill="${gold}" stroke="#923103" stroke-width="1.8"/>
     <path d="M68 54 85 48 103 31 121 48 137 54 121 60 103 76 85 60Z" fill="${gold}" stroke="#612509" stroke-width="2"/>
     ${jewel(103,54,1.12)}
     <g transform="translate(96 46)"><g class="dive-glint">${use('star',0,0)}</g></g>
    </g>
    <path d="M15 66 43 81H164V88H43L15 73Z" fill="${gold}" stroke="#702a05" stroke-width="2"/>
    <path d="M44 81H164" stroke="#fff7bd" stroke-width="2"/>
    <path d="M88 82 103 76 119 82V102L103 116 88 102Z" fill="${gold}" stroke="#59250c" stroke-width="3"/>
    <path d="M91 84 103 80 116 84V100L103 111 91 100Z" fill="${band}" stroke="#fff58e" stroke-width="1.5"/>
    <path d="M100 95A5 5 0 1 1 106 95L109 104H97Z" fill="#35132a"/>
   </g>
   ${bubbles}${glitter}
  </svg></span>`
 }
 // Reuse the bubbles in the selected chest. Its SVG can be different sizes,
 // so project the prize heading into each bubble's local coordinates.
 function rise(button,title,animate){
  const box=title.getBoundingClientRect()
  const bubbles=button.querySelectorAll('.dive-bubble')
  for(const [i,bubble] of bubbles.entries()){
   const matrix=bubble.parentNode.getScreenCTM()
   if(!matrix||!matrix.a||!matrix.d)continue
   const end=new DOMPoint(box.left+box.width/2+(i-3.5)*5,box.bottom+3).matrixTransform(matrix.inverse())
   const sway=(i%2?1:-1)*14
   animate(bubble,[
    {opacity:0,transform:'translate(0,12px) scale(.7)',offset:.15+i*.03},
    {opacity:.88,transform:'translate('+(end.x*.4+sway)+'px,'+end.y*.52+'px) scale(1.2)',offset:.53+i*.024},
    {opacity:0,transform:'translate('+end.x+'px,'+end.y+'px) scale(.55)'}
   ],810+i*27,'ease-out')
  }
  animate(title,[{textShadow:'none',offset:.56},{textShadow:'0 0 12px #59f1fa',offset:.8},{textShadow:'none'}],1050)
 }
 return {chest,rise}
})()
