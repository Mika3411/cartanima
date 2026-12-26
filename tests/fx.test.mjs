import { charger, manquants } from './aide.mjs';
const mkC=(C)=>{const c=new C();c.state={...c.state,easy:false};return c};
let q=null;const c=new(charger(f=>{q=f;return 1},()=>{q=null}).Component),v=()=>c.renderVals(),ok=(a,m)=>{if(!a)throw Error(m)},bad=o=>/NaN|undefined/.test(JSON.stringify(o)),raw=()=>c.state.cards.find(x=>x.id===7);
v().openRules();v().popTabs.find(t=>t.name==='Effets spéciaux').pick();ok(v().popFx,'onglet');v().fxClear();ok(v().fxNone&&!v().fxSpark.length,'vide');
for(const f of v().fxs)f.pick();q();ok(raw().fx.list.length===14&&v().fxSpark.length>60&&v().fxLight&&v().fxQuake!=='none'&&!bad(v().fxSpark),'tous');
v().fxs[0].pick();ok(!raw().fx.list.includes('flame')&&raw().fx.list.length===13,'enlève');
for(const t of [0,1])for(let i=0;i<v().fxTog[t].opts.length;i++){v().fxTog[t].opts[i].pick();q();ok(v().fxTog[t].opts[i].on&&!bad(v().fxSpark),'réglage')}
v().fxCols[5].pick();q();ok(raw().fx.tint==='#3fa3ef'&&v().fxSpark.some(z=>z.c==='#3fa3ef'),'couleur');
for(let i=1;i<=10;i++){v().fontPicks[0].items[i].go();v().fontPicks[1].items[i].go();ok(!bad([v().cur.ffn,v().cur.ns,v().cur.fs]),'police '+i)}
ok(v().cur.ffn.includes('Press Start'),'pixel');const o=v().cover.find(x=>x.id!==7);ok(o.ffn.startsWith('Inter'),'par carte');v().fontAll();ok(v().cover.every(x=>x.ffn.includes('Press'))&&v().now.fnn.includes('Press')&&!raw().fontN,'tout le jeu');
// en duel : l'effet de l'attaquant apparaît sur la carte touchée
const mk=c.state.g.P[0].hand[0];const V=(id,slot)=>({...c.state.cards.find(x=>x.id===id),u:900+id,slot,shield:false,tap:false,sick:false,sleep:false,dmg:0,up:0,eq:[],hit:0});
c.setState(s=>{const g=structuredClone(s.g);g.P[0].field=[V(8,2)];g.P[1].field=[V(14,2)];g.who=0;g.busy=false;g.q=[];g.phase='main';return{g,tab:'test',scene:'duel',toss:false,pop:''}});
const cell=(r,i)=>v().rows[r].cells[i].c;cell(1,2).act();if(c.state.g.askT)cell(0,2).act();v().main.go();let seen=0,tr=0,n=0;while(q&&n++<200){const f=q;q=null;f();if(cell(0,2)&&v().rows[0].cells[2].full&&cell(0,2).sparks.length)seen++;if(v().quake!=='none')tr++}
ok(seen&&tr,'effet en duel '+seen+' '+tr);console.log('effets et écritures OK');
