"""代數拾光單元五互動版：python3 mk_alg5.py <一線數光 _原始碼 資料夾> <離線版輸出檔> <入口 repo 的 fonts 資料夾> <@fontsource/lxgw-wenkai-tc 資料夾>
版面樣式 theme.css 取自已上線的 g8b-ch2-functions.html，顏色變數和 island.css 共用。"""
import re,sys,importlib.util
from pathlib import Path
H=Path(__file__).resolve().parent;R=Path(sys.argv[1]);rd=lambda p:Path(p).read_text(encoding='utf8')
theme,own,body,js=[rd(H/f) for f in('theme.css','u5.css','u5_body.html','u5.js')]
src=re.search(r'<style id="backnav">.*?</style>\s*<div class="bk-top">.*?</div>',rd(R/'algebra/alg-u2.html'),re.S).group(0)
src=src.replace('max-width:1040px','max-width:920px').replace('padding:14px 24px 0','padding:14px 22px 0')
meta='<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>兩個答案何時碰在一起｜代數拾光</title>\n'
# 字型：和已上線章節頁同一組（標題 IsRight Hand＝辰宇落雁體精簡版，內文 LXGW WenKai TC）
meta+='''<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@500;700&family=Crimson+Text:ital,wght@0,600;1,400;1,600&display=swap">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC:wght@400;700&display=swap" rel="stylesheet">
<link href="https://huangisright.github.io/fonts/isright-hand.css" rel="stylesheet">
'''
doc=lambda c,pre,b,j,post:f'<!DOCTYPE html>\n<html lang="zh-Hant">\n<head>\n{meta}<style>{c}</style>\n</head>\n<body>\n{pre}\n{b}\n<script>\n{j}</script>{post}\n</body>\n</html>\n'
(R/'algebra/alg-u5.html').write_text(doc(theme+own,src,body,js,'<a class="bk-fab" href="index.html">← 目錄</a>'),encoding='utf8')
sp=importlib.util.spec_from_file_location('c',(H/'units_alg5.py' if (H/'units_alg5.py').exists() else R/'units_alg5.py'));m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m)
box=lambda cl,k,q,key:f'<div class="isl-box {cl}"><div class="isl-k">{k}</div><p class="isl-q">{q}</p><textarea class="isl-ta" data-k="{key}" aria-label="{k}"></textarea></div>'
off=body
for lid,c in m.CFG['stations'].items():
    i=off.index(f'<div class="lab" id="{lid}"');a=off[i:]
    a=a.replace('<p class="lab-why"></p>',f'<p class="lab-why">{c["why"]}</p>',1)
    a=a.replace('<div class="lab-body">',box('','先預測，再動手',c['q']+'\n（'+'／'.join(c['opts'])+'）',lid+'p')+'<div class="lab-body">',1)
    a=re.sub(r'<!--end--></div><div class="lab-foot">(.*?)</div>',lambda x:'</div>'+box('isl-obs','我看到的',c['obs'],lid+'o')+f'<details class="lab-foot"><summary>寫完再打開，對照看看</summary>{x.group(1)}</details>',a,count=1,flags=re.S)
    off=off[:i]+a
j2=js+"document.querySelectorAll('textarea[data-k]').forEach(e=>{const k='al5-'+e.dataset.k;try{e.value=localStorage.getItem(k)||''}catch(x){}e.oninput=()=>{try{localStorage.setItem(k,e.value)}catch(x){}}});\n"
sys.path.insert(0,str(H));from embedfont import embed
Path(sys.argv[2]).write_text(embed(doc(theme+rd(R/'island.css')+own,'',off,j2,''),sys.argv[3],sys.argv[4]),encoding='utf8')
print('ok')
