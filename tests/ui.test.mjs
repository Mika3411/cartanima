import { charger, manquants } from './aide.mjs';
const mkC=(C)=>{const c=new C();c.state={...c.state,easy:false,rules:{...c.state.rules,space:false}};return c};
const cr=r=>r.cells.filter(k=>k.full).map(k=>k.c);let q=null;const C=charger(f=>{q=f;return 1},()=>{q=null}).Component;
const drain=()=>{let n=0;while(q){if(n++>3000)throw Error('boucle');const f=q;q=null;f()}};
let w=0,N=60,turn=0;const F=[0,0];for(let i=0;i<N;i++){const c=mkC(C),v=()=>c.renderVals();v().tabs[7].go();if(process.argv[2]){const V=JSON.parse(process.argv[2]);v().tabs[6].go();for(const [k,l] of V){const o=['manaTog','attTog','placeTog','openTog','orderTog'].flatMap(z=>v()[z]).flatMap(z=>z.opts).filter(z=>z.label===l);o[k].pick()}v().tabs[6].go()}v().nexts[0].go();if(!v().isPrep||(!process.argv[2]&&v().prep.n!==30)||v().prep.off)throw 'prep';v().prep.start();if(!v().toss.on)throw 'toss';v().toss.go();if(c.state.g.first!==(c.state.g.who))throw 'premier';F[c.state.g.first]++;drain();let n=0;
while(!c.state.g.over){if(n++>400)throw Error('bloqué '+c.state.g.msg);const g=c.state.g;if(g.busy)throw Error('busy');
 let x;for(let k=0;k<12&&(x=v().hand.find(y=>y.op===1&&!(c.state.g.phase==='block')));k++){x.act();let z=0;while(c.state.g.pend){if(z++>4)throw 'pend';const p=c.state.g.pend,t=p.l[0];if(p.step==='slot')v().rows[1].cells[p.l[z*7%p.l.length]].pick();else t==='face'?v().hitFace():cr(v().rows[0]).concat(cr(v().rows[1])).find(y=>y.u===t).act()}drain();if(c.state.g.over)break}
 if(c.state.g.over)break;if(c.state.g.phase==='block'){const b=cr(v().rows[1]).find(y=>y.ring==='#ffd24a');if(b){b.act();cr(v().rows[0]).find(y=>c.state.g.att.includes(y.u)).act()}v().main.go();drain();continue}
 for(const u of cr(v().rows[1]).filter(y=>y.ring==='#ffd24a').map(y=>y.u)){const m=cr(v().rows[1]).find(z=>z.u===u);if(!m||m.ring!=='#ffd24a'||c.state.g.over)continue;m.act();if(c.state.g.askT){const e=cr(v().rows[0]).filter(z=>z.ring==='#ff6b5e');
  // Personne à toucher : on vise l'adversaire
  if(e.length)e[0].act();else{if(v().foe.ring!=='#ff6b5e')throw 'cible';v().hitFace()}if(c.state.g.askT)throw 'ask'}drain()}if(c.state.g.over)break;if(c.state.g.att.length){v().main.go();drain();if(c.state.g.over)break}
 if(c.state.g.phase!=='block'){v().main.go();drain()}}
 w+=c.state.g.won;turn+=c.state.g.turn;v().main.go();if(process.argv[2])continue;if(c.state.g.won){if(!v().film.on||v().isWin)throw 'film';v().film.go();if(v().film.count!=='Diapo 2 sur 3')throw v().film.count;v().film.go();v().film.go();if(v().film.on||!v().isWin)throw 'fin film';const L=c.state.loot[1];if(L.length!==3||!v().grown.has||L.some(id=>!v().grown.gift.some(x=>x.id===id)))throw 'gains';if(v().grown.t!=='30 → 34 cartes')throw v().grown.t;if(v().nexts.length!==2)throw 'choix';v().nexts[1].go();if(c.state.at!==2)throw 'at';v().nexts[0].go();const p=v().prep;if(p.limit!==34||p.n!==30||L.some(id=>!p.pool.some(x=>x.id===id))||JSON.stringify(c.state.loot[1])!==JSON.stringify(L))throw 'grandit';p.fill();if(v().prep.n!==34)throw 'fill';const a=v().prep.pool.find(x=>(([a,b])=>+a<+b)(x.n.split(' sur ')));a.more();if(!v().note.includes('plein'))throw 'plein'}else if(v().nexts[0].label!=='Réessayer')throw 'r'}
