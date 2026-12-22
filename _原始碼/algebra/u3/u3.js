const $=id=>document.getElementById(id);
const I=c=>'<i class="u3-bd '+c+'"></i>',rep=(c,n)=>I(c).repeat(Math.max(0,n));
const V=s=>'<i>'+s+'</i>';
const beads=(r,b,g=0)=>'<div class="u3-beads" aria-hidden="true">'+rep('r',r)+rep('b',b)+rep('g',g)+'</div>';
const cup=(inner,nm,tag='',cl='')=>`<div class="u3-cup ${cl}">${inner}<span class="u3-nm">${nm}</span>${tag?`<span class="u3-tag">${tag}</span>`:''}</div>`;
const loose=n=>n?`<div class="u3-loose"><div class="u3-beads" aria-hidden="true">${rep('o',n)}</div><span class="u3-nm" style="text-align:left">盒外 ${n} 顆</span></div>`:'';
/* ---------- 第 1 站 ---------- */
let r=1,b=5,rec=[];const MX=12;
function draw1(){
  $('t1').innerHTML=cup(beads(r,b),`第 1 盒：${r} 紅 ${b} 藍`)+cup(beads(r,b),`第 2 盒：${r} 紅 ${b} 藍`)+loose(3);
  $('rv').textContent=r;$('bv').textContent=b;
  $('f1').innerHTML=`整桌 ＝ 2 × (${r} ＋ ${b}) ＋ 3 ＝ ${2*(r+b)+3}`;
  $('rm').disabled=r<1;$('bm').disabled=b<1;$('rp').disabled=r>=MX;$('bp').disabled=b>=MX;$('rb').disabled=r<1||b>=MX;$('br').disabled=b<1||r>=MX}
const mv=(dr,db)=>()=>{r+=dr;b+=db;draw1()};
$('rm').onclick=mv(-1,0);$('rp').onclick=mv(1,0);$('bm').onclick=mv(0,-1);$('bp').onclick=mv(0,1);$('rb').onclick=mv(-1,1);$('br').onclick=mv(1,-1);
function table1(){
  $('tb').innerHTML=rec.map(([x,y])=>`<tr class="${2*(x+y)+3===15?'best':''}"><td>${x}</td><td>${y}</td><td>${x+y}</td><td>${2*(x+y)+3}</td></tr>`).join('');
  const k=rec.filter(([x,y])=>x+y===6).length;
  $('s1').textContent=rec.length<3?'再記幾種。哪幾種的整桌總數一樣？':k<3?'標色的是整桌 15 顆的裝法。再找幾種，讓整桌維持 15 顆。':`整桌 15 顆的裝法已經找到 ${k} 種。它們有什麼共同的地方？`}
$('rec').onclick=()=>{if(rec.some(([x,y])=>x===r&&y===b)){$('s1').textContent='這一種已經記過了，換一種再記。';return}rec.push([r,b]);table1()};
$('clr').onclick=()=>{rec=[];table1();$('s1').textContent='紀錄已清空。'};
draw1();
/* ---------- 第 2 站 ---------- */
let st=0,n=3,e=2,K=26,x2=0,found=new Set();
const intIn=(id,lo,hi)=>{const v=$(id).valueAsNumber;return Number.isInteger(v)&&v>=lo&&v<=hi?v:null};
function read2(){n=intIn('n2',2,5);e=intIn('e2',0,12);K=intIn('k2',2,60);st=0;x2=0;found=new Set();$('g2').value='';$('both').checked=false;$('s2b').textContent='點一點上面的數字，看每一種裝法。找齊了再填一共幾種。';draw2()}
const T2=()=>(K-e)/n,ok2=()=>n!==null&&e!==null&&K!==null&&K>=e;
const legal=x=>!$('both').checked||(x>0&&x<T2());
function draw2(){
  const good=ok2();$('go1').disabled=!good||st!==0;$('go2').disabled=!good||st!==1;$('go3').disabled=!good||st!==2||!Number.isInteger(T2());
  $('open2').hidden=st!==3;
  if(!good){$('t2').innerHTML='';$('f2').textContent='—';$('s2').textContent=(n===null||e===null||K===null)?'盒數填 2～5，散珠 0～12，整桌 2～60，都是整數。':'散珠比整桌還多，這張題面做不出來。';return}
  const t=T2(),int=Number.isInteger(t);let h='';
  for(let i=1;i<=n;i++)h+=st===3?cup(beads(x2,t-x2),`第 ${i} 盒：${x2} 紅 ${t-x2} 藍`):cup(`<div class="u3-q">${st>=2&&int?t:'t'}</div>`,'第 '+i+' 盒','','closed');
  $('t2').innerHTML=h+(st===0?loose(e):'');
  const L=[`${n}${V('t')} ＋ ${e} ＝ ${K}`];if(st>=1)L.push(`${n}${V('t')} ＝ ${K} − ${e} ＝ ${K-e}`);if(st>=2)L.push(int?`${V('t')} ＝ ${K-e} ÷ ${n} ＝ ${t}`:`${K-e} ÷ ${n} 除不盡`);
  $('f2').innerHTML=L.join('<br>');
  $('s2').textContent=st===0?`${n} 盒一樣的珠子，盒外 ${e} 顆，整桌 ${K} 顆。每盒的總顆數叫作 t。`:st===1?`盒裡的珠子合起來有 ${K-e} 顆。`:st===2?(int?`每一盒都是 ${t} 顆。盒蓋還蓋著，看得出幾紅幾藍嗎？`:'珠子不能切半，這張題面一種裝法都沒有。改一個數字再試。'):`每一盒都是 ${t} 顆，整桌一直是 ${K} 顆。紅珠可以是幾顆？`;
  if(st===3){
    $('w2').innerHTML=Array.from({length:t+1},(_,x)=>{const f=found.has(x);return `<button class="u3-way${x===x2?' on':''}${legal(x)?'':' no'}" data-x="${x}" aria-label="紅珠 ${x} 顆${f?'，已打開':''}">${f?rep('b',t-x)+rep('r',x):''}<b>${x}</b></button>`}).join('')}}
