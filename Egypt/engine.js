const Temple=(()=>{
 const names=['Ruby','Lotus','Cobra','Gold ankh','Eye of Horus','Falcon','Cleopatra','Anubis','Wild beetle','Locked beetle']
 const lines=['00000','11111','22222','33333','01210','12321','21012','32123','10101','23232','01010','32323','00100','33233','11211','22122','01110','32223','12221','21112'].map(s=>Array.from(s,(r,i)=>5*Number(r)+i))
 // Cents per dollar of total bet. Pay only the best left-aligned match per line.
 const pays=[[25,58,140],[28,71,178],[33,86,230],[40,105,288],[43,125,340],[53,152,430],[71,215,607],[93,288,895]]
 const maxWin=1000
 const rowAwards=[100,200,500]
 const samples=new Uint32Array(256)
 let cursor=samples.length
 function random(){
   if(cursor===samples.length){crypto.getRandomValues(samples);cursor=0}
   return samples[cursor++]/4294967296
 }
 const wild=8,locked=9
 const bonusRates=[5,10,25]
 function score(board,bonus=false){
   const hits=[]
   for(const [line,cells] of lines.entries()){
     let best=0,count=0
     for(let v=0;v<8;v++){
       let n=0
       while(n<5&&(board[cells[n]]===v||board[cells[n]]>=wild))n++
       const rate=n<3?0:(bonus?bonusRates:pays[v])[n-3]
       if(rate>best||(rate&&rate===best&&n>count)){best=rate;count=n}
     }
     if(best)hits.push({line,cells:cells.slice(0,count),rate:best})
   }
   return hits
 }
 const bugs=b=>b.filter(v=>v===wild).length
 function draw(bonus,i,rng){
   if(rng()<(bonus ? .040 : .028))return wild
   const n=rng()
   return n<.18?0:n<.35?1:n<.50?2:n<.64?3:n<.76?4:n<.86?5:n<.94?6:7
 }

 const rows=b=>[0,1,2,3].filter(y=>b[y*5]===locked)
 function spin({bet,free,board:before,columns=[],total=0},pick=draw,rng=random){
   const bonus=free>0,added=[],promoted=[],singles=[],arrivals=[]
   const active=columns.filter(c=>c.left>1).map(c=>({...c,left:c.left-1}))
   const landed=Array.from({length:20},(_,i)=>{
     if(bonus&&before[i]===locked)return locked
     if(active.some(c=>c.x===i%5))return 10
     return pick(bonus,i,rng)
   })
   // Four identical symbols ride together, sometimes landing partly off the reel.
   for(let x=0;x<5;x++){
     if(active.some(c=>c.x===x))continue
     const indexes=[x,x+5,x+10,x+15]
     if(pick===draw&&rng()<(bonus ? .11 : .006)){
       const offset=Math.floor(rng()*5)-2,person=rng()<.5?6:7
       indexes.forEach((i,y)=>{
         if(landed[i]!==locked&&y>=offset&&y<offset+4)landed[i]=person
       })
     }
     for(const offset of [0,1]){
       const person=landed[indexes[offset]]
       if((person===6||person===7)&&indexes.slice(offset,offset+3).every(i=>landed[i]===person)){
         const turns=3+Math.floor(rng()*3)
         const c={x,person,turns,left:turns,offset}
         arrivals.push(c)
         active.push(c)
         break
       }
     }
   }
   // Each arrival restores all surviving guardians to their own full duration.
   // Older saved guardians had a fixed three-turn duration.
   if(arrivals.length)for(const c of active)c.left=c.turns??3
   landed.forEach((v,i)=>{if(v===wild)added.push(i)})
   const trigger=!bonus&&added.length>=3
   const board=landed.slice()
   for(const c of arrivals)for(let i=c.x;i<20;i+=5)if(board[i]!==locked)board[i]=10
   if(bonus||trigger){
     for(let y=0;y<4;y++){
       const start=5*y,row=board.slice(start,start+5)
       const jade=bugs(row)
       if(!jade)continue
       if(jade>1){
         promoted.push(y)
         board.fill(locked,start,start+5)
       }else singles.push(start+row.indexOf(wild))
     }
   }
   const count=rows(board).length,full=count===4
   const hits=score(board,bonus)
   const twin=active.length>=3
   const twinStarted=twin&&columns.length<3
   if(twin)for(const h of hits)h.rate*=2
   let rate=hits.reduce((sum,h)=>sum+h.rate,0)
   for(let i=count-promoted.length;i<count;i++)rate+=rowAwards[i]||0
   const previous=bonus?total:0
   const limit=Math.max(0,maxWin*100*bet-previous)
   const capped=full||rate*bet>=limit
   const win=capped?limit:rate*bet
   // Clear lone jades after scoring so they cannot lock on a later pull.
   for(const i of singles)board[i]=-1
   const left=capped?0:bonus?free-1+added.length:trigger?added.length:0
   return {board,landed,added,trigger,promoted,singles,count,hits,full,capped,twin,twinStarted,free:left,win,total:previous+win,columns:active,arrivals}
 }
 return {spin,score,lines,pays,names,wild,locked,bugs,rows,maxWin,rowAwards}
})()
if(typeof module!=='undefined')module.exports=Temple



