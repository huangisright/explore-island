const nl=(lo,hi,w=460)=>{const X=v=>18+(v-lo)*(w-36)/(hi-lo);let h=ln('ax',2,70,w-2,70);for(let v=lo;v<=hi;v++)h+=ln('ax',X(v),65,X(v),75)+tx(X(v),93,R(v));return [X,h]};
const flagSvg=(x,c)=>ln(c,x,70,x,40)+`<path class="pb" d="M${x} 40l15 6l-15 6z"/>`;
/* ---------- 第 1 站 ---------- */
let r=3,fl=[],log=[];
const sol=r=>r<0?[]:r===0?[2]:[2-r,2+r];
function draw1(m){const x=num('x1'),d=Math.abs(x-2),[X,h]=nl(-5,9);$('rv').textContent=R(r);$('rm').disabled=r<=-1;$('rp').disabled=r>=6;$('xv1').textContent=R(x);
  $('g1').innerHTML=svg(460,102,`車站在 2，棋子在 ${R(x)}，旗子在 ${fl.map(R).join('、')||'沒有'}`,h+(d?ln('la',X(2),70,X(x),70):'')+fl.map(v=>flagSvg(X(v),'ax')).join('')+rc('f',X(2)-20,8,40,22)+tx(X(2),24,'車站')+ln('la da',X(2),30,X(2),66)+ci('now',X(x),70,7));
  $('f1').innerHTML=`|${P(x).replace(/[()]/g,'')} − 2| ＝ ${R(d)}`;$('flag').textContent=fl.includes(x)?'拔旗':'插旗';
  $('t1').innerHTML=log.map(v=>`<tr class="${v===r?'best':''}"><td>${R(v)}</td><td>${sol(v).map(R).join(' 和 ')||'沒有'}</td><td>${sol(v).length}</td></tr>`).join('')||'<tr><td colspan="3">還沒有記</td></tr>';
  $('s1').textContent=m||`棋子離車站 ${R(d)} 格。離車站剛好 ${R(r)} 格的位置，都插上旗子，再按「都找到了」。`}
$('x1').oninput=()=>draw1();$('flag').onclick=()=>{const x=num('x1');fl=fl.includes(x)?fl.filter(v=>v!==x):[...fl,x].sort((a,b)=>a-b);draw1()};$('cl1').onclick=()=>{fl=[];draw1()};
const setr=d=>()=>{r+=d;fl=[];draw1()};$('rm').onclick=setr(-.5);$('rp').onclick=setr(.5);
$('ck1').onclick=()=>{const s=sol(r),bad=fl.find(v=>!s.includes(v));if(bad!==undefined)return draw1(`旗子 ${R(bad)} 離車站 ${R(Math.abs(bad-2))} 格，不是 ${R(r)} 格。`);
  if(fl.length<s.length)return draw1(fl.length?'還有一個位置沒找到。換個方向看看。':'還沒有插旗。從車站往一邊數。');
  if(!log.includes(r)){log.push(r);log.sort((a,b)=>b-a)}
  draw1(s.length===2?`對，${R(s[0])} 和 ${R(s[1])}。${log.length<3?'把距離一直縮小，兩面旗子會怎麼動？':'距離可以是 0 嗎？可以是負的嗎？'}`:s.length?'距離 0，只剩車站自己這一個位置。':'對，一個都沒有。位置可以是負的，距離不行。')};draw1();
const PR=[[-4,6],[-2,5],[-7,-1],[1.5,6.5]];let pi=0;
const ask1=()=>{const [a,b]=PR[pi%PR.length];$('pq').textContent=`${R(a)} 和 ${R(b)}`;$('cc').value=$('cr').value='';$('s1b').textContent='先算這兩個位置相距多遠。'};
$('cn').onclick=()=>{pi++;ask1()};$('cg').onclick=()=>{const [a,b]=PR[pi%PR.length],c=num('cc'),q=num('cr');if(!Number.isFinite(c)){$('s1b').textContent='填車站的位置，可以是半格。';return}
  const p=Math.abs(c-a),w=Math.abs(c-b);if(Math.abs(p-w)>1e-9){$('s1b').textContent=`車站在 ${R(c)} 的話，離 ${R(a)} 有 ${R(p)} 格，離 ${R(b)} 有 ${R(w)} 格，不一樣遠。`;return}
  $('s1b').textContent=q===p?`對，寫成 |x ${c<0?'＋ '+-c:'− '+c}| ＝ ${R(p)}。`:'車站對了。離兩邊各是幾格？'};ask1();
