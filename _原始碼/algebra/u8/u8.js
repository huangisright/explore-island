const add=b=>b<0?`減 ${-b}`:`加 ${b}`,sg=b=>b<0?`− ${-b}`:`＋ ${b}`;
/* ---------- 第 1 站 ---------- */
let x1=4,r1=[],pic=false;
function draw1(m){const x=x1,row=(t,a,b,c,d,e)=>`<div class="u8-row"><b>${t}</b><span class="u8-n">${R(a)}</span>→<span class="u8-card ${b[1]}">${b[0]}</span>→<span class="u8-n">${R(c)}</span>→<span class="u8-card ${d[1]}">${d[0]}</span>→<span class="u8-n e">${R(e)}</span></div>`,p=['加 2',''],q=['乘以 3','m'];
  $('w1').innerHTML=row('甲路',x,p,x+2,q,3*(x+2))+row('乙路',x,q,3*x,p,3*x+2);press('xs',b=>+b.dataset.x===x);
  $('t1').innerHTML=r1.map(v=>`<tr class="${v===x?'best':''}"><td>${R(v)}</td><td>${R(3*v+6)}</td><td>${R(3*v+2)}</td><td>4</td></tr>`).join('')||'<tr><td colspan="4">還沒有記</td></tr>';
  $('g1').hidden=!pic;$('g1').style.display=pic?'':'none';$('pic').textContent=pic?'收起長條':'畫成長條看看';
  let h=tx(8,16,'甲路：三排 (x ＋ 2)','st')+tx(8,136,'乙路：三排 x，再加一個 2','st');
  for(let i=0;i<3;i++){h+=rc('f',20,24+i*30,150,24)+tx(95,41+i*30,'x')+rc('s',174,24+i*30,50,24)+tx(199,41+i*30,'2');h+=rc('f',20,144+i*30,150,24)+tx(95,161+i*30,'x')+(i===0?rc('s',174,144,50,24)+tx(199,161,'2'):rc('h',174,144+i*30,50,24))}
  if(pic)$('g1').innerHTML=svg(300,236,'甲路有三個 2，乙路只有一個 2',h);
  $('s1').textContent=m||(r1.length<2?'放進不同的數，各記一列。中間那個數也看一下。':r1.length<4?'最右邊那一欄有什麼發現？再放一個負的或小數試試看。':'差都是 4。4 從哪裡來？按「畫成長條看看」。')}
$('xs').onclick=e=>{const b=e.target.closest('button');if(b){x1=+b.dataset.x;$('x1').value=x1;draw1()}};$('x1').oninput=()=>{const v=num('x1');if(Number.isFinite(v)&&Math.abs(v)<=1000){x1=v;draw1()}};
$('rec1').onclick=()=>{if(r1.includes(x1))return draw1('這個數記過了，換一個。');r1.push(x1);if(r1.length>7)r1.shift();draw1()};
$('pic').onclick=()=>{pic=!pic;draw1(pic?'虛線的地方是乙路少掉的：少了兩個 2，剛好是 4。和 x 有多長沒有關係。':'')};draw1();
/* ---------- 第 2 站 ---------- */
const SET=[[3,2],[5,4],[2,7],[4,-3]];let si=0,r2=[];
function draw2(m){const [a,b]=SET[si%SET.length],c=num('c2'),ok=int(c),x=V('x');
  $('f2').innerHTML=`甲路：先${add(b)}，再乘以 ${a}　${a}(${x} ${sg(b)})<br>乙路：先乘以 ${a}，再加 ${V('c')}　${a}${x} ＋ ${V('c')}`;
  $('t2').innerHTML=ok&&r2.length?r2.map(v=>{const p=a*(v+b),q=a*v+c;return `<tr class="${p===q?'best':''}"><td>${R(v)}</td><td>${R(p)}</td><td>${R(q)}</td><td>${p===q?'一樣':'差 '+R(Math.abs(p-q))}</td></tr>`}).join(''):'<tr><td colspan="4">先填 c，再放進一個數</td></tr>';
  let t=m;if(!t){if(!ok)t='先猜一個 c 填進去。';else if(!r2.length)t='放進一個數，看兩路一不一樣。';else if(c===a*b)t=r2.length<3?'這幾個數都一樣。再多放幾個試試。':`${a}(x ${sg(b)}) 乘開是 ${a}x ${sg(a*b)}，和乙路是同一個式子。所以不必再試，每一個數都會一樣。`;
    else t=r2.includes(0)?`放進 0 的時候，甲路是 ${R(a*b)}，乙路只剩 c。那 c 應該是多少？`:'不一樣。放進 0 試試看，哪一部分會不見？'}
  $('s2').textContent=t}
