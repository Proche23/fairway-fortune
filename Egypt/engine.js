const Temple=(()=>{
 const names=['Ruby','Lotus','Cobra','Gold ankh','Eye of Horus','Falcon','Cleopatra','Anubis','Jade beetle','Anubis wild']
 const lines=['00000','11111','22222','33333','01210','12321','21012','32123','10101','23232','01010','32323','00100','33233','11211','22122','01110','32223','12221','21112'].map(s=>Array.from(s,(r,i)=>5*Number(r)+i))
 // Cents per dollar of total bet. Pay only the best left-aligned match per line.
 const pays=[[25,60,150],[30,75,200],[35,90,250],[40,110,300],[45,130,350],[55,160,450],[75,220,650],[100,300,1000]].map(row=>row.map(value=>value*2))
 const wild=8,locked=9
 function score(board){
   const hits=[]
   for(const [line,cells] of lines.entries()){
     let best=0,count=0
     for(let v=0;v<8;v++){
       let n=0
       while(n<5&&(board[cells[n]]===v||board[cells[n]]>=wild))n++
       if(n>=3&&pays[v][n-3]>best){best=pays[v][n-3];count=n}
     }
     if(best)hits.push({line,cells:cells.slice(0,count),rate:best})
   }
   return hits
 }
 const bugs=b=>b.filter(v=>v===wild).length
 function draw(bonus){
   if(Math.random()<(bonus ? .040 : .028))return wild
   const n=Math.random()
   return n<.18?0:n<.35?1:n<.50?2:n<.64?3:n<.76?4:n<.86?5:n<.94?6:7
 }

 const rows=b=>[0,1,2,3].filter(y=>b[y*5]===locked)
 function spin({bet,free,board:before,columns=[]},pick=draw){
   const bonus=free>0,added=[],promoted=[],singles=[],arrivals=[]
   const active=bonus?columns.filter(c=>c.left>1).map(c=>({...c,left:c.left-1})):[]
   const landed=Array.from({length:20},(_,i)=>{
     if(bonus&&before[i]===locked)return locked
     if(active.some(c=>c.x===i%5))return 10
     return pick(bonus,i)
   })
   // Four identical symbols ride together, sometimes landing partly off the reel.
   if(bonus)for(let x=0;x<5;x++){
     if(active.some(c=>c.x===x))continue
     const indexes=[x,x+5,x+10,x+15]
     if(pick===draw&&Math.random()<.11){
       const offset=Math.floor(Math.random()*5)-2,person=Math.random()<.5?6:7
       indexes.forEach((i,y)=>{
         if(landed[i]!==locked&&y>=offset&&y<offset+4)landed[i]=person
       })
     }
     for(const offset of [0,1]){
       const person=landed[indexes[offset]]
       if((person===6||person===7)&&indexes.slice(offset,offset+3).every(i=>landed[i]===person)){
         const c={x,person,left:3,offset}
         arrivals.push(c)
         active.push(c)
         break
       }
     }
   }
   landed.forEach((v,i)=>{if(v===wild)added.push(i)})
   const trigger=!bonus&&added.length>=3
   const board=landed.slice()
   for(const c of arrivals)for(let i=c.x;i<20;i+=5)if(board[i]!==locked)board[i]=10
   if(bonus||trigger){
     for(let y=0;y<4;y++){
       const start=5*y,row=board.slice(start,start+5)
       const jade=bugs(row)
       if(!jade)continue
       if(jade>1||row.includes(7)){
         promoted.push(y)
         board.fill(locked,start,start+5)
       }else singles.push(start+row.indexOf(wild))
     }
   }
   const count=rows(board).length,full=count===4
   // The triggering paid spin uses its original line wins. Free spins use expanded wild rows.
   const hits=score(bonus?board:landed)
   if(bonus)for(const hit of hits)hit.rate=[5,10,25][hit.cells.length-3]
   let rate=hits.reduce((sum,h)=>sum+h.rate,0)
   for(let i=count-promoted.length;i<count;i++)rate+=[100,200,500,10000][i]
   // Clear lone jades after scoring so they cannot lock on a later pull.
   for(const i of singles)board[i]=-1
   const left=full?0:bonus?free-1+added.length:trigger?added.length:0
   return {board,landed,added,trigger,promoted,singles,count,hits,full,free:left,win:rate*bet,columns:active,arrivals}
 }
 return {spin,score,lines,pays,names,wild,locked,bugs,rows}
})()
if(typeof module!=='undefined')module.exports=Temple


