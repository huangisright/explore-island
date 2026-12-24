const $=id=>document.getElementById(id),pw=n=>n===0?'1':'<i>x</i>'+(n>1?`<sup>${n}</sup>`:'');
const poly=r=>r.map((c,i)=>c?(i===0?String(c):(c>1?c:'')+pw(i)):'').filter(Boolean).join(' ＋ ');
/* ---------- 第 1 站 ---------- */
let r1=[1,0,1],rec=[];const sum=a=>a.reduce((p,q)=>p+q,0);
function map1(){
  const xs=[125,235,345],ys=[62,142],st=[45,102],en=[425,102];let h='';
  const L=(a,b,on)=>`<line class="ln${on?' on':''}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`,seg=[];
  for(const j of[0,1])seg.push([st,[xs[0],ys[j]],r1[0]===j]);
  for(const i of[0,1])for(const a of[0,1])for(const b of[0,1])seg.push([[xs[i],ys[a]],[xs[i+1],ys[b]],r1[i]===a&&r1[i+1]===b]);
  for(const j of[0,1])seg.push([[xs[2],ys[j]],en,r1[2]===j]);
  h+=seg.filter(s=>!s[2]).map(s=>L(...s)).join('')+seg.filter(s=>s[2]).map(s=>L(...s)).join('');
  for(let i=0;i<3;i++){h+=`<text x="${xs[i]}" y="24">${'甲乙丙'[i]}站</text>`;for(const j of[0,1])h+=`<g role="button" tabindex="0" data-i="${i}" data-j="${j}" class="${r1[i]===j?'on':''}" aria-pressed="${r1[i]===j}" aria-label="${'甲乙丙'[i]}站選 ${j} 分"><circle class="nd" cx="${xs[i]}" cy="${ys[j]}" r="22"/><text class="nt" x="${xs[i]}" y="${ys[j]+8}">${j}</text></g>`}
  for(const [p,s]of[[st,'出發'],[en,'終點']])h+=`<rect class="bx" x="${p[0]-30}" y="${p[1]-17}" width="60" height="34" rx="8"/><text x="${p[0]}" y="${p[1]+5}">${s}</text>`;
  $('m1').innerHTML=`<svg viewBox="0 0 470 180" role="group" aria-label="三站路線圖">${h}</svg>`}
function draw1(m){
  map1();const k=r1.join('');$('f1').innerHTML=`${r1.join(' ＋ ')} ＝ ${sum(r1)} 分，記作 ${k}`;
  $('c1').innerHTML=[0,1,2,3].map(s=>`<div>${rec.filter(q=>sum(q)===s).map(q=>`<span class="u6-chip${q.join('')===k?' now':''}">${q.join('')}</span>`).join('')}<small>${s} 分</small></div>`).join('');
  const n=rec.length;$('s1').textContent=m||(n===0?'選一種走法，按「記下這一種」。先找總分 2 分的。':n===8?'8 種都找到了。1 分和 2 分一樣多，按「每一站的 0 和 1 對調」看看為什麼。':`找到 ${n} 種。用什麼順序找，才不會漏掉？`)}
const pick1=e=>{const g=e.target.closest('g[role=button]');if(!g)return;const i=+g.dataset.i,j=+g.dataset.j;r1[i]=j;draw1();$('m1').querySelector(`[data-i="${i}"][data-j="${j}"]`).focus()};
$('m1').onclick=pick1;$('m1').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick1(e)}};
$('rec').onclick=()=>{if(rec.some(q=>q.join()===r1.join()))return draw1('這一種記過了，換一站的分數再試。');rec.push([...r1]);draw1()};
$('flip').onclick=()=>{const a=r1.join(''),s=sum(r1);r1=r1.map(v=>1-v);draw1(`${a} 是 ${s} 分，對調以後變成 ${r1.join('')}，是 ${3-s} 分。每一種 ${s} 分的走法，都能這樣配到一種 ${3-s} 分的走法嗎？`)};
$('clr').onclick=()=>{rec=[];draw1()};draw1();
/* ---------- 第 2 站 ---------- */
let n2=3,p2=[1,0,1],T2=[],mg=false;
const every=n=>Array.from({length:1<<n},(_,i)=>i.toString(2).padStart(n,'0').split('').map(Number)).reverse();
const row=(n,k)=>{const o=[];every(n).forEach(q=>{const s=sum(q);o[s]=(o[s]||0)+1});return o};
function draw2(m){
  $('b2').innerHTML=p2.map((v,i)=>`<span>( <button data-i="${i}" data-v="0" aria-pressed="${v===0}" aria-label="第 ${i+1} 個括號拿 1" style="font-style:normal">1</button> ＋ <button data-i="${i}" data-v="1" aria-pressed="${v===1}" aria-label="第 ${i+1} 個括號拿 x">x</button> )</span>`).join('');
  const s=sum(p2),k=p2.join('');$('f2').innerHTML=`${p2.map(v=>pw(v)).join(' × ')} ＝ ${pw(s)}<br>走法 ${k}，總分 ${s} 分`;
  const full=T2.length===1<<n2;$('mg').disabled=!full;$('all').disabled=full;$('add').disabled=mg;
  if(mg){$('t2').innerHTML=poly(row(n2));$('s2').textContent=m||'合併以後，每個次方前面的數，和剛才那一種有幾項一樣嗎？';return}
  $('t2').innerHTML=T2.length?[...T2].sort((a,b)=>sum(a)-sum(b)).map(q=>`<b class="${q.join('')===k?'now':''}" title="${q.join('')}">${pw(sum(q))}</b>`).join('＋'):'還沒有記';
  $('s2').textContent=m||(T2.length===0?'每個括號拿一項，乘起來，按「記下這一項」。先不要合併。':full?`一共 ${1<<n2} 項，還沒合併。數數看，x 的平方有幾個？`:`記了 ${T2.length} 項，一共會有幾項？`)}
