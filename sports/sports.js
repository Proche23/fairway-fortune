(()=>{
'use strict'
const $=id=>document.getElementById(id)
const money=n=>(n/100).toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:n%100?2:0})
const eastern={timeZone:'America/New_York'}
const time=(ms,format={hour:'numeric',minute:'2-digit'})=>new Date(ms).toLocaleString('en-US',{...format,...eastern})
const today=()=>new Date().toLocaleDateString('sv-SE',eastern).replaceAll('-','')
const noon=date=>Date.parse(date.slice(0,4)+'-'+date.slice(4,6)+'-'+date.slice(6)+'T12:00Z')
const dayText=date=>time(noon(date),{weekday:'short',month:'short',day:'numeric'})
const leagueName=id=>ScoreFeed.leagues.find(l=>l.id===id)?.name||id
const text=(tag,label,cls)=>{
 const e=document.createElement(tag)
 if(label!==undefined)e.textContent=label
 if(cls)e.className=cls
 return e
}
const open=(event)=>event.state==='scheduled'?event.start>Date.now():event.state==='live'&&Number.isInteger(event.homeScore)&&Number.isInteger(event.awayScore)
const score=(event,side)=>event[side+'Score']??'–'
const scores=event=>score(event,'away')+'–'+score(event,'home')
const caption=event=>event.away+' at '+event.home
const stateOrder={live:0,scheduled:1,final:2,void:3}
let date=today(),league='nba',rows=[],seq=0,failed=false,loading=false,checking=false,slip,selected,stale=false
for(const {id,name} of ScoreFeed.leagues){
 const button=text('button',name)
 button.dataset.id=id
 button.onclick=()=>{if(id!==league){league=id;load(true)}}
 $('leagues').append(button)
}
function day(d){
 date=new Date(noon(date)+d*86400000).toISOString().slice(0,10).replaceAll('-','')
 load(true)
}
$('prev').onclick=()=>day(-1)
$('next').onclick=()=>day(1)
$('today').onclick=()=>{date=today();load(true)}
$('refresh').onclick=()=>load(false,true)
function message(title,body,label,action){
 const box=text('div',undefined,'empty')
 box.append(text('h2',title),text('p',body))
 if(label){
  const button=text('button',label)
  button.onclick=action
  box.append(button)
 }
 $('fixtures').replaceChildren(box)
}
async function load(change=false,fresh=false){
 const visit=++seq
 if(change)rows=[]
 loading=true
 failed=false
 for(const b of $('leagues').children)b.setAttribute('aria-pressed',String(b.dataset.id===league))
 $('day').textContent=dayText(date)
 $('today').disabled=date===today()
 $('refresh').disabled=true
 $('status').className=''
 $('status').textContent='Checking scores…'
 paint()
 try{
  const events=await ScoreFeed.events(league,date,fresh)
  if(visit!==seq)return
  rows=events
  $('status').textContent='Checked '+time(Date.now())+' ET · Scores may lag'
 }catch{
  if(visit!==seq)return
  failed=true
  $('status').className='error'
  $('status').textContent=rows.length?'Update failed · Picks paused':'Score feed unavailable'
 }finally{
  if(visit===seq){
   loading=false
   $('refresh').disabled=false
   paint()
   if(fresh)TicketDesk.check().then(update)
  }
 }
}
function paint(){
 const p=Bank.progress(),access=p.games.includes('sports'),tickets=Bank.tickets()
 $('wallet').textContent=money(p.cash)
 $('level').textContent='Level '+p.level+' · Max $'+p.max
 $('unlock').hidden=access
 $('accessNote').textContent=access?'Pick a winner before the game or choose who scores more from a live score. A win returns 2× your stake.':'Scores are free. Unlock Sports Picks in the Hub for '+money(p.price)+' play dollars.'
 renderTickets(tickets)
 if(!rows.length){
  if(loading)return message('Checking the schedule',leagueName(league)+' · '+dayText(date))
  if(failed)return message('Scores are unavailable','Your tickets stay saved. Try the feed again in a moment.','Retry',()=>load(false,true))
  return message('No '+leagueName(league)+' games','No fixtures listed for '+dayText(date)+'. Choose another day or league.','Next day',()=>day(1))
 }
 const el=$('fixtures'),focused=el.contains(document.activeElement)?document.activeElement.dataset.event:null
 const fixtures=[...rows].sort((a,b)=>stateOrder[a.state]-stateOrder[b.state]||a.start-b.start)
 const fragment=document.createDocumentFragment()
 for(const event of fixtures){
  const fixture=text('div',undefined,'fixture '+event.state),head=text('div',undefined,'fixtureHead')
  const scheduled=event.state==='scheduled',active=event.state==='live'
  const label=scheduled?(open(event)?'Upcoming':'Start pending'):active?'Live':event.state==='void'?'Off':'Final'
  head.append(text('b',label),text('span',active||event.state==='void'?event.detail:time(event.start)+' ET'))
  const box=text('div',undefined,'matchup'),teams=text('div')
  for(const side of ['away','home']){
   const team=text('div',undefined,'team')
   const name=event[side],parts=name.split(/\s+/)
   const mark=text('i',(parts.length===1?name.slice(0,2):parts[0][0]+parts.at(-1)[0]).toUpperCase())
   mark.setAttribute('aria-hidden','true')
   team.append(mark,text('span',name))
   if(!scheduled&&event.state!=='void')team.append(text('b',score(event,side)))
   teams.append(team)
  }
  box.append(teams)
  const existing=tickets.find(t=>t.id===event.id)
  if(existing)box.append(text('small',existing.status==='open'?'Picked':resultName(existing)))
  else if(open(event)&&access){
   const pick=text('button',active?'Live pick':'Pick',active?'gold':'')
   pick.setAttribute('aria-label','Pick a team for '+caption(event))
   pick.dataset.event=event.id
   pick.disabled=failed||loading
   pick.onclick=()=>choose(event)
   box.append(pick)
  }
  fixture.append(head,box)
  fragment.append(fixture)
 }
 el.replaceChildren(fragment)
 if(focused)Array.from(el.querySelectorAll('button')).find(b=>b.dataset.event===focused)?.focus({preventScroll:true})
}
const resultName=t=>({won:'Won',lost:'Lost',void:'Refund',push:'Tie',open:'Open'})[t.status]
function renderTickets(tickets){
 const list=$('history')
 const count=tickets.filter(t=>t.status==='open').length
 $('jump').textContent=count?'My tickets · '+count+' open':'My tickets'
 list.replaceChildren()
 if(!tickets.length){list.append(text('p','Your picks and results will appear here.'));return}
 for(const t of tickets.sort((a,b)=>Number(b.status==='open')-Number(a.status==='open')||b.placed-a.placed)){
  const item=text('div',undefined,'ticket'),first=text('div'),last=text('div')
  first.append(text('strong',t[t.side]),text('b',resultName(t)))
  item.append(first,text('small',leagueName(t.league)+' · '+dayText(t.date)+' · '+time(t.start)+' ET'),text('small',caption(t)))
  if(t.state==='live')item.append(text('small','From '+scores(t)+' at '+time(t.placed)+' ET'))
  if(Number.isInteger(t.finalHome))item.append(text('small','Final '+t.finalAway+'–'+t.finalHome))
  last.append(text('span',money(t.stake)+' staked'),text('span',t.status==='open'?money(t.stake*2)+' if won':money(t.payout)+' returned',t.status))
  item.append(last)
  list.append(item)
 }
}
function choose(event){
 if(checking||failed||!open(event))return
 slip={...event,date}
 selected=null;stale=false
 $('amount').value='1'
 $('warn').textContent=''
 describe()
 $('slip').showModal()
 $('slip').scrollTop=0
}
function describe(){
 const live=slip.state==='live'
 $('match').textContent=leagueName(slip.league)+' · '+dayText(slip.date)+' · '+(live?'Live':time(slip.start)+' ET')
 $('pickTitle').textContent=live?'Who adds more?':'Who wins?'
 $('rule').textContent=(live?'Only scoring after '+scores(slip)+' counts. ':'Final score including overtime. ')+'A tie returns your stake. One pick per game.'
 $('sides').replaceChildren()
 for(const side of ['away','home']){
  const b=text('button')
  b.dataset.side=side
  b.append(text('span',slip[side]))
  if(live)b.append(text('b',score(slip,side)))
  b.onclick=()=>{selected=side;calculate()}
  $('sides').append(b)
 }
 calculate()
}
function calculate(){
 const p=Bank.progress(),cap=Math.min(p.max,Math.floor(p.cash/100)),amount=$('amount').valueAsNumber
 const valid=Number.isSafeInteger(amount)&&amount>0&&amount<=cap
 for(const b of $('sides').children){
  b.setAttribute('aria-pressed',String(b.dataset.side===selected))
  b.disabled=checking||stale
 }
 $('amount').max=String(cap)
 $('amount').disabled=checking||stale
 $('max').disabled=checking||stale||cap<1
 $('limit').textContent='Max $'+cap+' · '+money(p.cash)+' available'
 $('net').textContent=valid?'Win returns '+money(amount*200)+' including your stake. Lose '+money(amount*100)+' if wrong.':cap?'Enter a whole amount from $1 to $'+cap+'.':'Refresh Funds in the Hub to play.'
 $('confirm').disabled=checking||stale||!selected||!valid||!p.games.includes('sports')
 $('confirm').textContent=checking?'Checking score…':'Confirm pick'+(valid?' · '+money(amount*100):'')
}
$('amount').oninput=calculate
$('max').onclick=()=>{$('amount').value=$('amount').max;calculate()}
$('confirm').onclick=async()=>{
 if(checking||stale||!selected||!$('slip').open)return
 const quoted=slip,side=selected,stake=$('amount').valueAsNumber*100
 checking=true
 $('warn').textContent=''
 calculate()
 try{
  const events=await ScoreFeed.events(quoted.league,quoted.date,true)
  if(league===quoted.league&&date===quoted.date){
   rows=events
   failed=false
   $('status').textContent='Checked '+time(Date.now())+' ET · Scores may lag'
   paint()
  }
  if(!$('slip').open||slip!==quoted)return
  const current=events.find(e=>e.id===quoted.id)
  if(!current||!open(current)||current.away!==quoted.away||current.home!==quoted.home){
   stale=true
   $('warn').textContent='This pick is closed. No play dollars spent.'
   return
  }
  if(current.state!==quoted.state||current.start!==quoted.start||current.homeScore!==quoted.homeScore||current.awayScore!==quoted.awayScore){
   slip={...current,date:quoted.date}
   selected=null
   describe()
   $('warn').textContent='The game changed. Review the new score and pick again. Nothing was spent.'
   return
  }
  const ticket=await Bank.placeTicket({...current,date:quoted.date,side,stake})
  if(ticket.error){$('warn').textContent=ticket.error;return}
  $('slip').close()
  $('notice').textContent=money(stake)+' on '+ticket[side]+'. Your pick is saved.'
  $('status').textContent='Pick saved · '+ticket[side]+' · '+money(stake)
  paint()
 }catch{
  $('warn').textContent='Couldn’t verify the latest score. Try again when the feed is available.'
 }finally{checking=false;calculate()}
}
function update(results=[]){
 if(results.length)$('notice').textContent=results.length+' settled · '+money(results.reduce((sum,t)=>sum+t.payout,0))+' returned'
 paint()
 if($('slip').open)calculate()
}
function refresh(){if(!document.hidden&&!checking&&!loading)load()}
addEventListener('storage',e=>{if(e.key===Bank.key||!e.key)update()})
addEventListener('pageshow',e=>{if(e.persisted)refresh()})
document.addEventListener('visibilitychange',refresh)
setInterval(refresh,60000)
load(true)
TicketDesk.watch(update)
})()
