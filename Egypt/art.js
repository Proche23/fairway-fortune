const art=(()=>{
 const gradient=(id,colors)=>'<linearGradient id="'+id+'" x2=".3" y2="1">'+colors.split(' ').map((c,i,a)=>'<stop offset="'+i/(a.length-1)+'" stop-color="#'+c+'"/>').join('')+'</linearGradient>'
 const gold='url(#gold)',blue='url(#blue)'
 const gem=(shape,id)=>`<clipPath id="cut${id}"><path d="${shape}"/></clipPath>
 <path d="${shape}" fill="url(#gem${id})" stroke="${gold}" stroke-width="7"/>
 <g clip-path="url(#cut${id})" stroke="none">
 <path d="M0 0L32 31 68 31 100 0Z M0 0L32 31 27 60 0 50Z M50 99L73 60 100 50Z" fill="white" opacity=".48"/>
 <path d="M100 0L68 31 73 60 100 50ZM0 50L27 60 50 99Z" fill="#230739" opacity=".5"/>
 <path fill="white" opacity=".25" d="M27 60L50 70 73 60 50 100Z"/>
 <path d="M32 31H68L73 60 50 70 27 60Z" fill="url(#gem${id})" stroke="#fff7"/>
 </g><path d="M32 16L34 29 45 31 34 33 32 45 30 33 19 31 30 29Z" fill="white" stroke="none"/>`
 const mirror=s=>s+'<g transform="translate(100 0) scale(-1 1)">'+s+'</g>'
 const shapes=[
 gem('M50 7L88 46 50 93 12 46Z',0),
 gem('M29 12H71L87 29V71L71 88H29L13 71V29Z',1),
 gem('M50 7L89 32 79 76 50 90 21 76 11 32Z',2),
 mirror('<path d="M50 79Q16 81 5 39Q42 41 50 79" fill="#475df3"/><path d="M50 79Q19 63 20 20Q51 34 50 79" fill="'+blue+'"/>')+
 '<path d="M50 77Q22 46 50 6Q78 46 50 77" fill="url(#pink)"/><path d="M50 77L50 30M25 85H75" stroke-width="6"/>',
 '<path fill-rule="evenodd" d="M43 44C-15-8 115-8 57 44L83 41V56L56 53 60 94H40L44 53 17 56V41ZM50 39C77 6 23 6 50 39" fill="'+gold+'" stroke="#ffed93"/>',
 '<path fill="none" stroke-width="7" d="M9 32Q34 8 65 23T95 23M40 55V83L49 74M56 54Q79 99 89 69Q89 61 81 67"/><path fill="#fff5cb" stroke-width="6" d="M9 49Q31 15 71 41L88 46Q40 70 9 49Z"/><circle cx="43" cy="44" r="15" fill="'+blue+'"/><circle cx="43" cy="44" r="8" fill="#0d1630" stroke="none"/><circle cx="46" cy="40" r="3" fill="#fff" stroke="none"/>',
 '<circle cx="50" cy="17" r="13" fill="url(#gem0)"/>'+
 mirror('<path fill="'+blue+'" d="M38 38L3 15Q2 61 37 69Z"/><path d="M3 27L37 46M7 40L37 54M14 53L35 61"/><path fill="none" d="M38 45L26 24 40 14"/>')+
 '<ellipse cx="50" cy="50" rx="18" ry="25" fill="'+blue+'"/><path d="M33 44H67M50 44V75"/><path fill="#40135b" d="M13 67H87L83 91H17Z"/><text x="50" y="86" text-anchor="middle" font-family="Georgia" font-size="19" font-weight="bold" stroke="none" fill="#fff799">WILD</text>'
 ]
 document.body.insertAdjacentHTML('afterbegin',`<svg width="0" height="0" style="position:absolute"><defs>
 ${gradient('gold','fffddb ffc237 a14c00 fff395 f2910c')}
 ${gradient('blue','aaffff 00dacd 056fa8 052579')}
 ${gradient('pink','fff0ff ff6de6 ab1378')}
 ${['ffaf58 ff244c 940022 ff5531','fa9bff af3cff 480297 e559ff','dcff72 33eb75 006058 22ffb3'].map((c,i)=>gradient('gem'+i,c)).join('')}
 ${shapes.map((s,i)=>'<g id="symbol'+i+'" stroke="'+gold+'" stroke-width="3" stroke-linejoin="round">'+s+'</g>').join('')}
 </defs></svg>`)
 return i=>`<svg viewBox="0 0 100 100" role="img" aria-label="${Temple.names[i]}"><use href="#symbol${i}"/></svg>`
})()
