// SportScore REST v1, https://sportscore.com/developers/openapi.yaml
// Keep the visible attribution on screens using this data. See /developers/terms/.
window.ScoreFeed=(()=>{
 const sources=[
  {id:'nba',name:'NBA',sport:'basketball',slug:'national-basketball-association'},
  {id:'ncaam',name:'NCAA Men',sport:'basketball',slug:'ncaa-division-i-mens-basketball'},
  {id:'wnba',name:'WNBA',sport:'basketball',slug:'womens-national-basketball-association'},
  {id:'epl',name:'Premier League',sport:'football',slug:'english-premier-league'},
  {id:'mls',name:'MLS',sport:'football',slug:'united-states-major-league-soccer'},
  {id:'laliga',name:'La Liga',sport:'football',slug:'spanish-la-liga'}
 ]
 const leagues=sources.map(({id,name})=>({id,name}))
 const cache=new Map()
 const eastern=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'})
 const iso=ms=>new Date(ms).toISOString().slice(0,10)
 const plain=value=>typeof value==='string'&&!/[<>\x00-\x1f]/.test(value)?value.trim().slice(0,100):''
 const score=value=>(typeof value==='string'||typeof value==='number')&&/^\d{1,3}$/.test(value)?Number(value):null

 function game(row,source,day){
  const start=Date.parse(row.time)
  if(!Number.isFinite(start)||!/(Z|[+-]\d\d:\d\d)$/.test(row.time))throw Error('Invalid game time')
  // A UTC query can also include midnight of the following day. Only take
  // that game from its own UTC response, where its status is kept current.
  if(iso(start)!==day||row.competition_slug!==source.slug)return null
  const home=plain(row.home),away=plain(row.away),league=source.id
  const homeId=plain(row.home_slug),awayId=plain(row.away_slug)
  if(!home||!away||!homeId||!awayId||homeId===awayId)return null
  const label=plain(row.status_text)
  const canceled=/cancel|postpon|abandon|void|no contest|walkover/i.test(row.status+' '+label)
  const state=canceled?'void':({upcoming:'scheduled',live:'live',finished:'final'})[row.status]
  if(!state||typeof state!=='string')return null
  const scored=state==='live'||state==='final'
  const homeScore=scored?score(row.home_score):null
  const awayScore=scored?score(row.away_score):null
  if(state==='final'&&(homeScore===null||awayScore===null))throw Error('Incomplete final score')
  const detail=state==='scheduled'?'Scheduled':state==='final'?'Final':label||(state==='live'?'Live':'Void')
  // Fixtures have no universal game ID. The same teams can meet again on
  // a different date, and tipoff times can change on the day of a game.
  const date=eastern.format(start).replaceAll('-','')
  const id=league+'-'+date+'-'+homeId+'-vs-'+awayId
  return {id,league,home,away,homeScore,awayScore,start,state,detail}
 }

 // A multi-day view can ask for every league at once. Limit bursts to
 // twelve network calls per second while leaving a single view immediate.
 const starts=[]
 async function request(source,day,fresh){
  while(starts.length>=12){
   const delay=starts[0]+1000-Date.now()
   if(delay>0)await new Promise(resolve=>setTimeout(resolve,delay))
   else starts.shift()
  }
  starts.push(Date.now())
  const query=new URLSearchParams({sport:source.sport,competition:source.slug,date:day})
  if(source.id==='ncaam')query.set('limit','200')
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),10000)
  try{
   const response=await fetch('https://sportscore.com/api/v1/fixtures/?'+query,{
    credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,cache:fresh?'no-store':'default'
   })
   if(!response.ok)throw Error('Score feed unavailable ('+response.status+')')
   const data=await response.json()
   if(data?.date!==day||data.sport!==source.sport||!Array.isArray(data.matches))throw Error('Invalid score feed')
   return data.matches.map(row=>game(row,source,day)).filter(Boolean)
  }finally{clearTimeout(timeout)}
 }

 // Adjacent Eastern days share a UTC request. Share pending work as well
 // as successes, and discard errors so a retry can recover immediately.
 function load(source,day,fresh){
  const key=source.id+day,now=Date.now()
  for(const [k,entry] of cache)if(entry.expires<=now)cache.delete(k)
  if(!fresh&&cache.has(key))return cache.get(key).promise
  const promise=request(source,day,fresh).catch(error=>{
   if(cache.get(key)?.promise===promise)cache.delete(key)
   throw error
  })
  cache.set(key,{promise,expires:now+60000})
  return promise
 }

 async function events(league,date,fresh=false){
  const source=sources.find(l=>l.id===league)
  if(!source||typeof date!=='string'||!/^\d{8}$/.test(date))throw Error('Unknown league or date')
  const day=date.slice(0,4)+'-'+date.slice(4,6)+'-'+date.slice(6)
  const ms=Date.parse(day)
  if(!Number.isFinite(ms)||iso(ms)!==day)throw Error('Invalid score date')
  const days=await Promise.all([day,iso(ms+86400000)].map(d=>load(source,d,fresh)))
  const results=new Map()
  for(const event of days.flat()){
   if(eastern.format(event.start)!==day)continue
   results.set(event.id,{...event})
  }
  return [...results.values()].sort((a,b)=>a.start-b.start)
 }
 return {leagues,events}
})()