/* ---------- 第 2 站 ---------- */
let k=0,T=[],all=false;const ok=(k,x)=>{const d=Math.abs(x-2);return [d<3,d<=3,d>3][k]},NM=['小於 3','不超過 3','大於 3'];
const OP=[[['−1 ＜ x ＜ 5',1,'對，兩個界線都不算。'],['−1 ≦ x ≦ 5',0,'放 x ＝ 5 進去：離車站剛好 3 格，3 小於 3 嗎？'],['x ＜ 5',0,'放 x ＝ −4 進去：離車站 6 格，太遠了。']],
 [['−1 ＜ x ＜ 5',0,'放 x ＝ 5 進去：離車站 3 格，沒有超過 3，應該要算。'],['−1 ≦ x ≦ 5',1,'對，兩個界線都要算。'],['x ≦ 5',0,'放 x ＝ −4 進去：離車站 6 格，太遠了。']],
 [['x ＜ −1 且 x ＞ 5',0,'「且」是兩個都要成立。找得到一個數，又小於 −1 又大於 5 嗎？'],['x ＜ −1 或 x ＞ 5',1,'對，在左邊那一段或右邊那一段都可以。'],['−1 ＞ x ＞ 5',0,'這樣寫等於說 −1 比 5 大。']]];
function draw2(m){const x=num('x2'),[X,h]=nl(-5,9);$('xv2').textContent=R(x);press('rule',b=>+b.dataset.k===k);let g='';
  if(all)g=(k===2?ln('sg',4,70,X(-1),70)+ln('sg',X(5),70,456,70):ln('sg',X(-1),70,X(5),70))+[-1,5].map(v=>ci(k===1?'in':'out',X(v),70,7)).join('');
  $('g2').innerHTML=svg(460,102,all?'符合規則的全部位置':'試過的位置',h+g+rc('f',X(2)-20,2,40,22)+tx(X(2),18,'車站')+T.map(v=>tx(X(v),50,ok(k,v)?'○':'×','b')).join('')+`<path class="now" d="M${X(x)} 62l-6 -9h12z"/>`);
  $('show2').disabled=T.length<4&&!all;$('show2').textContent=all?'收起來':'畫出全部位置';
  $('s2').textContent=m||(all?(k===2?'分成兩段，左邊和右邊都一直延伸出去。空心點表示界線不算。':k===1?'連成一段，實心點表示界線也算。':'連成一段，空心點表示界線不算。'):T.length<4?`試過 ${T.length} 個。界線、中間、外面都試，至少四個。`:'○ 是符合的。先猜全部的位置長什麼樣子，再按「畫出全部位置」。')}
