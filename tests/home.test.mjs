import { charger, manquants } from './aide.mjs';
let q=null;const {Component:C,size}=charger(f=>{q=f;return 1},()=>{q=null});
const ok=(a,m)=>{if(!a)throw Error(m)},drain=()=>{let n=0;while(q){if(n++>3000)throw Error('boucle');const f=q;q=null;f()}};
const c=new C(),v=()=>c.renderVals(),tab=l=>v().homeTabs.find(x=>x.label===l).pick();
v().tabs.find(t=>t.label==='Tester').go();ok(v().homeOn&&v().isScene,'bouton');
let prev=0;for(let lv=0;lv<4;lv++){
 // gagner le niveau par force
 c.duel();c.setState(s=>({toss:false}));q=null;c.setState(s=>({g:{...s.g,over:true,won:true,busy:false}}));v().main.go();while(v().film.on)v().film.go();ok(v().isWin&&v().homeOn===(v().nexts.length<2),'victoire '+lv);const last=v().nexts.length===1&&!/^(1|2)/.test('')&&!c.state.levels[c.state.at].t1&&!c.state.levels[c.state.at].t2;
 const done0=c.state.done.length;if(last){v().goHome();ok(v().isHome&&c.state.done.length===done0+1&&v().homeGo.t.startsWith('Rejouer'),'dernier');console.log('fin après',lv+1,'niveaux');break}
 if(v().homeOn)v().goHome();else v().nexts[0].go();
 ok(v().nexts&&(v().isHome||v().isWin),'espace '+lv);if(v().isWin)v().nexts[0].go();ok(v().isHome&&!v().isScene&&!v().isPrep&&!v().isDuel,'seul');ok(c.state.done.length===done0+1,'gagné');
 const n=v().album.filter(x=>x.up).length;ok(n>=prev,'cartes');prev=n;ok(v().album.some(x=>x.hid)||n===v().album.length,'cachées');
 const gifts=v().album.filter(x=>x.fresh);console.log('niveau',lv+1,v().homeStats.map(x=>x.l+' '+x.v).join(', '),'nouvelles',gifts.map(x=>x.name).join('/'));
 if(gifts.length){v().albumChips.find(x=>x.label==='Nouvelles').pick();ok(v().album.length===gifts.length,'filtre');v().albumChips[0].pick();
  const id=gifts[0].id;v().album.find(x=>x.id===id).look();ok(v().zoomOn&&v().zoomHas,'zoom');const before=size(c.state.mine);if(before>=20&&before===v().prep.limit){const o=c.state.cards.find(x=>c.state.mine[x.id]&&x.id!==id);v().album.find(x=>x.id===o.id).look();v().zoomLess();ok(size(c.state.mine)===before-1,'enlever');v().album.find(x=>x.id===id).look()}
  if(!v().zoomFull){const k=c.state.mine[id]||0;v().zoomMore();ok(c.state.mine[id]===k+1,'mettre '+v().note)}v().zoomOff();ok(!v().zoomOn,'fermer')}
 const hid=v().album.find(x=>x.hid);if(hid){hid.look();ok(!v().zoomOn&&v().note.includes('pas encore'),'secret')}
 tab('Mon deck');ok(v().isPrep&&v().homeDeck&&!v().homeCards,'deck');const a=JSON.stringify(c.state.mine);v().deckSlots[1].pick();ok(c.state.md===1&&size(c.state.mine)>=20,'deck 2');v().prep.clear();v().homeGo.go();ok(v().isHome&&v().note.includes('pas prêt'),'vide');v().setMyName({target:{value:'Feu'}});ok(v().deckSlots[1].label==='Feu','nom');v().prep.fill();const b=JSON.stringify(c.state.mine);v().deckSlots[0].pick();ok(JSON.stringify(c.state.mine)===a,'deck 1 gardé');v().deckSlots[1].pick();ok(JSON.stringify(c.state.mine)===b,'deck 2 gardé');v().deckSlots[0].pick();
 tab('Mon parcours');ok(v().road.filter(x=>x.t==='Gagné').length===c.state.done.length&&v().road.some(x=>x.name==='Niveau secret')===(v().road.some(x=>x.t==='Pas encore ouvert')),'parcours');
 // sauvegarde
 v().hero.set({target:{value:'Zoé'}});c.keep(true);v().hero.set({target:{value:'X'}});c.load(c.state.slot);ok(v().isHome&&v().hero.name==='Zoé'&&v().deckSlots[1].label==='Feu','reprise');
 v().homeGo.go();ok(v().isScene&&v().nexts[0].label==='Commencer le duel','prêt');v().nexts[1].go();ok(v().isPrep&&v().isHome,'changer');v().prep.start();v().nexts[0].go();ok(v().isDuel,'duel');q=null;
}
for(const k of ['back','show','none']){c.setState(s=>({done:[],rules:{...s.rules,hide:k}}));v().goHome();const l=v().album;ok(k==='none'?l.every(x=>x.cnt!=='À gagner'):l.some(x=>x.cnt==='À gagner'),k)}
c.setState(s=>({rules:{...s.rules,space:false},scene:'intro'}));ok(!v().homeOn,'coupé');
if(manquants(v()).length)throw Error(manquants(v()).join());console.log('espace OK');
