const Temple=(()=>{
 const names=['Ruby','Amethyst','Emerald','Lotus','Ankh','Eye of Horus','Wild scarab']
 const rates=[22,28,34,46,58,90]
 function draw(){
   const n=Math.random()
   return n<.04?6:n<.23?0:n<.42?1:n<.6?2:n<.76?3:n<.9?4:5
 }
 // Search separately per color so one wild can bridge several groups.
 function clusters(board){
   const groups=[]
   rates.forEach((rate,color)=>{
     const seen=new Set()
     board.forEach((v,i)=>{
       if(v!==color||seen.has(i))return
       const cells=[i]
       seen.add(i)
       for(const j of cells){
         for(const k of [j-5,j+5,j%5?j-1:-1,j%5<4?j+1:-1]){
           if(!seen.has(k)&&(board[k]===color||board[k]===6)){
             seen.add(k)
             cells.push(k)
           }
         }
       }
       if(cells.length>=5)groups.push({cells,color,rate:rate*(cells.length-4)**2})
     })
   })
   return groups
 }
 function spin(bet,free=0,mult=1,pick=draw){
   let board=Array.from({length:20},()=>pick()),bonus=0,total=0
   const steps=[]
   for(;;){
     if(!bonus&&board.filter(v=>v===6).length>=3)bonus=free?2:5
     const groups=clusters(board)
     const win=groups.reduce((sum,g)=>sum+bet*g.rate*mult,0)
     const hits=new Set(groups.flatMap(g=>g.cells))
     steps.push({board,hits,win,mult,bonus})
     total+=win
     if(!win)break
     mult=Math.min(10,mult+1)
     const next=[]
     for(let x=0;x<5;x++){
       let dest=x+15
       for(let i=dest;i>=0;i-=5){
         if(!hits.has(i)){next[dest]=board[i];dest-=5}
       }
       for(;dest>=0;dest-=5)next[dest]=pick()
     }
     board=next
   }
   const remaining=Math.max(0,free-1)+bonus
   return {steps,total,board,free:remaining,mult:remaining?Math.max(2,mult):1}
 }
 return {spin,clusters,rates,names}
})()
if(typeof module!=='undefined')module.exports=Temple
