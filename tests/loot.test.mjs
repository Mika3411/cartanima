import { charger, manquants } from './aide.mjs';
const mkC=(C)=>{const c=new C();c.state={...c.state,easy:false};return c};
const X=charger();
const s={cards:X.CARDS,decks:X.DECKS,levels:X.LEVELS,rules:X.RULES,loot:{}},ok=(a,m)=>{if(!a)throw Error(m)},rar=id=>s.cards.find(c=>c.id===id).rar;
// 1. les chances sont respectées, « pas de carte » compris
const l={...s.levels[0],loot:{mode:'random',n:1,from:'all',odds:{1:50,2:20,3:10,0:20}}},N=40000,k={0:0,1:0,2:0,3:0};
for(let i=0;i<N;i++){const [id]=X.drawLoot(s,l);k[id?rar(id):0]++}
for(const r of [0,1,2,3])ok(Math.abs(k[r]/N*100-l.loot.odds[r])<1.2,'chance '+r+' '+k[r]);
// 2. modes
const m=(mode,x={})=>({...s.levels[0],loot:{...l.loot,mode,...x}});
ok(!X.drawLoot(s,m('none')).length&&!X.drawLoot(s,m('fixed')).length,'mode');ok(!X.rewards(s,m('none')).length,'rien');ok(X.rewards(s,m('fixed'))[0].join()==='16,2','choisie');
// 3. cartes possibles, rareté absente, jamais de terrain
for(const from of ['all','foe','fam'])for(let i=0;i<300;i++)for(const id of X.drawLoot(s,m('random',{from,n:3,odds:{1:0,2:0,3:100,0:0}})))ok(X.lootPool(s,m('random',{from})).some(c=>c.id===id)&&s.cards.find(c=>c.id===id).type!=='Terrain','possible '+from);
// 4. interface
const c=new(charger(()=>1,()=>{}).Component),v=()=>c.renderVals(),tot=()=>Object.values(c.state.levels[0].loot.odds).reduce((a,b)=>a+b);
c.setState({easy:false});v().tabs[3].go();for(let i=0;i<400;i++){const o=v().oddNums[Math.random()*4|0];Math.random()<.3?o.set({target:{value:String(Math.random()*101|0)}}):Math.random()<.5?o.up():o.down();ok(tot()===100&&Object.values(c.state.levels[0].loot.odds).every(x=>x>=0),'total '+tot())}
for(const o of v().lootTog[0].opts){v().lootTog[0].opts.find(x=>x.label===o.label).pick();ok(v().isRoll===['Au hasard','Les deux'].includes(o.label)&&v().winPicks.length===(['Carte choisie','Les deux'].includes(o.label)?1:0),o.label)}
v().sameLoot();ok(c.state.levels.every(x=>x.loot.mode==='both'&&x.prize),'pareil');
v().addSlide();ok(v().slides.length===4,'diapo');v().slides[3].set({target:{value:'Fin'}});v().slides[3].up();ok(v().slides[2].text==='Fin','monter');v().slides[2].picks[2].items[3].go();ok(c.state.levels[0].cine.slides[2].move==='shake','bouge');v().slides[0].del();ok(v().slides.length===3,'suppr');
v().seeFilm();ok(v().film.on&&v().film.frames[0].on,'voir');v().film.end();ok(!v().film.on&&c.state.tab==='story','retour');
v().cinePick[0].items[1].go();v().seeFilm();ok(v().film.file&&v().film.next==='Terminer','video');v().film.go();v().cineTog[0].opts[1].pick();ok(v().noFilm,'non');
v().addLevel();v().cineTog[0].opts[0].pick();ok(v().slides.length===1&&!v().noFilm,'nouveau');
v().levels[3].pick();v().playLevel();const a=JSON.stringify(c.state.loot);v().path[1].go();v().path[3].go();ok(Object.keys(c.state.loot).length>=1&&a.includes('1'),'sauter');
v().tabs[0].go();v().rarPick[0].items[2].go();ok(c.state.cards.find(x=>x.id===7).rar===3,'rareté');
console.log('gains et cinématique OK',k,v().score);
