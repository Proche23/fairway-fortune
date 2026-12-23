// Play-dollar baseline. Profit ratios exclude the original wager, except
// roulette and poker where the multiplier is the entire returned amount.
// Recompute from the actual rules using the scripts in audit/.
const Fair=(()=>{
 const roulette=covered=>37/covered
 const blackjack=1.6014795398094572 // Six decks, guide strategy, S17, DAS, one split
 const royal=975.9931891087432 // Single deck, Best hold, remaining paytable unchanged
 // Six-card sequences, counting all possible continuations after an early stand.
 const player=2230518282592256,banker=2292252566437888,tie=475627426473216
 const baccarat=Object.freeze({player:banker/player,banker:player/banker,tie:(banker+player)/tie})
 // Round only on settlement. A fractional cent f rounds up with probability
 // f so that small stakes have the same expected return as large ones.
 const sample=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296
 function cents(value,rng=sample){
  const nearest=Math.round(value)
  if(Math.abs(nearest-value)<1e-8)return nearest
  const whole=Math.floor(value)
  return whole+Number(rng()<value-whole)
 }
 return Object.freeze({roulette,blackjack,royal,baccarat,cents})
})()
if(typeof module!=='undefined')module.exports=Fair
