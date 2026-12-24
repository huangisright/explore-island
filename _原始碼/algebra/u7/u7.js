/* 畫 p×q 的格子，paint(列,行) 回傳樣式 */
const cells=(p,q,max,paint,lab)=>{const k=Math.min(28,Math.floor(250/max)),W=q*k,H=p*k,x0=(300-W)/2,y0=(max*k-H)/2+4;let h='';for(let i=0;i<p;i++)for(let j=0;j<q;j++){const c=paint(i,j);if(!c)continue;h+=rc(c[0],x0+j*k,y0+i*k,k,k)+(c[1]?tx(x0+(j+.5)*k,y0+(i+.5)*k+5,c[1],'w'):'')}return svg(300,max*k+8,lab,h)};
const layer=(i,j,p,q)=>Math.min(i,j,p-1-i,q-1-j);
/* ---------- 第 1 站 ---------- */
let n1=0,g1=[];
function draw1(m){const s=2*n1+1;$('g1').innerHTML=cells(s,s,11,(i,j)=>[n1&&layer(i,j,s,s)===0?'c2':'c1'],`第 ${n1} 圖，邊長 ${s}，一共 ${s*s} 格`);
  $('t1').innerHTML=Array.from({length:n1+1},(_,i)=>`<tr class="${i===n1?'best':''}"><td>${i}</td><td>${2*i+1}</td><td>${(2*i+1)**2}</td><td>${i?8*i:'—'}</td><td>${i?g1[i-1]:'—'}</td></tr>`).join('');
  $('wrap').disabled=n1>=5;$('a1').value='';$('s1').textContent=m||'中央一格算第 0 圖。第 1 圈要把它整個圍起來，會新增幾格？'}
$('wrap').onclick=()=>{const v=num('a1');if(!int(v)||v<0){$('s1').textContent='先填一個整數，再包上去。';return}n1++;g1.push(v);const w=8*n1;
  draw1((v===w?`填對了，第 ${n1} 圈新增 ${w} 格。`:`填的是 ${v} 格，數一數紅色的，是 ${w} 格。`)+(n1===5?'不再往下畫，第 10 圈會新增幾格？':n1>=3?'把新增的格數排在一起看，相鄰兩圈差多少？':n1===2?'新增的格數和第 1 圈一樣多嗎？':''))};
$('re1').onclick=()=>{n1=0;g1=[];draw1()};draw1();
/* ---------- 第 2 站 ---------- */
let n2=2,cut=0,gen=false,fixed=false;
function draw2(m){const s=2*n2+1,e=s-1,B=V('n');$('nv2').textContent=n2;$('nm2').disabled=n2<=1;$('np2').disabled=n2>=4;press('cut',b=>+b.dataset.c===cut);
  const paint=(i,j)=>{if(layer(i,j,s,s)>0)return cut===3?['c0']:null;const cor=(i===0||i===e)&&(j===0||j===e);
    if(cut===0)return cor?['c2','2']:[i===0||i===e?'c4':'c3'];
    if(cut===1)return [i===0||i===e?'c4':'c2'];
    if(cut===2)return [i===0&&j<e?'c4':j===e&&i<e?'c2':i===e&&j>0?'c3':'c5'];return ['c2']};
  $('g2').innerHTML=cells(s,s,9,paint,`第 ${n2} 圖的最外圈，切法 ${cut+1}`);
  const show=cut!==0||fixed;$('fix').hidden=cut!==0||fixed;$('fix').style.display=$('fix').hidden?'none':'';$('gen').disabled=!show;$('gen').textContent=gen?'換回數字':'換成第 n 圖';
  const N=8*n2,f=gen&&show?[`4(2${B} ＋ 1) − 4 ＝ 8${B}`,`2(2${B} ＋ 1) ＋ 2(2${B} − 1) ＝ 8${B}`,`4 × 2${B} ＝ 8${B}`,`(2${B} ＋ 1)${SQ} − (2${B} − 1)${SQ} ＝ 8${B}`][cut]
    :[`4 × ${s} ＝ ${4*s}${fixed?`<br>${4*s} − 4 ＝ ${N}`:''}`,`2 × ${s} ＋ 2 × ${s-2} ＝ ${N}`,`4 × ${2*n2} ＝ ${N}`,`${s}${SQ} − ${s-2}${SQ} ＝ ${s*s} − ${(s-2)**2} ＝ ${N}`][cut];
  $('f2').innerHTML=f;
  $('s2').textContent=m||(cut===0?(fixed?'四個角各多算一次，不管第幾圖都要減 4。':'每一邊都數到兩端的角。紅色的格子被算了幾次？'):cut===1?'上下兩排把角都拿走了，左右兩排只剩中間。':cut===2?'同一個顏色是一邊。每一邊拿走幾個角？':'大正方形扣掉裡面的正方形，剩下的就是這一圈。')}