$('b2').onclick=e=>{const b=e.target.closest('button');if(!b)return;const {i,v}=b.dataset;p2[+i]=+v;draw2();$('b2').querySelector(`[data-i="${i}"][data-v="${v}"]`).focus()};
$('n2').onchange=()=>{n2=+$('n2').value;p2=Array(n2).fill(0).map((_,i)=>i%2?0:1);T2=[];mg=false;draw2()};
$('add').onclick=()=>{if(T2.some(q=>q.join()===p2.join()))return draw2('這一種拿法記過了，換一個括號的選擇。');T2.push([...p2]);draw2()};
$('all').onclick=()=>{T2=every(n2);draw2()};$('mg').onclick=()=>{mg=true;draw2()};draw2();
const in2=()=>[...$('i2').querySelectorAll('input')].map(e=>e.valueAsNumber);
$('k1').onclick=()=>{const v=in2();if(v.some(q=>!Number.isInteger(q))){$('s2b').textContent='四格都填整數。';return}const t=sum(v);$('s2b').textContent=t===8?`左邊 2 × 2 × 2 ＝ 8，右邊 ${v.join(' ＋ ')} ＝ 8，一樣。這樣就能說每一項都對嗎？`:`左邊 2 × 2 × 2 ＝ 8，右邊 ${v.join(' ＋ ')} ＝ ${t}，不一樣，一定有地方算錯。`};
$('k2').onclick=()=>{const v=in2();if(v.some(q=>!Number.isInteger(q))){$('s2b').textContent='四格都填整數。';return}const w=[1,3,3,1],b=v.map((q,i)=>q===w[i]?-1:i).filter(i=>i>=0);$('s2b').textContent=b.length?`有 ${b.length} 項不對：${b.map(i=>['常數項','x','x 的平方','x 的三次方'][i]).join('、')}。回到上面數一數，各有幾種拿法。`:'四項都對。每一個係數都數得出是哪幾種拿法。'};
/* ---------- 第 3 站 ---------- */
let k3=2,shown=false;const A=[1,2,1],com=k=>Array.from({length:k+3},(_,i)=>(A[i]||0)+(A[i-k]||0));
function draw3(){
  const N=k3+3,cell=(v,c)=>`<td class="${v?c:'z'}">${v||0}</td>`,ix=Array.from({length:N},(_,i)=>i);
  $('kv').textContent=k3;$('km').disabled=k3<=1;$('kp').disabled=k3>=6;
  $('t3').innerHTML=`<table><thead><tr><th>總分</th>${ix.map(i=>`<th>${i}</th>`).join('')}</tr></thead><tbody><tr><td>丙選 0 分</td>${ix.map(i=>cell(A[i],'a')).join('')}</tr><tr><td>丙選 ${k3} 分</td>${ix.map(i=>shown?cell(A[i-k3],'c'):'<td class="z">？</td>').join('')}</tr><tr class="sum"><td>合起來</td>${ix.map(i=>shown?`<td><b>${com(k3)[i]}</b></td>`:`<td><input type="number" min="0" aria-label="總分 ${i} 分的走法有幾種"></td>`).join('')}</tr></tbody></table>`;
  $('c3').disabled=$('sh').disabled=shown;
  $('f3').innerHTML=shown?`(1 ＋ <i>x</i>)(1 ＋ <i>x</i>)(1 ＋ ${pw(k3)})<br>＝ ${poly(com(k3))}`:'';
  $('s3').textContent=shown?(k3>3?`1、2、1 往右移了 ${k3} 格。總分 ${k3===4?'3 分':`3 到 ${k3-1} 分`}兩批都走不到。`:`1、2、1 往右移了 ${k3} 格。哪幾種總分是兩批加起來的？`):'丙選 0 分的那一批已經填好。先想丙選另一個分數時，那一批的總分會怎麼變，再填最下面一列。'}
const set3=d=>()=>{k3+=d;shown=false;draw3()};$('km').onclick=set3(-1);$('kp').onclick=set3(1);
$('sh').onclick=()=>{shown=true;draw3()};
$('c3').onclick=()=>{const v=[...$('t3').querySelectorAll('input')].map(e=>e.valueAsNumber),w=com(k3);if(v.some(q=>!Number.isInteger(q))){$('s3').textContent='每一格都要填，走不到的填 0。';return}
  const bad=v.map((q,i)=>q===w[i]?-1:i).filter(i=>i>=0);if(!bad.length){shown=true;draw3();$('s3').textContent='全部正確。'+$('s3').textContent;return}
  const t=sum(v);$('s3').textContent=(t!==8?`加起來是 ${t} 種，可是三站各有 2 種選擇，一共要 8 種。`:'加起來是 8 種，但是分配得不對。')+`先檢查總分 ${bad[0]} 分的那一格。`};
draw3();
let sec=5,order=[5,3,6,4,1,2,7],oi=0;
const ask3=()=>{sec=order[oi%order.length];oi++;$('q3').textContent=com(sec).join('、');$('g3').value='';$('s3b').textContent='從 0 分起依序是這些種數。丙站選 0 分或幾分？'};
$('gn').onclick=ask3;$('gc').onclick=()=>{const g=$('g3').valueAsNumber;if(!Number.isInteger(g)||g<1||g>9){$('s3b').textContent='填 1 到 9 的整數。';return}$('s3b').textContent=g===sec?`對，丙站選 0 分或 ${sec} 分。看最高總分，或看第二批從哪裡開始，都找得到。`:`如果是 ${g} 分，會是 ${com(g).join('、')}。和題目比一比，要往右多移還是少移？`};ask3();
