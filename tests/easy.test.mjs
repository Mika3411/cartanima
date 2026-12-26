import { charger, manquants } from './aide.mjs';
let q=null;const {Component:C,fairCost,CARDS}=charger(f=>{q=f;return 1},()=>{q=null});
const ok=(a,m)=>{if(!a)throw Error(m)},drain=()=>{let n=0;while(q){if(n++>3000)throw Error('boucle');const f=q;q=null;f()}};
const c=new C(),v=()=>c.renderVals(),chip=l=>v().partChips.find(x=>x.label===l).pick();
ok(v().isEasy&&!v().isCards&&v().tabs.map(t=>t.label).join().startsWith('Cartes,Decks,Histoire,Règles,Tester'),'onglets');ok(v().zones.length===8,'zones '+v().zones.length);
for(const x of ['Coût','Attaque','Vie','Vitesse']){chip(x);const o=v().bigNum[0].val;v().bigNum[0].up();ok(v().bigNum[0].val===o+1&&v().ez.num,x)}
chip('Pouvoir');ok(v().ez.custom,'sur mesure');v().powers[1].pick();ok(v().powers[1].on&&v().force[0].val===2&&!v().ez.custom,'pouvoir');v().force[0].up();ok(v().powers[1].on&&v().cur.text.includes('3 dégâts'),'force '+v().cur.text);
chip('Image');v().pics[3].pick();ok(c.state.cards.find(x=>x.id===c.state.sel).a===3,'image');chip('Famille et type');v().famBtns[1].pick();ok(v().famBtns[1].on,'famille');
const D0=CARDS.filter(x=>x.type!=='Terrain').map(x=>[x.name,x.cost,fairCost(x)]);console.log('écart moyen',(D0.reduce((n,x)=>n+Math.abs(x[1]-x[2]),0)/D0.length).toFixed(2),D0.filter(x=>Math.abs(x[1]-x[2])>1).join(' | '));
// chaque modèle : créer puis essayer
ok(v().models.length===9,'modèles');
for(let i=0;i<9;i++)for(let r=0;r<(i===8?40:3);r++){v().easyNew();ok(v().modelsOn,'fenêtre');v().models[i].pick();ok(!v().modelsOn,'fermée');const id=c.state.sel;v().renderVals;v().tryIt();ok(v().isTry&&v().isDuel&&!v().canSave,'essai');const card=v().hand.find(x=>x.id===id||x.name===c.state.cards[0].name);ok(card&&card.op===1,'jouable '+c.state.cards[0].name+' '+c.state.cards[0].cost);ok(v().rows[0].cells.filter(k=>k.full).length===2,'cibles '+i+' '+r+' '+JSON.stringify(c.state.g.P.map(p=>p.field.map(x=>[x.type,x.slot]))));
 card.act();let z=0;while(c.state.g.pend&&z++<5){const p=c.state.g.pend,t=p.l[0];if(p.step==='slot')v().rows[1].cells[t].pick();else if(t==='face')v().hitFace();else{const e=[...v().rows[0].cells,...v().rows[1].cells].filter(k=>k.full).map(k=>k.c).find(y=>y.u===t);e.act()}}drain();ok(!c.state.g.pend,'reste');v().main.go();drain();if(r%2)v().redo();else v().tryEnd();ok(v().isEasy&&c.state.sel===id,'retour')}
v().tabs.find(t=>t.label==='Tester').go();ok(!c.state.g.test&&v().isScene,'histoire après essai');
v().easySeg[1].pick();ok(v().tabs.length===12,'complet');v().tabs.find(t=>t.label==='Sons').go();v().easySeg[0].pick();ok(v().isEasy,'retour simple');
for(const x of c.state.cards){c.setState({sel:x.id});for(const k of Object.keys({nom:1,cout:1,image:1,famille:1,pouvoir:1,attaque:1,vie:1,vitesse:1})){c.setState({part:k});ok(v().zones.length&&v().partT,'rendu')}}
if(manquants(v()).length)throw Error(manquants(v()).join());console.log('simple OK');
