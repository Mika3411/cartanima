import { charger, manquants } from './aide.mjs';
const mkC=(C)=>{const c=new C();c.state={...c.state,easy:false};return c};
const X=charger(()=>1,()=>{});
const c=new X.Component(),v=()=>c.renderVals(),ok=(a,m)=>{if(!a)throw Error(m)},near=(a,b)=>Math.abs(a-b)<.3,B=()=>X.boardOf(c.state.levels[0]),P=()=>X.placesOf(B(),c.state.rules.crea);
for(const shape of Object.keys(X.SHAPES))for(const n of [3,4,5,6,7])for(const gap of [0,1.5,6,12])for(const opp of ['mirror','turn']){const b={...X.BOARD,shape,gap,opp},p=X.placesOf(b,n);ok(p.every(q=>q.spots.length===n&&q.spots.every(s=>s.x>=q.w/2-.1&&s.x<=100-q.w/2+.1&&s.y>=0&&s.y<=100)),'dehors '+shape+n);if(!['col','two'].includes(shape)&&(shape==='line'||n<6))ok(!X.crossed(p),'touche '+[shape,n,gap,opp])}
for(const n of [3,5,7])ok(!X.crossed(X.placesOf({...X.BOARD,...X.SIDE,opp:'side'},n)),'côté '+n);
c.setState({easy:false});v().tabs.find(t=>t.label==='Plateau').go();ok(v().isBoard&&v().bItems.length===16,'éditeur');
const T=(i,l)=>v().bOppTog[0].opts.find(o=>o.label===l).pick();
let a=P();ok(near(a[1].spots[0].x,a[0].spots[0].x)&&near(a[1].spots[0].y,100-a[0].spots[0].y),'miroir');T(0,'Inversé');a=P();ok(near(a[1].deck.x,100-a[0].deck.x)&&near(a[1].spots[4].x,100-a[0].spots[0].x),'inversé');
T(0,'Miroir gauche-droite');a=P();ok(near(a[1].spots[2].x,100-a[0].spots[2].x)&&near(a[1].spots[2].y,a[0].spots[2].y)&&B().shape==='col','côté');T(0,'Miroir haut-bas');ok(B().shape==='line'&&B().hand.y===88,'retour');
// glisser
const drag=(it,dx,dy)=>{const r={left:0,top:0,width:650,height:760},x=parseFloat(it.x)*6.5,y=parseFloat(it.y)*7.6,el={closest:()=>({getBoundingClientRect:()=>r}),focus(){}};it.down({preventDefault(){},currentTarget:el,clientX:x+5,clientY:y+5});for(let k=1;k<=10;k++)v().bMove({clientX:x+5+dx*k/10,clientY:y+5+dy*k/10});v().bUp();v().bMove({clientX:0,clientY:0})};
const it=n=>v().bItems.find(i=>i.aria===n);
let y0=P()[0].spots.map(s=>s.y);drag(it('place 2'),0,38);ok(P()[0].spots.every((s,i)=>near(s.y,y0[i]+5)),'toutes');
v().bMoveTog[0].opts[1].pick();const b0=P()[0].spots;drag(it('place 2'),30,-60);let b1=P()[0].spots;ok(!near(b1[1].x,b0[1].x)&&near(b1[0].x,b0[0].x)&&near(b1[1].y,b0[1].y-7.9),'une seule '+JSON.stringify([b0[1],b1[1]]));
drag(it('place 2'),-3000,0);drag(it('place 2'),65,0);ok(near(P()[0].spots[1].x,P()[0].w/2+10),'bord');
drag(it('Deck'),-300,20);ok(B().deck.x<50,'deck');drag(it('Cartes en attente'),-100,0);drag(it('Terrains'),10,10);
const f0=P()[1];drag(it('Adversaire : Deck'),50,0);ok(v().note.includes('Libre')&&near(P()[1].deck.x,f0.deck.x),'fixe');
T(0,'Libre');let f1=P()[1];ok(f1.spots.every((s,i)=>near(s.x,f0.spots[i].x)&&near(s.y,f0.spots[i].y)),'libre garde '+JSON.stringify([f0.spots,f1.spots]));drag(it('Adversaire : Deck'),60,0);ok(!near(P()[1].deck.x,f0.deck.x),'libre bouge');const me=JSON.stringify(P()[0]);drag(it('Adversaire : place 1'),0,50);ok(JSON.stringify(P()[0])===me,'indépendant');
it('place 1').key({key:'ArrowUp',preventDefault(){}});v().bPos[0].set({target:{value:'40'}});ok(near(P()[0].spots[0].x,40),'position');
for(let i=0;i<9;i++){v().bPics[i].pick();ok(/^data:image\/(svg)|^\images/.test(v().bSrc),'image')}
for(const t of v().bHandTog.flatMap((t,i)=>t.opts.map((o,j)=>[i,j])))v().bHandTog[t[0]].opts[t[1]].pick();
v().bShape[0].items[3].go();v().bNums.forEach((n,i)=>{v().bNums[i].up();v().bNums[i].down()});v().bReset();ok(B().shape==='line'&&B().bg==='paper'&&B().opp==='mirror','remettre');
v().bNums[2].set({target:{value:'5'}});v().bAll();ok(c.state.levels.every(l=>l.board.gap===5)&&c.state.levels[1].board.bg==='sea','partout');ok(c.state.levels[2].board.bg==='lava','images');
v().bNums[0].set({target:{value:'7'}});c.jump(1);v().nexts[0].go();c.duel();ok(v().rows[0].cells.length===7&&v().hand.every(x=>x.hx&&!/NaN|undefined/.test(x.hx+x.hy))&&!/NaN|undefined/.test(JSON.stringify(v().rows.map(r=>r.cells.map(k=>[k.x,k.y,k.w,k.h,k.rot])))),'duel');
console.log('plateau OK');