$('c2').oninput=()=>draw2();$('x2').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(!int(num('c2')))return draw2('先填一個整數當 c。');const v=+b.dataset.x;if(!r2.includes(v))r2.push(v);draw2()};
$('nx2').onclick=()=>{si++;r2=[];$('c2').value='';draw2()};draw2();
let r3=[];function draw2b(){$('t3').innerHTML=r3.map(v=>`<tr class="${v*v===2*v?'best':''}"><td>${R(v)}</td><td>${v*v}</td><td>${R(2*v)}</td><td>${v*v===2*v?'一樣':'不一樣'}</td></tr>`).join('')||'<tr><td colspan="4">還沒有試</td></tr>';
  const bad=r3.find(v=>v*v!==2*v);$('s2b').textContent=!r3.length?'先放 0 和 2。':bad!==undefined?`放進 ${R(bad)} 就不一樣了。找到一個不一樣的，就能說這兩台不是同一台。還有別的數會讓它們一樣嗎？`:r3.length<2?'一樣。再試另一個。':'兩個數都一樣。可以說這兩台是同一台了嗎？再放別的數。'}
$('x3').onclick=e=>{const b=e.target.closest('button');if(b){const v=+b.dataset.x;if(!r3.includes(v))r3.push(v);draw2b()}};draw2b();
/* ---------- 第 3 站 ---------- */
let open=new Set(),cur=[3,2];const L=[-3,-2,-1,0,1,2,3],df=(a,b)=>(a-1)*b+0;
function draw3(m){$('g3').innerHTML=`<table><thead><tr><th></th>${L.map(a=>`<th>乘以<br>${R(a)}</th>`).join('')}</tr></thead><tbody>${[...L].reverse().map(b=>`<tr><th>${b<0?'減 '+-b:'加 '+b}</th>${L.map(a=>{const k=a+','+b,o=open.has(k),d=df(a,b);return `<td><button data-a="${a}" data-b="${b}" class="${o?(d===0?'z':'v'):''}${cur[0]===a&&cur[1]===b?' on':''}" aria-label="乘以 ${R(a)}，${add(b)}${o?'，差 '+R(d):''}">${o?R(d):'？'}</button></td>`}).join('')}</tr>`).join('')}</tbody></table>`;
  const [a,b]=cur,x=V('x'),z=[...open].filter(k=>df(...k.split(',').map(Number))===0).length;
  $('f3').innerHTML=open.has(a+','+b)?`乘以 ${R(a)}、${add(b)}<br>放進 4：甲路 ${R(a*(4+b))}，乙路 ${R(a*4+b)}<br>甲 − 乙 ＝ <b>${R(df(a,b))}</b>`:'';
  $('fill').disabled=open.size===49;$('s3').textContent=m||(open.size===0?'先按「乘以 3、加 2」那一格，和第 1 站一樣嗎？':open.size===49?`49 格裡有 ${z} 格是 0，排成一個十字。這一直行和這一橫列，各是哪一張卡？`:z===0?`按了 ${open.size} 格，還沒有找到 0。`:`找到 ${z} 個 0。它們在哪一直行、哪一橫列？`)}
$('g3').onclick=e=>{const b=e.target.closest('button');if(!b)return;cur=[+b.dataset.a,+b.dataset.b];open.add(cur.join(','));draw3();$('g3').querySelector(`[data-a="${cur[0]}"][data-b="${cur[1]}"]`).focus({preventScroll:true})};
$('fill').onclick=()=>{L.forEach(a=>L.forEach(b=>open.add(a+','+b)));draw3()};$('re3').onclick=()=>{open.clear();draw3()};draw3();
const PQ=[[1,-2],[0,3],[-2,0],[2,1],[0,0],[-1,3]];let pi=0;
const ask=()=>{const [a,b]=PQ[pi%PQ.length];$('q3').textContent=`「乘以 ${R(a)}」和「${add(b)}」`;$('s3b').textContent='先判斷，再看理由。'};
$('yn').onclick=e=>{const t=e.target.closest('button');if(!t)return;if(t.id==='nq'){pi++;return ask()}const [a,b]=PQ[pi%PQ.length],y=df(a,b)===0,g=t.dataset.v==='1';
  $('s3b').textContent=(g===y?'對。':'再想一下。')+(y?(a===1&&b!==0?'乘以 1 不會改變數，先做後做都一樣。':b===0&&a!==1?'加 0 不會改變數，先做後做都一樣。':'加 0 不會改變數，兩路最後都是 0。'):`放進 0：甲路得到 ${R(a*b)}，乙路得到 ${R(b)}，不一樣。`)};ask();
