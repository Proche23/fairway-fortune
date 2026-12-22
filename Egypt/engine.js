const Temple=(()=>{
 const names=['Ruby','Lotus','Cobra','Gold ankh','Eye of Horus','Falcon','Cleopatra','Anubis','Wild scarab']
 const lines=['00000','11111','22222','33333','01210','12321','21012','32123','10101','23232','01010','32323','00100','33233','11211','22122','01110','32223','12221','21112'].map(s=>Array.from(s,(r,i)=>5*Number(r)+i))
 // Cents per dollar of total bet. Pay only the best left-aligned match per line.
 const pays=[[25,60,150],[30,75,200],[35,90,250],[40,110,300],[45,130,350],[55,160,450],[75,220,650],[100,300,1000]].map(row=>row.map(value=>value*2))
 const wild=8
 function score(board){
   const hits=[]
   for(const [line,cells] of lines.entries()){
     let best=0,count=0
     for(let v=0;v<8;v++){
       let n=0
       while(n<5&&(board[cells[n]]===v||board[cells[n]]===wild))n++
       if(n>=3&&pays[v][n-3]>best){best=pays[v][n-3];count=n}
     }
     if(best)hits.push({line,cells:cells.slice(0,count),rate:best})
   }
   return hits
 }
 const bugs=b=>b.filter(v=>v===wild).length
 function draw(bonus){
   if(Math.random()<(bonus ? .103 : .028))return wild
   const n=Math.random()
   return n<.18?0:n<.35?1:n<.50?2:n<.64?3:n<.76?4:n<.86?5:n<.94?6:7
 }
 function spin({bet,free,board:before},pick=draw){
   const bonus=free>0,added=[]
   const board=Array.from({length:20},(_,i)=>{
     if(bonus&&before[i]===wild)return wild
     const v=pick(bonus,i)
     if(v===wild)added.push(i)
     return v
   })
   const count=bugs(board),full=count===20
   const hits=bonus?[]:score(board)
   let rate=hits.reduce((sum,h)=>sum+h.rate,0)
   if(bonus)for(let i=count-added.length+1;i<=count;i++)rate+=i<=9?25:i<=14?50:100
   if(full)rate+=10000
   const left=full?0:bonus?free-1+added.length:count>=3?count:0
   return {board,added,count,hits,full,free:left,win:rate*bet}
 }
 return {spin,score,lines,pays,names,wild,bugs}
})()
if(typeof module!=='undefined')module.exports=Temple

