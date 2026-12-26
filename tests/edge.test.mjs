import { charger, manquants } from './aide.mjs';
const mkC=(C)=>{const c=new C();c.state={...c.state,easy:false};return c};
const X=charger();
const run=(a,b)=>{const g=X.newGame({cards:X.CARDS,decks:X.DECKS,levels:X.LEVELS,rules:{...X.RULES,first:'me'},aff:X.AFF},0,X.DECKS[0].list),c=i=>X.make(X.CARDS.find(x=>x.id===i)),p=c(a),q=c(b);g.P[0].field.push(p);g.P[1].field.push(q);X.clash(g,0,p.u,q.u);return [p.name,q.name,'reçoit',q.dmg,'(attaque '+p.atk+')','rend',p.dmg,'(attaque '+q.atk+')',q.tip,g.msg]};
console.log(run(6,14).join(' '));console.log(run(12,6).join(' '));console.log(run(24,22).join(' '));
{const g=X.newGame({cards:X.CARDS,decks:X.DECKS,levels:X.LEVELS,rules:{...X.RULES,first:'me'}},0,X.DECKS[0].list),q=X.make(X.CARDS.find(x=>x.id===12)),s=X.make(X.CARDS.find(x=>x.id===9));g.P[1].field.push(q);X.resolve(g,0,s.abs[0],s.abs[0].acts[0],s,{foe:q.u});console.log(q.dmg,g.msg)}
