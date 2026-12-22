"""把頁面用到的字嵌進單一 HTML（離線版、預覽用）。
標題＝IsRight Hand（辰宇落雁體精簡版），內文＝LXGW WenKai TC；皆為 SIL OFL 1.1。
embed(html, 入口repo的fonts資料夾, @fontsource/lxgw-wenkai-tc 資料夾)"""
import re,io,base64
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools import subset
def ranges(t):
    r=set()
    for a in t.split(','):
        a=a.strip().upper().replace('U+','')
        if not a: continue
        x,*y=a.split('-');r|=set(range(int(x,16),int(y[0] if y else x,16)+1))
    return r
def faces(css,base):
    for b in re.findall(r'@font-face\s*\{(.*?)\}',css,re.S):
        u=re.search(r'url\(["\']?([^"\')]+\.woff2)',b).group(1);rg=re.search(r'unicode-range:\s*([^;]+)',b)
        yield base/u.split('/')[-1],ranges(rg.group(1)),b
def cut(css,base,need,fam,extra=''):
    out='';got=set()
    for f,r,_ in faces(css,base):
        w=(need&r)-got
        if not w: continue
        ft=TTFont(f);have=w&set(ft.getBestCmap())
        if not have: continue
        o=subset.Options();o.flavor='woff2';o.layout_features=[];s=subset.Subsetter(o);s.populate(unicodes=have);s.subset(ft)
        b=io.BytesIO();ft.flavor='woff2';ft.save(b);got|=have
        out+='@font-face{font-family:"%s";src:url(data:font/woff2;base64,%s) format("woff2");%sunicode-range:%s}\n'%(fam,base64.b64encode(b.getvalue()).decode(),extra,','.join('U+%X'%c for c in sorted(have)))
    return out,got
def embed(h,hand,wen):
    hand,wen=Path(hand),Path(wen);need={ord(c) for c in h if ord(c)>32}|set(range(33,127))
    # 標題字只留標題會用到的
    ti=''.join(re.findall(r'<h[123][^>]*>(.*?)</h[123]>|class="lab-title">(.*?)</p>',h,re.S) and [a+b for a,b in re.findall(r'<h[123][^>]*>(.*?)</h[123]>|class="lab-title">(.*?)</p>',h,re.S)])
    ti+='選一個，答錯可以再選代數三0123456789　'
    a,g1=cut((hand/'isright-hand.css').read_text(encoding='utf8'),hand,{ord(c) for c in re.sub('<.*?>','',ti) if ord(c)>32},'IsRight Hand','size-adjust:115%;')
    b,g2=cut((wen/'400.css').read_text(encoding='utf8'),wen/'files',need,'LXGW WenKai TC')
    print('標題字缺：',''.join(c for c in sorted(set(re.sub('<.*?>','',ti))) if ord(c)>32 and ord(c) not in g1),'｜內文字缺：',''.join(chr(c) for c in sorted(need-g2) if c>127)[:80])
    return re.sub(r'<link [^>]*(?:fonts\.g|isright-hand)[^>]*>\n?','',h).replace('<style>','<style>\n'+a+b,1)
