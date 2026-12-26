import { charger, manquants } from './aide.mjs';
let q=null;const {Component:C,size}=charger(f=>{q=f;return 1},()=>{q=null});
const ok=(a,m)=>{if(!a)throw Error(m)},drain=()=>{let n=0;while(q){if(n++>3000)throw Error('boucle');const f=q;q=null;f()}};
let c=new C();const v=()=>c.renderVals(),T=l=>v().tabs.find(t=>t.label===l).go();
// decks
T('Decks');ok(v().isDeckS&&!v().isDecks,'decks');v().addDeck();ok(v().sNone,'vide');v().sAll.find(x=>x.name==='Loup gris').pick();ok(v().sIn.length===1&&v().sIn[0].k==='× 1','ajout');
const L=()=>v().sAll.find(x=>x.name==='Loup gris');for(let i=0;i<6;i++)L().pick();ok(L().max&&L().k==='× 4','maximum '+L().k);v().sIn[0].pick();ok(L().k==='× 3','retrait');
for(const en of ['mana','lands','none']){c.setState(s=>({rules:{...s.rules,energy:en},decks:s.decks.map(d=>d.id===s.deck?{...d,list:{13:1}}:d)}));v().sAuto();const d=c.state.decks.find(x=>x.id===c.state.deck),t=Object.entries(d.list).filter(([i])=>c.state.cards.find(x=>x.id===+i).type==='Terrain').reduce((n,x)=>n+x[1],0);console.log(en,size(d.list),'terrains',t,v().sGoal);ok(size(d.list)===30&&(en==='none')===(t===0)&&v().sAutoOff,'rempli '+en)}
c.setState(s=>({rules:{...s.rules,energy:'mana'}}));
// histoire
T('Histoire');ok(v().isStoryS&&!v().isStory&&v().lChips.length===10,'histoire');v().sAdd();ok(v().sLevels.length===5&&v().lz.nom,'niveau');v().lSet.nom({target:{value:'La grotte'}});ok(v().sLv.name==='La grotte','nom');
v().zg.image();v().lPics[7].pick();ok(v().lPics[7].on,'image');v().lFams[2].pick();ok(v().lFams[2].on,'couleur');v().zg.foe();v().lDiff[2].pick();ok(v().lDiff[2].on,'force');v().lDecks[1].pick();ok(v().lDecks[1].on,'deck');
v().zg.avant();v().lSet.avant({target:{value:'Salut'}});ok(v().sLv.before==='Salut','avant');v().lChips[7].pick();v().lSongs[1].pick();ok(v().lSongs[1].on&&v().lHear,'musique');v().lHush();ok(!v().lHear,'silence');v().bPics[3].pick();ok(v().bPics[3].on,'plateau');v().playLevel();ok(v().isScene&&v().now.name==='La grotte','jouer');
// règles : chaque style donne des duels qui finissent
const cells=r=>r.cells.filter(k=>k.full).map(k=>k.c);
const duel=()=>{c.duel();if(c.state.toss)v().toss.go();drain();let n=0;while(!c.state.g.over){if(n++>300)throw Error('bloqué '+c.state.g.msg);for(let k=0;k<14;k++){const x=v().hand.find(y=>y.op===1);if(!x||c.state.g.over||c.state.g.phase==='block')break;x.act();let z=0;while(c.state.g.pend&&z++<5){const p=c.state.g.pend,t=p.l[0];if(p.step==='slot')v().rows[1].cells[t].pick();else if(t==='face')v().hitFace();else cells(v().rows[0]).concat(cells(v().rows[1])).find(y=>y.u===t).act()}drain()}
 if(c.state.g.over)break;if(c.state.g.phase!=='block'){for(const y of cells(v().rows[1]).filter(y=>y.ring==='#ffd24a')){cells(v().rows[1]).find(z=>z.u===y.u)?.act();if(c.state.g.askT)cells(v().rows[0]).find(z=>z.ring==='#ff6b5e')?.act()}if(c.state.g.att.length){v().main.go();drain();continue}}v().main.go();drain()}return[c.state.g.won,c.state.g.turn]};
c=new C();T('Règles');ok(v().isRuleS&&!v().isRules&&v().sQs.length===7,'règles');
for(const p of v().sSets){T('Règles');p.pick();ok(v().sSets.find(x=>x.label===p.label).on&&v().sSets.filter(x=>x.on).length===1,'style '+p.label);T('Tester');let w=0,t=0;for(let i=0;i<12;i++){T('Règles');T('Tester');c.jump(0);const r=duel();w+=r[0];t+=r[1]}console.log(p.label,'gagné',w,'/12 tours',(t/12).toFixed(1))}
T('Règles');for(let i=0;i<v().sQs.length;i++)for(let k=0;k<v().sQs[i].opts.length;k++){v().sQs[i].opts[k].pick();ok(v().sQs[i].opts[k].on&&v().sQs[i].opts.filter(x=>x.on).length===1,'question '+i+k)}
for(const n of v().sNums){n.up()}
if(manquants(v()).length)throw Error(manquants(v()).join());console.log('simple partout OK');
