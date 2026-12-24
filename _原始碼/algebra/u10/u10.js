const jia=n=>12*n,yi=(n,F=30)=>F+6*n;
function chart(o){const W=440,X=n=>42+n*38,Y=c=>210-c*1.6;let h='';for(let c=0;c<=120;c+=20)h+=ln('gr',X(0),Y(c),X(10),Y(c))+tx(24,Y(c)+5,c);for(let n=0;n<=10;n++)h+=ln('gr',X(n),Y(0),X(n),Y(124))+tx(X(n),229,n);
  h+=ln('ax',X(0),Y(0),X(10),Y(0))+ln('ax',X(0),Y(0),X(0),Y(124))+tx(X(5),248,'張數 n')+tx(24,6,'元');
  if(o.line)h+=ln('la da',X(0),Y(0),X(10),Y(120))+ln('lb da',X(0),Y(o.F),X(10),Y(yi(10,o.F)));
  if(o.x!==undefined)h+=ln('md',X(o.x),Y(12*o.x),X(o.x),Y(0));
  for(const n of o.pts)h+=ci('pa',X(n),Y(jia(n)),5.5)+ci('pb',X(n),Y(yi(n,o.F)),4.5);
  if(o.x!==undefined)h+=ci('out',X(o.x),Y(12*o.x),8);
  return `<svg viewBox="0 -8 ${W} 262" role="img" aria-label="${o.l}">${h}</svg>`}
/* ---------- 第 1 站 ---------- */
let n1=1,r1=[],l1=false;
function draw1(m){const a=jia(n1),b=yi(n1);$('nv').textContent=n1;$('nm').disabled=n1<=0;$('np').disabled=n1>=10;
  $('b1').innerHTML=`<div>甲攤<br>12 × ${n1}<br><b>${a} 元</b></div><div>乙攤<br>30 ＋ 6 × ${n1}<br><b>${b} 元</b></div>`;
  $('g1').innerHTML=chart({F:30,pts:r1,line:l1,l:'甲乙兩攤的帳單，記了 '+r1.length+' 種張數'})+'<p style="margin:4px 0 0;text-align:center;font-size:14px">空心藍點是甲攤，實心紅點是乙攤</p>';$('ln1').disabled=r1.length<3;$('ln1').textContent=l1?'拿掉線':'把點連起來';
  $('t1').innerHTML=[...r1].sort((p,q)=>p-q).map(n=>{const d=yi(n)-jia(n);return `<tr class="${n===n1?'best':''}"><td>${n}</td><td>${jia(n)}</td><td>${yi(n)}</td><td>${R(d)}</td></tr>`}).join('')||'<tr><td colspan="4">還沒有記</td></tr>';
  const has=r1.includes(5)&&r1.some(n=>n>5);$('s1').textContent=m||(r1.length<3?'先記 0 張。還沒買票，乙攤就已經收了多少？':has?'相同的那一張，和開始較省的那一張，差了幾張？更多張以後會不會換回來？':'每多買一張，最右邊那一欄怎麼變？照這樣下去，哪一張會變成 0？')}
$('nm').onclick=()=>{n1--;draw1()};$('np').onclick=()=>{n1++;draw1()};$('rec1').onclick=()=>{if(r1.includes(n1))return draw1('這個張數記過了，換一個。');r1.push(n1);draw1()};$('ln1').onclick=()=>{l1=!l1;draw1(l1?'中間的線只是幫忙看走向，買不到 2.5 張。哪一條比較陡？哪一條從比較高的地方開始？':'')};draw1();
/* ---------- 第 2 站 ---------- */
let F=33,r2=[];const first=(F,d=6)=>Math.floor(F/d)+1;
function draw2(m){const x=F/6,e=F%6===0;$('fv').textContent=F;$('fm').disabled=F<=18;$('fp').disabled=F>=48;
  $('g2').innerHTML=chart({F,pts:[0,1,2,3,4,5,6,7,8,9,10],line:true,x,l:`開卡費 ${F} 元，兩線在 n ＝ ${R(x,2)} 相交`});
  $('f2').innerHTML=`12${V('n')} ＝ ${F} ＋ 6${V('n')}<br>6${V('n')} ＝ ${F}，${V('n')} ＝ ${e?x:nice(F)}`;
  $('t2').innerHTML=r2.map(f=>`<tr class="${f===F?'best':''}"><td>${f}</td><td>${f%6?nice(f):f/6}</td><td>${f%6?'沒有':f/6+' 張'}</td><td>第 ${first(f)} 張</td></tr>`).join('')||'<tr><td colspan="4">還沒有記</td></tr>';
  $('s2').textContent=m||(e?`交點剛好落在 ${x} 張，兩邊都是 ${12*x} 元。乙從哪一張開始較省？`:`交點在 ${Math.floor(x)} 張和 ${Math.floor(x)+1} 張之間，那裡沒有點。這兩張各是哪一攤較省？`)}
