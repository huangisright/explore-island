const $=id=>document.getElementById(id),V=s=>'<i>'+s+'</i>',SQ='<sup>2</sup>';
const R=(v,p=4)=>String(+v.toFixed(p)).replace('-','−'),svg=(w,h,l,s)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${l}">${s}</svg>`;
const rc=(c,x,y,w,h)=>`<rect class="${c}" x="${x}" y="${y}" width="${Math.max(0,w)}" height="${Math.max(0,h)}"/>`,tx=(x,y,s,c='')=>`<text class="${c}" x="${x}" y="${y}">${s}</text>`,ln=(c,a,b,d,e)=>`<line class="${c}" x1="${a}" y1="${b}" x2="${d}" y2="${e}"/>`;
/* ---------- 第 1 站 ---------- */
let a1=1,rec=[];
function draw1(){
  const b=10-a1,k=20,W=a1*k,H=b*k,x=110-W/2,y=206;
  $('av').textContent=a1;$('a1').value=a1;
  $('r1').innerHTML=svg(220,232,`長方形，橫邊 ${a1}，直邊 ${b}，面積 ${a1*b}`,rc('f',x,y-H,W,H)+tx(110,y-H/2+5,W<44?'':'面積 '+R(a1*b))+tx(110,226,'a ＝ '+a1)+tx(x+W+18,y-H/2+5,String(b)));
  const X=v=>34+v*29,Y=s=>214-s*7.2;let h='';
  for(let v=0;v<=10;v++)h+=ln('gr',X(v),Y(0),X(v),Y(27))+tx(X(v),232,v);for(let s=0;s<=25;s+=5)h+=ln('gr',X(0),Y(s),X(10),Y(s))+tx(17,Y(s)+5,s);
  const by={};rec.forEach(v=>{const s=v*(10-v);(by[s]=by[s]||[]).push(v)});
  for(const s in by)if(by[s].length>1)h+=ln('sp',X(Math.min(...by[s])),Y(+s),X(Math.max(...by[s])),Y(+s));
  h+=ln('ax',X(0),Y(0),X(10),Y(0))+ln('ax',X(0),Y(0),X(0),Y(27));
  rec.forEach(v=>h+=`<circle class="pt" cx="${X(v)}" cy="${Y(v*(10-v))}" r="5"/>`);h+=`<circle class="pt now" cx="${X(a1)}" cy="${Y(a1*b)}" r="4"/>`;
  $('g1').innerHTML=svg(340,254,'橫的方向是 a，直的方向是面積；記下 '+rec.length+' 點',h+tx(X(5),250,'一邊 a')+tx(24,14,'面積'));
  $('tb').innerHTML=Object.keys(by).map(Number).sort((p,q)=>q-p).map(s=>{const c=by[s].sort((p,q)=>p-q);return `<tr class="${s===a1*b?'best':''}"><td>${R(s)}</td><td>${c.join(' 和 ')}</td><td>${c.length>1?(c[0]+c[1])/2:s===25?'5':'？'}</td></tr>`}).join('');
  return by}
