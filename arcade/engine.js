// Outcomes are resolved before animation. No drawing code, timing or skip input
// participates in any roll. Each column is an array from top to bottom.
const Reels=(()=>{
 const WILD=9,COIN=10,SCATTER=11
 // Fixed probabilities for the 100% play-dollar baseline. See audit/slots.cjs
 // and audit/cascades.cjs. No balance, history or play speed enters a spin.
 const odds=Object.freeze({
  titan:.10514613276441802, // smash
  storm:.22065085656399397, // lightning on a paying drop
  tide:.030868482130891304,heist:.036627801254990607,
  dragon:.036714663946236244,disco:.05973101863650274, // middle wilds
  ember:.0888304817673002, // initial coin
  frost:.043547771407757785,crown:.04459027190404075 // paid scatters
 })
 const wheel=[200,500,100,1000,200,300,100,800]
 const paths={
  3:['00000','11111','22222','01210','21012','00122','22100','10001','12221','01110'],
  4:['00000','11111','22222','33333','01210','32123','12321','21012','01110','32223','10101','23232','00123','33210','12221'],
  classic:['000','111','222','012','210']
 }
 function lines(g){return paths[g.cols===3?'classic':g.rows]}
 function random(){
  const pool=new Uint32Array(512)
  let i=pool.length
  return ()=>{if(i===pool.length){crypto.getRandomValues(pool);i=0}return pool[i++]/4294967296}
 }
 const weights={
  classic:[7,14,18,27,34],sugar:[6,9,12,14,16,20,23],
  regular:[5,6,8,9,10,13,15,16,18],storm:[5,6,8,9,11,13,14,16,18],
  tide:[3,4,6,10,12,13,15,17,20]
 }
 function pick(list,rng){
  let n=rng()*100
  for(let i=0;i<list.length;i++)if((n-=list[i])<0)return i
  return list.length-1
 }
 function normal(g,rng){
  return pick(g.cols===3?weights.classic:weights[g.id]||weights.regular,rng)
 }
 function spin(g,rng=random()){
  const id=g.id,frames=[]
  const int=n=>Math.floor(rng()*n)
  const one=a=>a[int(a.length)]
  const token=()=>one(id==='tide'?[25,25,25,25,25,25,50,50,50,75,100,125,200,500]:[25,25,50,50,50,100,100,200,300,500])
  let choice=null
  function tile(x,free){
   if(id==='ember'&&rng()<odds.ember)return COIN
   if(!free&&(id==='frost'||id==='crown')&&rng()<odds[id])return SCATTER
   if(x>0&&x<g.cols-1){
    const p=['heist','dragon','disco','tide'].includes(id)?odds[id]:free?.06:.028
    if(rng()<p)return WILD
   }
   return normal(g,rng)
  }
  function board(free=false){
   return Array.from({length:g.cols},(_,x)=>Array.from({length:id==='dragon'?2+int(4):g.rows},()=>tile(x,free)))
  }
  const where=(b,v)=>b.flatMap((c,x)=>c.flatMap((s,y)=>s===v?[x*10+y]:[]))
  function add(b,mode='spin',label='',props={}){
   const f={b,mode,label,hits:[],...props}
   frames.push(f)
   return f
  }
  function hit(f,label,cells,amount,path=false,detail={}){
   f.hits.push({label,cells,amount,path,...detail})
  }
  const pay=(s,len)=>g.pays[s][len-3]
  function scoreLines(f){
   for(const [l,pattern] of lines(g).entries()){
    for(const reverse of id==='heist'?[false,true]:[false]){
     const n=g.cols,cells=[]
     let s=-1,double=false
     for(let i=0;i<n;i++){
      const x=reverse?n-1-i:i,y=+pattern[x],v=f.b[x][y]
      if(v>WILD||v!==WILD&&s!==-1&&s!==v)break
      if(s===-1&&v!==WILD)s=v
      if(id==='heist'&&x===2&&v===WILD)double=true
      cells.push(x*10+y)
     }
     if(cells.length<3||s<0||reverse&&cells.length===n)continue
     const side=id==='heist'&&cells.length<n?(reverse?' from right':' from left'):''
     const label='Line '+(l+1)+side+' · '+cells.length+' '+g.symbols[s]+(double?' · 2×':'')
     hit(f,label,cells,pay(s,cells.length)*(double?2:1),true,{line:l+1,reverse,double})
    }
   }
  }
  function scoreWays(f){
   for(const s of new Set(f.b[0])){
    const cells=[]
    let count=1,boost=1,length=0
    for(const [x,col] of f.b.entries()){
     let matches=0,extra=0
     col.forEach((v,y)=>{
      if(v===s||v===WILD){
       cells.push(x*10+y);matches++
       if(id==='dragon'&&v===WILD)extra++
      }
     })
     if(!matches)break
     count*=matches;boost*=matches+extra;length++
    }
    if(length>=3){
     const unit=pay(s,length)
     hit(f,length+' '+g.symbols[s]+' · '+count+(count===1?' way':' ways'),cells,unit*boost,false,{ways:count,extra:unit*(boost-count)})
    }
   }
  }
  function cascade(){
   let b=Array.from({length:g.cols},()=>Array.from({length:g.rows},()=>normal(g,rng)))
   for(let drop=0;drop<12;drop++){
    const f=add(b,drop?'drop':'spin',drop?'Drop '+(drop+1):'')
    const groups=[]
    if(g.type==='any'){
     for(let v=0;v<g.pays.length;v++){
      const cells=where(b,v)
      if(cells.length>=8)groups.push([v,cells])
     }
    }else{
     const seen=new Set()
     b.forEach((col,x)=>col.forEach((s,y)=>{
      const start=x*10+y
      if(seen.has(start))return
      const cells=[start]
      seen.add(start)
      for(const k of cells)for(const j of [k-10,k+10,k-1,k+1]){
       if(!seen.has(j)&&b[Math.floor(j/10)]?.[j%10]===s){cells.push(j);seen.add(j)}
      }
      if(cells.length>=5)groups.push([s,cells])
     }))
    }
    if(!groups.length)break
    const mult=id==='storm'?rng()<odds.storm?one([2,2,3,5]):1:Math.min(5,drop+1)
    f.mult=mult
    if(mult>1){
     f.label=(id==='storm'?'Lightning strike':'Turbo drop')+' · '+mult+'×'
     f.effect=id==='storm'?'bolt':'turbo'
    }
    const remove=new Set()
    for(const [s,cells] of groups){
     const size=cells.length
     const tier=g.type==='any'?(size>=12?2:size>=10?1:0):(size>=9?2:size>=7?1:0)
     hit(f,size+' '+g.symbols[s]+(mult>1?' · '+mult+'×':''),cells,g.pays[s][tier]*mult)
     cells.forEach(k=>remove.add(k))
    }
    b=b.map((c,x)=>{
     const keep=c.filter((s,y)=>!remove.has(10*x+y))
     return [...Array.from({length:g.rows-keep.length},()=>normal(g,rng)),...keep]
    })
   }
  }
  function ways(){
   let b=board(),f=add(b)
   if(id==='titan'&&rng()<odds.titan){
    const reels=[1+int(3)]
    if(rng()<.12)reels.push(one([1,2,3].filter(i=>i!==reels[0])))
    b=b.map((c,x)=>reels.includes(x)?c.map(()=>WILD):c)
    f=add(b,'smash',reels.length===1?'Titan smash':'Double smash',{reels})
   }
   if(id==='dragon')f.label=b.reduce((n,c)=>n*c.length,1).toLocaleString('en-US')+' ways'
   scoreWays(f)
  }
  function tracks(){
   let b=board(),f=add(b)
   if(id==='heist'){
    const targets=[]
    for(let y=0;y<3;y++){
     if((b[1][y]===WILD)!==(b[3][y]===WILD))targets.push((b[1][y]===WILD?30:10)+y)
    }
    if(targets.length){
     b=b.map(c=>c.slice())
     for(const k of targets)b[Math.floor(k/10)][k%10]=WILD
     f=add(b,'mirror','Mirror vault',{targets})
    }
   }
   scoreLines(f)
   if(id==='tide'){
    const crew=where(b,0),fish=[...where(b,1),...where(b,2)]
    f.values={}
    for(const k of fish)f.values[k]=token()
    if(crew.length&&fish.length){
     f.label='Captain’s catch'
     hit(f,'Collected '+fish.length+' fish',[...crew,...fish],Object.values(f.values).reduce((a,v)=>a+v,0),false,{fish})
    }
   }
   if(id==='ember'){
    const coins=where(b,COIN)
    const values=Object.fromEntries(coins.map(k=>[k,token()]))
    f.values={...values}
    if(coins.length>=4){
     let left=3
     while(left>0&&coins.length<15){
      const newCoins=[]
      b=b.map((col,x)=>col.map((v,y)=>{
       if(v===COIN)return v
       if(rng()>=.058)return -1
       const k=x*10+y
       newCoins.push(k);coins.push(k);values[k]=token()
       return COIN
      }))
      left=newCoins.length?3:left-1
      f=add(b,'hold',left+(left===1?' respin':' respins')+' left',{values:{...values},targets:newCoins,left})
     }
     f.label=coins.length===15?'Full train · 25× extra':'Gold collected'
     hit(f,coins.length+' locked coins',coins,Object.values(values).reduce((a,v)=>a+v,0)+(coins.length===15?2500:0))
    }
   }
   if(id==='frost'&&where(b,SCATTER).length>=3){
    const locked=new Set()
    for(let i=1;i<=5;i++){
     b=board(true)
     for(const k of locked)b[Math.floor(k/10)][k%10]=WILD
     f=add(b,'free','Free spin '+i+' of 5',{locks:[...locked]})
     scoreLines(f)
     where(b,WILD).forEach(k=>locked.add(k))
    }
   }
   if(id==='disco'&&where(b,0).length>=3){
    const wedge=int(wheel.length)
    f=add(b,'wheel','Disco wheel',{wedge})
    hit(f,'Wheel prize',where(b,0),wheel[wedge])
   }
   if(id==='crown'&&where(b,SCATTER).length>=3){
    const values=[200,300,500,800,1200,2500]
    choice=Array.from({length:3},()=>values.splice(int(values.length),1)[0])
    f.label='Treasure dive'
   }
  }
  // Each marked stop has three equally likely positions, one pays.
  // This draw replaces the ordinary round. No extra stake or bonus chain.
  if(g.special&&int(10)===0){
   const {name,spots,pays}=g.special
   const b=Array.from({length:g.cols},()=>Array(g.rows).fill(14)),lit=[]
   for(const k of spots){
    const on=int(3)===0
    b[Math.floor(k/10)][k%10]=on?12:13
    if(on)lit.push(k)
   }
   const f=add(b,'special',name,{lit})
   if(pays[lit.length])hit(f,name+' · '+lit.length+' of 5',lit,pays[lit.length])
  }
  else if(g.type==='ways')ways()
  else if(g.type==='lines')tracks()
  else cascade()
  let units=0
  for(const f of frames){
   f.paid=f.hits.reduce((n,h)=>n+h.amount,0)
   units+=f.paid
  }
  return {frames,units,choice}
 }
 return {spin,lines,wheel,odds,weights,WILD,COIN,SCATTER,random}
})()
if(typeof module!=='undefined')module.exports=Reels