function nice(f){const w=Math.floor(f/6),r=f%6;return r===3?String(w+.5):`${w} 又 ${({1:'1/6',2:'1/3',4:'2/3',5:'5/6'})[r]}`}
$('fm').onclick=()=>{F--;draw2()};$('fp').onclick=()=>{F++;draw2()};$('rec2').onclick=()=>{if(r2.includes(F))return draw2('這個開卡費記過了。改 1 元再看看。');r2.push(F);r2.sort((a,b)=>a-b);if(r2.length>8)r2.shift();draw2()};draw2();
$('fs').innerHTML=[30,31,32,33,34,35,36,40,42].map(f=>`<button data-f="${f}" aria-pressed="false">${f} 元</button>`).join('');
$('fs').onclick=e=>{const b=e.target.closest('button');if(b)b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true')};$('s2b').textContent='不一定要一個一個畫圖，想想差距每次少幾元。';
$('fc').onclick=()=>{const s=[...$('fs').children].filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>+b.dataset.f),bad=s.find(f=>f%6),n=s.filter(f=>f%6===0).length;$('s2b').textContent=!s.length?'先選幾個。':bad?`${bad} 元：差距每次少 6 元，減 ${Math.floor(bad/6)} 次剩 ${bad%6} 元，再減就變負的，不會剛好是 0。`:n<3?'選的都對，還有漏掉的。':'對，30、36、42 都是 6 的倍數，差距會剛好減到 0。'};
/* ---------- 第 3 站 ---------- */
let k=4,L=[],ok=[],ge=false;const D=(F,n)=>F-6*n;
function draw3(m){$('kv').textContent=k;$('km').disabled=k<=1;$('kp').disabled=k>=8;$('h3a').innerHTML=`${k-1} 張<br>乙 − 甲`;$('h3b').innerHTML=`${k} 張<br>乙 − 甲`;
  $('t3').innerHTML=L.map((f,i)=>`<tr class="${i===0?'best':''}"><td>${f}</td><td>${R(D(f,k-1))}</td><td>${R(D(f,k))}</td><td>${first(f)===k?'可以':'不行'}</td></tr>`).join('')||'<tr><td colspan="4">還沒有試</td></tr>';
  $('o3').innerHTML=[...ok].sort((a,b)=>a-b).map(f=>`<span class="u10-ok">${f}</span>`).join('')+(ok.length<6?'<span class="u10-ok e">？</span>':'');
  $('ge3').disabled=ok.length<2;$('ge3').textContent=ge?'收起來':'寫成範圍';$('f3').innerHTML=ge?`第 ${k-1} 張：${V('F')} − ${6*(k-1)} ≧ 0<br>第 ${k} 張：${V('F')} − ${6*k} ＜ 0<br>${6*(k-1)} ≦ ${V('F')} ＜ ${6*k}`:'';
  $('s3').textContent=m||(!ok.length?`填一個開卡費，讓乙在第 ${k-1} 張還沒有較省，第 ${k} 張就較省。`:ok.length<6?`找到 ${ok.length} 個，還有別的。最小的是多少？`:'6 個整數都找到了。剛好同價算不算「已經較省」？看看最小的那一個。')}
const sk=d=>()=>{k+=d;L=[];ok=[];ge=false;$('F3').value='';draw3()};$('km').onclick=sk(-1);$('kp').onclick=sk(1);$('ge3').onclick=()=>{ge=!ge;draw3()};
$('ck3').onclick=()=>{const f=num('F3');if(!int(f)||f<0||f>200)return draw3('填 0 到 200 的整數。');L=[f,...L.filter(v=>v!==f)].slice(0,8);const q=first(f);let t;
  if(q===k){if(!ok.includes(f))ok.push(f);t=D(f,k-1)===0?`可以。第 ${k-1} 張剛好同價，還不算較省，第 ${k} 張才較省。`:ok.length<6?`可以。再找別的，已經找到 ${ok.length} 個。`:''}
  else t=q<k?`${f} 元太便宜，乙從第 ${q} 張就較省了。`:`${f} 元太貴，第 ${k} 張時乙${D(f,k)===0?'只是同價，還沒有較省':'還比甲貴 '+D(f,k)+' 元'}。`;draw3(t)};draw3();
const G=[[8,5],[7,3],[9,6]];let gi=0;const ask3=()=>{const [y,q]=G[gi%G.length];$('q3').textContent=`甲攤每張 12 元，乙攤改成每張 ${y} 元。要讓乙從第 ${q} 張開始較省，開卡費最小、最大各是幾元？`;$('lo').value=$('hi').value='';$('s3b').textContent='先想每多買一張，差距會少幾元。'};
$('gn').onclick=()=>{gi++;ask3()};$('gc').onclick=()=>{const [y,q]=G[gi%G.length],d=12-y,a=num('lo'),b=num('hi');if(!int(a)||!int(b)){$('s3b').textContent='兩格都填整數。';return}const A=d*(q-1),B=d*q-1,no=f=>`${f} 元的話，乙從第 ${first(f,d)} 張開始較省。`;
  $('s3b').textContent=a===A&&b===B?`對，差距每次少 ${d} 元，從 ${A} 到 ${B} 剛好 ${d} 個整數。`:a!==A?(a>=0&&first(a,d)===q?`${a} 元可以，不過還能再小。`:a<0?'開卡費不會是負的。':no(a)):(first(b,d)===q?`最小的對了。${b} 元可以，不過還能再大。`:'最小的對了。'+(b<0?'開卡費不會是負的。':no(b)))};ask3();
