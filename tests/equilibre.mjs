import { charger } from './aide.mjs';
const X=charger();
const N=200;const deckFor=(s,l,i)=>{let d={},done=l===3?[1,i%2?2:3]:l?[1]:[];s.loot=Object.fromEntries(done.map(k=>[k,X.drawLoot(s,s.levels[k-1])]));for(let k=0;k<=done.length;k++)d=X.fill(s,d,X.owned(s,done.slice(0,k)),X.limitOf(s,done.slice(0,k)));return d};{const s={cards:X.CARDS,decks:X.DECKS,levels:X.LEVELS,rules:X.RULES};for(const l of [0,1,3])console.log(l+1,X.size(deckFor(s,l,1)),JSON.stringify(deckFor(s,l,1)),X.pathTo(s,l).join())}for(const mode of['cards','hp'])for(let l=0;l<4;l++){let first=[[0,0],[0,0]],w=0,T=0,max=0,blocks=0;for(let i=0;i<N;i++){const s={cards:X.CARDS,decks:X.DECKS,levels:X.LEVELS,rules:{...X.RULES,mode}};
let g=X.newGame(s,l,deckFor(s,l,i));let n=0;const run=()=>{let k=0;g.busy=true;while(g.busy&&!g.over){if(k++>900)throw Error('boucle');X.tick(g);if(!g.q.length&&g.phase!=='block')g.busy=false}};if(g.busy)run();first[g.first][0]++;
while(!g.over){if(n++>300)throw Error('long');
 if(g.phase==='block'){g.blk=X.pickBlk(g,0);blocks+=Object.keys(g.blk).length;g.phase='main';X.combat(g,1);run();continue}
 const d=g.diff;g.diff='Normal';let m;while(!g.over&&(m=X.think(g,0))){if(!X.play(g,0,m.u,m.t,m.slot))throw Error('play');X.judge(g);run()}
 if(g.over)break;g.att=X.pickAtt(g,0);g.diff=d;if(g.att.length){g.blk=X.pickBlk(g,1);X.combat(g,0);run()}if(g.over)break;X.finish(g);g.q.push({k:'start',s:1});run();
 for(const p of g.P)for(const c of X.crea(p))if(X.left(c)<1&&!g.over)throw Error('mort debout')}
w+=g.won;first[g.first][1]+=g.won;T+=g.turn;max=Math.max(max,g.turn)}console.log(mode,'niveau',l+1,'gagné',Math.round(w/N*100)+'%','tours',(T/N).toFixed(1),'max',max,'joueur commence',Math.round(first[0][1]/first[0][0]*100)+'%','adversaire commence',Math.round(first[1][1]/first[1][0]*100)+'%')}
for(const d of X.DECKS)console.log(d.name,Object.values(d.list).reduce((a,b)=>a+b));