$('cut').onclick=e=>{const b=e.target.closest('button');if(b){cut=+b.dataset.c;draw2()}};
$('nm2').onclick=()=>{n2--;draw2()};$('np2').onclick=()=>{n2++;draw2()};$('gen').onclick=()=>{gen=!gen;draw2()};
$('ck2').onclick=()=>{const v=num('ex2');if(v===4){fixed=true;draw2()}else $('s2').textContent=int(v)?'再看一次紅色的格子：有幾格？每一格多算了幾次？':'填一個整數。'};draw2();
const Q=[40,49,64,81,120,121];let qi=0,kd=null;
const ask2=()=>{kd=null;press('kind',()=>false);$('qv').textContent=Q[qi%Q.length];$('qi').value='';$('s2b').textContent='先選是哪一種，再填第幾圈或第幾圖。'};
$('kind').onclick=e=>{const b=e.target.closest('button');if(b){kd=b.dataset.k;press('kind',x=>x===b)}};$('qn').onclick=()=>{qi++;ask2()};
$('qc').onclick=()=>{const v=Q[qi%Q.length],n=num('qi');if(!kd||!int(n)||n<0){$('s2b').textContent='兩個都要答：選一種，再填一個整數。';return}
  const isA=v%8===0;let t;
  if(kd==='a')t=isA?(n*8===v?`對，8 × ${n} ＝ ${v}。${v===64?'64 雖然也是 8 的平方，可是邊長不會是 8。':''}`:`第 ${n} 圈新增 ${8*n} 格，不是 ${v} 格。`):`新增的格數一定是 8 的倍數，${v} 是嗎？`;
  else t=isA?(v===64?'64 是 8 的平方，可是邊長是 1、3、5、7…，會出現 8 嗎？':`整幅的格數是奇數的平方，${v} 是奇數嗎？`):((2*n+1)**2===v?`對，邊長 ${2*n+1}，${2*n+1} × ${2*n+1} ＝ ${v}。`:`第 ${n} 圖的邊長是 ${2*n+1}，整幅 ${(2*n+1)**2} 格。`);
  $('s2b').textContent=t};ask2();
/* ---------- 第 3 站 ---------- */
let A=2,B=3,n3=0;
function draw3(){const p=A+2*n3,q=B+2*n3;$('av').textContent=A;$('bv').textContent=B;$('am').disabled=A<=1;$('ap').disabled=A>=5;$('bm').disabled=B<=1;$('bp').disabled=B>=5;$('w3').disabled=n3>=4;
  $('g3').innerHTML=cells(p,q,13,(i,j)=>{const l=layer(i,j,p,q);return [l>=n3?'c4':l===0?'c2':'c1']},`中央 ${A} 乘 ${B}，包了 ${n3} 圈`);
  const add=n=>2*(A+B)+8*n-4;
  $('t3').innerHTML=`<tr><td>中央</td><td>${A} × ${B}</td><td>—</td><td>—</td></tr>`+Array.from({length:n3},(_,i)=>i+1).map(n=>`<tr class="${n===n3?'best':''}"><td>${n}</td><td>${A+2*n} × ${B+2*n}</td><td>${add(n)}</td><td>${n>1?8:'—'}</td></tr>`).join('');
  $('s3').textContent=n3===0?'深色是中央。按「包一圈」，至少包到第 3 圈。':n3<3?`第 ${n3} 圈新增 ${add(n3)} 格。再包一圈。`:'最右邊那一欄都是同一個數。換一個中央再包一次，還是一樣嗎？'}
const set=(f)=>()=>{f();n3=0;draw3()};$('am').onclick=set(()=>A--);$('ap').onclick=set(()=>A++);$('bm').onclick=set(()=>B--);$('bp').onclick=set(()=>B++);$('w3').onclick=()=>{n3++;draw3()};$('re3').onclick=set(()=>{});draw3();
const T3=[14,10,20,16];let ti=0,hit=[];const all3=t=>{const s=(t-4)/2,o=[];for(let a=1;a<=5;a++)if(s-a>=a&&s-a<=5)o.push(a+' × '+(s-a));return o};
const ask3=()=>{hit=[];$('tv').textContent=T3[ti%T3.length];$('ga').value=$('gb').value='';$('s3b').textContent='填一組試試看。找到以後，想想還有沒有別組。'};
$('gn').onclick=()=>{ti++;ask3()};$('gc').onclick=()=>{const t=T3[ti%T3.length],a=num('ga'),b=num('gb');if(![a,b].every(v=>int(v)&&v>=1&&v<=5)){$('s3b').textContent='兩格都填 1 到 5 的整數。';return}
  const w=2*(a+b)+4;if(w!==t){$('s3b').textContent=`${a} × ${b} 的第 1 圈是 ${w} 格，${w>t?'太多':'太少'}了。`;return}
  const k=Math.min(a,b)+' × '+Math.max(a,b);if(!hit.includes(k))hit.push(k);const al=all3(t);$('s3b').textContent=hit.length===al.length?(al.length>1?`${al.join('、')} 都可以。這幾組有什麼共同的地方？`:`對，在 1 到 5 裡只有 ${al[0]} 這一組。`):`${k} 可以。還有別組嗎？（直的、橫的對調算同一組）`};ask3();