$('x2').oninput=()=>draw2();$('try2').onclick=()=>{const x=num('x2'),d=Math.abs(x-2);if(!T.includes(x))T.push(x);draw2(`${R(x)} 離車站 ${R(d)} 格，${ok(k,x)?'符合':'不符合'}「${NM[k]}」。`+(d===3?'這一點剛好在界線上。':''))};
$('show2').onclick=()=>{all=!all;draw2()};
const ask2=()=>{$('q2').textContent=`「離 2 的距離${NM[k]}」要寫成哪一個？`;$('o2').innerHTML=OP[k].map((o,i)=>`<button data-i="${i}">${o[0]}</button>`).join('');$('s2b').textContent='選一個，拿界線上的數檢查。'};
$('rule').onclick=e=>{const b=e.target.closest('button');if(b){k=+b.dataset.k;all=false;draw2();ask2()}};$('o2').onclick=e=>{const b=e.target.closest('button');if(b)$('s2b').textContent=OP[k][+b.dataset.i][2]};draw2();ask2();
/* ---------- 第 3 站 ---------- */
let A=-3,B=4,rec=[],done=false,ties=[];
function draw3(m){const x=num('x3'),W=460,X=v=>18+(v+8)*(W-36)/16,Y=d=>190-d*11.5,a=Math.abs(x-A),b=Math.abs(x-B),mid=(A+B)/2;$('xv3').textContent=R(x);$('Av').textContent=R(A);$('Bv').textContent=R(B);
  $('Am').disabled=A<=-6;$('Ap').disabled=A>=B-1;$('Bm').disabled=B<=A+1;$('Bp').disabled=B>=6;
  let h='';for(let d=0;d<=14;d+=2)h+=ln('gr',X(-8),Y(d),X(8),Y(d));h+=ln('ax',2,190,W-2,190);for(let v=-8;v<=8;v++)h+=ln('ax',X(v),186,X(v),194)+(v%2?'':tx(X(v),211,R(v)));
  if(done){h+=ln('la da',X(-8),Y(A+8),X(A),190)+ln('la da',X(A),190,X(8),Y(8-A))+ln('lb da',X(-8),Y(B+8),X(B),190)+ln('lb da',X(B),190,X(8),Y(8-B))+ln('md',X(mid),12,X(mid),190)+tx(X(mid),11,'一樣遠 '+R(mid))}
  for(const v of rec)h+=ci('pa',X(v),Y(Math.abs(v-A)),4.5)+ci('pb',X(v),Y(Math.abs(v-B)),4);
  h+=ln('la',X(x)-2.5,190,X(x)-2.5,Y(a))+ln('lb',X(x)+2.5,190,X(x)+2.5,Y(b))+rc('f',X(A)-13,216,26,22)+tx(X(A),232,'甲')+rc('s',X(B)-13,216,26,22)+tx(X(B),232,'乙')+ci('now',X(x),190,5);
  $('g3').innerHTML=`<svg viewBox="0 -8 ${W} 250" role="img" aria-label="棋子在 ${R(x)}，離甲站 ${R(a)}，離乙站 ${R(b)}">${h}</svg>`;
  $('t3').innerHTML=[...rec].sort((p,q)=>p-q).map(v=>{const p=Math.abs(v-A),q=Math.abs(v-B);return `<tr class="${v===x?'best':''}"><td>${R(v)}</td><td>${R(p)}</td><td>${R(q)}</td><td>${p===q?'一樣遠':p<q?'甲':'乙'}</td></tr>`}).join('')||'<tr><td colspan="4">還沒有記</td></tr>';
  $('s3').textContent=m||`藍色的高度是離甲站 ${R(a)} 格，紅色是離乙站 ${R(b)} 格。`+(rec.length<4?'多記幾個位置，兩站的外側也要記。':done?'兩條線只碰到一次。外側的兩條線為什麼不會再碰到？':'哪裡會一樣高？填進去核對。')}
$('x3').oninput=()=>draw3();$('rec3').onclick=()=>{const x=num('x3');if(rec.includes(x))return draw3('這個位置記過了，換一個。');rec.push(x);if(rec.length>8)rec.shift();draw3()};
const mv=f=>()=>{f();rec=[];done=false;$('g3v').value='';draw3(ties.length?`甲站在 ${R(A)}，乙站在 ${R(B)}。上一次的分界在 ${R(ties[ties.length-1])}，這次會在哪裡？`:'')};
$('Am').onclick=mv(()=>A--);$('Ap').onclick=mv(()=>A++);$('Bm').onclick=mv(()=>B--);$('Bp').onclick=mv(()=>B++);
$('ck3').onclick=()=>{const g=num('g3v');if(!Number.isFinite(g))return draw3('填一個數，可以是半格。');const p=Math.abs(g-A),q=Math.abs(g-B),md=(A+B)/2;if(Math.abs(p-q)<1e-9){const o=ties[ties.length-1];done=true;ties.push(md);draw3(`對，在 ${R(md)}，離兩站都是 ${R(p)} 格。`+(o===undefined?'把乙站往右移 1 格再猜一次，分界會移多少？':o!==md?`上一次在 ${R(o)}，分界移了 ${R(Math.abs(md-o))} 格。`:''))}else draw3(`${R(g)} 離甲站 ${R(p)} 格，離乙站 ${R(q)} 格，要往${p<q?'乙':'甲'}站那邊移。`)};draw3();
const IQ=[[-1,2],[-4,.5],[3,-1.5]];let ii=0;const ask3=()=>{const [a,t]=IQ[ii%IQ.length];$('q3').textContent=`甲站在 ${R(a)}，兩站一樣遠的地方在 ${R(t)}。乙站在哪裡？`;$('bq').value='';$('s3b').textContent='先算甲站到一樣遠的地方有幾格。'};
$('bn').onclick=()=>{ii++;ask3()};$('bg').onclick=()=>{const [a,t]=IQ[ii%IQ.length],b=num('bq');if(!Number.isFinite(b)){$('s3b').textContent='填一個數。';return}$('s3b').textContent=b===2*t-a?`對，從 ${R(t)} 往另一邊再走 ${R(Math.abs(t-a))} 格。`:b===a?'這是甲站自己的位置。':`甲站離 ${R(t)} 有 ${R(Math.abs(t-a))} 格，${R(b)} 離 ${R(t)} 有 ${R(Math.abs(t-b))} 格。`};ask3();
