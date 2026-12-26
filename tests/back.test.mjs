import { charger, manquants } from './aide.mjs';
const mkC=(C)=>{const c=new C();c.state={...c.state,easy:false};return c};
globalThis.FileReader=class{readAsDataURL(f){this.result='data:'+f.type;this.onload()}};
const c=new(charger(()=>1,()=>{}).Component),v=()=>c.renderVals(),ok=(a,m)=>{if(!a)throw Error(m)};
v().tabs[2].go();const f=v().board.back,m=v().rows[1].back;ok(f!==m,'deux dos');v().decks[1].pick();for(let i=0;i<8;i++){v().backs[i].pick();ok(v().board.back===v().backs[i].src&&v().rows[1].back===m,'deck adverse '+i)}
v().backFile({target:{files:[{type:'text/plain'}]}});ok(v().note.includes('image')&&v().backs.length===8,'refus');v().backFile({target:{files:[{type:'image/png'}]}});ok(v().board.back==='data:image/png'&&v().backs[8].on,'import');v().backAll();ok(v().rows[1].back==='data:image/png','tous');
v().tabs[4].go();v().bFile({target:{files:[{type:'image/jpeg'}]}});ok(v().bSrc==='data:image/jpeg'&&v().bPics[9].on,'plateau');v().addDeck();ok(v().backs.some(b=>b.on),'nouveau');console.log('dos OK');
