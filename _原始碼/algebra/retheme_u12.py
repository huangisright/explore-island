"""2026-12-22 一次性：把單元一、二換成和課本章節頁相同的版面與字型（樣式取自 u3/theme.css、u3/u3.css）。
只動版面與說明文字，站的編號、互動程式的邏輯不變。已執行過，重跑會因找不到舊結構而停下。"""
import re
from pathlib import Path
H=Path(__file__).resolve().parent;rd=lambda p:(H/p).read_text(encoding='utf8')
u3=rd('alg-u3.html'); LINKS=''.join(x+'\n' for x in re.findall(r'<link [^>]*>',u3))
CSS=rd('u3/theme.css')+rd('u3/u3.css')+'''
.station svg{width:100%;height:auto;display:block}.cap{font-size:14px;color:var(--ink-3);display:block;margin-top:8px}
.station details{margin-top:16px;padding-top:12px;border-top:1.5px dashed var(--edge-soft)}.station summary{cursor:pointer;font-weight:700;font-size:15.5px}
.station details p{font-size:15px;margin:8px 0}.station button{margin:4px 6px 4px 0}.station label{display:inline-block;margin:4px 12px 6px 0}
.station select{font-size:16px;padding:4px 8px;color:var(--ink)}.station fieldset{border:0;padding:0;margin:14px 0}.station legend{font-size:13.5px;font-weight:700;letter-spacing:.12em;color:var(--ink-3);margin-bottom:6px}
.parts{display:grid;grid-template-columns:auto 1fr 1fr;gap:8px 10px;align-items:center;font-size:15.5px}
'''
BACK=re.search(r'<style id="backnav">.*?</style>\s*<div class="bk-top">.*?</div>',u3,re.S).group(0)
def one(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:70]);return s.replace(a,b)
def head(no,t,sub,th,nav): return f'''<div class="wrap">
<header>
<div class="eyebrow">七～八年級　代數拾光　單元{no}　·　互動探索站</div>
<h1>{t}</h1>
<p class="sub">{sub}</p>
<p class="thesis">{th}</p>
</header>
{nav}'''
def sec(i,c,tag,h,p): return f'''<section id="p{i}">
<div class="pillar-tag" style="color:var(--{c})"><span class="dot" style="background:var(--{c})"></span>{tag}</div>
<h2>{h}</h2>
<p class="lede">{p}</p>
</section>
'''
H1='<p class="u3-h">動手</p>\n';H2='<p class="u3-h">看結果</p>\n'
def out(name,title,body,js):
    body=body.replace('fill="white"','fill="var(--card)"')
    (H/name).write_text(f'<!DOCTYPE html>\n<html lang="zh-Hant">\n<head>\n<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}｜代數拾光</title>\n{LINKS}<style>{CSS}</style>\n</head>\n<body>\n{BACK}\n{body}\n<script>\n{js}</script><a class="bk-fab" href="index.html">← 目錄</a>\n</body>\n</html>\n',encoding='utf8')
def split(s): return s[s.index('<main'):s.index('<script>')],s[s.index('<script>')+8:s.rindex('</script>')].lstrip('\n')
def col(js,m):
    for a,b in m.items(): assert a in js,a; js=js.replace(a,b)
    assert not re.search(r'#[0-9a-f]{6}',js),re.findall(r'#[0-9a-f]{6}',js)
    return js

# ---- 單元一 ----
b,j=split(rd('alg-u1.html'))
b=re.sub(r'<main.*?</header>',lambda m:head('一','遮住頂點以後','多邊形的邊和與未知數　·　從試填頂點、逐邊驗算到繞一圈回來','每條邊的數是兩端頂點的和。頂點被遮住了，找得回來嗎？','')+sec(1,'indigo','第一站之前　只看得到邊','遮住頂點，還填得回去嗎？','每條邊上的數，是兩端頂點加起來的和。先填一組看看，再找還有沒有別組。'),b,count=1,flags=re.S)
b=one(b,'<section><article>','<div class="station"><article>\n'+H1);b=one(b,'</aside></section></div></div>','</aside></div></div><div class="lab-foot">四邊形繞一圈回到 A 時，A 填多少都會消掉。乙卡的兩組對邊和一樣（7 ＋ 11 ＝ 9 ＋ 9），所以<b>有很多組</b>；丙卡 7 ＋ 11 和 9 ＋ 10 不一樣，<b>一組都沒有</b>。三角形、五邊形的邊數是奇數，剛好一組。</div></div>')
b=one(b,'<aside>','<aside>\n'+H2.replace('看結果','填填看，再驗算'))
b=one(b,'<small>青色圓點是頂點，赭色數字是目標邊和。</small>','<span class="cap">綠色圓點是頂點，紅色數字是目標邊和。</span>')
b=one(b,'<p id="feedback" role="status">','<p id="feedback" class="say" role="status">')
b=one(b,'</main>','<footer>黃士祐 老師（IsRight）　｜　代數拾光　單元一</footer>\n</div>')
j=col(j,{'#984810':'var(--orange)','#e6f0e4':'var(--green-soft)','#4a817c':'var(--green)','#185652':'var(--green)','#183e42':'var(--ink)',"'white'":"'var(--card)'"})
out('alg-u1.html','遮住頂點以後',b.strip(),j)

