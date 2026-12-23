// Only a read-only native/server adapter may supply global scores. Never send
// local records or localStorage to the service. The web build ships disconnected.
const Rankings=(()=>{
 const $=id=>document.getElementById(id)
 const dollars=n=>(n/100).toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:n%100?2:0})
 const boards={
  peak:['Peak balance',dollars,'Highest play balance recorded, including free refills.'],
  win:['Largest credit',dollars,'Largest single increase from gameplay. Some games credit a bonus in several parts.'],
  games:['Games unlocked',n=>n+' / 18','All permanent unlocks, including the three starting games.']
 }
 let active='peak',personal,sequence=0
 const trophy=`<svg class="cup" viewBox="0 0 300 200" aria-hidden="true">
 <defs><linearGradient id="goldCup"><stop stop-color="#90511c"/><stop offset=".21" stop-color="#ffce68"/><stop offset=".38" stop-color="#fff5c7"/><stop offset=".58" stop-color="#fbba46"/><stop offset=".8" stop-color="#ae641b"/><stop offset="1" stop-color="#ffe188"/></linearGradient>
 <g id="laurel"><path d="M125 175Q55 157 62 69" fill="none" stroke="#be914e" stroke-width="3"/>
 <path d="M63 88q-19-15-7-38 11 19 7 38m3 19q-26-9-27-32 23 15 27 32m8 20q-26-4-34-26 27 8 34 26m13 21q-32-2-39-19 29 3 39 19m23 17q-34 3-43-10 29-3 43 10m-44-64q-4-22 12-32 0 20-12 32m7 22q-8-22 8-33 2 19-8 33m13 20q-13-18-1-33 5 18 1 33m22 19q-18-10-13-31 14 12 13 31"/></g></defs>
 <g fill="url(#goldCup)" stroke="none"><use href="#laurel"/><use href="#laurel" transform="translate(300) scale(-1 1)"/>
 <path d="M103 47H82Q80 88 120 94M197 47h21q2 41-38 47" fill="none" stroke="url(#goldCup)" stroke-width="9"/>
 <path d="M100 35h100q-4 64-43 77l3 27 21 10v6h-62v-6l21-10 3-27q-39-13-43-77"/>
 <rect x="94" y="30" width="112" height="10" rx="5"/><rect x="133" y="111" width="34" height="7" rx="3"/>
 <rect x="111" y="156" width="78" height="19" rx="4"/><rect x="105" y="174" width="90" height="6" rx="3"/>
 <path fill="#6d370e" d="m150 50 6 14 15 1-11 10 3 15-13-8-13 8 3-15-11-10 15-1zM119 160h62v10h-62z"/>
 <path fill="#fff4ba" d="m34 31 3 10 9 3-9 2-3 11-3-11-9-2 9-3zm195 84 3 9 10 3-10 3-3 10-3-10-10-3 10-3zm-26-98 2 5 6 2-6 2-2 6-2-6-6-2 6-2z"/></g></svg>`
 function init(){
  $('rankings').innerHTML=`<div class="hall">${trophy}<div><h2>Global Leaderboards</h2>
  <p>Personal best <span>·</span> <span id="recordName"></span></p><strong id="localRecord"></strong></div></div>
  <div class="boards" role="group" aria-label="Leaderboard category">${Object.entries(boards).map(([id,[label]])=>'<button data-metric="'+id+'">'+label+'</button>').join('')}</div>
  <p id="metricInfo"></p>
  <table id="world" hidden><thead><tr><th>Rank</th><th>Player</th><th id="scoreHeading"></th></tr></thead><tbody></tbody></table>
  <div class="boardStatus" role="status"><b id="worldStatus"></b><p id="worldInfo"></p></div>
  <button id="refreshScores" hidden>Retry</button>`
  for(const b of $('rankings').querySelectorAll('[data-metric]'))b.onclick=()=>{active=b.dataset.metric;update();load()}
  $('refreshScores').onclick=load
 }
 function update(){
  const [label,format,info]=boards[active]
  $('recordName').textContent=label
  $('localRecord').textContent=format(active==='games'?personal.games.length:personal[active])
  $('metricInfo').textContent=info
  $('scoreHeading').textContent=label
  for(const b of $('rankings').querySelectorAll('[data-metric]'))b.setAttribute('aria-pressed',String(b.dataset.metric===active))
 }
 function status(title,info=''){
  $('worldStatus').textContent=title
  $('worldInfo').textContent=info
 }
 async function load(){
  const token=++sequence,metric=active
  $('world').hidden=true
  $('refreshScores').hidden=true
  const service=window.GameHubBoards
  if(!service?.top)return status('Global rankings are offline','Your records are saved in this browser. No scores are shared.')
  status('Loading global scores…')
  let timer
  try{
   const rows=await Promise.race([service.top(metric,50),new Promise((_,reject)=>{timer=setTimeout(reject,8000)})])
   if(token!==sequence)return
   if(!Array.isArray(rows)||rows.length>50)throw Error()
   const body=document.createDocumentFragment()
   let last=Infinity
   for(const [i,r] of rows.entries()){
    if(!Number.isSafeInteger(r?.score)||r.score<0||r.score>last||metric==='games'&&r.score>18||typeof r.alias!=='string'||!r.alias.trim()||r.alias.length>36)throw Error()
    last=r.score
    const tr=document.createElement('tr')
    for(const text of ['#'+(i+1),r.alias,boards[metric][1](r.score)])tr.insertCell().textContent=text
    body.append(tr)
   }
   $('world').tBodies[0].replaceChildren(body)
   $('world').hidden=!rows.length
   status(rows.length?'Top '+rows.length+' worldwide':'No published scores yet')
  }catch{
   if(token!==sequence)return
   status('Scores unavailable','Your personal records are still here.')
   $('refreshScores').hidden=false
  }finally{clearTimeout(timer)}
 }
 function render(p){
  const first=!personal
  if(first)init()
  personal=p
  update()
  if(first||!visible)load()
  visible=true
 }
 let visible=false
 addEventListener('hashchange',()=>{if(location.hash!=='#leaderboards'){visible=false;sequence++}})
 return {render}
})()
