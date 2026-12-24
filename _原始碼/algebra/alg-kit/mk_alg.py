"""代數拾光單元七起共用的產生器：python3 mk_alg.py <單元數字> [離線版輸出檔 入口repo的fonts資料夾 @fontsource/lxgw-wenkai-tc資料夾]
讀 ../uN/uN_body.txt、uN.css、uN.js 與 ../../units_algN.py，產生 ../alg-uN.html。
body.txt 的寫法（分隔用 ¦）：
@@H 單元數字中文¦主標¦副標¦主線¦導覽一¦導覽二¦導覽三
@@S 站號¦站前標籤¦站前標題¦站前說明¦站名      接著寫動手區，@@A 之後寫看結果區
@@E 對照看看的內容"""
import re,sys,importlib.util
from pathlib import Path
H=Path(__file__).resolve().parent;G=H.parent;R=G.parent;N=sys.argv[1];rd=lambda p:Path(p).read_text(encoding='utf8')
D=G/f'u{N}';out=[];COL=['indigo','orange','green'];ORD='一二三'
for l in rd(D/f'u{N}_body.txt').splitlines():
    a=l[4:].split('¦')
    if l.startswith('@@H '):
        z,t,sub,th,*nav=a;Z,T=z,t
        out.append(f'<div class="wrap">\n<header>\n<div class="eyebrow">七～八年級　代數拾光　單元{z}　·　互動探索站</div>\n<h1>{t}</h1>\n<p class="sub">{sub}</p>\n<p class="thesis">{th}</p>\n</header>\n<nav>'+''.join(f'<a href="#lab{i+1}">{"①②③"[i]} {x}</a>' for i,x in enumerate(nav))+'</nav>')
    elif l.startswith('@@S '):
        n,tag,h2,lede,ti=a;c=COL[int(n)-1]
        out.append(f'\n<section id="p{n}">\n<div class="pillar-tag" style="color:var(--{c})"><span class="dot" style="background:var(--{c})"></span>第{ORD[int(n)-1]}站之前　{tag}</div>\n<h2>{h2}</h2>\n<p class="lede">{lede}</p>\n</section>\n<div class="lab" id="lab{n}"><div class="lab-head"><span class="lab-no">{n}</span><div><p class="lab-title">{ti}</p><p class="lab-why"></p></div></div><div class="lab-body"><div class="station">\n<article>')
    elif l.startswith('@@A'): out.append('</article>\n<aside>')
    elif l.startswith('@@E '): out.append(f'</aside></div><!--end--></div><div class="lab-foot">{l[4:]}</div></div>')
    else: out.append(l)
body='\n'.join(out)+f'\n<div id="end"></div>\n<footer>黃士祐 老師（IsRight）　｜　代數拾光　單元{Z}</footer>\n</div>'
theme=rd(G/'u5/theme.css');own=rd(H/'kit.css')+rd(D/f'u{N}.css');js=rd(H/'kit.js')+rd(D/f'u{N}.js')
src=re.search(r'<style id="backnav">.*?</style>\s*<div class="bk-top">.*?</div>',rd(G/'alg-u2.html'),re.S).group(0)
src=src.replace('max-width:1040px','max-width:920px').replace('padding:14px 24px 0','padding:14px 22px 0')
links=re.search(r'<link rel="stylesheet" href="https://fonts.googleapis.*?isright-hand.css" rel="stylesheet">\n',rd(G/'alg-u5.html'),re.S).group(0)
meta=f'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{T}｜代數拾光</title>\n'+links
doc=lambda c,pre,b,j,post:f'<!DOCTYPE html>\n<html lang="zh-Hant">\n<head>\n{meta}<style>{c}</style>\n</head>\n<body>\n{pre}\n{b}\n<script>\n{j}</script>{post}\n</body>\n</html>\n'
(G/f'alg-u{N}.html').write_text(doc(theme+own,src,body,js,'<a class="bk-fab" href="index.html">← 目錄</a>'),encoding='utf8')
if len(sys.argv)>2:
    sp=importlib.util.spec_from_file_location('c',R/f'units_alg{N}.py');m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m)
    box=lambda cl,k,q,key:f'<div class="isl-box {cl}"><div class="isl-k">{k}</div><p class="isl-q">{q}</p><textarea class="isl-ta" data-k="{key}" aria-label="{k}"></textarea></div>'
    off=body
    for lid,c in m.CFG['stations'].items():
        i=off.index(f'<div class="lab" id="{lid}"');a=off[i:]
        a=a.replace('<p class="lab-why"></p>',f'<p class="lab-why">{c["why"]}</p>',1)
        a=a.replace('<div class="lab-body">',box('','先預測，再動手',c['q']+'\n（'+'／'.join(c['opts'])+'）',lid+'p')+'<div class="lab-body">',1)
        a=re.sub(r'<!--end--></div><div class="lab-foot">(.*?)</div>',lambda x:'</div>'+box('isl-obs','我看到的',c['obs'],lid+'o')+f'<details class="lab-foot"><summary>寫完再打開，對照看看</summary>{x.group(1)}</details>',a,count=1,flags=re.S)
        off=off[:i]+a
    j2=js+"document.querySelectorAll('textarea[data-k]').forEach(e=>{const k='al%s-'+e.dataset.k;try{e.value=localStorage.getItem(k)||''}catch(x){}e.oninput=()=>{try{localStorage.setItem(k,e.value)}catch(x){}}});\n"%N
    sys.path.insert(0,str(G/'u5'));from embedfont import embed
    Path(sys.argv[2]).write_text(embed(doc(theme+rd(R/'island.css')+own,'',off,j2,''),sys.argv[3],sys.argv[4]),encoding='utf8')
print('ok',N)
