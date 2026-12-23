// One unit of stake is 100 points. An award of 125 returns 1.25 times the bet.
const ArcadeGames=[
 {id:'titan',title:'Canopy Titan',cols:5,rows:4,color:'#50efb3',ink:'#052c22',type:'ways',font:'stone',
  symbols:['Titan','Sun mask','Emerald','Macaw','Bananas'],feature:'Titan smash',tag:'1,024 ways',hint:'The Titan can turn an entire reel wild.',
  rule:'A smash can happen at random on any spin. The Titan turns one middle reel wild, and can smash a second reel. Titan faces are regular paying symbols. They do not trigger the smash.',
  pays:[[40,90,275],[27,63,175],[20,45,120],[15,38,98],[13,31,85],[9,23,63],[8,20,53],[7,18,43],[6,14,36]]},
 {id:'storm',title:'Stormsmith',cols:6,rows:5,color:'#bf9cff',ink:'#251344',type:'any',font:'stone',
  symbols:['Smith','Hammer','Helmet','Amethyst','Anvil'],feature:'Lightning strike',tag:'8+ anywhere',hint:'Lightning multiplies the entire drop by 2×, 3× or 5×.',
  rule:'Eight or more of a kind anywhere pay together. Winning symbols disappear and new ones fall. A lightning strike multiplies all matches in that drop by 2, 3 or 5. Up to 12 paying drops.',
  pays:[[1540,3080,6160],[924,1925,3850],[570,1232,2618],[331,693,1463],[231,485,1078],[166,347,693],[123,246,554],[85,177,385],[62,131,285]]},
 {id:'sugar',title:'Sugar Circuit',cols:6,rows:6,color:'#ff9cd2',ink:'#4b143e',type:'cluster',font:'swoop',
  symbols:['Roadster','Cup','Lollipop','Candy','Donut'],feature:'Turbo drops',tag:'5+ clusters',hint:'Connect five alike across or down. Each win shifts up a gear.',
  rule:'Groups of at least five matching symbols pay when they touch along an edge. Diagonals do not connect. New symbols fall into the gaps. Each consecutive win increases the multiplier by one, up to 5×. Up to 12 paying drops.',
  pays:[[1328,2656,6972],[664,1328,3320],[364,731,1992],[233,465,1412],[166,332,998],[116,249,747],[91,182,548]]},
 {id:'tide',title:'Trophy Tide',cols:5,rows:3,color:'#54e2ff',ink:'#052947',type:'lines',lines:10,font:'swoop',
  symbols:['Captain','Marlin','Bass','Reel','Float'],feature:'Captain’s catch',tag:'10 lines',hint:'One Captain collects the value of every fish on the reels.',
  rule:'Land a Captain with a marlin or bass. Collect each fish once, even if several Captains land. The amounts on the fish are based on the bet for that spin, from 0.25× to 5×. Line payouts are added separately.',
  pays:[[644,1485,4950],[475,1089,3267],[381,891,2673],[267,693,1881],[208,475,1485],[153,371,990],[124,297,871],[99,248,733],[89,198,614]]},
 {id:'ember',title:'Ember Express',cols:5,rows:3,color:'#ffac50',ink:'#401c14',type:'lines',lines:10,font:'western',
  symbols:['Engine','Gold bag','Star','Hat','Dynamite'],feature:'Gold rush',tag:'Hold & collect',hint:'Four numbered coins lock in place and start three respins.',
  rule:'Land four or more numbered coins to start three automatic respins. Each new coin resets the count to three. Coins pay 0.25× to 5× the bet at the end of the bonus. Fill all 15 spots for another 25×. Gold bags are regular line symbols.',
  pays:[[1201,2646,8580],[787,2002,5434],[586,1430,4290],[429,1144,3146],[343,887,2574],[243,608,1788],[207,486,1359],[172,372,1173],[143,329,1001]]},
 {id:'heist',title:'Moonlit Heist',cols:5,rows:3,color:'#ff818e',ink:'#1e1738',type:'lines',lines:10,font:'noir',
  symbols:['Fox','Ruby','Vault','Hat','Key'],feature:'Mirror vault',tag:'Two-way lines',hint:'Wilds on reels two and four copy across the vault.',
  rule:'Lines pay from either edge. Five of a kind pays once. A wild on reel two or four mirrors to the same spot on the opposite reel. A wild in the center reel doubles wins through it.',
  pays:[[359,825,2522],[218,563,1591],[155,427,1280],[126,330,892],[102,267,737],[73,184,534],[63,155,417],[49,121,369],[41,97,301]]},
 {id:'dragon',title:'Orchid Dragon',cols:6,rows:5,color:'#fdbc79',ink:'#410d20',type:'ways',font:'noir',
  symbols:['Dragon','Lotus','Ingot','Lantern','Fan'],feature:'Dragon breath',tag:'Changing reels',hint:'Each golden wild doubles the payout for combinations that use it.',
  rule:'Each reel shows two to five symbols. Multiply the six reel heights to get the total possible ways. Golden wilds appear on reels two through five. Each doubles the value of the ways that use it. Two on one way pay four times as much.',
  pays:[[37,89,193,539],[27,65,148,366],[18,49,112,285],[14,35,79,219],[12,29,62,169],[9,21,49,123],[8,18,42,104],[7,17,37,89],[6,13,31,75]]},
 {id:'frost',title:'Frostfang',cols:5,rows:4,color:'#85faff',ink:'#132948',type:'lines',lines:15,font:'stone',
  symbols:['Wolf','Elk','Moon','Crystal','Pine'],feature:'Frozen wilds',tag:'5 free spins',hint:'Three FREE symbols start five spins with frozen wilds.',
  rule:'Land three or more FREE symbols anywhere to start five automatic free spins. Each wild that lands during the free spins stays frozen in place through the last spin. FREE symbols only appear on paid spins.',
  pays:[[479,1114,3300],[338,776,2393],[239,611,1568],[177,462,1238],[132,338,908],[99,256,668],[78,206,536],[66,165,454],[58,136,388]]},
 {id:'disco',title:'Disco Voltage',cols:3,rows:3,color:'#ff92e8',ink:'#330f46',type:'lines',lines:5,font:'swoop',
  symbols:['Disco ball','Cherries','Bell','Orange','Grapes'],feature:'Disco wheel',tag:'3 classic reels',hint:'Three disco balls anywhere spin the prize wheel.',
  rule:'Three or more disco balls anywhere add a wheel prize to any line wins. Each of the eight wedges is equally likely. A wild replaces any symbol on a line. Only actual disco balls count toward the wheel.',
  pays:[[1340],[496],[389],[228],[174]]},
 {id:'crown',title:'Sunken Crown',cols:5,rows:4,color:'#48e6ef',ink:'#051c3d',type:'lines',lines:15,font:'noir',
  symbols:['Kraken','Crown','Chest','Pearl','Anchor'],feature:'Treasure dive',tag:'Pick a chest',hint:'Three DIVE symbols let you choose a sunken chest.',
  rule:'Land at least three DIVE symbols anywhere. Choose one of three chests to add its prize to your line wins. Only the chest you select pays. Prizes are 2×, 3×, 5×, 8×, 12× or 25× the bet.',
  pays:[[585,1326,4212],[406,936,2496],[289,686,1950],[195,523,1482],[156,413,1201],[117,281,780],[94,242,671],[78,195,530],[66,172,429]]}
]
for(const [i,g] of ArcadeGames.entries()){
 g.index=i
 g.symbols.push(...['A','K','Q','J'].slice(0,g.pays.length-5))
 g.atlas=i<4?'summit':i<8?'frontier':'depths'
 g.offset=i<8?(i%2)*100+'% '+(i%4>=2?100:0)+'%':'50% '+(i===8?0:100)+'%'
}
if(typeof module!=='undefined')module.exports=ArcadeGames