console.log('interface : gagné',w,'/',N,'tours',turn/N,'commence',F.join('/'));
const c=mkC(C),v=()=>c.renderVals();
v().addCard();v().cardPicks[0].items.find(x=>x.label==='Sort').go();v().addAb();v().abs[0].acts[0].picks[0].items.find(x=>x.label==='Détruire').go();v().abs[0].addAct();v().abs[0].acts[1].picks[0].items.find(x=>x.label==='Renforcer').go();v().openRules();if(!v().popup||!v().popPow)throw 'popup';v().closeRules();console.log(v().cur.text);v().nums[0].set({target:{value:'7'}});if(v().cur.cost!==7)throw 'num';v().delCard();
v().tabs[2].go();console.log(v().decks[0].size,v().advice.t);v().pool[5].more();v().addDeck();console.log(v().advice.t);console.log(v().score,v().checks.filter(x=>x.state!=='Bon').map(x=>x.label).join('|'));
v().addLevel();v().goPicks1[0].toggle();if(!v().goPicks1[0].open)throw 'menu';v().goPicks1[0].items[2].go();console.log(v().goPicks1[0].value,v().genPicks.map(p=>p.value).join('|'),v().score,v().checks.filter(x=>x.state!=='Bon').map(x=>x.label).join('|'));v().delLevel();
v().levels[3].pick();v().playLevel();v().nexts[0].go();console.log('niveau 4 direct',v().prep.n,v().prep.limit,v().prep.t);v().prep.clear();if(!v().prep.off)throw 'vide';v().prep.fill();
const T=l=>v().tabs.find(t=>t.label===l);T('Créer').go();T('Créer').items[3].go();T('Outils').go();T('Outils').items[0].go();if(!v().isCheck)throw 'bilan';T('Outils').items[2].go();if(!v().isScene||v().prep.limit!==30)throw 'recommencer';

{const c=mkC(C),v=()=>c.renderVals(),nm=(l,n)=>l.find(x=>x.name===n);
T0(v,'Familles').go();if(!v().isKin)throw 'kin';v().kin.addFam();v().kin.setName({target:{value:'Foudre'}});v().kin.setColor({target:{value:'#ffee00'}});
if(!c.state.cards.some(x=>x.name==='Terrain Foudre'&&x.type==='Terrain'))throw 'terrain';
nm(v().kin.in,'Eau').opts[2].pick();nm(v().kin.out,'Ombre').opts[0].pick();
nm(v().kin.fams,'Ombre').pick();if(!nm(v().kin.in,'Foudre').opts[0].on)throw 'miroir';
v().kin.addKind();v().kin.setName({target:{value:'Dragon'}});nm(v().kin.in,'Guerrier').opts[0].pick();
T0(v,'Cartes').go();c.setState({sel:7});v().cardPicks[0].items.find(x=>x.label==='Dragon').go();v().cardPicks[1].items.find(x=>x.label==='Foudre').go();
console.log(v().cur.typeLine,'|',v().curEdges.map(x=>x.t).join(' / '),'|',v().cur.dark);
T0(v,'Familles').go();nm(v().kin.fams,'Foudre').pick();v().kin.del();console.log(v().note,Object.keys(c.state.aff.fam).length,v().score);
nm(v().kin.types,'Terrain').pick();v().kin.del();if(!v().note.includes('dernier'))throw 'dernier';
nm(v().kin.types,'Dragon').pick();v().kin.base[0].items[1].go();T0(v,'Cartes').go();console.log(v().cur.typeLine,v().hasKw);
const g=c.state.g;console.log(JSON.stringify(g.aff.fam))}
{const c=mkC(C),v=()=>c.renderVals(),it=(p,l)=>p.items.find(x=>x.label===l).go();c.setState({sel:13});v().openRules();v().ways[2].pick();it(v().hitPicks[0],'Famille Eau');v().hitNum[0].up();v().hitTog[1].opts[0].pick();
v().popTabs[1].pick();v().addGuard();it(v().guards[0].picks[0],'Toutes tes autres créatures');it(v().guards[0].picks[1],'Prend les dégâts à leur place');it(v().guards[0].picks[2],'Type Esprit');
v().popTabs[2].pick();it(v().abs[0].picks[0],'Quand elle est blessée');v().abs[0].addAct();it(v().abs[0].acts[1].picks[0],'Affaiblir');it(v().abs[0].acts[1].picks[1],'Les créatures en biais');
console.log(v().ruleLines.map(x=>x.t).join('\n'));T0(v,'Familles').go();if(v().popup)throw 'reste ouverte';v().kin.fams.find(x=>x.name==='Eau').pick();v().kin.del();console.log(c.state.cards.find(x=>x.id===13).strike)}
function T0(v,l){return v().tabs.find(t=>t.label===l)}
if(manquants(v()).length)throw Error(manquants(v()).join());