$('w2').onclick=ev=>{const w=ev.target.closest('.u3-way');if(!w)return;x2=+w.dataset.x;found.add(x2);const sc=$('w2').scrollLeft;draw2();$('w2').scrollLeft=sc;$('w2').querySelector(`[data-x="${x2}"]`).focus({preventScroll:true})};
$('go1').onclick=()=>{st=1;draw2()};$('go2').onclick=()=>{st=2;draw2()};$('go3').onclick=()=>{st=3;x2=0;found.add(0);draw2()};$('re2').onclick=read2;
['n2','e2','k2'].forEach(id=>$(id).oninput=read2);
$('both').onchange=()=>{$('s2b').textContent=$('both').checked?'現在兩種顏色都要有。變淡的是不合規定的裝法，一共剩幾種？':'一種顏色 0 顆也可以。';$('g2').value='';draw2()};
$('c2').onclick=()=>{const g=$('g2').valueAsNumber,t=T2(),w=Array.from({length:t+1},(_,x)=>x).filter(legal).length;
  if(!Number.isInteger(g)){$('s2b').textContent='先填一個整數。';return}
  $('s2b').textContent=g===w?`對，每盒 ${t} 顆有 ${w} 種。換一個整桌總數再試：不一個一個數，也說得出有幾種嗎？`:g===w-1?'差一點。兩端的裝法都檢查過了嗎？':`還不是 ${g} 種。從紅珠最少的那一種開始，一顆一顆排過去。`};
read2();
/* ---------- 第 3 站 ---------- */
let x3=2,y3=3,mode=0;
function draw3(){
  const d=+$('d3').value;if(y3<d)y3=d;const A=x3+y3,B=A-d,real=A+B+3;
  const tag=[['t','t'],['t',d?'t − '+d:'t'],[d?'s ＋ '+d:'s','s']][mode];
  $('t3').innerHTML=cup(beads(x3,y3),`第 1 盒：${A} 顆`,tag[0])+cup(beads(x3,y3-d,d),`第 2 盒：${B} 顆`,tag[1])+loose(3);
  $('xv').textContent=x3;$('yv').textContent=y3;$('xm').disabled=x3<1;$('xp').disabled=x3>=MX;$('ym').disabled=y3<=d;$('yp').disabled=y3>=MX;
  document.querySelectorAll('#nm button').forEach((q,i)=>q.setAttribute('aria-pressed',i===mode));
  const tv=V('t'),sv=V('s'),ex=[`${tv} ＋ ${tv} ＋ 3`,`${tv} ＋ ${d?`(${tv} − ${d})`:tv} ＋ 3`,`${d?`(${sv} ＋ ${d})`:sv} ＋ ${sv} ＋ 3`][mode],val=mode===0?2*A+3:real,num=mode===2?`${V('s')} ＝ ${B}`:`${V('t')} ＝ ${A}`;
  $('f3').innerHTML='整桌寫成：'+ex;
  $('tb3').innerHTML=`<tr><td>一顆一顆數</td><td><b>${real}</b></td></tr><tr><td>把 ${num} 代進式子</td><td><b>${val}</b></td></tr>`;
  $('s3').textContent=val===real?(mode===0?'第 2 盒沒有少，兩盒一樣，可以用同一個名字。':'兩個數一樣。改一改珠子，還會一樣嗎？'):`式子多算了 ${val-real} 顆。多算的是圖上的哪一顆${val-real>1?'、哪幾顆':''}？`}
const m3=(a,c)=>()=>{x3+=a;y3+=c;draw3()};
$('xm').onclick=m3(-1,0);$('xp').onclick=m3(1,0);$('ym').onclick=m3(0,-1);$('yp').onclick=m3(0,1);
$('d3').onchange=()=>{draw3();$('s3b').textContent='先列式算出第 1 盒的顆數，再放進盒子檢查。'};
$('nm').onclick=ev=>{const q=ev.target.closest('button');if(q){mode=+q.dataset.m;draw3()}};
$('c3').onclick=()=>{const g=$('g3').valueAsNumber,d=+$('d3').value;
  if(!Number.isInteger(g)||g<0){$('s3b').textContent='先填一個整數。';return}
  if(g<d){$('s3b').textContent=`第 1 盒只有 ${g} 顆，第 2 盒沒辦法再少 ${d} 顆藍珠。`;return}
  if(g>2*MX){$('s3b').textContent='太多了，盒子裝不下。';return}
  y3=Math.min(MX,Math.max(d,g-x3));x3=g-y3;if(x3<0){x3=0;y3=g}if(x3>MX){x3=MX;y3=g-MX}draw3();
  const tot=2*g-d+3;$('s3b').textContent=tot===18?`${g} ＋ ${g-d} ＋ 3 ＝ 18，放得剛好。第 1 盒的紅珠還可以是別的數嗎？`:`${g} ＋ ${g-d} ＋ 3 ＝ ${tot}，和 18 差 ${Math.abs(tot-18)}。`+((15+d)%2?(d?'兩盒合起來要 15 顆，第 2 盒又少 '+d+' 顆，這樣分得出整數嗎？':'兩盒一樣，合起來要 15 顆，這樣分得出整數嗎？'):'')};
draw3();
