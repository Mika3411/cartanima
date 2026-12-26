import { charger, manquants } from './aide.mjs';
const mkC=(C)=>{const c=new C();c.state={...c.state,easy:false};return c};

const X=charger();
const base={cards:X.CARDS,decks:X.DECKS,levels:X.LEVELS,rules:{...X.RULES,first:'me'}};let bad=0;const ok=(n,a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b)){bad++;console.log('KO',n,a,'attendu',b)}};
const V=(o={})=>X.make({id:0,name:o.n||'x',type:'Créature',sub:'Créature',fam:'Neutre',cost:2,pip:0,atk:2,life:5,kw:[],abs:[],a:1,rar:1,...o});
const G=(mine,foe)=>{const g=X.newGame(base,0,X.DECKS[0].list);g.P[0].field=mine.map(([i,o])=>({...V(o),slot:i}));g.P[1].field=foe.map(([i,o])=>({...V(o),slot:i}));return g},d=g=>[0,1].map(s=>g.P[s].field.map(c=>c.dmg)),st=(way,o={})=>({strike:{...X.STRIKE,way,...o}});
let g=G([[2,st('diag')]],[[1],[2],[3]].map(x=>[x[0],{}]));X.strike(g,0,g.P[0].field[0].u);ok('biais',d(g),[[4],[2,0,2]]);
g=G([[2,st('front',{back:false})]],[[2,{}],[3,{}]]);X.strike(g,0,g.P[0].field[0].u);ok('face sans riposte',d(g),[[0],[2,0]]);
g=G([[2,st('all',{only:'fam:Eau'})]],[[0,{fam:'Eau'}],[4,{}]]);X.strike(g,0,g.P[0].field[0].u);ok('seulement eau',d(g),[[2],[2,0]]);
g=G([[2,st('diag')]],[[2,{}]]);let n=g.P[1].deck.length;X.strike(g,0,g.P[0].field[0].u);ok('personne',[d(g),n-g.P[1].deck.length],[[[0],[0]],2]);
const gd=(who,how,only='')=>({guard:[{who,how,only,n:1}]});
g=G([[2,st('all',{back:false})]],[[0,gd('side','less')],[1,{}],[3,{}]]);X.strike(g,0,g.P[0].field[0].u);ok('voisine -1',d(g)[1],[2,1,2]);
g=G([[2,st('front',{back:false})]],[[2,{}],[3,gd('side','take')]]);X.strike(g,0,g.P[0].field[0].u);ok('prend',d(g)[1],[0,2]);
g=G([[2,st('all',{back:false})]],[[0,gd('all','none','type:Bête')],[1,{sub:'Bête'}],[2,{}]]);X.strike(g,0,g.P[0].field[0].u);ok('type',d(g)[1],[2,0,2]);
g=G([[2,{}]],[[2,gd('me','less')]]);n=g.P[1].deck.length;X.clash(g,0,g.P[0].field[0].u,0);ok('pioche protégée',n-g.P[1].deck.length,1);
g=G([[2,{}]],[[2,{}]]);g.P[1].field[0].shield=true;X.clash(g,0,g.P[0].field[0].u,g.P[1].field[0].u);ok('bouclier',d(g),[[2],[0]]);
g=G([[2,{abs:[{when:'kill',cond:'none',acts:[X.act('boost-self',1),X.act('draw',1)]}]}]],[[2,{life:1}]]);n=g.P[0].hand.length;X.clash(g,0,g.P[0].field[0].u,g.P[1].field[0].u);X.sweep(g);while(g.q.length)X.tick(g);ok('détruit puis combo',[g.P[0].field[0].up,g.P[0].hand.length-n,g.P[1].field.length],[1,1,0]);
// au hasard : des cartes avec toutes les règles possibles, pour chercher un blocage
const pick=a=>a[Math.floor(Math.random()*a.length)],R=Math.random;let turns=0,maxQ=0;
for(let i=0;i<250;i++){const cards=X.CARDS.map(c=>{if(c.type==='Terrain'||c.type==='Objet')return c;const cr=c.type==='Créature',only=()=>R()<.7?'':pick(['fam:Feu','type:Bête','type:Esprit']);const abs=Array.from({length:Math.floor(R()*3)},()=>({when:cr?pick(Object.keys(X.WHEN)):c.type==='Sort'?'play':pick(['play','turn']),cond:R()<.6?'none':pick(Object.keys(X.COND)),acts:Array.from({length:1+Math.floor(R()*3)},()=>{const k=pick(Object.keys(X.ACT)),on=X.ACT[k].on;let to=on==='foe'?pick([...Object.keys(X.FOE),...(k==='dmg'?['foe']:[])]):on==='mine'?pick(Object.keys(X.MINE)):on==='pl'?pick(['me','foe']):'';if(!cr&&['front','diag','wide','self','side'].includes(to))to='choice';return{do:k,to,only:on&&on!=='pl'?only():'',n:1+Math.floor(R()*3)}})}));
 return{...c,abs,...(cr?{strike:{way:pick(Object.keys(X.WAY)),mana:Math.floor(R()*3),only:only(),hits:1+Math.floor(R()*3),back:R()<.6,face:R()<.3},guard:R()<.5?[]:[{who:pick(Object.keys(X.WHO)),only:only(),how:pick(Object.keys(X.SAVE)),n:1}]}:{})}});
 cards.forEach(c=>{const t=X.cardText(c,'cards');if(/undefined|NaN/.test(t))throw Error(t)});
 const s={...base,cards,rules:{...X.RULES,mode:i%2?'cards':'hp',energy:pick(['mana','lands','none']),aim:pick(['choice','front','player']),place:pick(['choice','left','random']),order:pick(['speed','left','draw']),quick:R()<.5,first:pick(['me','foe','draw']),direct:R()<.5,keep:R()<.5,open:R()<.5,plays:pick([0,1,3]),crea:pick([3,5,7]),mana:pick([0,2,20]),gain:pick([0,1,5])}},g=X.newGame(s,i%4,X.fill(s,{},X.owned(s,[]),30));const run=()=>{let k=0;g.busy=true;while(g.busy&&!g.over){if(k++>3000)throw Error('boucle');X.tick(g);maxQ=Math.max(maxQ,g.q.length);if(!g.q.length&&g.phase!=='block')g.busy=false}};
 if(g.busy)run();let t=0;while(!g.over&&t++<150){if(g.phase==='block'){g.blk=X.pickBlk(g,0);g.phase='main';X.combat(g,1);run();continue}let m,k=0;while(!g.over&&k++<30&&(m=X.think(g,0))){if(!X.play(g,0,m.u,m.t,m.slot))throw Error('play');X.judge(g);run();for(const p of g.P)if(!(p.mana>=0))throw Error('mana '+p.mana)}if(g.over)break;g.att=X.pickAtt(g,0);if(g.att.length){g.blk=X.pickBlk(g,1);X.combat(g,0);run()}if(g.over)break;X.finish(g);g.q.push({k:'start',s:1});run();
  for(const p of g.P){const l=X.crea(p).map(c=>c.slot);if(new Set(l).size!==l.length||l.some(x=>x<0||x>=g.r.crea))throw Error('places '+l)}}
 if(!g.over)bad++,console.log('sans fin',i,g.r.mode,g.P.map(p=>[p.deck.length,p.hp,X.crea(p).length]));turns+=t}