# ---- 單元二 ----
b,j=split(rd('alg-u2.html'))
b=re.sub(r'<main.*?</header>',lambda m:head('二','同一塊面積，兩種算法','面積與代數式　·　從切開算、周長固定的面積表到搬一條過去','同一塊面積的兩種算法，中間一定可以放等號。','<nav><a href="#lab1">① 切一刀</a><a href="#lab2">② 周長不變</a><a href="#lab3">③ 搬一條過去</a></nav>\n'),b,count=1,flags=re.S)
S={1:sec(1,'indigo','第一站之前　整塊算與切開算','同一塊地，兩個人算法不同，結果呢？','一個人量整塊的長和寬，另一個人先切開，再一塊一塊加起來。'),
   2:sec(2,'orange','第二站之前　先不寫式子','繩子一樣長，圍出來一樣大嗎？','先記一張表，再從表裡自己找規律。'),
   3:sec(3,'green','第三站之前　把規律寫成式子','剪下一條，補到上面會怎樣？','剛才從表裡看到的規律，用一次搬動就能說明。')}
F={1:'<em>x</em> 前面的 7 ＝ 5 ＋ 2，是 5<em>x</em> 和 2<em>x</em> 那兩塊合起來的。拼 <em>x</em>² ＋ 5<em>x</em> ＋ 6 時，6 個小方塊排成 2 × 3，<b>兩邊的 2 和 3 加起來剛好是 5</b>。',
   2:'差是平方數。周長 22 時，正方形的邊長是 5.5，整數長找不到它，所以說法要改成：<b>和同周長的正方形相比，差是（長 − 中間值）的平方</b>。',
   3:'缺的那一角邊長是 <em>d</em>，所以 (<em>m</em> ＋ <em>d</em>)(<em>m</em> − <em>d</em>) ＝ <em>m</em>² − <em>d</em>²。周長 30、長 11：7.5² − 3.5² ＝ 44，<b>和 11 × 4 一樣</b>。'}
for k in (1,2,3):
    i=b.index(f'<div class="lab" id="lab{k}">');e=b.index('</aside></div></div></div>',i)
    x=b[i:e].replace('<article>','<article>\n'+H1,1).replace('<aside>','<aside>\n'+H2,1)
    b=b[:i]+S[k]+x+'</aside></div></div><div class="lab-foot">'+F[k]+'</div></div>'+b[e+len('</aside></div></div></div>'):]
b=one(b,'<small>x 的長度可以拉動；換了 x，每一塊都跟著變。</small>','<span class="cap">x 的長度可以拉動；換了 x，每一塊都跟著變。</span>')
b=one(b,'<h2 style="font-size:18px;margin-top:14px">用它預測一個還沒試過的</h2>','<div class="u3-ask"><p class="u3-h">用它預測一個還沒試過的</p></div>')
b=one(b,' style="display:inline-block;padding:2px 8px"',' style="display:inline;padding:0"')
b=one(b,'</main>','</div>')
j=col(j,{'#163e45':'var(--ink)','#984810':'var(--orange)','#32726b':'var(--ink-2)','#4a817c':'var(--ink-2)','#175954':'var(--green)','#d68937':'var(--orange)','#e6f0e4':'var(--green-soft)','#d8e8e2':'var(--indigo-soft)','#f6e6d2':'var(--orange-soft)','#ece4c8':'var(--hl)'})
out('alg-u2.html','同一塊面積，兩種算法',b.strip(),j)
print('ok')
