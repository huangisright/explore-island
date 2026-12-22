const $=id=>document.getElementById(id),N=6,A=2;
const I=c=>'<i class="u3-bd '+c+'"></i>',V=s=>'<i>'+s+'</i>';
const bag=(x,y,g)=>`<div><div class="u4-bag"><div class="u3-beads" aria-hidden="true">${I('r').repeat(x)}${I('b').repeat(y)}</div><span class="u3-nm">${x} 紅 ${y} 藍</span></div><div class="u4-g">${g} 克</div></div>`;
/* 直行圖：每一直行是一顆珠子，高是重量；target 用虛線補上還差的部分 */
function cols(y,b,miss=0,over=0){const u=38,k=22,H=b*k+30,W=N*u+4;let h='';
  for(let i=0;i<N;i++){const X=2+i*u,Y=H-24;h+=`<rect class="r" x="${X}" y="${Y-A*k}" width="${u}" height="${A*k}"/><text x="${X+u/2}" y="${Y-A*k/2+5}">${A}</text>`;
    if(i<y){const c=over&&i>=y-over;h+=`<rect class="b" x="${X}" y="${Y-b*k}" width="${u}" height="${(b-A)*k}"${c?' style="stroke-dasharray:4 3"':''}/><text x="${X+u/2}" y="${Y-(A+b)/2*k+5}">＋${b-A}</text>`}
    else if(i<y+miss)h+=`<rect class="m" x="${X}" y="${Y-b*k}" width="${u}" height="${(b-A)*k}"/>`}
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="六顆珠子的重量直行圖，藍珠 ${y} 顆">${h}<text x="${W/2}" y="${H-6}">一直行是一顆，高是幾克</text></svg>`}
/* ---------- 第 1 站 ---------- */
let y1=0,rec=[0];
function draw1(m){const g=12+2*y1;
  $('t1').innerHTML=bag(N-y1,y1,g)+cols(y1,4);
  $('f1').innerHTML=`${N-y1} × 2 ＋ ${y1} × 4 ＝ ${g}`;
  $('rb').disabled=y1>=N;$('br').disabled=y1<1;
  $('tb').innerHTML=[...rec].sort((a,b)=>a-b).map(y=>`<tr class="${y===y1?'best':''}"><td>${y}</td><td>${N-y}</td><td>${12+2*y}</td></tr>`).join('');
  $('s1').textContent=rec.length===7?'七種裝法都記下來了。有沒有哪兩種一樣重？':m||'從 6 顆紅珠開始，一次換一顆。每一種裝法會自動記在表裡。'}
const mv1=d=>()=>{const o=12+2*y1;y1+=d;if(!rec.includes(y1))rec.push(y1);draw1(`秤上從 ${o} 克變成 ${12+2*y1} 克。拿走的那一顆幾克？放進的那一顆幾克？`)};
$('rb').onclick=mv1(1);$('br').onclick=mv1(-1);$('clr').onclick=()=>{y1=0;rec=[0];draw1()};draw1();
/* ---------- 第 2 站 ---------- */
let d2=0,k2=0,W2=20,subd=false;
function draw2(){
  document.querySelectorAll('#dir4 button').forEach((q,i)=>q.setAttribute('aria-pressed',i===d2));
  const ok=W2!==null,y=d2?N-k2:k2,g=12+2*y;$('ch').textContent=d2?'把 1 顆藍珠換成紅珠':'把 1 顆紅珠換成藍珠';
  $('ch').disabled=!ok||k2>=N;$('un').disabled=!ok||k2<1;$('sub').disabled=!ok||subd;
  if(!ok){$('t2').innerHTML='';$('tb2').innerHTML='';$('f2').textContent='—';$('s2').textContent='整袋重量填 10～26 的整數。';$('s2b').hidden=true;return}
  const df=W2-g;
  $('t2').innerHTML=bag(N-y,y,g)+cols(y,4);
  $('tb2').innerHTML=`<tr><td>想像的這一袋</td><td><b>${g} 克</b></td></tr><tr><td>封起來的那一袋</td><td><b>${W2} 克</b></td></tr><tr><td>${df===0?'一樣重':df>0?'還差':'多了'}</td><td><b>${Math.abs(df)} 克</b></td></tr>`;
  const back=d2?df>0:df<0,far=d2?W2<12:W2>24;
  $('s2').textContent=df===0?`一樣重，也是 6 顆。換了 ${k2} 次：${N-y} 紅 ${y} 藍，兩條線索都符合。`:(d2?W2>24:W2<12)&&k2===0?(d2?'全部都是藍珠也只有 24 克，再換回紅珠只會更輕。這個重量裝得出來嗎？':'全部都是紅珠就有 12 克了，再換成藍珠只會更重。這個重量裝得出來嗎？'):back?(Math.abs(df)%2?'剛才還不夠，換一次就過頭了。中間那個重量裝得出來嗎？':'換過頭了，退回去看看。'):k2>=N&&far?'六顆都換完了還是不夠。這個重量裝得出來嗎？':k2===0?`先不要急著按。相差 ${Math.abs(df)} 克，要換幾次才會剛好？`:`換了 ${k2} 次。每換一次，相差的重量少幾克？`;
  const x=V('x'),yy=V('y');
  $('f2').innerHTML=`${x} ＋ ${yy} ＝ 6<br>2${x} ＋ 4${yy} ＝ ${W2}<br>全部都是${d2?'藍':'紅'}珠：${d2?4:2}${x} ＋ ${d2?4:2}${yy} ＝ ${d2?24:12}`+(subd?`<br><b>${d2?`2${x} ＝ 24 − ${W2} ＝ ${24-W2}`:`2${yy} ＝ ${W2} − 12 ＝ ${W2-12}`}</b>`:'');
  $('s2b').hidden=!subd;const r=d2?24-W2:W2-12;
  $('s2b').textContent=r<0?'右邊是負的，顆數不會是負的，這個重量裝不出來。':`左邊的 2 是換一顆差幾克，右邊的 ${r} 是一共差幾克。${r%2?r+' ÷ 2 不是整數，整顆的珠子裝不出來。':r/2>N?`算出來是 ${r/2} 顆，比 6 顆還多。`:`和剛才換的次數比一比：${r} ÷ 2 是幾次？`}`}
$('dir4').onclick=e=>{const q=e.target.closest('button');if(q){d2=+q.dataset.d;k2=0;subd=false;draw2()}};
$('ch').onclick=()=>{k2++;draw2()};$('un').onclick=()=>{k2--;draw2()};$('sub').onclick=()=>{subd=true;draw2()};
$('w2').oninput=()=>{const v=$('w2').valueAsNumber;W2=Number.isInteger(v)&&v>=10&&v<=26?v:null;k2=0;subd=false;draw2()};draw2();
/* ---------- 第 3 站 ---------- */
let b3=4,w3=16,g3=null,log=[];const WL=5,WH=38;
const fit=()=>Array.from({length:N+1},(_,y)=>y).filter(y=>A*(N-y)+b3*y===w3);
function draw3(){
  $('bv').textContent=b3;$('wv').textContent=w3;$('bm').disabled=b3<=1;$('bp').disabled=b3>=6;$('wm').disabled=w3<=WL+1;$('wp').disabled=w3>=WH-1;
  document.querySelectorAll('#way4 button').forEach(q=>q.setAttribute('aria-pressed',g3===+q.dataset.g));
  const X=v=>14+(v-WL)*(500-28)/(WH-WL),ws=Array.from({length:N+1},(_,y)=>A*(N-y)+b3*y),f=fit(),open=g3!==null;let h=`<line class="ax" x1="${X(WL)}" y1="66" x2="${X(WH)}" y2="66"/>`;
  for(let v=6;v<=36;v+=3)h+=`<line class="ax" x1="${X(v)}" y1="62" x2="${X(v)}" y2="70"/><text x="${X(v)}" y="90">${v}</text>`;
  if(open){if($('cut').checked&&b3!==A)h+=`<line class="cut" x1="${X(ws[0])}" y1="66" x2="${X(ws[6])}" y2="66"/>`;
    ws.forEach((v,y)=>h+=`<circle class="dot${v===w3?' hit':''}" cx="${X(v)}" cy="66" r="7"/>`+(b3===A?'':`<text x="${X(v)}" y="112" style="fill:var(--indigo)">${y}</text>`));
    h+=b3===A?`<text x="${X(12)}" y="112" style="fill:var(--indigo)">7 種都在這裡</text>`:`<text x="${Math.max(98,X((ws[0]+ws[6])/2))}" y="132" style="fill:var(--indigo)">每個點下面寫的是藍珠幾顆</text>`}
  h+=`<path class="ar" d="M${X(w3)} 54l-8 -14h5v-14h6v14h5z"/><text x="${X(w3)}" y="18">秤上 ${w3} 克</text>`;
  $('ln').innerHTML=`<svg viewBox="0 0 500 ${open?140:98}" role="img" aria-label="重量線，箭頭在 ${w3} 克${open?'，裝法的重量是 '+[...new Set(ws)].join('、')+' 克':''}">${h}</svg>`;
  $('cutl').hidden=!open;const c=f.length;
  if(!open){$('s3').textContent='先猜有幾種，猜了才會點上七種裝法的重量。';$('f3').textContent=''}
  else{const df=b3-A,r=w3-12,yv=df?r/df:null,inr=df&&yv>=0&&yv<=N;
    const cutm=$('cut').checked?(c?'':b3===A?'切開也沒有用：不管怎麼切，合起來 6 顆就一定是 12 克。':inr?`切開的話，藍珠 ${Number.isInteger(yv*2)?yv:r+'/'+df+' '} 顆、紅珠 ${Number.isInteger(yv*2)?N-yv:(N*df-r)+'/'+df+' '} 顆就剛好。`:'切開也沒有用：箭頭在所有的點外面。'):'';
    $('s3').textContent=(c===7?'7 種都是這個重量。':c===1?`剛好 1 種：${N-f[0]} 紅 ${f[0]} 藍。`:'0 種，箭頭沒有落在點上。')+cutm;
    $('f3').innerHTML=df===0?'換一顆，整袋不變':`換一顆，整袋${df>0?'多':'少'} ${Math.abs(df)} 克<br>${df>0?`${w3} − 12`:`12 − ${w3}`} ＝ ${df>0?r:-r}`}
  $('tb3').innerHTML=log.map(l=>`<tr><td>${l[0]} 克</td><td>${l[1]} 克</td><td>${l[2]}</td><td>${l[3]} 種</td></tr>`).join('')}
const reset=()=>{g3=null;$('cut').checked=false;draw3()},st3=(db,dw)=>()=>{b3+=db;w3+=dw;reset()};
$('bm').onclick=st3(-1,0);$('bp').onclick=st3(1,0);$('wm').onclick=st3(0,-1);$('wp').onclick=st3(0,1);
$('way4').onclick=e=>{const q=e.target.closest('button');if(!q||g3!==null)return;g3=+q.dataset.g;log=log.filter(l=>l[0]!==b3||l[1]!==w3);log.unshift([b3,w3,q.textContent,fit().length]);log=log.slice(0,8);draw3()};
$('pre').onclick=e=>{const q=e.target.closest('button');if(q){[b3,w3]=q.dataset.p.split(',').map(Number);reset()}};
$('cut').onchange=draw3;draw3();