const say1=m=>{const by=draw1(),k=Object.keys(by).filter(s=>by[s].length>1).length;$('s1').textContent=m||(!rec.length?'拉動 a，按「記下這一種」，點會留在圖上。':rec.includes(5)&&k>=3?'同一個高度的兩點往上會怎麼移動？最高的那一點為什麼沒有搭檔？':k>=3?`已經找到 ${k} 對。每一對的正中間有什麼共同的地方？面積最大的那一種找到了嗎？`:k?`找到 ${k} 對面積一樣的。再找幾對，面積越大的越好。`:'同樣的面積，還有沒有別的 a？可以把紙轉過來看看。')};
$('a1').oninput=()=>{a1=$('a1').valueAsNumber;draw1()};
$('rec').onclick=()=>{if(rec.includes(a1))return say1('這一種已經記過了，換一個 a。');rec.push(a1);say1()};
$('turn').onclick=()=>{const o=a1;a1=10-a1;say1(o===a1?'邊長 5 的正方形，轉過來還是一樣，a 沒有變。':`同一張紙，面積還是 ${R(a1*o)}，橫的那一邊從 ${o} 變成 ${a1}。按「記下這一種」把它也點上去。`)};
$('clr').onclick=()=>{rec=[];say1()};say1();
/* ---------- 數線（第 2、3 站共用） ---------- */
function line(el,lo,hi,m,d,step,l){const X=v=>20+(v-lo)*400/(hi-lo);let h=ln('ax',X(lo),44,X(hi),44);
  for(let v=Math.ceil(lo/step)*step;v<=hi+1e-9;v+=step)h+=ln('ax',X(v),39,X(v),49)+tx(X(v),67,R(v));
  h+=ln('md',X(m),12,X(m),52)+tx(X(m),9,'中間 '+R(m));
  if(d!==null){if(d>0)h+=ln('sp',X(m-d),44,X(m+d),44);h+=(d>0?[m-d,m+d]:[m]).map(v=>`<circle class="pt${d?'':' one'}" cx="${X(v)}" cy="44" r="7"/>`).join('')}
  $(el).innerHTML=svg(440,74,l,h).replace('0 0 440 74','0 -8 440 82')}
/* ---------- 第 2 站 ---------- */
let d2=3,moved=false,T=24;
function draw2(){
  const k=22,d=d2,x=30,y=236,A=25-d*d;$('dv').textContent=R(d);$('d2').value=d;$('mv').textContent=moved?'放回去':'剪下，補上去';
  let h=rc('f',x,y-(5-d)*k,5*k,(5-d)*k);
  h+=moved?rc('s',x,y-5*k,(5-d)*k,d*k)+rc('h',x+(5-d)*k,y-5*k,d*k,d*k)+(d>=.8?tx(x+(5-d/2)*k,y-(5-d/2)*k+5,'缺'):''):rc('s',x+5*k,y-(5-d)*k,d*k,(5-d)*k);
  h+=tx(x+2.5*k,y+19,'5')+(moved?'':d>=.5?tx(x+(5+d/2)*k,y+19,R(d)):'')+tx(moved?x+5*k+18:x+(5+d)*k+20,y-(moved?2.5:(5-d)/2)*k+5,moved?'5':R(5-d));
  $('r2').innerHTML=`<svg viewBox="0 ${y-5*k-16} 310 ${5*k+42}" role="img" aria-label="兩邊 ${R(5+d)} 和 ${R(5-d)}，面積 ${R(A)}">${h}</svg>`;
  $('f2').innerHTML=`兩邊 ${R(5+d)} 和 ${R(5-d)}<br>面積 ${R(A)} ＝ 25 − ${moved?`${R(d)}${SQ}`:R(d*d)}`;
  line('n2',0,10,5,d,1,`數線上兩個 a：${R(5-d)} 和 ${R(5+d)}`)}
$('d2').oninput=()=>{d2=$('d2').valueAsNumber;draw2()};$('mv').onclick=()=>{moved=!moved;draw2()};
const pick=t=>{T=t;$('tq').textContent=`面積 ${t}：`;$('di').value='';$('s2').textContent=`先算 25 − ${t}，再想哪個數的平方是它。`;document.querySelectorAll('#tg button').forEach(q=>q.setAttribute('aria-pressed',+q.dataset.t===t))};
$('tg').onclick=e=>{const q=e.target.closest('button');if(q)pick(+q.dataset.t)};
$('dc').onclick=()=>{const v=$('di').valueAsNumber;if(!(v>=0&&v<=5)){$('s2').textContent='填 0 到 5 的數，小數也可以。距離不會是負的。';return}
  d2=v;moved=true;draw2();const A=25-v*v,df=T-A;$('s2').textContent=Math.abs(df)<1e-9?`對，面積剛好 ${T}。a 是 ${R(5-v)} 和 ${R(5+v)}，相距 ${R(2*v)}。`:T>25?`d ＝ ${R(v)} 時面積是 ${R(A)}。d 變成多少，面積才會比 25 大？`:`d ＝ ${R(v)} 時面積是 ${R(A)}，${df>0?'太小了，兩個答案要再靠近一點。':'太大了，兩個答案要再分開一點。'}`};
