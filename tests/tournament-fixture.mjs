// Synthetic test fixtures, never shipped as tournament results in the app.
export const fixture={id:'fixture-bo3',name:'Synthetic tournament fixture',game:'alysion',region:'Test',date:'2026-12-01',asOf:'2026-12-08',format:'BO3',unit:'match',pool:'1,2,3,4',starters:true,source:'https://example.com/fixture',totalEntrants:4,fieldComplete:true,cutStatus:'confirmed',cutSize:2,cutComplete:true,players:[
 {id:'a',name:'A',archetype:'Alpha',rank:1,qualified:true},
 {id:'b',name:'B',archetype:'Beta',rank:2,qualified:true},
 {id:'c',name:'C',archetype:'Alpha',rank:3,qualified:false},
 {id:'d',name:'D',archetype:'Beta',rank:4,qualified:false},
],pairings:[
 {phase:'swiss',round:1,p1:'a',p2:'b',result:'p1'},
 {phase:'swiss',round:1,p1:'c',p2:'d',result:'draw'},
 {phase:'swiss',round:2,p1:'a',p2:'c',result:'p2'},
 {phase:'swiss',round:2,p1:'b',p2:null,result:'bye'},
 {phase:'swiss',round:3,p1:'a',p2:'d',result:'unplayed'},
 {phase:'swiss',round:3,p1:'b',p2:'c',result:'double-loss'},
 {phase:'playoff',round:1,p1:'a',p2:'b',result:'p2'},
]};
