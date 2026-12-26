import { charger, manquants } from './aide.mjs';
const mkC=(C)=>{const c=new C();c.state={...c.state,easy:false};return c};
let q=null;const C=charger((f,ms)=>{if(ms===2500)return 0;q=f;return 1},()=>{q=null}).Component;
const ok=(a,m)=>{if(!a)throw Error(m)},drain=()=>{let n=0;while(q){if(n++>3000)throw Error('boucle');const f=q;q=null;f()}};
const mk=()=>{const c=mkC(C),v=()=>c.renderVals(),T=(l)=>v().tabs.find(t=>t.label===l).go();return{c,v,T}};
const cells=r=>r.cells.filter(k=>k.full).map(k=>k.c);
// joue un tour simple ; renvoie après fin du tour
const play=(c,v)=>{let n=0;
 for(let k=0;k<14;k++){const x=v().hand.find(y=>y.op===1);if(!x||c.state.g.over)break;x.act();let z=0;
  while(c.state.g.pend&&z++<5){const p=c.state.g.pend,t=p.l[0];if(p.step==='slot')v().rows[1].cells[p.l[0]].pick();else if(t==='face'||t==='foe')v().foe.act?.();else{const e=[...cells(v().rows[0]),...cells(v().rows[1])].find(y=>y.u===t);e?e.act():0}if(c.state.g.pend&&z>4)c.setState(s=>({g:{...s.g,pend:null}}))}drain();if(n++>30)break}
 if(c.state.g.over)return;
 cells(v().rows[1]).filter(y=>y.ring==='#ffd24a').forEach(y=>{const e=cells(v().rows[1]).find(z=>z.u===y.u);e&&e.act();if(c.state.g.askT){const f=cells(v().rows[0]).find(z=>z.ring==='#ff6b5e');f&&f.act()}});
 if(c.state.g.att.length){v().main.go();drain()}};
// images
{const{c,v}=mk();ok(/^data:image\/gif|^images\//.test(v().cur.pic),'pic de base');c.setState(s=>({cards:s.cards.map(x=>x.id===s.sel?{...x,img:'data:image/png;base64,AA'}:x)}));ok(v().cur.pic.includes('png')&&v().hasImg,'pic');v().noImg();ok(!v().hasImg,'enlever');}
// sons
{const{c,v,T}=mk();T('Sons');ok(v().isSound&&v().songs.length===4&&v().evs.length===6,'sons');ok(v().strikes.length>10&&v().strikes.every(x=>x.picks[0].items.length>10),'attaques');
 const n=v().strikes[2].picks[0];n.items.find(x=>x.label==='Cloche').go();ok(v().strikes[2].picks[0].value==='Cloche','bruit choisi');
 let heard=[];c.noise=(k)=>heard.push(k);c.strikeSound(c.state.cards.find(x=>x.snd==='bell'));ok(heard[0]==='bell','bruit joué');
 v().songs[0].picks[0].items[4].go();ok(v().songs[0].picks[0].value==='Joyeuse','musique');v().songs[0].play();ok(c.state.listen==='fete','écoute');T('Règles');ok(c.state.listen==='','arrêt');v().evs[0].picks[0].items.at(-1).go();ok(v().evs[0].off,'muet')}
// bruits pendant un vrai duel
{const{c,v,T}=mk();T('Tester');c.duel();const heard={};c.noise=k=>heard[k]=1+(heard[k]||0);const st=c.setState.bind(c);c.setState=p=>{st(p);c.audio()};if(c.state.toss)v().toss.go();drain();for(let i=0;i<15&&!c.state.g.over;i++){play(c,v);if(c.state.g.over)break;if(c.state.g.phase==='block'){v().main.go();drain();continue}v().main.go();drain();while(c.state.g.phase==='block'&&!c.state.g.over){v().main.go();drain()}}console.log('bruits',JSON.stringify(heard));ok(heard.card&&heard.hit&&Object.keys(heard).length>4,'duel muet')}
// sauvegarde
{const{c,v,T}=mk();T('Tester');c.duel();if(c.state.toss)v().toss.go();drain();v().saveNow();const u=c.state.g.turn,h0=v().hand.length;ok(c.state.saves[0]&&c.state.saves[0].g,'sauvé '+v().note);play(c,v);v().openSaves();ok(v().savesOn&&v().saveSlots[0].full,'liste');v().saveSlots[0].load();ok(!v().savesOn&&c.state.g.turn===u&&v().hand.length===h0&&c.state.scene==='duel','rechargé');
 v().saveSlots[1].fresh();ok(c.state.slot===1&&c.state.saves[1]&&c.state.saves[0].g,'nouvelle');c.setState(s=>({cards:s.cards.map(x=>({...x}))}));v().saveSlots[0].load();ok(v().note.includes('recommence')&&c.state.scene==='intro','jeu changé');v().saveSlots[0].del();ok(c.state.saves[0],'confirmer');v().saveSlots[0].del();ok(!c.state.saves[0],'effacé')}
// à deux, même écran
const duo=(net)=>{let w=[0,0],tt=0;for(let i=0;i<25;i++){const{c,v,T}=mk();T('Tester');ok(v().duoOn,'bouton');v().goDuo();ok(v().isDuo&&!v().isScene,'écran');
 if(net){v().duoMode[0].opts[1].pick();ok(v().netPick&&v().duoP.length===1&&!v().duoOne,'deux appareils');if(i%2){v().netEnter();v().netGo();ok(v().isDuo&&v().netOff,'code vide');v().netType({target:{value:'ab3cd'}});ok(v().netTyped==='ABCD'&&!v().netOff,'code')}else{v().netMake();ok(/^[A-Z]{4}$/.test(v().netCode)&&v().netHost,'code créé')}v().netGo()}else v().duoGo();
 ok(c.state.scene==='duel','duel');ok(!v().canSave,'pas de sauvegarde');if(c.state.toss)v().toss.go();drain();let n=0;
 while(!c.state.g.over){if(n++>400)throw Error('bloqué '+c.state.g.msg);if(v().pass.on){v().pass.go();drain();continue}if(net&&c.state.g.who===1&&c.state.g.phase!=='block')throw Error('tour');if(c.state.g.phase==='block'){v().main.go();drain();continue}play(c,v);if(c.state.g.over)break;const id=c.state.g.id;v().main.go();drain();if(!net&&!c.state.g.over)ok(c.state.g.id!==id&&v().pass.on&&v().pass.name===c.state.g.names[c.state.g.id],'échange')}
 v().main.go();ok(v().isDuoEnd&&/a gagné/.test(v().duoWho),'fin');w[v().duoWho.startsWith('Joueur 1')?0:1]++;tt+=c.state.g.turn;v().duoGo();ok(c.state.scene==='duel'&&!!c.state.g.net===net,'rejouer');v().redo();ok(c.state.scene==='intro','retour')}console.log(net?'deux appareils':'même écran','victoires',w.join('/'),'tours',tt/25)};
duo(false);duo(true);
// options
{const{c,v,T}=mk();c.setState(s=>({rules:{...s.rules,duo:false}}));T('Tester');v().goDuo();ok(v().netPick&&!v().duoMode.length,'net seul');c.setState(s=>({rules:{...s.rules,net:false},scene:'intro'}));ok(!v().duoOn,'aucun');
 c.setState({scene:'intro'});c.duel();if(c.state.toss)v().toss.go();drain();ok(v().tipOn&&v().tipT,'aide');v().tipOff();ok(!v().tipOn,'cachée')}
{const {v}=mk();if(manquants(v()).length)throw Error(manquants(v()).join())}
console.log('v12 OK');