$('dn').onclick=()=>{$('s2').textContent=T>25?'找不到，小數也不行。用一句話說說看：缺的那一角為什麼不會讓面積變大？':'還找得到。先算 25 − '+T+' 是多少。'};
draw2();pick(24);
/* ---------- 第 3 站 ---------- */
let S=10,A3=16,g3=null,log=[];
const cnt=()=>{const D=S*S/4-A3;return Math.abs(D)<1e-9?1:D>0?2:0},nice=v=>Math.abs(v*100-Math.round(v*100))<1e-7;
function draw3(){
  const ok=A3!==null,m=S/2,D=ok?S*S/4-A3:0,c=cnt(),open=ok&&g3!==null;
  $('sv').textContent=S;$('sm').disabled=S<=2;$('sp').disabled=S>=20;
  document.querySelectorAll('#gs button').forEach(q=>{q.setAttribute('aria-pressed',g3===+q.dataset.g);q.disabled=!ok});
  $('live').hidden=!open;const r=c===2?Math.sqrt(D):0,far=open&&c?Math.max(m,r)+1:m+1,lo=Math.floor(m-far),hi=Math.ceil(m+far),st=hi-lo>24?4:hi-lo>12?2:1;
  line('n3',open?Math.min(lo,0):0,open?Math.max(hi,S):S,m,open&&c?r:null,st,open?(c===2?`兩個答案在中間 ${m} 的兩邊`:c?`兩個答案在 ${m} 碰在一起`:'數線上沒有答案'):'還沒猜，數線上只有中間');
  if(!ok){$('s3').textContent='面積填 −60 到 130 的數。';$('f3').innerHTML='';return}
  if(!open){$('s3').textContent='先猜有幾個，猜了才會把答案點上去。';$('f3').innerHTML=`${V('a')} × (${S} − ${V('a')}) ＝ ${R(A3)}`}
  else{const p=nice(r)?'':'約 ',q=v=>nice(r)?R(v):R(v,2),a=m-r,b=m+r;
    $('lv').textContent=R(A3);
    $('s3').textContent=c===2?`2 個：${p}${q(a)} 和${p?'':' '}${p}${q(b)}，離中間都是${p?'':' '}${p}${q(r)}。`+(a<=0?(Math.abs(a)<1e-9?'有一邊是 0，做不成長方形。':'有一邊是負的，做不成長方形。'):''):c?`1 個：兩個答案在 ${R(m)} 碰在一起。`:'0 個：右邊是負的，沒有數的平方是負的。';
    $('f3').innerHTML=`${V('a')} × (${S} − ${V('a')}) ＝ ${R(A3)}<br>(${V('a')} − ${R(m)})${SQ} ＝ ${R(m*m)} − ${A3<0?'('+R(A3)+')':R(A3)} ＝ <b>${R(D)}</b>`}
  $('tb3').innerHTML=log.map(l=>`<tr><td>${l[0]}</td><td>${R(l[1])}</td><td>${l[2]} 個</td><td>${l[3]} 個</td></tr>`).join('')}
const reset=()=>{g3=null;draw3()},setA=()=>{$('A3').value=A3};
$('sm').onclick=()=>{S--;reset()};$('sp').onclick=()=>{S++;reset()};
$('A3').oninput=()=>{const v=$('A3').valueAsNumber;A3=v>=-60&&v<=130?v:null;reset()};
$('pre').onclick=e=>{const q=e.target.closest('button');if(q){[S,A3]=q.dataset.p.split(',').map(Number);setA();reset()}};
$('gs').onclick=e=>{const q=e.target.closest('button');if(!q||g3!==null||A3===null)return;g3=+q.dataset.g;log=log.filter(l=>l[0]!==S||l[1]!==A3);log.unshift([S,A3,g3,cnt()]);log=log.slice(0,8);
  const M=S*S/4,l=$('l3');l.min=Math.min(M-20,Math.ceil(A3*4)/4-4);l.max=Math.max(M+4,A3+2);l.value=A3;draw3()};
$('l3').oninput=()=>{A3=$('l3').valueAsNumber;setA();draw3()};setA();draw3();