const GR=(o,m,f)=>{const g=G(m,f);Object.assign(g.r,o);return g},one=(g,t)=>{const a=g.P[0].field[0];g.att=[a.u];if(t!==undefined)g.tgt[a.u]=t==='face'?t:g.P[1].field[t].u;n=g.P[1].deck.length;X.combat(g,0);while(g.q.length)X.tick(g);return [g.P[1].field.map(c=>c.dmg),n-g.P[1].deck.length]};
ok('au choix',one(GR({aim:'choice'},[[2,{}]],[[0,{}],[4,{}]]),1),[[0,2],0]);ok('adversaire interdit',one(GR({aim:'choice'},[[2,{}]],[[0,{}]]),'face'),[[2],0]);ok('adversaire permis',one(GR({aim:'choice',direct:true},[[2,{}]],[[0,{}]]),'face'),[[0],2]);
ok('en face',one(GR({aim:'front'},[[2,{}]],[[1,{}],[2,{}]])),[[0,2],0]);ok('en face vide',one(GR({aim:'front'},[[2,{}]],[[1,{}]])),[[0],2]);ok('vol',one(GR({aim:'choice'},[[2,{}]],[[1,{kw:['Vol']}]]),0),[[0],2]);
g=GR({aim:'choice'},[[2,st('all',{mana:3})]],[[1,{}]]);g.P[0].mana=5;one(g);ok('coût attaque',g.P[0].mana,2);g.P[0].mana=2;g.P[0].field[0].tap=false;ok('ordinateur sans mana',X.pickAtt(g,0),[]);
{const g=X.newGame({...base,done:[1,2]},0,X.DECKS[0].list);ok('départ + niveaux',g.P.map(p=>p.mana),[4,2]);X.play;g.P[1].mana=3;const c=V({type:'Sort',cost:1,abs:[{when:'play',cond:'none',acts:[X.act('mana-me',2),X.act('drain-foe',2)]}]});g.P[0].hand.push(c);X.play(g,0,c.u);while(g.q.length)X.tick(g);ok('donne et enlève',g.P.map(p=>p.mana),[5,1])}
console.log(bad?'KO '+bad:'règles OK','tours',turns/250,'file max',maxQ);
