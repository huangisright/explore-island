#!/usr/bin/env python3
"""產生幾何拾光各節的開場翻格漫畫片段 comics/<slug>.html。
共用樣式、圖件、程式在 _common.html，build.py 會把它接在片段後面。
原則：不洩漏該節第 1 站的預測答案；史實只寫查得到的。
用法：python3 make_comics.py
"""
import math, os
HERE = os.path.dirname(os.path.abspath(__file__))

# ───────── 小工具 ─────────
def slap(inner, d=0.1):
    return f'<g class="slap" style="--d:{d:.2f}s">{inner}</g>'

def bg(kind="map"):
    return {"map": '<use href="#cm-map"/>', "sky": '<use href="#cm-sky"/>', "desk": '<use href="#cm-desk"/>'}[kind] + '<use href="#cm-note"/>'

def poly(pts, fill, extra=""):
    p = " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
    return f'<polygon points="{p}" fill="{fill}" {extra}/>'

def scrap(pts, fill):
    return f'<g filter="url(#cm-cut)">{poly(pts, fill)}</g>'

def line(a, b, col="#2B2621", w=2.4, dash=None, cap="round"):
    da = f' stroke-dasharray="{dash}"' if dash else ""
    return f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{col}" stroke-width="{w}" stroke-linecap="{cap}"{da}/>'

def dot(p, r=4.5, col="#2B2621"):
    return f'<circle cx="{p[0]:.1f}" cy="{p[1]:.1f}" r="{r}" fill="{col}"/>'

def ltr(p, t, dx=0, dy=0, size=22, col="#2B2621"):
    return (f'<text x="{p[0]+dx:.1f}" y="{p[1]+dy:.1f}" font-family="Crimson Text,Georgia,serif" font-style="italic" '
            f'font-weight="600" font-size="{size}" fill="{col}" text-anchor="middle">{t}</text>')

def zh(x, y, t, size=18, col="#5A4630", weight=700, anchor="middle", serif=True):
    fam = "Noto Serif TC,Songti TC,serif" if serif else "PingFang TC,Noto Sans TC,sans-serif"
    return f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-size="{size}" font-weight="{weight}" fill="{col}" font-family="{fam}">{t}</text>'

def label(x, y, t, rot=0, fill="#FBF6E6", col="#5A4630", size=18):
    w = len(t) * size + 22
    return (f'<g transform="rotate({rot} {x} {y})"><g filter="url(#cm-cut)"><rect x="{x-w/2:.0f}" y="{y-size*0.95:.0f}" width="{w:.0f}" height="{size*1.65:.0f}" rx="3" fill="{fill}"/></g>'
            + zh(x, y + size * 0.35, t, size, col) + '</g>')

def doc(x, y, w, h, title, rot=0, nlines=4, fill="#F7F1E1", inner=""):
    cx = x + w / 2
    ls = "".join(f'<path d="M{x+18} {y+52+i*16}h{w-36-(i%2)*24}"/>' for i in range(nlines))
    return (f'<g transform="rotate({rot} {cx} {y+h/2})"><g filter="url(#cm-cut)"><rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}"/></g>'
            + zh(cx, y + 30, title, 17) + f'<g stroke="#B9A988" stroke-width="2">{ls}</g>{inner}</g>')

def stamp(x, y, t, rot=-10):
    w = len(t) * 20 + 20
    return (f'<g transform="rotate({rot} {x} {y})" opacity=".88"><rect x="{x-w/2}" y="{y-22}" width="{w}" height="40" rx="5" fill="none" stroke="#C23B33" stroke-width="3.4"/>'
            + zh(x, y + 6, t, 20, "#C23B33", 800, serif=False) + '</g>')

def qcard():
    return slap('<g transform="rotate(-4 350 210)"><g filter="url(#cm-cut)"><rect x="250" y="70" width="200" height="250" rx="6" fill="#FFFDF6"/></g>'
                '<text x="350" y="262" text-anchor="middle" font-size="190" font-weight="800" fill="#5939A4" font-family="Georgia,serif" filter="url(#cm-ink)">?</text></g>', .1)

MOUTH = {"smile": "M53 80 q7 5 14 0", "flat": "M53 81 h14", "o": "M60 80 m-3.5 0 a3.5 3.5 0 1 0 7 0 a3.5 3.5 0 1 0 -7 0",
         "frown": "M53 83 q7 -5 14 0", "open": "M53 79 q7 9 14 0 Z"}

def pup(x, y, s=1.0, hat="bicorne", coat="#23345C", shirt="#F4EFE2", hair=None, wig=False, arm=-30, tilt=0, bob=True,
        mouth="smile", sweat=False, hold="", skin="#F2CBA7"):
    sty = f"--coat:{coat};--shirt:{shirt};--skin:{skin}" + (f";--hair:{hair}" if hair else "")
    parts = []
    if wig: parts.append('<use href="#cm-wig-back"/>')
    parts.append('<use href="#cm-body"/>')
    if wig: parts.append('<use href="#cm-wig-top"/>')
    elif hair: parts.append('<use href="#cm-hair-short"/>')
    if hat: parts.append(f'<use href="#cm-hat-{hat}"/>')
    parts.append('<use href="#cm-eyes"/>')
    m = MOUTH[mouth]
    parts.append(f'<path d="{m}" fill="{"#7A3B2E" if mouth in ("o","open") else "none"}" stroke="#7A3B2E" stroke-width="2" stroke-linecap="round"/>')
    if sweat: parts.append('<use href="#cm-sweat"/>')
    parts.append(f'<g transform="translate(92 106) rotate({arm})"><use href="#cm-arm"/>{hold}</g>')
    inner = "".join(parts)
    if bob: inner = f'<g class="bob">{inner}</g>'
    return f'<g transform="translate({x} {y}) scale({s}) rotate({tilt} 60 150)" style="{sty}">{inner}</g>'

# 解說員（筆記紙上的火柴人）
POSE = {
    "point": "M716 270L686 254M716 270L742 300", "pointer": True,
    "fold": "M716 272L692 290L716 296M716 272L740 290L716 296",
    "stop": "M716 270L740 246L742 214M716 272L694 300L710 312",
    "shrug": "M716 270L690 262L682 244M716 270L742 262L750 244",
    "down": "M716 272L692 296M716 272L742 300L752 340",
    "think": "M716 272L692 296M716 272L740 286L722 248",
    "wow": "M716 270L690 300M716 270L746 258L752 240",
}
FACE = {"smile": "M709 229v1M723 229v1M710 241q6 3 12 0", "flat": "M709 229v1M723 229v1M709 240h14",
        "frown": "M709 229v1M723 229v1M711 243q5 -3 10 0", "angry": "M707 228l4 2M725 228l-4 2M709 242h14",
        "grin": "M709 229v1M723 229v1M709 240q7 5 14 0", "o": "M709 229v1M723 229v1M713 242a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"}

def expl(pose="point", face="smile", extra=""):
    arms = POSE[pose]
    out = ('<g filter="url(#cm-ink)" stroke="#2B2621" stroke-width="3" stroke-linecap="round" fill="none">'
           f'<circle cx="716" cy="232" r="18" fill="#FBF8F0"/><path d="{FACE[face]}"/>'
           f'<path d="M716 250V330M716 330L696 396M716 330L736 396{arms}"/>')
    if pose == "point": out += '<path d="M686 254L640 236" stroke-width="2"/>'
    if pose == "stop": out += '<path d="M736 208v-10M742 206v-12M748 210v-9" stroke-width="2.4"/>'
    if pose == "down": out += '<path d="M752 340l-6 -9M752 340l7 -8" stroke-width="2.6"/>'
    out += '</g>'
    if pose == "stop": out += zh(664, 180, "停！", 28, "#C23B33", 800, serif=False)
    if pose == "wow": out += '<text x="752" y="226" font-size="20" fill="#2B2621" font-family="Georgia,serif">!</text>'
    return out + extra

ICON_P = '<svg viewBox="0 0 20 20"><circle cx="10" cy="12" r="6"/><path d="M2 9Q10 0 18 9Z"/></svg>'
ICON_E = '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7" fill="none" stroke="#2B2621" stroke-width="2"/></svg>'

def say(lines):
    out = []
    for who, txt in lines:
        if who == "nar":
            out.append(f'  <p class="nar">{txt}</p>')
        elif who == "exp":
            out.append(f'  <p><span class="cm-who exp">{ICON_E}解說員</span><span>{txt}</span></p>')
        else:
            out.append(f'  <p><span class="cm-who nap">{ICON_P}{who}</span><span>{txt}</span></p>')
    return '<div class="cm-say">\n' + "\n".join(out) + '\n</div>'

def panel(n, art, aria, lines, last=False):
    hid = "" if n == 1 else " hidden"
    title = "到第 1 站" if last else "點一下看下一格"
    return (f'<div class="cm-panel" data-n="{n}"{hid}>\n <div class="cm-stage" tabindex="0" title="{title}">'
            f'<svg viewBox="0 0 800 460" role="img" aria-label="{aria}">{art}</svg></div>\n {say(lines)}\n</div>\n')

NAV = ('<div class="cm-nav">\n <button type="button" class="cm-btn" data-go="-1" aria-label="上一格">‹ 上一格</button>\n'
       ' <button type="button" class="cm-btn go" data-go="1">下一格 ›</button>\n <div class="cm-dots" aria-hidden="true"></div>\n'
       ' <span class="cm-count" aria-live="polite" style="position:absolute;left:-9999px"></span>\n</div>\n')

def section(slug, sub, panels, note, first="lab1"):
    head = (f'<!-- 開場翻格漫畫：{note}。由 make_comics.py 產生，不要手改。 -->\n'
            '<section class="cm" id="comic" aria-roledescription="漫畫" aria-label="開場漫畫">\n'
            f'<div class="cm-top"><span><b>開場</b>　{sub}</span><a class="cm-skip" href="#{first}">跳過，直接到第 1 站 ↓</a></div>\n')
    body = "".join(panel(i + 1, *p, last=(i == len(panels) - 1)) for i, p in enumerate(panels))
    with open(os.path.join(HERE, slug + ".html"), "w", encoding="utf8") as f:
        f.write(head + body + NAV + '</section>\n')
    print(slug, len(panels), "格")

# 幾何小工具
def inter(p1, p2, p3, p4):
    x1, y1 = p1; x2, y2 = p2; x3, y3 = p3; x4, y4 = p4
    d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4)
    t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d
    return (x1 + t * (x2 - x1), y1 + t * (y2 - y1))

def mid(a, b): return ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)

def circ3(a, b, c):
    ax, ay = a; bx, by = b; cx, cy = c
    d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by))
    ux = ((ax*ax+ay*ay)*(by-cy)+(bx*bx+by*by)*(cy-ay)+(cx*cx+cy*cy)*(ay-by)) / d
    uy = ((ax*ax+ay*ay)*(cx-bx)+(bx*bx+by*by)*(ax-cx)+(cx*cx+cy*cy)*(bx-ax)) / d
    return (ux, uy), math.dist((ux, uy), a)

def tangents(P, O, r):
    d = math.dist(P, O); a = math.atan2(P[1] - O[1], P[0] - O[0]); b = math.acos(r / d)
    return [(O[0] + r * math.cos(a + s * b), O[1] + r * math.sin(a + s * b)) for s in (1, -1)]

# ───────── 1-3 三條線，交在一點（穆塔曼／塞瓦） ─────────
def gp13():
    A, B, C, O = (330, 92), (196, 348), (500, 348), (352, 262)
    D = inter(A, O, B, C); E = inter(B, O, C, A); F = inter(C, O, A, B)
    tri = scrap([A, B, C], "#FBF8EE")
    cev = "".join(line(V, W, "#3E6E9E", 2.6) for V, W in ((A, D), (B, E), (C, F)))
    pts = "".join(dot(p, 4.2, "#C8553D") for p in (D, E, F)) + dot(O, 5, "#2B2621")
    labs = ltr(A, "A", dy=-10) + ltr(B, "B", -14, 18) + ltr(C, "C", 14, 18) + ltr(O, "O", 16, -6, 19)
    king = dict(hat="turban", coat="#2F7A6B", shirt="#EFE3C2", skin="#D9A57E")
    ceva = dict(hat=None, wig=True, coat="#6E3B2E", hair="#8A6A4A")
    P = []
    P.append((bg() + slap(scrap([(250, 90), (380, 70), (420, 170), (330, 220), (240, 180)], "#2F7A6B"), .1)
              + slap(label(330, 145, "薩拉戈薩", -4), .35)
              + slap(doc(430, 210, 130, 160, "完美之書", 6, 5, "#F3E7CF"), .6)
              + pup(40, 214, **king, arm=-40) + expl("point"),
              "紙地圖上貼著一塊綠色的薩拉戈薩，國王紙偶旁邊是一本《完美之書》",
              [("nar", "1080 年前後，西班牙北邊的薩拉戈薩。"),
               ("國王", "白天管國家，晚上寫數學。"),
               ("exp", "他叫穆塔曼，是薩拉戈薩的國王，真的寫了一本很厚的數學書，叫《完美之書》。")]))
    P.append((bg() + slap(tri, .05) + slap(cev, .3) + slap(pts + labs, .55) + pup(30, 236, s=.9, **king, arm=-62, mouth="o") + expl("stop", "angry"),
              "白色三角形紙片上，三個頂點各拉一條線到對邊，交在一點 O",
              [("國王", "三個頂點各拉一條線到對邊，交在同一點的時候，三個邊都被切成兩段……"),
               ("exp", "先停。切出來的長度藏著什麼規律，先別說。")]))
    P.append((bg() + scrap([(250, 90), (380, 70), (420, 170), (330, 220), (240, 180)], "#2F7A6B")
              + slap(scrap([(236, 80), (396, 62), (432, 178), (326, 232), (226, 188)], "#8C5A9E"), .2)
              + slap(scrap([(300, 130), (440, 120), (450, 230), (310, 250)], "#C8553D"), .5)
              + slap(doc(440, 250, 120, 150, "完美之書", 12, 4, "#E7DCC4") + '<rect x="420" y="230" width="170" height="190" fill="#EDE4CF" opacity=".55"/>', .8)
              + pup(40, 230, **king, arm=-110, tilt=-8, bob=False, mouth="frown", sweat=True) + expl("shrug", "flat"),
              "國王的綠色紙片被其他顏色的紙片蓋過去，書也褪色了",
              [("nar", "後來，王國換了主人。"),
               ("exp", "那本書也被人忘了，一忘就是九百年。")]))
    small = scrap([(300, 120), (220, 300), (420, 300)], "#FBF8EE")
    P.append((bg() + small + slap(doc(440, 60, 140, 170, "1678", 4, 5), .1) + slap(label(320, 236, "塞瓦", -6, "#F6E7B0"), .5)
              + pup(460, 236, s=.9, **ceva, arm=-150, mouth="smile") + expl("think", "flat"),
              "義大利的塞瓦紙偶把「塞瓦」的名字標籤貼在三角形上",
              [("nar", "1678 年，義大利。"),
               ("塞瓦", "我把這件事印成書了。"),
               ("exp", "他不知道六百年前有個國王早就寫過。所以名字，就貼了他的。")]))
    P.append((bg() + small + label(320, 236, "塞瓦", -6, "#F6E7B0")
              + slap(doc(440, 70, 140, 170, "1985", -5, 5, "#F3E7CF") + stamp(510, 190, "找到了", 8), .1)
              + slap(pup(40, 214, **king, arm=-25, mouth="open", bob=False), .45) + expl("fold", "flat"),
              "1985 年，國王的書被找到，國王紙偶指著「塞瓦」的標籤",
              [("nar", "1985 年，國王的書被找到了。"),
               ("國王", "是我先的！"),
               ("exp", "名字已經貼了三百年，撕不下來了。")]))
    P.append((bg() + qcard() + pup(60, 236, s=.9, **king, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "三條線交在一點時，三個比乘起來會怎樣？下面第 1 站自己拖拖看。")]))
    section("gp-u1-3", "一本被忘掉的書", P, "幾何拾光 1-3〈三條線，交在一點〉穆塔曼與塞瓦")

# ───────── 4-2 一條線穿過去（梅涅勞斯） ─────────
def gp42():
    men = dict(hat="laurel", coat="#EDE6D6", shirt="#C8553D", skin="#E3B48E")
    moon = '<circle cx="430" cy="130" r="46" fill="#F1E6C4"/><circle cx="415" cy="120" r="8" fill="#DDD0A8"/><circle cx="445" cy="148" r="6" fill="#DDD0A8"/>'
    star = '<path d="M478 112 l4 10 l10 1 l-8 6 l3 10 l-9 -6 l-9 6 l3 -10 l-8 -6 l10 -1 Z" fill="#FFF3B0"/>'
    P = []
    P.append((bg("sky") + star + slap(f'<g filter="url(#cm-cut)">{moon}</g>', .3) + pup(80, 220, **men, arm=-75, mouth="o") + expl("point", "o"),
              "夜空下，梅涅勞斯紙偶指著月亮，月亮正要蓋住一顆星",
              [("nar", "西元 98 年 1 月，羅馬的夜裡。"),
               ("梅涅勞斯", "月亮把那顆星蓋住了，快記下來。"),
               ("exp", "他叫梅涅勞斯，從亞歷山卓來。看星星的人，也得算星星之間的三角形。")]))
    G, R = (390, 230), 130
    arcs = ('<path d="M330 150 Q392 196 452 150" fill="none" stroke="#C8553D" stroke-width="3"/>'
            '<path d="M330 150 Q338 224 380 300" fill="none" stroke="#C8553D" stroke-width="3"/>'
            '<path d="M452 150 Q440 230 380 300" fill="none" stroke="#C8553D" stroke-width="3"/>')
    globe = (f'<g filter="url(#cm-cut)"><circle cx="{G[0]}" cy="{G[1]}" r="{R}" fill="#E9DFC4"/></g>'
             f'<ellipse cx="{G[0]}" cy="{G[1]}" rx="{R}" ry="38" fill="none" stroke="#A88B63" stroke-width="1.2" stroke-dasharray="4 5"/>'
             f'<ellipse cx="{G[0]}" cy="{G[1]}" rx="52" ry="{R}" fill="none" stroke="#A88B63" stroke-width="1.2" stroke-dasharray="4 5"/>')
    P.append((bg("sky") + slap(globe, .05) + slap(arcs, .4) + pup(60, 220, **men, arm=-40) + expl("wow", "o"),
              "紙做的天球上畫了一個邊是彎的三角形",
              [("梅涅勞斯", "天上的三角形，邊是彎的。"),
               ("exp", "他是第一個把「球面上的三角形」好好寫出定義的人。")]))
    A, B, C = (300, 96), (170, 330), (430, 330)
    L1, L2 = (150, 109.5), (560, 377.9)
    F = inter(L1, L2, A, B); E = inter(L1, L2, A, C); D = inter(L1, L2, B, C)
    fig = (scrap([A, B, C], "#FBF8EE") + line(C, (D[0] + 20, D[1] + 0.0 * 0), "#8A6A45", 1.8, "5 5"))
    tl = line(L1, L2, "#3E6E9E", 3)
    pts = "".join(dot(p, 4.4, "#C8553D") for p in (D, E, F))
    labs = ltr(A, "A", dy=-10) + ltr(B, "B", -14, 18) + ltr(C, "C", -4, 24) + ltr(D, "D", 6, 26, 19) + ltr(E, "E", 16, -6, 19) + ltr(F, "F", -16, -4, 19)
    P.append((bg("desk") + slap(fig, .05) + slap(tl, .35) + slap(pts + labs, .6) + pup(40, 240, s=.85, **men, arm=-20, mouth="o") + expl("stop", "angry"),
              "方格紙上一個三角形，一條藍色直線穿過兩個邊和第三邊的延長線",
              [("梅涅勞斯", "先在平的紙上想：一條直線穿過三角形，碰到三個邊或延長線……"),
               ("exp", "先停。碰到以後會怎樣，先別說。")]))
    P.append((bg("sky") + globe + arcs + slap(doc(80, 60, 150, 170, "平的那一版", -6, 5), .1)
              + slap(label(430, 400, "梅涅勞斯", 4, "#F6E7B0"), .45) + pup(470, 236, s=.85, **men, arm=-140, mouth="smile", sweat=True) + expl("shrug", "flat"),
              "一張寫著「平的那一版」的舊紙，和貼上「梅涅勞斯」名字的標籤",
              [("exp", "其實平的這一版，當時大家早就知道了；他拿它來證明天球上的那一版。"),
               ("梅涅勞斯", "……可是後來都叫我的名字。"),
               ("exp", "又是這樣。後來托勒密在他的天文書裡一直用它，名字就這樣傳下來。")]))
    P.append((bg("sky") + qcard() + pup(60, 236, s=.9, **men, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "直線穿過去切出的三個比，乘起來會怎樣？下面第 1 站自己轉轉看。")]))
    section("gp-u4-2", "看星星的人", P, "幾何拾光 4-2〈一條線穿過去〉梅涅勞斯")

# ───────── 5-2 九個點，一個圓（名字之爭） ─────────
def gp52():
    A, B, C = (300, 70), (150, 380), (520, 380)
    Ma, Mb, Mc = mid(B, C), mid(C, A), mid(A, B)
    N, r = circ3(Ma, Mb, Mc)
    tri = scrap([A, B, C], "#FBF8EE")
    circ = f'<circle cx="{N[0]:.1f}" cy="{N[1]:.1f}" r="{r:.1f}" fill="none" stroke="#8A8F98" stroke-width="3.4"/>'
    mids = "".join(dot(p, 5, "#C8553D") for p in (Ma, Mb, Mc))
    labs = ltr(A, "A", dy=-10) + ltr(B, "B", -14, 18) + ltr(C, "C", 14, 18)
    base = tri + circ + mids + labs
    eu = dict(hat="cap", coat="#5A4A7A", shirt="#F1EADB")
    P = []
    P.append((bg() + slap(tri + labs, .05) + slap(circ, .35) + slap(mids, .6) + expl("point"),
              "白色三角形上有一個灰色的圓，穿過三邊的中點",
              [("nar", "一個三角形，一個圓。"),
               ("exp", "這個圓穿過九個特別的點。是哪九個，今天先不說；先說它的名字。")]))
    P.append((bg() + base + slap(label(150, 110, "歐拉圓", -8, "#E8D9F5"), .1) + slap(label(480, 120, "費爾巴哈圓", 6, "#DDEBD5"), .4)
              + slap(label(330, 430, "九點圓", -3, "#F6E7B0"), .7) + expl("shrug", "flat"),
              "圓的旁邊貼上三張不同的名字標籤：歐拉圓、費爾巴哈圓、九點圓",
              [("exp", "結果它有好幾個名字：歐拉圓、費爾巴哈圓、九點圓……"),
               ("exp", "同一個圓，看是誰在說。")]))
    P.append((bg() + slap(doc(300, 70, 170, 220, "歐拉寫過的東西", 4, 8) + stamp(385, 240, "查無此圓", -8), .1)
              + pup(50, 214, **eu, arm=-100, tilt=-6, bob=False, mouth="o", sweat=True) + expl("think", "flat"),
              "歐拉紙偶冒汗，旁邊的文件蓋上「查無此圓」",
              [("exp", "翻遍歐拉寫的東西，找不到他寫過這個圓。"),
               ("歐拉", "那為什麼貼我的名字？"),
               ("exp", "大概是因為太有名了。這個三角形，他確實研究過別的事。")]))
    bri = dict(hat="bicorne", coat="#23345C", hair="#4A3324")
    feu = dict(hat="top", coat="#4A6A3A", shirt="#F4EFE2")
    P.append((bg() + slap(doc(110, 60, 140, 160, "1821", -5, 5), .1) + slap(doc(380, 60, 140, 160, "1822", 5, 5), .35)
              + pup(60, 250, s=.8, **bri, arm=-60) + pup(150, 250, s=.8, hat=None, coat="#6E3B2E", hair="#2F2620", arm=-80)
              + pup(420, 250, s=.8, **feu, arm=-120, mouth="o") + expl("point"),
              "1821 年的文件旁站著兩個法國紙偶，1822 年的文件旁站著一個德國紙偶",
              [("nar", "1821 年，法國的布里昂雄和龐斯列寫出了這九個點。"),
               ("nar", "隔年，22 歲的德國人費爾巴哈也找到這個圓，還多找到別的事。"),
               ("exp", "最後是法國的泰爾康取了「九點圓」：最老實的名字，只說有幾個點。")]))
    qs = label(330, 438, "還有 ？？？？？？", -2, "#E8D9F5", "#5939A4", 20)
    P.append((bg() + base + slap(qs, .2) + expl("down", "grin"),
              "三角形和穿過三邊中點的圓，下面一張紙條寫著還有六個問號",
              [("exp", "除了三邊的中點，還有哪六個點也在圓上？先猜，再去第 1 站。")]))
    section("gp-u5-2", "一個圓，三個名字", P, "幾何拾光 5-2〈九個點，一個圓〉名字之爭")

# ───────── 6-2 站在兩個圓中間（兩個圓形的國家） ─────────
def gp62():
    O1, r1, O2, r2 = (215, 255), 125, (470, 250), 62
    big = f'<g filter="url(#cm-cut)"><circle cx="{O1[0]}" cy="{O1[1]}" r="{r1}" fill="#C8553D"/></g>'
    small = f'<g filter="url(#cm-cut)"><circle cx="{O2[0]}" cy="{O2[1]}" r="{r2}" fill="#3E6E9E"/></g>'
    kb = dict(hat="crown", coat="#8E2F25", shirt="#F4EFE2")
    ks = dict(hat="crown", coat="#2B4F7A", shirt="#F4EFE2")
    P = []
    P.append((bg() + slap(big, .05) + slap(small, .35) + pup(150, 150, s=.75, **kb, arm=-50, bob=False) + pup(430, 160, s=.55, **ks, arm=-40, bob=False) + expl("point"),
              "紙地圖上貼了一大一小兩個圓形的國家，各站著一個國王紙偶",
              [("nar", "地圖上有兩個圓形的國家，一大一小。"),
               ("大國王", "兩國之間，要畫一條邊界。"),
               ("exp", "怎樣才算公平？他們先約好一個規則。")]))
    Pp = (372, 92)
    t1 = tangents(Pp, O1, r1)[0]; t2 = tangents(Pp, O2, r2)[1]
    path = line(Pp, t1, "#2B2621", 3, "7 6") + line(Pp, t2, "#2B2621", 3, "7 6") + dot(t1, 4.5, "#F6E7B0") + dot(t2, 4.5, "#F6E7B0")
    P.append((bg() + big + small + slap('<use href="#cm-flag" x="372" y="92"/>', .1) + slap(path, .4) + ltr(Pp, "P", -14, 4, 20)
              + pup(560 - 60, 300, s=.55, **ks, arm=-70, bob=False) + expl("think", "flat"),
              "一面旗插在兩國之間的 P 點，從 P 對兩個圓各畫一條擦邊而過的虛線",
              [("小國王", "站在某一點的人，往兩國各走一條剛好擦過城牆的直路。兩段路一樣長的點，才算在邊界上。"),
               ("exp", "這兩條路，就是從那一點對兩個圓畫的切線。")]))
    strip = '<g transform="translate(52 -6) rotate(80)"><g filter="url(#cm-cut)"><rect x="-6" y="-80" width="14" height="160" fill="#F6E7B0"/></g></g>'
    P.append((bg() + big + small + pup(300, 214, s=.9, **kb, arm=-60, hold=strip, mouth="open") + expl("stop", "angry"),
              "大國王紙偶拿著一長條紙，想貼在兩國正中間；解說員舉手喊停",
              [("大國王", "簡單，畫在兩國正中間！"),
               ("exp", "先停。畫在正中間對不對，先別說。")]))
    P.append((bg() + big + small + slap(label(150, 70, "高提耶 1813", -5), .1) + slap(label(330, 420, "龐斯列", 3, "#E8D9F5"), .4)
              + slap(label(520, 90, "施泰納", 6, "#DDEBD5"), .7) + expl("shrug", "flat"),
              "三張名字標籤：高提耶 1813、龐斯列、施泰納",
              [("exp", "1813 年，法國的高提耶替「兩段切線一樣長」的這群點取了名字。"),
               ("exp", "後來龐斯列、施泰納又各取了一個。同一群點，三個名字。")]))
    P.append((bg() + big + small + qcard() + expl("down", "grin"),
              "兩個圓形國家中間放著一張大問號紙卡；解說員指向下方",
              [("exp", "兩段切線一樣長的點，會排成什麼樣子？下面第 1 站自己找。")]))
    section("gp-u6-2", "兩個圓形的國家", P, "幾何拾光 6-2〈站在兩個圓中間〉兩國邊界")

# ───────── 8-2 一個數都不用算（笛沙格） ─────────
def gp82():
    des = dict(hat=None, wig=True, coat="#3E5A4A", hair="#5A4030")
    bos = dict(hat="beret", coat="#7A4A2E", hair="#3A2A20")
    V = (520, 150)
    house = ('<g stroke="#2B2621" stroke-width="2.2" fill="none" stroke-linejoin="round">'
             '<path d="M250 380 L250 230 L360 230 L360 380 Z" fill="#FBF6E6"/><path d="M250 230 L305 170 L360 230" fill="#E9C9A3"/>'
             '<path d="M360 230 L440 205 L440 330 L360 380" fill="#EDE3CC"/><path d="M305 170 L400 158 L440 205" fill="#E0B88E"/></g>')
    persp = "".join(line(p, V, "#C8553D", 1.4, "4 5") for p in ((360, 230), (360, 380), (305, 170)))
    P = []
    P.append((bg("desk") + slap(house, .1) + slap(persp + dot(V, 5, "#C8553D"), .45) + pup(40, 230, **des, arm=-50) + expl("point"),
              "方格紙上畫著一棟透視的房子，幾條虛線往同一點收",
              [("nar", "1640 年前後，法國。"),
               ("笛沙格", "畫房子不用量，用眼睛和直線就好。"),
               ("exp", "他叫笛沙格，里昂人，當過工程師、建築師，研究怎麼把立體的東西畫到平的紙上。")]))
    books = "".join(slap(f'<g filter="url(#cm-cut)"><rect x="{300+ (i%5)*34}" y="{300-(i//5)*26}" width="30" height="22" fill="#{["7A3E2E","3E5A4A","5A4A7A","8A6A45","2F5A88"][i%5]}"/></g>', .05 + i * .07)
                    for i in range(10))
    P.append((bg("desk") + books + zh(480, 316, "× 5", 40, "#5A4630", 800, anchor="start", serif=False) + pup(40, 230, **des, arm=-30, mouth="smile") + expl("wow", "o"),
              "桌上疊著一小疊書",
              [("exp", "1639 年，他把想法印成一本書，只印了五十本。"),
               ("笛沙格", "夠了，懂的人自然會懂。")]))
    P.append((bg("desk") + '<g opacity=".25">' + "".join(f'<rect x="{300+(i%5)*34}" y="{300-(i//5)*26}" width="30" height="22" fill="#8A6A45"/>' for i in range(10)) + '</g>'
              + slap(doc(320, 60, 150, 190, "手抄本", 5, 7, "#EFE4CB"), .3) + pup(40, 230, **des, arm=-110, tilt=-8, bob=False, mouth="o", sweat=True) + expl("think", "flat"),
              "書都變淡不見了，只剩一份手抄本",
              [("nar", "後來，五十本一本都找不到了。"),
               ("exp", "兩百年後，才有人在巴黎找到一份別人抄下來的手抄本。")]))
    O = (40, 80); A, B, C = (90, 60), (100, 100), (78, 112); k = 1.9
    def sc(p): return (O[0] + k * (p[0] - O[0]), O[1] + k * (p[1] - O[1]))
    A2, B2, C2 = sc(A), sc(B), sc(C)
    fig = ('<g transform="translate(330 80)">' + "".join(line(O, (O[0]+2.3*(p[0]-O[0]), O[1]+2.3*(p[1]-O[1])), "#8A6A45", 1.2, "3 4") for p in (A, B, C))
           + poly([A, B, C], "none", 'stroke="#3E6E9E" stroke-width="2.2"') + poly([A2, B2, C2], "none", 'stroke="#C8553D" stroke-width="2.2"') + dot(O, 3.4) + '</g>')
    P.append((bg("desk") + slap(doc(310, 50, 200, 250, "1648", 3, 0, "#F7F1E1", fig), .1)
              + pup(170, 230, s=.85, **bos, arm=-60, mouth="open") + pup(30, 250, s=.8, **des, arm=-20, mouth="o") + expl("wow", "o"),
              "版畫師博斯的 1648 年的書，最後一頁畫著從同一點看過去的兩個三角形",
              [("博斯", "我把老師的一件事印在我書的最後面：兩個三角形，從同一點看過去……"),
               ("笛沙格", "後面那句先別說！"),
               ("exp", "……那是我的台詞。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **des, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "三組對邊延長後的交點，會怎樣？下面第 1 站自己拖拖看。")]))
    section("gp-u8-2", "只印了五十本", P, "幾何拾光 8-2〈一個數都不用算〉笛沙格")

# ───────── 8-4 翻譯過來的句子（帕斯卡→布里昂雄） ─────────
def gp84():
    pas = dict(hat=None, wig=True, coat="#2B2B33", hair="#4A3324", shirt="#F4EFE2")
    bri = dict(hat="bicorne", coat="#23345C", hair="#4A3324")
    Cn, R = (380, 230), 92
    ang = [20, 75, 130, 190, 245, 300]
    pts = [(Cn[0] + R * math.cos(math.radians(a)), Cn[1] + R * math.sin(math.radians(a))) for a in ang]
    circle = f'<circle cx="{Cn[0]}" cy="{Cn[1]}" r="{R}" fill="none" stroke="#2B2621" stroke-width="2.4"/>'
    hexi = poly(pts, "none", 'stroke="#3E6E9E" stroke-width="2.4"') + "".join(dot(p, 4.6, "#C8553D") for p in pts)
    poster = f'<g filter="url(#cm-cut)"><rect x="250" y="80" width="260" height="300" fill="#FBF6E6"/></g>'
    P = []
    P.append((bg("desk") + slap(poster, .05) + slap(circle, .3) + slap(hexi, .55) + zh(380, 360, "圓上六個點", 18) + pup(40, 236, s=.9, **pas, arm=-40) + expl("point"),
              "一張大紙上畫著一個圓和圓上六個點連成的六邊形",
              [("nar", "1639 年，法國。"),
               ("帕斯卡", "圓上六個點，連成六邊形……"),
               ("exp", "他叫帕斯卡，那年 16 歲。這句話隔年印成一張大紙發出去。")]))
    cal = "".join(slap(f'<g transform="rotate({(-1)**i*5} {195+i*92} {220})"><g filter="url(#cm-cut)"><rect x="{155+i*92}" y="{170+(i%2)*24}" width="80" height="84" fill="#FBF6E6"/></g>'
                       + zh(195 + i * 92, 222 + (i % 2) * 24, y, 20) + '</g>', .05 + i * .18) for i, y in enumerate(["1640", "1700", "1750", "1800", "1806"]))
    P.append((bg("desk") + cal + expl("shrug", "flat"),
              "日曆紙一張一張翻過：1640、1700、1750、1800、1806",
              [("exp", "然後，過了一百六十七年。")]))
    dic = (f'<g filter="url(#cm-cut)"><rect x="420" y="110" width="150" height="110" fill="#F6E7B0"/></g>'
           + zh(495, 155, "點 ⇄ 線", 26, "#5A4630", 800) + zh(495, 195, "翻譯對照表", 15, "#7A6A55", 600))
    P.append((bg("desk") + '<g opacity=".45">' + poster + circle + hexi + '</g>' + slap(dic, .2) + pup(60, 236, s=.9, **bri, arm=-60, mouth="o") + expl("think", "flat"),
              "布里昂雄紙偶拿著一張「點 ⇄ 線」的翻譯對照表",
              [("nar", "1806 年，巴黎的一所工程學校。"),
               ("布里昂雄", "把句子裡的點換成線、線換成點，翻譯看看。"),
               ("exp", "他還是學生。對，就是九點圓那一位布里昂雄。")]))
    r2 = 80
    tang = []
    for a in ang:
        t = math.radians(a); P0 = (Cn[0] + r2 * math.cos(t), Cn[1] + r2 * math.sin(t)); d = (-math.sin(t), math.cos(t))
        tang.append((P0, d))
    verts = [inter(tang[i][0], (tang[i][0][0] + tang[i][1][0], tang[i][0][1] + tang[i][1][1]),
                   tang[(i + 1) % 6][0], (tang[(i + 1) % 6][0][0] + tang[(i + 1) % 6][1][0], tang[(i + 1) % 6][0][1] + tang[(i + 1) % 6][1][1])) for i in range(6)]
    c2 = f'<circle cx="{Cn[0]}" cy="{Cn[1]}" r="{r2}" fill="none" stroke="#2B2621" stroke-width="2.4"/>'
    hexo = poly(verts, "none", 'stroke="#3E6E9E" stroke-width="2.4"') + "".join(dot(v, 4.6, "#C8553D") for v in verts)
    poster2 = f'<g filter="url(#cm-cut)"><rect x="240" y="60" width="280" height="340" fill="#FBF6E6"/></g>'
    P.append((bg("desk") + slap(poster2, .05) + slap(c2, .3) + slap(hexo, .55) + zh(380, 385, "六條切線", 18) + pup(40, 236, s=.9, **bri, arm=-30) + expl("stop", "angry"),
              "新的一張大紙：圓外六條切線圍成六邊形；解說員舉手喊停",
              [("布里昂雄", "「六條直線和圓相切，圍成六邊形，三組對頂點的連線……」"),
               ("exp", "先停。翻出來的句子是對是錯，先別說。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **bri, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "翻譯過來的句子，還對嗎？下面第 1 站先猜，再動手。")]))
    section("gp-u8-4", "一句話的翻譯", P, "幾何拾光 8-4〈翻譯過來的句子〉帕斯卡與布里昂雄")

# ═════════ 課本各章（2026-12-15 起，對照表：專案文件 一線數光_開場故事對照表） ═════════
SCHOLAR = dict(hat="guan", coat="#5B6B4A", shirt="#EFE6CF", skin="#E8BE96")

def coin(x, y, r=11):
    return (f'<g filter="url(#cm-cut)"><circle cx="{x}" cy="{y}" r="{r}" fill="#C9A24A"/></g>'
            f'<rect x="{x-3.2}" y="{y-3.2}" width="6.4" height="6.4" fill="#8A6A20"/>')

def bird(x, y, s=1.0, col="#C8553D", comb=True):
    out = (f'<g transform="translate({x} {y}) scale({s})"><g filter="url(#cm-cut)">'
           f'<ellipse cx="0" cy="0" rx="26" ry="20" fill="{col}"/><circle cx="20" cy="-18" r="11" fill="{col}"/>'
           f'<path d="M30 -19 l10 3 l-10 3 Z" fill="#D6A43C"/></g><circle cx="23" cy="-20" r="1.8" fill="#2A2420"/>')
    if comb: out += '<path d="M14 -28 q3 -8 6 0 q3 -8 6 0" fill="#C23B33"/>'
    return out + '<path d="M-6 18 v12 M6 18 v12" stroke="#8A6A20" stroke-width="2.4"/></g>'

# ───────── 七下1 一條不夠（張丘建百雞） ─────────
def g7b1():
    zq = dict(SCHOLAR, coat="#6A4E7A")
    P = []
    book = doc(380, 70, 190, 230, "張丘建算經", 5, 7, "#EFE3C6")
    P.append((bg("map") + slap(book, .2) + pup(110, 200, **zq, arm=-60, mouth="smile") + expl("point", "smile"),
              "紙地圖上，張丘建紙偶指著一本古書",
              [("nar", "大約一千五百年前，中國北方。"),
               ("張丘建", "公雞一隻五個錢，母雞一隻三個錢，小雞三隻一個錢。"),
               ("exp", "這是《張丘建算經》裡最有名的一題，後來叫「百雞問題」。")]))
    cards = (slap(label(150, 110, "公雞 一隻5錢", -4, "#F6E7B0", size=16), .1) + slap(bird(160, 190, 1.1, "#C8553D"), .2)
             + slap(label(330, 110, "母雞 一隻3錢", 3, "#F6E7B0", size=16), .3) + slap(bird(330, 190, 1.0, "#B88A5A"), .4)
             + slap(label(505, 110, "小雞 三隻1錢", -2, "#F6E7B0", size=16), .5)
             + slap(bird(470, 196, .5, "#E9C46A", False) + bird(505, 186, .5, "#E9C46A", False) + bird(540, 198, .5, "#E9C46A", False), .6)
             + slap(stamp(330, 330, "一百個錢　買一百隻"), .9))
    P.append((bg("desk") + cards + expl("think", "flat"),
              "方格紙上排著公雞、母雞、小雞三張價目卡，下面蓋著「一百個錢買一百隻」的章",
              [("張丘建", "一百個錢，剛好買一百隻雞。公雞、母雞、小雞各幾隻？"),
               ("exp", "等一下。三種雞，卻只有兩個條件：錢是一百，隻數也是一百。")]))
    coins = "".join(coin(330 + (i % 6) * 26, 300 + (i // 6) * 24, 10) for i in range(12))
    P.append((bg("map") + slap(doc(330, 60, 200, 200, "答曰", -3, 6, "#EFE3C6"), .15) + slap(coins, .4)
              + pup(90, 210, **zq, arm=-20, mouth="smile", sweat=True) + expl("stop", "angry"),
              "張丘建把答案寫在書上，旁邊一疊銅錢",
              [("張丘建", "答案我寫在書裡了。"),
               ("exp", "先別翻。條件比要找的東西少，答案還會只有一個嗎？")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **zq, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "只有一條式子 x ＋ 2y ＝ 7，正整數解有幾組？把它們畫出來會排成什麼樣子？下面第 1 站自己找找看。")]))
    section("g7b-ch1-simultaneous", "一百個錢，一百隻雞", P, "七下1〈一條不夠〉張丘建百雞問題")

# ───────── 九上2 怎麼看都一樣（九章 圓材埋壁） ─────────
def g9a2():
    mj = dict(hat="cap", coat="#7A5A3A", shirt="#EFE6CF", skin="#E3B48E")
    wall = ('<g filter="url(#cm-cut)"><rect x="300" y="60" width="260" height="300" fill="#C9B79A"/></g>'
            + "".join(f'<path d="M300 {80+i*40}H560" stroke="#A8957A" stroke-width="1.4"/>' for i in range(7)))
    log = '<g filter="url(#cm-cut)"><circle cx="430" cy="300" r="110" fill="#B07A45"/></g><circle cx="430" cy="300" r="70" fill="none" stroke="#8A5A30" stroke-width="2"/><circle cx="430" cy="300" r="35" fill="none" stroke="#8A5A30" stroke-width="2"/>'
    clip = '<clipPath id="cm-wall"><rect x="300" y="60" width="260" height="210"/></clipPath>'
    P = []
    P.append((bg("map") + slap(wall, .05) + slap(f'{clip}<g clip-path="url(#cm-wall)">{log}</g>', .3)
              + pup(90, 210, **mj, arm=-55, mouth="o") + expl("point", "o"),
              "一面牆，牆裡露出一截圓木頭的邊",
              [("nar", "大約兩千年前，《九章算術》第九卷〈勾股〉。"),
               ("木匠", "牆裡埋了一根圓木頭，只露出一點邊，看不出有多粗。"),
               ("exp", "古人的數學書，題目常常就是工地裡的事。")]))
    C, R = (330, 300), 160
    yc = 160
    half = math.sqrt(R * R - (yc - C[1]) ** 2)
    A, B = (C[0] - half, yc), (C[0] + half, yc)
    top = (C[0], C[1] - R)
    fig = (f'<g filter="url(#cm-cut)"><rect x="60" y="60" width="520" height="{yc-60}" fill="#D9CBB0"/></g>'
           f'<path d="M{A[0]:.1f} {yc} A{R} {R} 0 0 1 {B[0]:.1f} {yc}" fill="#C98A50" stroke="#8A5A30" stroke-width="2"/>')
    saw = line(A, B, "#C23B33", 3.4) + line(top, (C[0], yc), "#3E6E9E", 3)
    labs = (zh(C[0], yc + 30, "鋸道長一尺", 18, "#C23B33") + zh(C[0] + 60, yc - 34, "深一寸", 17, "#3E6E9E"))
    P.append((bg("desk") + slap(fig, .05) + slap(saw, .4) + slap(labs, .7) + expl("think", "flat"),
              "牆的剖面圖：圓木頭露出一個弧，紅線是鋸道，藍線是鋸進去的深度",
              [("木匠", "我拿鋸子鋸下去：鋸道長一尺，最深的地方一寸。"),
               ("exp", "就靠這兩個數，想知道整根木頭的直徑。")]))
    C2, R2 = (300, 250), 150
    y2 = 340
    h2 = math.sqrt(R2 * R2 - (y2 - C2[1]) ** 2)
    A2, B2 = (C2[0] - h2, y2), (C2[0] + h2, y2)
    circle = f'<g filter="url(#cm-cut)"><circle cx="{C2[0]}" cy="{C2[1]}" r="{R2}" fill="#FBF8EE"/></g><circle cx="{C2[0]}" cy="{C2[1]}" r="{R2}" fill="none" stroke="#2B2621" stroke-width="2.4"/>'
    stuff = line(A2, B2, "#C23B33", 3.4) + line(C2, (C2[0], y2), "#3E6E9E", 2.6, "6 5") + dot(C2, 5) + dot(A2, 4, "#C23B33") + dot(B2, 4, "#C23B33")
    P.append((bg("desk") + slap(circle, .05) + slap(stuff, .4) + pup(470, 230, s=.8, **mj, arm=-130, mouth="o") + expl("stop", "angry"),
              "方格紙上一個圓，一條紅色的弦，圓心到弦畫了一條藍色虛線",
              [("木匠", "從圓心連到鋸道……"),
               ("exp", "先停。圓心離鋸道多遠，和鋸道多長，兩個綁在一起嗎？先別算。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **mj, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "半徑 5 的圓，圓心到直線的距離是 3，截出的弦有多長？下面第 1 站把直線推推看。")]))
    section("g9a-ch2-circle", "牆裡的木頭", P, "九上2〈怎麼看都一樣〉九章算術 圓材埋壁")

# ───────── 八上5 中間的那個人在哪裡（高爾頓猜牛重） ─────────
def g8a5():
    gal = dict(hat="top", coat="#3A3A42", shirt="#F4EFE2", hair="#D8D2C4")
    ox = ('<g filter="url(#cm-cut)"><ellipse cx="430" cy="250" rx="110" ry="62" fill="#8A5A3A"/>'
          '<ellipse cx="548" cy="218" rx="34" ry="28" fill="#8A5A3A"/>'
          '<rect x="350" y="290" width="18" height="70" fill="#7A4A2E"/><rect x="390" y="296" width="18" height="66" fill="#7A4A2E"/>'
          '<rect x="460" y="296" width="18" height="66" fill="#7A4A2E"/><rect x="500" y="290" width="18" height="70" fill="#7A4A2E"/></g>'
          '<path d="M560 194 q14 -16 22 -8 M536 194 q-8 -18 -18 -12" stroke="#EFE6CF" stroke-width="5" fill="none" stroke-linecap="round"/>'
          '<circle cx="556" cy="214" r="3" fill="#2A2420"/>')
    P = []
    P.append((bg("map") + slap(ox, .2) + slap(label(430, 120, "猜重量　有獎", -3, "#F6E7B0"), .5)
              + pup(70, 220, **gal, arm=-45, mouth="smile") + expl("point", "smile"),
              "紙地圖上一頭紙牛，旁邊一塊「猜重量，有獎」的牌子；高爾頓紙偶站在一旁",
              [("nar", "1906 年，英國普利茅斯的牲畜市集。"),
               ("高爾頓", "買一張票，猜這頭牛宰好以後有多重，猜得最近的有獎。"),
               ("exp", "高爾頓沒有要猜。他想要的，是大家交上來的那一疊票。")]))
    tick = "".join(slap(f'<g transform="rotate({(-8,5,-3,9,-6,4,-10,7)[i]} {150+i*52} {200+(i%3)*30})">'
                        f'<g filter="url(#cm-cut)"><rect x="{120+i*52}" y="{170+(i%3)*30}" width="60" height="40" fill="#FFFDF6"/></g>'
                        f'<path d="M{128+i*52} {186+(i%3)*30}h40M{128+i*52} {198+(i%3)*30}h28" stroke="#B9A988" stroke-width="2"/></g>', .1 + i * .08)
                   for i in range(8))
    P.append((bg("desk") + tick + pup(470, 230, s=.8, **gal, arm=-120, mouth="o") + expl("think", "flat"),
              "方格紙上散著一張張猜重量的票",
              [("高爾頓", "將近八百張票。有屠夫、有農夫，也有完全不懂牛的人。"),
               ("exp", "他想知道：這麼多人的答案合起來，能不能代表「大家」？")]))
    axis = line((190, 300), (575, 300), "#2B2621", 2.4)
    pts = "".join(dot((320 + d, 300 - 14 * (k + 1)), 5.5, "#3E6E9E") for d, n in ((-60, 1), (-30, 2), (0, 4), (30, 3), (60, 1)) for k in range(n))
    far = dot((550, 286), 6.5, "#C23B33") + zh(550, 262, "?!", 22, "#C23B33", 800, serif=False)
    P.append((bg("desk") + slap(axis, .05) + slap(pts, .3) + slap(far, .7)
              + pup(40, 236, s=.8, **gal, arm=-20, mouth="smile") + expl("stop", "angry"),
              "數線上的點大多擠在中間，最右邊有一個離很遠的紅點",
              [("高爾頓", "要代表大家，我用排在正中間的那一張，不用平均。"),
               ("exp", "先停。他為什麼不用平均？先別說。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **gal, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "如果有人亂猜一個超大的數，平均數和中位數各會怎樣？下面第 1 站把尾巴拉拉看。")]))
    section("g8a-ch5-statistics", "猜一頭牛有多重", P, "八上5〈中間的那個人在哪裡〉高爾頓猜牛重")

# ───────── 九上1 兩個角就夠了（劉徽 海島算經） ─────────
def g9a1():
    lh = dict(SCHOLAR, coat="#3E5A6E")
    sea = '<rect x="10" y="250" width="600" height="200" fill="#9FB8C0"/><g stroke="#E9F0EE" stroke-width="2" fill="none" opacity=".7"><path d="M40 290 q20 -8 40 0 t40 0"/><path d="M260 330 q20 -8 40 0 t40 0"/><path d="M420 300 q20 -8 40 0 t40 0"/></g>'
    isl = '<g filter="url(#cm-cut)"><path d="M380 256 L470 120 L520 170 L560 256 Z" fill="#6E8A5A"/></g>'
    shore = '<g filter="url(#cm-cut)"><rect x="10" y="300" width="250" height="150" fill="#E3D3AE"/></g>'
    P = []
    P.append((bg("map") + slap(sea, .05) + slap(isl, .25) + slap(shore, .1)
              + pup(70, 150, **lh, arm=-30, mouth="o") + expl("point", "smile"),
              "海邊的沙灘，遠處海上有一座尖尖的島，劉徽紙偶站在岸上望著",
              [("nar", "西元 263 年，魏國。劉徽替《九章算術》寫注，最後又多寫了一卷。"),
               ("劉徽", "海上那座島，我過不去，可是我想知道它有多高、離我多遠。"),
               ("exp", "這一卷後來單獨流傳，叫《海島算經》。")]))
    P1, P2 = (130, 300), (215, 300)
    poles = line(P1, (P1[0], 230), "#5A4630", 5) + line(P2, (P2[0], 230), "#5A4630", 5)
    eye = (40, 300)
    sight = line(eye, (470, 120), "#C23B33", 2, "7 6")
    P.append((bg("map") + sea + isl + shore + slap(poles, .2) + slap(sight, .6)
              + slap(f'<g transform="translate(30 288)"><g filter="url(#cm-cut)"><ellipse cx="0" cy="0" rx="12" ry="9" fill="#E8BE96"/></g></g>', .4)
              + expl("wow", "o"),
              "岸上立了兩根竿子，一條紅色虛線從趴在地上的眼睛，經過竿頂，連到島頂",
              [("劉徽", "立兩根一樣高的竿子，一前一後。我趴在地上，讓竿頂和島頂對成一直線。"),
               ("exp", "沒有船，也沒有梯子。只有竿子、繩子，和眼睛。")]))
    E, T0, T1, I0, I1 = (60, 360), (200, 360), (200, 300), (540, 360), (540, 100)
    small = scrap([E, T0, T1], "#F6E7B0")
    big = f'<polygon points="{E[0]},{E[1]} {I0[0]},{I0[1]} {I1[0]},{I1[1]}" fill="none" stroke="#3E6E9E" stroke-width="2.6" stroke-dasharray="8 6"/>'
    P.append((bg("desk") + slap(big, .05) + slap(small, .35) + slap(line(E, I1, "#C23B33", 2.4), .55)
              + expl("stop", "angry"),
              "方格紙上一個小三角形（眼睛、竿腳、竿頂）疊在一個大三角形（眼睛、島腳、島頂）裡",
              [("劉徽", "小三角形量得到，大三角形量不到……"),
               ("exp", "先停。小的要怎麼「借」給大的？兩個三角形要哪裡一樣才行？")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **lh, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "兩個三角形，至少要哪些地方一樣，三組對應邊的比才一定相等？下面第 1 站調調看。")]))
    section("g9a-ch1-similar", "隔著海量一座島", P, "九上1〈兩個角就夠了〉劉徽 海島算經")

# ───────── 七上1 一條數線，兩把尺（九章 正負術、劉徽注） ─────────
def rods(x, y, n, col, gap=14, h=56, rot=0):
    return "".join(f'<g transform="rotate({rot} {x+i*gap} {y+h/2})"><g filter="url(#cm-cut)"><rect x="{x+i*gap}" y="{y}" width="7" height="{h}" rx="2" fill="{col}"/></g></g>' for i in range(n))

def g7a1():
    lh = dict(SCHOLAR, coat="#3E5A6E")
    RED, BLK = "#C23B33", "#2B2621"
    board = '<g filter="url(#cm-cut)"><rect x="300" y="90" width="270" height="250" fill="#E9DAB8"/></g>' + "".join(f'<path d="M{300+i*54} 90V340" stroke="#B9A07A" stroke-width="1.2"/>' for i in range(1, 5))
    P = []
    P.append((bg("map") + slap(board, .05) + slap(rods(320, 130, 4, RED), .3) + slap(rods(440, 130, 3, BLK), .5)
              + pup(80, 200, **lh, arm=-55, mouth="smile") + expl("point", "smile"),
              "紙地圖上一塊算板，左邊擺紅色算籌，右邊擺黑色算籌；劉徽紙偶指著它們",
              [("nar", "西元 263 年，劉徽替《九章算術》寫注，寫到〈方程〉卷的「正負術」。"),
               ("劉徽", "得到的記成正，失去的記成負。正的用紅籌，負的用黑籌。"),
               ("exp", "那時候還沒有算盤，算數就是在桌上擺小棍子。")]))
    P.append((bg("desk") + slap(rods(150, 140, 3, RED, 18, 70), .1) + slap(zh(170, 250, "正三", 22, RED), .2)
              + slap(rods(400, 140, 3, BLK, 18, 70), .35) + slap(zh(420, 250, "負三", 22, BLK), .45)
              + slap(label(310, 340, "數一樣，顏色相反", -2, "#F6E7B0"), .7) + expl("think", "flat"),
              "方格紙上左邊三根紅籌寫「正三」，右邊三根黑籌寫「負三」",
              [("劉徽", "數一樣多，意思卻相反，所以要用兩種顏色分開。"),
               ("exp", "同一個 3，一個是賺、一個是虧。顏色就是那個「−」號。")]))
    hand = '<g filter="url(#cm-cut)"><path d="M470 70 q30 -10 50 10 l-6 40 q-26 6 -44 -10 Z" fill="#E8BE96"/></g>'
    P.append((bg("desk") + slap(rods(130, 160, 14, RED, 14, 60), .1) + slap(rods(400, 150, 3, BLK, 18, 60, -12), .35) + slap(label(430, 110, "拿走", -6, "#F6E7B0"), .5)
              + pup(470, 230, s=.8, **lh, arm=-140, mouth="o") + expl("stop", "angry"),
              "一排紅籌旁邊，有一隻手正要拿走三根黑籌",
              [("劉徽", "桌上有十四根紅籌。現在要「減去負三」，也就是拿走三根黑籌……"),
               ("exp", "先停。拿走一筆虧損，到底是多了還是少了？先別說。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **lh, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "14 −（−3）等於多少？在數線上，「減去 −3」是往左走還是往右走？下面第 1 站自己走走看。")]))
    section("g7a-ch1-number-line", "紅棍子和黑棍子", P, "七上1〈一條數線，兩把尺〉九章正負術")

# ───────── 七上2 拆開來看（埃拉托斯特尼篩法） ─────────
def g7a2s():
    era = dict(hat="laurel", coat="#EDE6D6", shirt="#3E6E9E", skin="#E3B48E")
    def grid(cross=(), x0=250, y0=80, c=34, upto=40):
        out = '<g filter="url(#cm-cut)"><rect x="%d" y="%d" width="%d" height="%d" fill="#FFFDF6"/></g>' % (x0-8, y0-8, c*8+16, c*5+16)
        for n in range(1, upto + 1):
            i = n - 1; x = x0 + (i % 8) * c + c / 2; y = y0 + (i // 8) * c + c * .7
            out += zh(x, y, str(n), 15, "#5A4630", 600, serif=False)
            if n in cross: out += line((x - 11, y - 12), (x + 11, y + 4), "#C23B33", 2.2)
        return out
    P = []
    P.append((bg("map") + slap(doc(330, 70, 200, 230, "亞歷山卓圖書館", 4, 7), .2) + pup(90, 210, **era, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上一份寫著「亞歷山卓圖書館」的文件，埃拉托斯特尼紙偶站在旁邊",
              [("nar", "兩千兩百多年前，埃及的亞歷山卓。"),
               ("埃拉托斯特尼", "我管圖書館，也研究地理、天文、詩……還有數。"),
               ("exp", "古書說他什麼都會、什麼都排第二，外號就叫「Beta」。")]))
    ev = [n for n in range(4, 41, 2)]
    P.append((bg("desk") + slap(grid(), .05) + slap(grid(ev), .4) + expl("think", "flat"),
              "方格紙上排著 1 到 40，2 以外的偶數都被紅筆劃掉",
              [("埃拉托斯特尼", "先把 2 留下，2 的倍數全部劃掉。"),
               ("exp", "劃掉的，都是「拆得開」的數。留下來的，有機會是質數。")]))
    th = [n for n in range(4, 41, 2)] + [n for n in range(9, 41, 6)]
    P.append((bg("desk") + grid(th) + pup(30, 250, s=.75, **era, arm=-30, mouth="o", sweat=True) + expl("stop", "angry"),
              "1 到 40 裡，2 和 3 的倍數都被劃掉了",
              [("埃拉托斯特尼", "再劃 3 的倍數，然後 5、7……要劃到什麼時候？"),
               ("exp", "先停。他其實不用一直劃下去。劃到哪裡就夠了？先別說。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **era, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "要找出 100 以內所有的質數，劃掉哪一個數的倍數之後，就可以停手了？下面第 1 站篩篩看。"),
               ("nar", "這個方法後來被叫做「篩法」，是尼科馬庫斯在書裡記下來的。")]))
    section("g7a-ch2-skeleton", "什麼都排第二的人", P, "七上2〈拆開來看〉埃拉托斯特尼篩法")

# ───────── 七上2 分母是單位（九章 約分術） ─────────
def g7a2f():
    ss = dict(SCHOLAR, coat="#7A4A3A")
    def bar(x, y, w, parts, shade, col="#E9C46A", h=40):
        out = f'<g filter="url(#cm-cut)"><rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#FFFDF6"/></g>'
        out += f'<rect x="{x}" y="{y}" width="{w*shade/parts:.1f}" height="{h}" fill="{col}"/>'
        out += "".join(f'<path d="M{x+w*i/parts:.1f} {y}v{h}" stroke="#5A4630" stroke-width="1.6"/>' for i in range(1, parts))
        return out + f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="none" stroke="#5A4630" stroke-width="2"/>'
    P = []
    field = '<g filter="url(#cm-cut)"><rect x="330" y="90" width="230" height="230" fill="#A9BF7A"/></g>' + "".join(f'<path d="M{330+i*46} 90V320" stroke="#7E9A55" stroke-width="2"/>' for i in range(1, 5))
    P.append((bg("map") + slap(field, .2) + slap(doc(390, 300, 160, 110, "方田", 3, 3), .45) + pup(90, 210, **ss, arm=-50) + expl("point", "smile"),
              "紙地圖上一塊被分成好幾條的田，旁邊一份寫著「方田」的文件",
              [("nar", "《九章算術》第一卷叫〈方田〉，量田、分田，到處都是分數。"),
               ("算師", "書上寫：「可半者半之。」分子分母能對半，就一起對半。"),
               ("exp", "這一招叫「約分術」，兩千年前就寫進書裡了。")]))
    P.append((bg("desk") + slap(bar(120, 140, 360, 6, 2), .1) + slap(zh(300, 220, "6 份拿 2 份", 20), .3)
              + slap(label(300, 300, "可半者半之", -3, "#F6E7B0"), .6) + expl("think", "flat"),
              "方格紙上一條長條分成 6 格，塗了 2 格",
              [("算師", "這塊地切成 6 份，分到 2 份。2 和 6 都能對半……"),
               ("exp", "對半以後，數字變小了。")]))
    P.append((bg("desk") + bar(120, 140, 360, 6, 2) + slap(zh(300, 250, "2/6 → 1/3", 30, "#C23B33", 800, serif=False), .3)
              + pup(470, 230, s=.8, **ss, arm=-140, mouth="o", sweat=True) + expl("stop", "angry"),
              "方格紙上那條長條下方寫著 2/6 變成 1/3",
              [("算師", "等等，數字變小，我分到的地是不是也變小了？"),
               ("exp", "先停。數字變小，那一塊地有沒有跟著變？先別說。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **ss, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "把 2/6 約成 1/3，塗色的那一段會變長、變短，還是一樣長？下面第 1 站切切看。")]))
    section("g7a-ch2-fraction-unit", "可半者半之", P, "七上2〈分母是單位〉九章約分術")

# ───────── 七上2 把數線捲起來（孫子算經 物不知數） ─────────
def g7a2m():
    ss = dict(SCHOLAR, coat="#4A5A7A")
    def soldiers(x0, y0, n, per, c=26):
        out = ""
        for i in range(n):
            x = x0 + (i % per) * c; y = y0 + (i // per) * c
            out += f'<circle cx="{x}" cy="{y}" r="8" fill="#7A4A2E"/><rect x="{x-6}" y="{y+6}" width="12" height="10" rx="3" fill="#5A6A4A"/>'
        return f'<g filter="url(#cm-cut)">{out}</g>'
    P = []
    P.append((bg("map") + slap(doc(360, 70, 190, 230, "孫子算經", 5, 7), .2) + pup(90, 210, **ss, arm=-55) + expl("point", "smile"),
              "紙地圖上一本《孫子算經》，算師紙偶站在旁邊",
              [("nar", "一千五百多年前的《孫子算經》，有一題叫「物不知數」。"),
               ("算師", "有一堆東西，三個三個數剩二，五個五個數剩三，七個七個數剩二。一共多少？"),
               ("exp", "這本書的作者不知道是誰，和寫兵法的孫子不是同一個人。")]))
    P.append((bg("desk") + slap(soldiers(140, 120, 23, 5), .2) + slap(label(440, 330, "五個五個數，剩三", -3, "#F6E7B0"), .6) + expl("think", "flat"),
              "方格紙上一群小兵排成每列五個，最後一列剩三個",
              [("算師", "只看除完剩下多少，就能推回原來是多少。"),
               ("exp", "後來有人把這題說成「韓信點兵」。那是後人編上去的，書裡沒有韓信。")]))
    clock = '<g filter="url(#cm-cut)"><circle cx="300" cy="230" r="130" fill="#FFFDF6"/></g><circle cx="300" cy="230" r="130" fill="none" stroke="#2B2621" stroke-width="2.4"/>'
    for k in range(5):
        a = -math.pi / 2 + 2 * math.pi * k / 5
        clock += dot((300 + 130 * math.cos(a), 230 + 130 * math.sin(a)), 6, "#3E6E9E") + zh(300 + 160 * math.cos(a), 236 + 160 * math.sin(a), str(k), 20, "#3E6E9E", 700, serif=False)
    P.append((bg("desk") + slap(clock, .1) + pup(470, 230, s=.8, **ss, arm=-140, mouth="o", sweat=True) + expl("stop", "angry"),
              "方格紙上一個圓圈，圈上平均標了 0、1、2、3、4 五個點",
              [("算師", "如果往回數，數到負的那一邊，剩下的又是多少？"),
               ("exp", "先停。把數線捲成一圈再想，先別算。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **ss, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "−7 除以 5，餘數是多少？在 mod 5 的圈上，−7 會和哪些數落在同一個位置？下面第 1 站捲捲看。")]))
    section("g7a-ch2-modular", "數不清的那一堆", P, "七上2〈把數線捲起來〉孫子算經 物不知數")

# ───────── 八上1 把十換成 x（萊布尼茲二進位） ─────────
def g8a1():
    lei = dict(hat=None, wig=True, coat="#5A3A5A", hair="#3A2A22")
    def hexa(x, y, bits, w=70):
        out = ""
        for i, b in enumerate(bits):
            yy = y + i * 16
            out += (f'<rect x="{x}" y="{yy}" width="{w}" height="9" fill="#2B2621"/>' if b else
                    f'<rect x="{x}" y="{yy}" width="{w*.42:.0f}" height="9" fill="#2B2621"/><rect x="{x+w*.58:.0f}" y="{yy}" width="{w*.42:.0f}" height="9" fill="#2B2621"/>')
        return out
    P = []
    P.append((bg("map") + slap(doc(340, 60, 220, 250, "二進位算術的說明", 4, 8), .2) + pup(90, 210, **lei, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上一份標題為「二進位算術的說明」的論文，萊布尼茲紙偶站在旁邊",
              [("nar", "1703 年，德國的萊布尼茲發表了一篇論文。"),
               ("萊布尼茲", "所有的數，都只用 0 和 1 寫。"),
               ("exp", "他也是發明微積分的兩個人之一。這一篇，講的卻是最簡單的數字。")]))
    letter = doc(330, 70, 230, 260, "來自中國的信", -4, 0, "#EFE3C6", hexa(370, 120, [1, 1, 1, 0, 0, 0]) + hexa(470, 120, [0, 1, 0, 1, 1, 0]))
    P.append((bg("map") + slap(letter, .2) + pup(80, 210, **lei, arm=-40, mouth="o") + expl("wow", "o"),
              "一封來自中國的信，上面畫著由長短橫線組成的卦",
              [("萊布尼茲", "在中國的傳教士寄給我伏羲的卦圖。長的一條像 1，斷開的像 0！"),
               ("exp", "他把這件事也寫進了論文裡。")]))
    digits = "".join(slap(f'<g filter="url(#cm-cut)"><rect x="{110+i*110}" y="120" width="90" height="110" rx="6" fill="#FFFDF6"/></g>' + zh(155 + i * 110, 200, d, 64, "#2B2621", 800, serif=False), .1 + i * .1) for i, d in enumerate("3742"))
    places = "".join(zh(155 + i * 110, 270, t, 18, "#3E6E9E", 700, serif=False) for i, t in enumerate(["×1000", "×100", "×10", "×1"]))
    P.append((bg("desk") + digits + slap(places, .5) + pup(500, 230, s=.75, **lei, arm=-140, mouth="smile") + expl("stop", "angry"),
              "方格紙上四張卡片寫著 3、7、4、2，下面標著每一位乘多少",
              [("萊布尼茲", "每一格的數字不動，只是把「十」換成「二」……"),
               ("exp", "先停。換掉以後，這串數字變成多少？先別算。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **lei, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "3742 的係數 3、7、4、2 都不動，只把 10 換成 2，會變成哪個數？下面第 1 站換換看。")]))
    section("g8a-ch1-polynomial", "只用 0 和 1", P, "八上1〈把十換成 x〉萊布尼茲二進位")

# ───────── 七下2 一個數不夠（笛卡兒與蒼蠅，傳說） ─────────
def g7b2():
    des = dict(hat=None, wig=True, coat="#2E2E36", hair="#2A2420")
    fly = lambda x, y, s=1: (f'<g transform="translate({x} {y}) scale({s})"><ellipse cx="0" cy="0" rx="9" ry="6" fill="#2B2621"/>'
                            f'<ellipse cx="-6" cy="-7" rx="7" ry="4" fill="#BFD3DA" opacity=".8"/><ellipse cx="6" cy="-7" rx="7" ry="4" fill="#BFD3DA" opacity=".8"/></g>')
    ceil = '<g filter="url(#cm-cut)"><rect x="60" y="60" width="500" height="300" fill="#F4EEE0"/></g>' + "".join(f'<path d="M{60+i*50} 60V360" stroke="#D8CDB4" stroke-width="2"/>' for i in range(1, 10)) + "".join(f'<path d="M60 {60+j*50}H560" stroke="#D8CDB4" stroke-width="2"/>' for j in range(1, 6))
    bed = '<g filter="url(#cm-cut)"><rect x="300" y="300" width="270" height="70" rx="10" fill="#B07A45"/><rect x="320" y="270" width="230" height="40" rx="12" fill="#EFE6CF"/></g>'
    P = []
    P.append((bg("map") + slap(bed, .15) + slap(fly(440, 140), .4) + pup(90, 210, **des, arm=-40, mouth="o") + expl("point", "smile"),
              "紙地圖上一張床，床上方有一隻蒼蠅，笛卡兒紙偶站在旁邊看著",
              [("nar", "1630 年代，法國人笛卡兒寫了一本《幾何學》。"),
               ("笛卡兒", "據說我喜歡賴床。躺著躺著，看見天花板上有一隻蒼蠅……"),
               ("exp", "這個「蒼蠅故事」流傳很廣，可是找不到可靠的出處，大概是後人編的。")]))
    P.append((bg("desk") + slap(ceil, .05) + slap(fly(310, 210), .4) + expl("think", "flat"),
              "天花板被畫成一格一格，蒼蠅停在其中一格",
              [("笛卡兒", "要告訴別人蒼蠅停在哪裡，說「離牆 5 格」夠不夠？"),
               ("exp", "天花板是一整片平面，只報一個數，對方找得到嗎？")]))
    pair = slap(label(200, 160, "（3, 5）", -4, "#F6E7B0", size=26), .2) + slap(label(420, 160, "（5, 3）", 5, "#F6E7B0", size=26), .4) + slap(zh(310, 260, "＝？", 44, "#C23B33", 800, serif=False), .6)
    P.append((bg("desk") + pair + pup(60, 236, s=.8, **des, arm=-20, mouth="o", sweat=True) + expl("stop", "angry"),
              "兩張紙條分別寫著 (3, 5) 和 (5, 3)，中間一個大大的等號問號",
              [("笛卡兒", "那就報兩個數。可是兩個數換個順序呢？"),
               ("exp", "先停。換了順序，是同一隻蒼蠅嗎？先別說。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **des, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "(3, 5) 和 (5, 3) 是同一格嗎？下面第 1 站點點看。")]))
    section("g7b-ch2-coordinates", "天花板上的蒼蠅", P, "七下2〈一個數不夠〉笛卡兒與蒼蠅（傳說）")

# ───────── 七下3 換一個基準看（南丁格爾） ─────────
def g7b3():
    nig = dict(hat="nurse", coat="#2E3A4E", shirt="#FBF8F0")
    lamp = '<g filter="url(#cm-cut)"><path d="M0 0 l-10 26 h20 Z" fill="#C9A24A"/><circle cx="0" cy="12" r="7" fill="#F6E7B0"/></g>'
    beds = "".join(f'<g filter="url(#cm-cut)"><rect x="{300+(i%3)*90}" y="{120+(i//3)*110}" width="70" height="36" rx="6" fill="#EFE6CF"/><rect x="{300+(i%3)*90}" y="{150+(i//3)*110}" width="70" height="10" fill="#8A6A40"/></g>' for i in range(6))
    P = []
    P.append((bg("map") + slap(beds, .15) + pup(90, 210, **nig, arm=-35, mouth="flat", hold=f'<g transform="translate(36 -6)">{lamp}</g>') + expl("point", "flat"),
              "紙地圖上一排排病床，南丁格爾紙偶手上提著一盞燈",
              [("nar", "1850 年代，英國護理師南丁格爾在戰地醫院照顧傷兵。"),
               ("南丁格爾", "每天晚上我提著燈巡病房。死在這裡的人，很多不是因為受傷，而是生病。"),
               ("exp", "大家記得她是「提燈天使」，卻常忘了她也很會算數。")]))
    book = doc(330, 70, 220, 250, "死亡人數紀錄", 3, 7)
    P.append((bg("desk") + slap(book, .1) + pup(80, 220, s=.85, **nig, arm=-60, mouth="o") + expl("think", "flat"),
              "方格紙上一本死亡人數紀錄簿",
              [("南丁格爾", "我把每個月死了多少人、住了多少人，一筆一筆記下來。"),
               ("exp", "她後來把這些數字畫成一張圖，說服了政府改善醫院的衛生。")]))
    up = slap(label(200, 150, "這個月死的人：變少了", -3, "#F6E7B0", size=18), .2) + slap(zh(200, 260, "↓", 60, "#3E6E9E", 800, serif=False), .3)
    q = slap(label(440, 150, "比例呢？", 4, "#F6E7B0", size=20), .5) + slap(zh(440, 260, "？", 60, "#C23B33", 800, serif=False), .6)
    P.append((bg("desk") + up + q + expl("stop", "angry"),
              "左邊寫著「這個月死的人變少了」和向下箭頭，右邊寫著「比例呢？」和一個問號",
              [("南丁格爾", "有人說：這個月死的人變少了，醫院比較安全了。"),
               ("exp", "先停。人數變少，比例就一定變低嗎？先別說。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **nig, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "某所國中拿 C 的人數變多了，拿 C 的比例一定也變高嗎？下面第 1 站算算看。")]))
    section("g7b-ch3-ratio", "提燈的人也會算數", P, "七下3〈換一個基準看〉南丁格爾")

# ───────── 七下4 答案是一整段（金門市場的桿秤） ─────────
def g7b4():
    ama = dict(hat="bun", coat="#7A3A4A", shirt="#F4EFE2", skin="#E3B48E")
    def steelyard(tilt):
        return (f'<g transform="rotate({tilt} 420 140)"><g filter="url(#cm-cut)"><rect x="300" y="134" width="260" height="10" rx="4" fill="#8A5A30"/></g>'
                '<path d="M340 144 v60" stroke="#5A4630" stroke-width="2"/><path d="M310 204 h60 l-8 14 h-44 Z" fill="#C9A24A"/>'
                '<path d="M500 144 v40" stroke="#5A4630" stroke-width="2"/><g filter="url(#cm-cut)"><rect x="488" y="184" width="24" height="26" rx="4" fill="#3B3B40"/></g></g>'
                '<path d="M420 140 v-40" stroke="#5A4630" stroke-width="2"/>')
    candy = '<g filter="url(#cm-cut)">' + "".join(f'<rect x="{318+i*12}" y="196" width="10" height="10" rx="2" fill="#D6B97A"/>' for i in range(3)) + '</g>'
    P = []
    P.append((bg("map") + slap(steelyard(0), .15) + slap(candy, .3) + slap(label(430, 300, "貢糖　秤斤賣", -3, "#F6E7B0"), .5)
              + pup(90, 210, **ama, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上一支傳統桿秤，秤盤裡放著貢糖；阿嬤紙偶站在旁邊",
              [("nar", "金門的傳統市場，有些攤子還在用桿秤。"),
               ("阿嬤", "貢糖放這邊的盤子，秤砣往那邊推，秤桿平了，就知道多重。"),
               ("exp", "這種秤用了幾百年，靠的就是一根棍子平不平。")]))
    P.append((bg("desk") + slap(steelyard(-8), .1) + slap(candy, .2) + pup(80, 220, s=.85, **ama, arm=-60, mouth="o") + expl("think", "flat"),
              "桿秤往放貢糖的那一邊翹起來",
              [("阿嬤", "糖放得多，這邊就沉下去；放得少，那邊就翹起來。"),
               ("exp", "秤桿只有三種樣子：這邊沉、那邊沉、剛好平。")]))
    pan = ('<g filter="url(#cm-cut)"><rect x="150" y="260" width="320" height="12" fill="#8A5A30"/><path d="M310 272 l-20 60 h40 Z" fill="#5A4630"/></g>'
           + "".join(f'<circle cx="{190+i*36}" cy="244" r="16" fill="#3E6E9E"/>' for i in range(3)) + zh(300, 236, "+20 g", 16, "#3E6E9E", 700, serif=False)
           + '<g filter="url(#cm-cut)"><rect x="400" y="222" width="50" height="38" fill="#3B3B40"/></g>' + zh(425, 248, "100 g", 14, "#FBF8F0", 700, serif=False))
    P.append((bg("desk") + slap(pan, .1) + pup(500, 230, s=.75, **ama, arm=-140, mouth="o", sweat=True) + expl("stop", "angry"),
              "天平左邊三顆藍球加 20 公克，右邊是 100 公克砝碼",
              [("阿嬤", "那一顆球要多重，這支秤才會往右邊沉？"),
               ("exp", "先停。答案是一個數，還是好多個數？先別說。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **ama, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "一顆球多重時，天平會往右邊沉？答案是一個數，還是一整段？下面第 1 站秤秤看。")]))
    section("g7b-ch4-inequality", "阿嬤的桿秤", P, "七下4〈答案是一整段〉金門市場的桿秤（在地）")

# ───────── 七下5 誰能代表大家（普萊費爾發明圓形圖） ─────────
def g7b5():
    pla = dict(hat="top", coat="#4A3A2E", shirt="#F4EFE2", hair="#8A6A40")
    def pie(cx, cy, r, fr, cols):
        out, a0 = "", -math.pi / 2
        for f, c in zip(fr, cols):
            a1 = a0 + 2 * math.pi * f
            x0, y0, x1, y1 = cx + r * math.cos(a0), cy + r * math.sin(a0), cx + r * math.cos(a1), cy + r * math.sin(a1)
            out += f'<path d="M{cx} {cy} L{x0:.1f} {y0:.1f} A{r} {r} 0 {1 if f > .5 else 0} 1 {x1:.1f} {y1:.1f} Z" fill="{c}" stroke="#FBF8F0" stroke-width="2"/>'
            a0 = a1
        return f'<g filter="url(#cm-cut)">{out}</g>'
    P = []
    P.append((bg("map") + slap(doc(340, 70, 210, 240, "統計概要", 4, 7), .2) + pup(90, 210, **pla, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上一份寫著「統計概要」的文件，普萊費爾紙偶站在旁邊",
              [("nar", "1801 年，英國的普萊費爾出了一本《統計概要》。"),
               ("普萊費爾", "一大堆數字，讀的人記不住。我把它們畫成圖！"),
               ("exp", "長條圖和折線圖，也是他早十幾年先畫出來的。")]))
    P.append((bg("desk") + slap(pie(320, 220, 140, [.45, .3, .25], ["#C8553D", "#3E6E9E", "#E9C46A"]), .2) + expl("wow", "o"),
              "方格紙上一個切成三塊的圓",
              [("普萊費爾", "把一個圓切開，每一塊就是「占多少」。三塊拼起來，剛好一整圈。"),
               ("exp", "這是目前知道最早的圓形圖之一。")]))
    votes = slap(label(330, 110, "喜歡的運動（可以複選）", -2, "#F6E7B0", size=18), .1) + slap(pie(330, 260, 110, [.4, .35, .25], ["#C8553D", "#3E6E9E", "#E9C46A"]), .3) + slap(zh(330, 270, "？", 70, "#FBF8F0", 800, serif=False), .5)
    P.append((bg("desk") + votes + pup(40, 236, s=.8, **pla, arm=-20, mouth="o", sweat=True) + expl("stop", "angry"),
              "一張寫著「喜歡的運動（可以複選）」的紙條，下面的圓形圖中間打了一個問號",
              [("普萊費爾", "如果一個人可以選好幾樣呢？"),
               ("exp", "先停。每一塊還拼得回剛好一整圈嗎？先別說。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **pla, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "「喜歡的運動」可以複選，這種資料能畫成圓形圖嗎？下面第 1 站畫畫看。")]))
    section("g7b-ch5-statistics", "把數字切成一個圓", P, "七下5〈誰能代表大家〉普萊費爾發明圓形圖")

# ───────── 七下6 正對著看（從水頭聚落走到海邊） ─────────
def g7b6():
    kid = dict(hat="cap", coat="#3E6E9E", shirt="#F4EFE2")
    house = lambda x, y: (f'<g filter="url(#cm-cut)"><rect x="{x}" y="{y}" width="44" height="30" fill="#C8553D"/>'
                          f'<path d="M{x-6} {y} Q{x+22} {y-18} {x+50} {y} Z" fill="#8A3A2E"/></g>'
                          f'<path d="M{x-6} {y} q-6 -10 -2 -14 M{x+50} {y} q6 -10 2 -14" stroke="#8A3A2E" stroke-width="3" fill="none"/>')
    sea = '<g filter="url(#cm-cut)"><path d="M10 330 Q160 316 310 330 T610 326 V450 H10 Z" fill="#9FB8C0"/></g>'
    village = house(200, 130) + house(260, 150) + house(320, 126)
    P = []
    P.append((bg("map") + slap(sea, .05) + slap(village, .25) + pup(70, 150, **kid, arm=-40, mouth="smile") + expl("point", "smile"),
              "紙地圖上方是紅磚燕尾的古厝聚落，下方是一整條海岸線",
              [("nar", "金門的水頭聚落，紅磚古厝離海很近。"),
               ("小明", "放學了，我要從家裡走到海邊看夕陽，越快越好。"),
               ("exp", "海岸線長長一整條，走到哪一點都算到海邊。")]))
    P0 = (290, 170)
    paths = "".join(line(P0, (x, 330), c, 2.6, "7 6") for x, c in ((120, "#C23B33"), (210, "#C8553D"), (420, "#3E6E9E"), (520, "#7A4A2E")))
    P.append((bg("map") + sea + village + slap(paths, .3) + slap(dot(P0, 7, "#2B2621"), .1) + expl("think", "flat"),
              "從古厝畫出好幾條虛線，分別通到海岸線上不同的點",
              [("小明", "往左斜、往右斜、直直走……每一條都能到海邊。"),
               ("exp", "路有無限多條，到底哪一條最短？")]))
    figure = line((60, 340), (580, 340), "#2B2621", 3) + dot((300, 140), 7) + zh(300, 120, "P", 22, "#2B2621", 800, serif=False) + zh(560, 370, "L", 22, "#2B2621", 800, serif=False)
    P.append((bg("desk") + slap(figure, .1) + pup(40, 90, s=.75, **kid, arm=-20, mouth="o") + expl("stop", "angry"),
              "方格紙上把古厝畫成點 P，海岸線畫成直線 L",
              [("小明", "把家當成一個點 P，海岸線當成一條直線 L……"),
               ("exp", "先停。用看的很容易猜，但為什麼是那一條？先別說。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **kid, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "從 P 走到直線 L 上，走哪一條路最短？下面第 1 站拉拉看。")]))
    section("g7b-ch6-geometry", "走到海邊最近的路", P, "七下6〈正對著看〉從水頭聚落走到海邊（在地）")

def tablet(x, y, w=200, h=150, rot=-3, rows=5):
    marks = ""
    for r in range(rows):
        for c in range(7):
            if (r * 7 + c) % 3 == 2: continue
            xx, yy = x + 22 + c * (w - 40) / 6, y + 26 + r * (h - 40) / max(rows - 1, 1)
            marks += f'<path d="M{xx-6:.0f} {yy-5:.0f} l6 5 l-6 5 M{xx:.0f} {yy:.0f} h8" stroke="#7A5A3A" stroke-width="2.2" fill="none"/>'
    return (f'<g transform="rotate({rot} {x+w/2} {y+h/2})"><g filter="url(#cm-cut)"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="18" fill="#C9A77A"/></g>{marks}</g>')

# ───────── 八上1-1 不要乘，用數的（賈憲三角） ─────────
def g8a11():
    yh = dict(SCHOLAR, coat="#5A4A7A")
    rows = [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1]]
    tri = ""
    for r, row in enumerate(rows):
        for c, v in enumerate(row):
            x = 310 + (c - r / 2) * 56; y = 100 + r * 56
            tri += f'<g filter="url(#cm-cut)"><circle cx="{x:.0f}" cy="{y}" r="21" fill="#FFFDF6"/></g>' + zh(x, y + 8, str(v), 22, "#2B2621", 700, serif=False)
    for c in range(5):
        x = 310 + (c - 2) * 56; y = 100 + 4 * 56
        tri += f'<g filter="url(#cm-cut)"><circle cx="{x:.0f}" cy="{y}" r="21" fill="#F6E7B0"/></g>' + zh(x, y + 8, "?", 22, "#C23B33", 800, serif=False)
    P = []
    P.append((bg("map") + slap(doc(350, 70, 200, 230, "詳解九章算法", 4, 7), .2) + pup(90, 210, **yh, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上一本《詳解九章算法》，楊輝紙偶站在旁邊",
              [("nar", "1261 年，南宋的楊輝寫了《詳解九章算法》。"),
               ("楊輝", "書裡有一張圖，是兩百年前北宋的賈憲畫的，我把它收進來了。"),
               ("exp", "歐洲的巴斯卡也畫過同一張圖，但比賈憲晚了大約六百年。")]))
    P.append((bg("desk") + slap(tri, .2) + expl("wow", "o"),
              "方格紙上排成三角形的數字 1、1 1、1 2 1、1 3 3 1，最下面一排全是問號",
              [("楊輝", "每一個數，都是上面兩個數加起來。"),
               ("exp", "最下面那一排先蓋起來。")]))
    P.append((bg("desk") + tri + pup(470, 230, s=.75, **yh, arm=-140, mouth="o") + expl("stop", "angry"),
              "同一個數字三角形，楊輝紙偶指著它",
              [("楊輝", "賈憲拿它來開方。可是這些數，到底在數什麼？"),
               ("exp", "先停。不要背規則，想想它在「數」什麼東西。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **yh, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "(a＋b)⁴ 乘開但不合併，一共有幾項？寫成兩個 a、兩個 b 的有幾項？下面第 1 站數數看。")]))
    section("g8a-s1-1-binomial", "比巴斯卡早六百年的三角形", P, "八上1-1〈不要乘，用數的〉賈憲三角")

# ───────── 八上2 把面積翻回邊長（九章 開方術） ─────────
def g8a2():
    ss = dict(SCHOLAR, coat="#6A5A3A")
    field = '<g filter="url(#cm-cut)"><rect x="330" y="90" width="220" height="220" fill="#A9BF7A"/></g>' + zh(440, 210, "面積", 28, "#3E4A2A", 800, serif=False)
    P = []
    P.append((bg("map") + slap(field, .2) + pup(90, 210, **ss, arm=-50) + expl("point", "smile"),
              "紙地圖上一塊正方形的田，中間寫著「面積」",
              [("nar", "《九章算術》第四卷〈少廣〉，教的是「開方術」。"),
               ("算師", "有一塊正方形的田，面積五萬五千二百二十五步。邊長多少？"),
               ("exp", "知道邊長求面積很簡單；倒過來，從面積找回邊長，就叫「開方」。")]))
    sq = '<g filter="url(#cm-cut)"><rect x="150" y="110" width="170" height="170" fill="#E9C46A"/></g>' + zh(235, 205, "？²", 30, "#5A4630", 800, serif=False)
    arrow = zh(390, 205, "→", 48, "#3E6E9E", 800, serif=False) + slap(label(500, 200, "邊長是多少？", 3, "#F6E7B0", size=18), .5)
    P.append((bg("desk") + slap(sq, .1) + slap(arrow, .3) + expl("think", "flat"),
              "方格紙上一個正方形，旁邊箭頭指向「邊長是多少？」",
              [("算師", "平方是把邊長變成面積；開方是把面積翻回邊長。"),
               ("exp", "一去一回，聽起來會回到原點。")]))
    neg = slap(label(180, 150, "−35", -4, "#F6E7B0", size=30), .1) + slap(zh(300, 160, "→ 平方 →", 22, "#3E6E9E", 700, serif=False), .3) + slap(zh(420, 160, "→ 開方 →", 22, "#3E6E9E", 700, serif=False), .5) + slap(zh(530, 165, "？", 40, "#C23B33", 800, serif=False), .7)
    P.append((bg("desk") + neg + pup(40, 236, s=.8, **ss, arm=-20, mouth="o", sweat=True) + expl("stop", "angry"),
              "紙條寫著 −35，箭頭經過「平方」「開方」，最後是一個問號",
              [("算師", "可是田的邊長都是正的。如果一開始那個數是負的呢？"),
               ("exp", "先停。先平方、再開方，一定回得去嗎？先別說。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **ss, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "a ＝ −35 時，先平方、再開方，會回到 −35 嗎？下面第 1 站試試看。")]))
    section("g8a-ch2-sqrt-pythagoras", "從面積走回邊長", P, "八上2〈把面積翻回邊長〉九章開方術", first="lab-abs")

# ───────── 八上3 拆成乘法才看得見（巴比倫泥板：已知和與積） ─────────
def g8a3():
    scr = dict(hat="turban", coat="#8A6A3A", shirt="#EFE6CF", skin="#C99A6E")
    P = []
    P.append((bg("map") + slap(tablet(340, 90, 220, 170), .2) + pup(90, 210, **scr, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上一塊刻滿楔形記號的泥板，書吏紙偶站在旁邊",
              [("nar", "將近四千年前，美索不達米亞。學寫字的書吏，在泥板上練習算數。"),
               ("書吏", "老師出題：一塊長方形的地，長加寬是多少，長乘寬又是多少。長和寬各是多少？"),
               ("exp", "這種題目在古巴比倫的泥板上出現過好多次。")]))
    rect = ('<g filter="url(#cm-cut)"><rect x="150" y="120" width="280" height="160" fill="#E9C46A"/></g>'
            + zh(290, 310, "長 ？", 20, "#5A4630", 700, serif=False) + zh(460, 210, "寬 ？", 20, "#5A4630", 700, serif=False)
            + zh(290, 210, "長 × 寬 ＝ 知道", 18, "#5A4630", 700, serif=False))
    P.append((bg("desk") + slap(rect, .2) + slap(label(300, 370, "長 ＋ 寬 ＝ 知道", -2, "#F6E7B0", size=18), .5) + expl("think", "flat"),
              "方格紙上一個長方形，長和寬都是問號，旁邊寫著「長加寬知道、長乘寬知道」",
              [("書吏", "只知道兩個數的「和」跟「積」……"),
               ("exp", "不知道兩個數是什麼，卻知道它們加起來、乘起來是多少。")]))
    P.append((bg("desk") + slap(tablet(200, 110, 240, 180, 4), .1) + pup(480, 230, s=.75, **scr, arm=-140, mouth="o", sweat=True) + expl("stop", "angry"),
              "書吏對著泥板發愁",
              [("書吏", "和跟積知道了，那兩個數就決定了嗎？"),
               ("exp", "先停。要怎麼從和跟積，把兩個數找出來？先別算。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **scr, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "x² ＋ 7x ＋ 12 要拆成 (x ＋ p)(x ＋ q)：p 和 q 要滿足哪兩個條件？是哪兩個數？下面第 1 站拆拆看。")]))
    section("g8a-ch3-factoring", "泥板上的長和寬", P, "八上3〈拆成乘法才看得見〉巴比倫泥板")

# ───────── 八上3 係數才是主角（伽利略與三顆骰子） ─────────
def g8a3g1():
    gal = dict(hat=None, coat="#5A3A2E", shirt="#EFE6CF", hair="#8A6A4A")
    def die(x, y, n, rot=0, s=46):
        pip = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(-1, -1), (1, -1), (-1, 1), (1, 1)],
               5: [(-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)], 6: [(-1, -1), (1, -1), (-1, 0), (1, 0), (-1, 1), (1, 1)]}[n]
        d = "".join(f'<circle cx="{x+px*s*.28:.0f}" cy="{y+py*s*.28:.0f}" r="{s*.08:.1f}" fill="#2B2621"/>' for px, py in pip)
        return f'<g transform="rotate({rot} {x} {y})"><g filter="url(#cm-cut)"><rect x="{x-s/2}" y="{y-s/2}" width="{s}" height="{s}" rx="8" fill="#FFFDF6"/></g>{d}</g>'
    P = []
    P.append((bg("map") + slap(die(380, 150, 3, -10) + die(450, 170, 3, 8) + die(410, 230, 4, 4), .2) + pup(90, 210, **gal, arm=-50, mouth="o") + expl("point", "smile"),
              "紙地圖上三顆骰子，伽利略紙偶看著它們",
              [("nar", "四百多年前的義大利，有人拿一個問題去問伽利略。"),
               ("伽利略", "三顆骰子，點數加起來是 9 和 10，湊法一樣多。為什麼賭徒說 10 比較常出現？"),
               ("exp", "伽利略後來寫了一篇短文回答這件事。")]))
    combos = slap(label(200, 120, "9 ＝ 3＋3＋3", -3, "#F6E7B0", size=18), .1) + slap(label(200, 180, "9 ＝ 1＋4＋4", 2, "#F6E7B0", size=18), .2) + slap(label(200, 240, "……", -1, "#F6E7B0", size=18), .3) \
        + slap(label(440, 120, "10 ＝ 3＋3＋4", 3, "#F6E7B0", size=18), .4) + slap(label(440, 180, "10 ＝ 2＋4＋4", -2, "#F6E7B0", size=18), .5) + slap(label(440, 240, "……", 1, "#F6E7B0", size=18), .6)
    P.append((bg("desk") + combos + expl("think", "flat"),
              "兩欄紙條列出點數湊成 9 和湊成 10 的方法",
              [("伽利略", "只看「哪幾個點數」不夠。三顆骰子是三顆不同的骰子，順序也要算。"),
               ("exp", "一個一個列，很快就列到頭昏。")]))
    P.append((bg("desk") + slap(zh(310, 200, "(1 ＋ x ＋ x²)²", 38, "#3E6E9E", 800, serif=False), .2) + pup(40, 236, s=.8, **gal, arm=-20, mouth="o", sweat=True) + expl("stop", "angry"),
              "方格紙上寫著 (1 ＋ x ＋ x²)²",
              [("伽利略", "如果不一個一個列，有沒有辦法一次數完？"),
               ("exp", "先停。乘法也可以拿來「數」東西。先別算。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **gal, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "(1 ＋ x ＋ x²)² 乘開之後，x² 的係數是多少？它在數什麼？下面第 1 站乘乘看。")]))
    section("g8a-ch3-genfunc-1", "賭徒的骰子問題", P, "八上3〈係數才是主角〉伽利略與三顆骰子")

# ───────── 八上3 一直加下去（芝諾：阿基里斯追烏龜） ─────────
def g8a3g2():
    zen = dict(hat="laurel", coat="#EDE6D6", shirt="#7A4A3A", skin="#E3B48E")
    turtle = lambda x, y, s=1: f'<g transform="translate({x} {y}) scale({s})"><g filter="url(#cm-cut)"><ellipse cx="0" cy="0" rx="34" ry="20" fill="#6E8A5A"/><circle cx="38" cy="2" r="10" fill="#8AA070"/></g><circle cx="41" cy="0" r="2" fill="#2B2621"/></g>'
    track = line((60, 300), (580, 300), "#8A6A40", 3) + "".join(f'<path d="M{x} 292v16" stroke="#8A6A40" stroke-width="2"/>' for x in (100, 340, 460, 520, 550))
    P = []
    P.append((bg("map") + slap(track, .1) + slap(turtle(360, 270, .9), .3) + pup(60, 150, **zen, arm=-40, mouth="smile") + expl("point", "smile"),
              "紙地圖上一條跑道，烏龜在前面，芝諾紙偶站在起點",
              [("nar", "兩千四百多年前的希臘，芝諾出了一個怪題目，亞里斯多德把它記了下來。"),
               ("芝諾", "飛毛腿阿基里斯追一隻烏龜。烏龜先跑一段，阿基里斯永遠追不上。"),
               ("exp", "大家都知道追得上，可是芝諾的說法很難反駁。")]))
    hops = "".join(slap(f'<path d="M{a} 290 Q{(a+b)/2} {250-(b-a)/6:.0f} {b} 290" stroke="#C23B33" stroke-width="2.4" fill="none" stroke-dasharray="6 5"/>', .2 + i * .15) for i, (a, b) in enumerate(((100, 340), (340, 460), (460, 520), (520, 550))))
    P.append((bg("map") + track + turtle(560, 270, .7) + hops + expl("think", "flat"),
              "跑道上紅色虛線一段比一段短，越來越靠近烏龜",
              [("芝諾", "他跑到烏龜剛才的位置，烏龜又往前了一點；再跑過去，烏龜又往前一點……"),
               ("exp", "一段比一段短，可是有無限多段。加起來會不會無限大？")]))
    P.append((bg("desk") + slap(zh(310, 200, "1 ＋ ½ ＋ ¼ ＋ ⅛ ＋ ……", 34, "#3E6E9E", 800, serif=False), .2) + pup(40, 236, s=.8, **zen, arm=-20, mouth="o") + expl("stop", "angry"),
              "方格紙上寫著 1 ＋ ½ ＋ ¼ ＋ ⅛ ＋ ……",
              [("芝諾", "無限多段加起來……"),
               ("exp", "先停。先看一個有限的版本：乘開以後，中間那些項會怎樣？先別算。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **zen, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "(1 − x)(1 ＋ x ＋ x² ＋ x³ ＋ x⁴) 乘開之後，中間那些格子會剩下什麼？下面第 1 站乘乘看。")]))
    section("g8a-ch3-genfunc-2", "追不上的烏龜", P, "八上3〈一直加下去〉芝諾悖論")

# ───────── 八上4 變回你會解的樣子（花拉子米 補成正方形） ─────────
def g8a4():
    kh = dict(hat="turban", coat="#2E5A5A", shirt="#EFE6CF", skin="#C99A6E")
    P = []
    P.append((bg("map") + slap(doc(350, 70, 200, 230, "還原與對消", 4, 7), .2) + pup(90, 210, **kh, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上一本書《還原與對消》，花拉子米紙偶站在旁邊",
              [("nar", "西元 820 年前後，巴格達的「智慧宮」。"),
               ("花拉子米", "我寫了一本書，教大家用「還原」和「對消」解方程式。"),
               ("exp", "書名裡的 al-jabr（還原），後來變成英文的 algebra，代數。")]))
    sq = ('<g filter="url(#cm-cut)"><rect x="200" y="110" width="150" height="150" fill="#E9C46A"/></g>' + zh(275, 195, "x²", 30, "#5A4630", 800, serif=False)
          + '<g filter="url(#cm-cut)"><rect x="350" y="110" width="75" height="150" fill="#9FB8C0"/></g>' + zh(388, 195, "5x", 20, "#2B4A5A", 800, serif=False)
          + '<g filter="url(#cm-cut)"><rect x="200" y="260" width="150" height="75" fill="#9FB8C0"/></g>' + zh(275, 305, "5x", 20, "#2B4A5A", 800, serif=False)
          + '<rect x="350" y="260" width="75" height="75" fill="none" stroke="#C23B33" stroke-width="3" stroke-dasharray="7 5"/>' + zh(388, 305, "？", 26, "#C23B33", 800, serif=False))
    P.append((bg("desk") + slap(sq, .2) + expl("wow", "o"),
              "一個正方形 x² 加上兩條 5x 的長方形，右下角缺一塊虛線小正方形",
              [("花拉子米", "x² ＋ 10x ＝ 39。把 10x 切成兩條貼在正方形旁邊，缺一角，補起來就是大正方形。"),
               ("exp", "這招叫「配方」：把方程式變回會解的樣子。")]))
    wrong = slap(label(300, 140, "(x − 1)(x − 4) ＝ 4", -2, "#F6E7B0", size=24), .1) + slap(zh(300, 220, "↓", 40, "#2B2621", 800, serif=False), .2) + slap(label(300, 290, "x − 1 ＝ 4　或　x − 4 ＝ 4", 3, "#F6E7B0", size=20), .4)
    P.append((bg("desk") + wrong + expl("stop", "angry"),
              "紙條寫著 (x − 1)(x − 4) ＝ 4，箭頭往下變成「x − 1 ＝ 4 或 x − 4 ＝ 4」",
              [("花拉子米", "有個學生說，兩個東西乘起來是 4，就拆成其中一個是 4……"),
               ("exp", "先停。這樣拆，對嗎？先別說。")]))
    P.append((bg("desk") + qcard() + pup(60, 236, s=.9, **kh, arm=-30) + expl("down", "grin"),
              "一張寫著大問號的紙卡；解說員指向下方",
              [("exp", "(x − 1)(x − 4) ＝ 4，得到 x ＝ 5 或 x ＝ 8，這兩個答案對嗎？下面第 1 站代代看。")]))
    section("g8a-ch4-quadratic", "補上缺的那一角", P, "八上4〈變回你會解的樣子〉花拉子米")

def last(ch, text):
    return (bg("desk") + qcard() + pup(60, 236, s=.9, **ch, arm=-30) + expl("down", "grin"),
            "一張寫著大問號的紙卡；解說員指向下方", [("exp", text)])

# ───────── 八下1 規則才是數列（費馬數） ─────────
def g8b1():
    fer = dict(hat=None, wig=True, coat="#3A2E2A", hair="#4A3426")
    P = []
    P.append((bg("map") + slap(doc(350, 70, 200, 230, "給朋友的信", 4, 7), .2) + pup(90, 210, **fer, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上一封信，費馬紙偶站在旁邊",
              [("nar", "1640 年，法國的費馬在信裡寫下一個猜想。"),
               ("費馬", "2 的 1 次方、2 次方、4 次方、8 次方……再加 1，我相信每一個都是質數。"),
               ("exp", "費馬是律師，數學是他的業餘興趣，卻是史上最強的業餘數學家之一。")]))
    nums = "".join(slap(label(150 + (i % 3) * 170, 130 + (i // 3) * 110, t, (-4, 3, -2, 5, -3)[i], "#F6E7B0", size=20), .1 + i * .12)
                   for i, t in enumerate(["3 ✓", "5 ✓", "17 ✓", "257 ✓", "65537 ✓"]))
    P.append((bg("desk") + nums + expl("think", "flat"),
              "方格紙上五張紙條：3、5、17、257、65537，每一張都打了勾",
              [("費馬", "前五個我都檢查過，全是質數。"),
               ("exp", "下一個是 4294967297，十位數。那個年代沒有計算機。")]))
    P.append((bg("desk") + slap(label(310, 180, "4294967297", -3, "#F6E7B0", size=34), .2) + slap(zh(310, 280, "？", 60, "#C23B33", 800, serif=False), .4)
              + pup(40, 236, s=.8, **fer, arm=-20, mouth="o", sweat=True) + expl("stop", "angry"),
              "一張大紙條寫著 4294967297，下面一個問號",
              [("費馬", "前五個都對，第六個也一定對吧？"),
               ("exp", "先停。九十多年後，有個年輕人去算了這一個。結果先別說。")]))
    P.append(last(fer, "圓上取 n 個點兩兩連線，切出 1、2、4、8、16 塊。n ＝ 6 時，會是 32 塊嗎？下面第 1 站畫畫看。"))
    section("g8b-ch1-sequences", "前五個都對", P, "八下1〈規則才是數列〉費馬數")

# ───────── 八下1 裡面有一個小的自己（費波那契與盧卡斯） ─────────
def g8b1r():
    fib = dict(hat="beret", coat="#7A3A3A", shirt="#EFE6CF")
    rab = lambda x, y, s=1: f'<g transform="translate({x} {y}) scale({s})"><g filter="url(#cm-cut)"><ellipse cx="0" cy="0" rx="20" ry="14" fill="#E8E0D2"/><circle cx="16" cy="-10" r="9" fill="#E8E0D2"/><ellipse cx="14" cy="-26" rx="3.5" ry="10" fill="#E8E0D2"/><ellipse cx="21" cy="-25" rx="3.5" ry="10" fill="#E8E0D2"/></g><circle cx="19" cy="-11" r="1.6" fill="#2B2621"/></g>'
    P = []
    P.append((bg("map") + slap(doc(350, 70, 200, 230, "計算之書", 4, 7), .2) + slap(rab(470, 330), .4) + pup(90, 210, **fib, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上一本《計算之書》和一隻兔子，費波那契紙偶站在旁邊",
              [("nar", "1202 年，義大利比薩的費波那契寫了《計算之書》。"),
               ("費波那契", "一對兔子，每個月生一對小兔子，小兔子一個月後也開始生。一年後有幾對？"),
               ("exp", "這本書最大的貢獻，其實是把印度—阿拉伯數字帶進歐洲。兔子只是其中一題。")]))
    rows = "".join(slap("".join(rab(140 + k * 46, 110 + r * 70, .8) for k in range(n)) + zh(80, 116 + r * 70, str(n), 22, "#3E6E9E", 800, serif=False), .1 + r * .15)
                   for r, n in enumerate([1, 1, 2, 3, 5]))
    P.append((bg("desk") + rows + expl("think", "flat"),
              "方格紙上一排排兔子，數量是 1、1、2、3、5",
              [("費波那契", "每個月的對數，是前兩個月加起來。"),
               ("exp", "六百多年後，法國的盧卡斯替這串數取了名字，還換了一個開頭來玩。")]))
    two = slap(label(310, 140, "1, 1, 2, 3, 5, 8, ……", -2, "#F6E7B0", size=22), .2) + slap(label(310, 230, "2, 1, 3, 4, 7, 11, ……", 3, "#F6E7B0", size=22), .4)
    P.append((bg("desk") + two + pup(40, 236, s=.8, **fib, arm=-20, mouth="o") + expl("stop", "angry"),
              "兩張紙條：費氏數列和盧卡斯數列",
              [("費波那契", "規則一樣，只是開頭不同。"),
               ("exp", "先停。往後一直算，相鄰兩項的比，會走到同一個地方嗎？先別說。")]))
    P.append(last(fib, "費氏數列和盧卡斯數列，相鄰兩項的比值最後會停在同一個數嗎？下面第 1 站算算看。"))
    section("g8b-ch1-recursion", "一對兔子", P, "八下1〈裡面有一個小的自己〉費波那契與盧卡斯")

# ───────── 八下2 它不會改口（function 這個名字） ─────────
def g8b2():
    lei = dict(hat=None, wig=True, coat="#5A3A5A", hair="#3A2A22")
    P = []
    P.append((bg("map") + slap(label(450, 130, "functio", -4, "#F6E7B0", size=30), .2) + pup(90, 210, **lei, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上一張寫著拉丁文 functio 的紙條，萊布尼茲紙偶站在旁邊",
              [("nar", "1690 年代，萊布尼茲開始用 function 這個字。"),
               ("萊布尼茲", "曲線上會跟著點一起變的那些量，我叫它們 function。"),
               ("exp", "四十年後，歐拉寫出 f(x)。再過一百多年，清朝的李善蘭把它翻成「函數」。")]))
    machine = ('<g filter="url(#cm-cut)"><rect x="230" y="130" width="170" height="150" rx="14" fill="#9FB8C0"/></g>'
               + zh(315, 215, "f", 54, "#2B4A5A", 800, serif=False) + zh(160, 215, "3 →", 30, "#2B2621", 800, serif=False) + zh(470, 215, "→ ？", 30, "#2B2621", 800, serif=False))
    P.append((bg("desk") + slap(machine, .2) + expl("think", "flat"),
              "方格紙上一台寫著 f 的機器，左邊餵進 3，右邊出來一個問號",
              [("萊布尼茲", "後來大家把它想成一台機器：餵一個進去，吐一個出來。"),
               ("exp", "可是「一台機器」這個說法，到底要遵守什麼規矩？")]))
    odd = slap(label(180, 140, "餵 0 給 1 ÷ x", -4, "#F6E7B0", size=20), .2) + slap(label(440, 140, "吐出來的不是數字", 4, "#F6E7B0", size=20), .4) + slap(zh(310, 270, "也算嗎？", 34, "#C23B33", 800, serif=False), .6)
    P.append((bg("desk") + odd + pup(40, 236, s=.8, **lei, arm=-20, mouth="o", sweat=True) + expl("stop", "angry"),
              "兩張紙條：「餵 0 給 1 ÷ x」「吐出來的不是數字」，下面寫著「也算嗎？」",
              [("萊布尼茲", "有些機器怪怪的……"),
               ("exp", "先停。名字有了，到底什麼才算函數？先別說。")]))
    P.append(last(lei, "哪一台機器最不像你印象中的「函數」？你覺得它為什麼還算？下面第 1 站餵餵看。"))
    section("g8b-ch2-functions", "一個名字的旅行", P, "八下2〈它不會改口〉function 這個名字")

# ───────── 八下3 不能再動了（泰利斯量船的距離） ─────────
def g8b3():
    tha = dict(hat="laurel", coat="#EDE6D6", shirt="#3E6E9E", skin="#E3B48E")
    sea = '<rect x="10" y="230" width="600" height="220" fill="#9FB8C0"/>'
    ship = '<g filter="url(#cm-cut)"><path d="M420 300 h110 l-20 26 h-70 Z" fill="#8A5A30"/><path d="M470 300 V220 L520 290 Z" fill="#FBF8F0"/></g>'
    tower = '<g filter="url(#cm-cut)"><rect x="120" y="150" width="60" height="150" fill="#C9B79A"/><rect x="10" y="300" width="230" height="150" fill="#E3D3AE"/></g>'
    P = []
    P.append((bg("map") + slap(sea, .05) + slap(tower, .15) + slap(ship, .35) + pup(80, 50, s=.75, **tha, arm=-20, mouth="o") + expl("point", "smile"),
              "海邊一座塔，海上有一艘船，泰利斯紙偶站在塔上",
              [("nar", "兩千六百年前的希臘，據說泰利斯能量出海上的船離岸多遠。"),
               ("泰利斯", "我上不了船，可是站在岸上，量得到一些角度和長度。"),
               ("exp", "這件事是後來的普羅克洛記下來的，方法細節其實是他推測的。")]))
    E, B, S = (150, 330), (300, 330), (520, 210)
    tri = scrap([E, B, S], "#F6E7B0") + dot(E, 5) + dot(B, 5) + dot(S, 5) + zh(140, 360, "岸上", 16) + zh(300, 360, "岸上", 16) + zh(540, 200, "船", 16)
    P.append((bg("desk") + slap(tri, .2) + expl("think", "flat"),
              "方格紙上一個三角形，兩個頂點在岸上，一個頂點是船",
              [("泰利斯", "只要在岸上畫出一個「一模一樣」的三角形，就能量出到船的距離。"),
               ("exp", "問題是：要知道這個三角形的哪些東西，才畫得出一模一樣的？")]))
    q = slap(label(190, 150, "只給三個角？", -4, "#F6E7B0", size=22), .2) + slap(label(440, 150, "兩邊和一個角？", 4, "#F6E7B0", size=22), .4)
    P.append((bg("desk") + q + pup(40, 236, s=.8, **tha, arm=-20, mouth="o") + expl("stop", "angry"),
              "兩張紙條：「只給三個角？」「兩邊和一個角？」",
              [("泰利斯", "給的東西不夠，三角形就還能「動」。"),
               ("exp", "先停。哪些組合能把三角形釘死？先別說。")]))
    P.append(last(tha, "只告訴別人三個角（AAA），他畫得出一模一樣的嗎？兩個邊和一個不夾在中間的角（SSA）呢？下面第 1 站畫畫看。"))
    section("g8b-ch3-triangle", "岸上量船", P, "八下3〈不能再動了〉泰利斯量船的距離")

# ───────── 八下4 那條線本來不在圖上（古厝木框的斜撐） ─────────
def g8b4():
    shi = dict(hat="cap", coat="#5A6A4A", shirt="#F4EFE2", skin="#D9A57E")
    def frame(sk=0, brace=False):
        A, B, C, D = (180, 330), (440, 330), (440 + sk, 130), (180 + sk, 130)
        out = "".join(line(a, b, "#8A5A30", 10) for a, b in ((A, B), (B, C), (C, D), (D, A))) + "".join(dot(p, 7, "#3B3B40") for p in (A, B, C, D))
        if brace: out += line(A, C, "#C23B33", 8)
        return out
    roof = '<g filter="url(#cm-cut)"><rect x="300" y="110" width="250" height="170" fill="#C8553D"/><path d="M290 110 Q425 60 560 110 Z" fill="#8A3A2E"/></g><path d="M290 110 q-8 -14 -2 -20 M560 110 q8 -14 2 -20" stroke="#8A3A2E" stroke-width="4" fill="none"/>'
    P = []
    P.append((bg("map") + slap(roof, .2) + pup(90, 210, **shi, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上一棟紅磚燕尾的古厝，修古厝的師傅紙偶站在旁邊",
              [("nar", "金門的老房子，木門、木窗用了上百年。"),
               ("師傅", "做木框，四根木條用釘子接起來就好？沒那麼簡單。"),
               ("exp", "老師傅做框，常會多加一根。為什麼？")]))
    P.append((bg("desk") + slap(frame(0), .1) + expl("think", "flat"),
              "方格紙上四根木條接成一個長方形框",
              [("師傅", "四根接好，看起來方方正正。"),
               ("exp", "看起來很穩，可是輕輕推一下呢？")]))
    push = slap(zh(110, 240, "推 →", 26, "#C23B33", 800, serif=False), .3)
    P.append((bg("desk") + frame(0) + push + pup(500, 230, s=.75, **shi, arm=-140, mouth="o") + expl("stop", "angry"),
              "同一個木框，左邊畫著一個紅色的「推」和箭頭",
              [("師傅", "從旁邊輕輕推一下，會怎樣？"),
               ("exp", "先停。推得動嗎？要加什麼，它才推不動？先別說。")]))
    P.append(last(shi, "四根棒子用釘子接成一個四邊形框，推得動嗎？要加什麼，它才推不動？下面第 1 站推推看。"))
    section("g8b-ch4-parallel", "老師傅多釘的那一根", P, "八下4〈那條線本來不在圖上〉古厝木框（在地）")

# ───────── 九上3 不是剛好（每個三角形都是等腰） ─────────
def g9a3():
    rb = dict(hat="top", coat="#2E2E36", shirt="#F4EFE2", hair="#6A5A4A")
    P = []
    P.append((bg("map") + slap(doc(350, 70, 200, 230, "數學遊戲與隨筆", 4, 7), .2) + pup(90, 210, **rb, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上一本《數學遊戲與隨筆》，羅斯．鮑爾紙偶站在旁邊",
              [("nar", "1892 年，英國的羅斯．鮑爾出了一本《數學遊戲與隨筆》。"),
               ("羅斯．鮑爾", "書裡有一個「證明」：每一個三角形都是等腰三角形。"),
               ("exp", "這明明是錯的。可是證明的每一行，看起來都有理由。")]))
    A, B, C = (220, 110), (110, 340), (520, 340)
    tri = scrap([A, B, C], "#F6E7B0") + dot(A, 5) + dot(B, 5) + dot(C, 5) + ltr(A, "A", 0, -14) + ltr(B, "B", -16, 10) + ltr(C, "C", 16, 10)
    P.append((bg("desk") + slap(tri, .2) + expl("wow", "o"),
              "方格紙上一個明顯不是等腰的三角形",
              [("羅斯．鮑爾", "隨便畫一個三角形，照著證明一步一步推，最後得到 AB ＝ AC。"),
               ("exp", "可是你看，這個三角形根本不等腰。")]))
    P.append((bg("desk") + slap(doc(170, 80, 280, 260, "證明", -2, 9), .2) + pup(500, 230, s=.75, **rb, arm=-140, mouth="o") + expl("stop", "angry"),
              "方格紙上一張寫滿步驟的證明",
              [("nar", "七年後，德國的希爾伯特重寫幾何的基本規則，補上了歐幾里得漏掉的幾條。"),
               ("羅斯．鮑爾", "你找得到是哪一步出問題嗎？"),
               ("exp", "先停。每一行都對，結論卻錯。問題藏在哪裡？先別說。")]))
    P.append(last(rb, "「每一個三角形都是等腰三角形」的證明，每一行的理由都對。你覺得錯在哪裡？下面第 1 站動手畫畫看。"))
    section("g9a-ch3-proof", "每個三角形都是等腰？", P, "九上3〈不是剛好〉每個三角形都等腰的謬誤")

# ───────── 九下1 同一條，搬了家（伽利略與拋物線） ─────────
def g9b1():
    gal = dict(hat=None, coat="#5A3A2E", shirt="#EFE6CF", hair="#8A6A4A")
    table = '<g filter="url(#cm-cut)"><rect x="100" y="170" width="200" height="16" fill="#8A5A30"/><rect x="120" y="186" width="14" height="170" fill="#7A4A2E"/><rect x="266" y="186" width="14" height="170" fill="#7A4A2E"/></g>'
    def arc(v, col):
        pts = " ".join(f"{300+v*t:.0f},{170+0.5*t*t:.0f}" for t in range(0, 23))
        return f'<polyline points="{pts}" fill="none" stroke="{col}" stroke-width="2.6" stroke-dasharray="7 6"/>'
    P = []
    P.append((bg("map") + slap(doc(360, 70, 190, 230, "兩門新科學", 4, 7), .2) + pup(90, 210, **gal, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上一本《兩門新科學》，伽利略紙偶站在旁邊",
              [("nar", "1638 年，伽利略出版了《兩門新科學》。"),
               ("伽利略", "球從桌邊滾出去，往前的速度不變，往下卻越掉越快。"),
               ("exp", "他證明了：丟出去的東西，走的是一條拋物線。")]))
    P.append((bg("desk") + slap(table, .1) + slap(arc(9, "#C23B33"), .4) + slap('<circle cx="300" cy="162" r="9" fill="#3E6E9E"/>', .2) + expl("think", "flat"),
              "方格紙上一張桌子，球從桌邊滾出去，畫出一條往下彎的虛線",
              [("伽利略", "這條線，就是 y ＝ ax² 那一家的曲線，只是開口朝下。"),
               ("exp", "同一家的曲線，有的胖、有的瘦。")]))
    P.append((bg("desk") + table + slap(arc(6, "#C23B33") + arc(13, "#3E6E9E"), .3) + pup(500, 120, s=.7, **gal, arm=-140, mouth="o") + expl("stop", "angry"),
              "桌邊滾出去的兩條虛線，一條較陡、一條較平",
              [("伽利略", "滾得快一點、慢一點，線就不一樣。"),
               ("exp", "先停。式子裡的哪個數，決定這條線胖還是瘦？先別說。")]))
    P.append(last(gal, "y ＝ 4x² 和 y ＝ x²，哪一條比較瘦？a 換成負數會怎樣？下面第 1 站拉拉看。"))
    section("g9b-ch1-quadratic", "滾出桌邊的球", P, "九下1〈同一條，搬了家〉伽利略與拋物線")

# ───────── 九下2 算出來之前，先問（金門馬拉松，在地） ─────────
def g9b2():
    run = dict(hat="cap", coat="#C8553D", shirt="#F4EFE2")
    road = '<g filter="url(#cm-cut)"><path d="M10 330 Q300 300 610 330 V400 H10 Z" fill="#B9AE98"/></g>'
    P = []
    P.append((bg("map") + slap(road, .1) + slap(label(450, 140, "金門馬拉松", -3, "#F6E7B0", size=24), .3) + pup(90, 200, **run, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上一條路和「金門馬拉松」的牌子，跑者紙偶站在起點",
              [("nar", "金門每年都辦馬拉松，跑過古厝、海邊和高粱田。"),
               ("跑者", "我跑完了！成績單上寫著我的名次。"),
               ("exp", "名次很清楚，可是「我跑得算好嗎」要看跟誰比。")]))
    dots_ = "".join(dot((90 + i * 20, 230), 7, "#3E6E9E" if i != 15 else "#C23B33") for i in range(25))
    P.append((bg("desk") + slap(dots_, .2) + slap(zh(390, 270, "我", 20, "#C23B33", 800, serif=False), .4) + expl("think", "flat"),
              "方格紙上排成一列的 25 個點，其中一個紅點標著「我」",
              [("跑者", "同一組有很多人。我贏過一些人，也輸給一些人。"),
               ("exp", "要說「我大概在哪個位置」，可以換成一個 0 到 100 的數。")]))
    P.append((bg("desk") + dots_ + pup(60, 300, s=.7, **run, arm=-20, mouth="o", sweat=True) + expl("stop", "angry"),
              "同一列點，紅點是自己",
              [("跑者", "贏過幾個人，要怎麼換成那個位置？"),
               ("exp", "先停。分母要算誰？先別算。")]))
    P.append(last(run, "全班 25 人，你的分數勝過其中 15 個人，你大約在第幾百分位？下面第 1 站算算看。"))
    section("g9b-ch2-statprob", "我跑得算好嗎", P, "九下2〈算出來之前，先問〉金門馬拉松（在地）")

# ───────── 九下3 多出來的那個方向（阿基米德的墓碑） ─────────
def g9b3():
    arc_ = dict(hat="laurel", coat="#EDE6D6", shirt="#7A4A3A", skin="#E3B48E")
    stone = ('<g filter="url(#cm-cut)"><path d="M330 340 V120 Q440 60 550 120 V340 Z" fill="#B8B2A6"/></g>'
             '<rect x="390" y="160" width="100" height="120" fill="none" stroke="#5A5248" stroke-width="3"/><circle cx="440" cy="220" r="50" fill="none" stroke="#5A5248" stroke-width="3"/>')
    P = []
    P.append((bg("map") + slap(stone, .2) + pup(90, 210, **arc_, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上一塊墓碑，上面刻著一個圓柱裡裝著一顆球",
              [("nar", "兩千兩百多年前，西西里島的阿基米德。"),
               ("阿基米德", "我最得意的發現，是球和把它剛好裝住的圓柱之間的關係。墓碑上就刻這個。"),
               ("exp", "一百多年後，羅馬的西塞羅在草叢裡找到了這塊墓碑。")]))
    paper = '<g filter="url(#cm-cut)"><rect x="200" y="110" width="210" height="150" fill="#FFFDF6"/></g>' + zh(305, 195, "A4", 40, "#B9A988", 800, serif=False)
    P.append((bg("desk") + slap(paper, .2) + expl("think", "flat"),
              "方格紙上一張 A4 紙",
              [("阿基米德", "形狀不同，裝的東西就不一樣多。"),
               ("exp", "用一張紙也能試：捲成圓筒，就有了「多出來的那個方向」。")]))
    cyl = lambda x, w, h: (f'<g filter="url(#cm-cut)"><rect x="{x}" y="{330-h}" width="{w}" height="{h}" fill="#F6E7B0"/></g>'
                           f'<ellipse cx="{x+w/2}" cy="{330-h}" rx="{w/2}" ry="{w/7:.0f}" fill="#FFFDF6" stroke="#5A4630" stroke-width="2"/>')
    P.append((bg("desk") + slap(cyl(140, 90, 200), .2) + slap(cyl(330, 140, 120), .4) + pup(500, 120, s=.7, **arc_, arm=-140, mouth="o") + expl("stop", "angry"),
              "兩個用同一張紙捲成的圓筒，一個高瘦、一個矮胖",
              [("阿基米德", "同一張紙，直著捲、橫著捲……"),
               ("exp", "先停。哪一個裝得比較多？先別算。")]))
    P.append(last(arc_, "一張 A4 紙，長邊當圓周捲一次、短邊當圓周捲一次，兩個圓筒誰的體積比較大？下面第 1 站捲捲看。"))
    section("g9b-ch3-solids", "刻在墓碑上的圓柱", P, "九下3〈多出來的那個方向〉阿基米德的墓碑")

# ───────── 代數拾光 單元一～十 ─────────
def tile(x, y, t, fill="#FFFDF6", w=46, size=24, col="#5A4630"):
    return (f'<g filter="url(#cm-cut)"><rect x="{x}" y="{y}" width="{w}" height="{w}" rx="4" fill="{fill}"/></g>' + zh(x + w / 2, y + w * .68, t, size, col, 800, serif=False))

def squares(x, y, k, n, fill="#F6E7B0", edge="#8A6A3A", hollow=0):
    """n×n 的方格，中間 hollow×hollow 留空"""
    o = (n - hollow) // 2
    return "".join(f'<rect x="{x+j*k}" y="{y+i*k}" width="{k-2}" height="{k-2}" rx="2" fill="{fill}" stroke="{edge}" stroke-width="1.6"/>'
                   for i in range(n) for j in range(n) if not (o <= i < n - o and o <= j < n - o and hollow))

def alg1():
    yu = dict(SCHOLAR, coat="#3E5A6E")
    leg = lambda x, y, a: f'<ellipse cx="{x}" cy="{y}" rx="34" ry="20" fill="#93A070" transform="rotate({a} {x} {y})"/>'
    shell = ('<g filter="url(#cm-cut)">' + leg(338, 122, 40) + leg(502, 122, -40) + leg(338, 298, -40) + leg(502, 298, 40)
             + '<path d="M540 210l44 -10l-40 34z" fill="#93A070"/><ellipse cx="278" cy="210" rx="36" ry="27" fill="#93A070"/></g><circle cx="262" cy="202" r="4" fill="#2B2621"/>'
             '<g filter="url(#cm-cut)"><ellipse cx="420" cy="210" rx="126" ry="98" fill="#7C8A5C"/></g>'
             '<g fill="none" stroke="#5B6844" stroke-width="4"><path d="M420 160L464 185V235L420 260L376 235V185Z"/><path d="M420 160V114M464 185L508 160M464 235L508 262M420 260V306M376 235L332 262M376 185L332 160"/></g>')
    P = []
    P.append((bg("map") + slap(shell, .2) + pup(70, 226, **yu, arm=-40, mouth="o") + expl("point", "smile"),
              "紙地圖上一隻大烏龜從河裡爬上來，大禹紙偶指著牠的背",
              [("nar", "傳說很久很久以前，大禹在洛水邊治水。"),
               ("大禹", "這隻烏龜的背上有圖案！"),
               ("exp", "這是傳說，可能是後人編的。不過圖案上的數真的很有趣。")]))
    nums = "492357816"
    grid9 = "".join(tile(300 + (i % 3) * 56, 90 + (i // 3) * 56, "四九二三五七八一六"[i], w=50) for i in range(9))
    P.append((bg("desk") + slap(grid9, .2) + slap(label(380, 310, "橫、直、斜都是十五", -2, "#F6E7B0"), .7) + expl("think", "smile"),
              "方格紙上排著三乘三的數字卡，下面寫著橫、直、斜都是十五",
              [("exp", "把一到九放進九個格子，橫的、直的、斜的加起來都是十五。"),
               ("大禹", "格子裡有數，加出來就知道。")]))
    A = [(270, 110), (470, 110), (470, 300), (270, 300)]
    sq = "".join(line(A[i], A[(i + 1) % 4], "#3E6E9E", 4) for i in range(4))
    cov = "".join(f'<g filter="url(#cm-cut)"><circle cx="{x}" cy="{y}" r="26" fill="#C8553D"/></g>' + zh(x, y + 9, "？", 24, "#FFFDF6", 800, serif=False) for x, y in A)
    P.append((bg("map") + slap(sq, .2) + slap(cov, .45) + pup(60, 236, s=.9, **yu, arm=-30, mouth="flat", sweat=True) + expl("stop", "angry"),
              "一個四邊形，四個頂點都被紅色圓片遮住，只剩下四條邊",
              [("大禹", "現在倒過來：頂點的數遮住了，只留下每條邊兩端加起來的和。"),
               ("exp", "先停。只知道和，找得回原來的數嗎？")]))
    P.append(last(yu, "四邊形的四個頂點，只准填整數。知道四條邊的和，能填出幾組？下面第 1 站填填看。"))
    section("alg-u1", "烏龜背上的數", P, "代數拾光一〈遮住頂點以後〉洛書（傳說）")

def alg2():
    eu = dict(hat="laurel", coat="#EDE6D6", shirt="#3E5A6E", skin="#E3B48E")
    P = []
    P.append((bg("map") + slap(doc(400, 80, 160, 200, "幾何原本", 5, 6, "#EFE3C6"), .2) + pup(90, 210, **eu, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上，歐幾里得紙偶指著《幾何原本》",
              [("nar", "西元前三百年左右，埃及的亞歷山卓。"),
               ("歐幾里得", "這是我編的書，一共十三卷。"),
               ("exp", "那時候還沒有 x，也沒有等號。第二卷講的事，現在會用代數式寫。")]))
    def rect(cut):
        s = '<g filter="url(#cm-cut)"><rect x="210" y="100" width="240" height="180" fill="#F6E7B0"/></g>'
        if cut: s += line((370, 100), (370, 280), "#C8553D", 3, "7 6") + line((210, 220), (450, 220), "#C8553D", 3, "7 6")
        return s
    P.append((bg("desk") + slap(rect(False), .2) + pup(500, 120, s=.7, **eu, arm=-140, mouth="smile") + expl("think", "flat"),
              "方格紙上一塊長方形的地",
              [("歐幾里得", "沒有代數式也沒關係，我用一塊地來說。長乘以寬，就是整塊的大小。"),
               ("exp", "只算一次，很快。")]))
    P.append((bg("desk") + slap(rect(True), .2) + pup(500, 120, s=.7, **eu, arm=-140, mouth="o") + expl("stop", "angry"),
              "同一塊長方形的地，被虛線切成四塊",
              [("歐幾里得", "也可以先切成四塊，一塊一塊算，再加起來。"),
               ("exp", "先停。同一塊地，兩個人寫下來的算法會長得一樣嗎？")]))
    P.append(last(eu, "長 x ＋ 5、寬 x ＋ 2 的長方形，整塊算一次，切成四塊再算一次。兩條式子會怎樣？下面第 1 站切切看。"))
    section("alg-u2", "同一塊地，算兩次", P, "代數拾光二〈同一塊面積，兩種算法〉歐幾里得《幾何原本》卷二")

def bead(x, y, red=True, r=11):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{"#C23B33" if red else "#FFFDF6"}" stroke="{"#8E2A24" if red else "#2E5A88"}" stroke-width="3"/>'

def alg3():
    ly = dict(SCHOLAR, coat="#6A4E7A")
    box_ = lambda x, inner="": f'<g filter="url(#cm-cut)"><rect x="{x}" y="150" width="130" height="110" rx="6" fill="#D9C39A"/></g>' + inner
    lid = lambda x: f'<g filter="url(#cm-cut)"><rect x="{x-8}" y="132" width="146" height="34" rx="4" fill="#A8845A"/></g>'
    P = []
    P.append((bg("map") + slap(doc(400, 80, 160, 200, "測圓海鏡", 5, 6, "#EFE3C6"), .2) + pup(90, 210, **ly, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上，李冶紙偶指著《測圓海鏡》",
              [("nar", "1248 年，中國北方，李冶寫完《測圓海鏡》。"),
               ("李冶", "還不知道的那個數，先叫它「天元」。"),
               ("exp", "書裡常常寫「立天元一為某某」，意思和「設某某為 x」差不多。")]))
    P.append((bg("desk") + slap(box_(160) + lid(160), .15) + slap(box_(340) + lid(340), .3) + slap(label(225, 215, "天元", 0, "#FFFDF6"), .55) + slap(label(405, 215, "天元", 0, "#FFFDF6"), .7) + expl("think", "smile"),
              "方格紙上兩個蓋著的盒子，各貼一張寫著「天元」的紙條",
              [("李冶", "盒子蓋著也沒關係，貼上名字，就能帶著它一起算。"),
               ("exp", "可是盒子裡面不只一種東西呢？")]))
    six = lambda x, n: "".join(bead(x + 28 + (i % 3) * 36, 185 + (i // 3) * 40, i < n) for i in range(6))
    P.append((bg("desk") + slap(box_(160, six(160, 1)), .15) + slap(box_(340, six(340, 1)), .3) + slap("".join(f'<circle cx="{x}" cy="{y}" r="11" fill="#CFC6B2" stroke="#8A7B5E" stroke-width="3"/>' for x, y in ((500, 190), (530, 214), (496, 240))), .5)
              + pup(20, 260, s=.75, **ly, arm=-40, mouth="o") + expl("stop", "angry"),
              "兩個打開的盒子，每盒一顆紅珠、五顆藍珠，旁邊散著三顆珠子",
              [("李冶", "打開一看，每盒都有一顆紅珠、五顆藍珠。旁邊還散著三顆。"),
               ("exp", "先停。如果盒子裡的珠子換一換，會影響到什麼？")]))
    P.append(last(ly, "每盒從 1 紅 5 藍，改成 2 紅 4 藍。整桌的總數會變多、變少，還是不變？下面第 1 站換換看。"))
    section("alg-u3", "先給它一個名字：天元", P, "代數拾光三〈一盒裡有幾顆〉李冶與天元術")

def scale(tilt, l="", r=""):
    a = tilt
    return ('<g transform="translate(-42 0) scale(.96)"><path d="M400 130V340M350 340H450" stroke="#5A4630" stroke-width="7" stroke-linecap="round"/>'
            f'<g transform="rotate({a} 400 130)"><path d="M250 130H550" stroke="#5A4630" stroke-width="6" stroke-linecap="round"/></g>'
            + "".join(f'<g transform="translate({cx} {130 + dy})"><path d="M0 0L-52 74H52Z" fill="none" stroke="#8A6A3A" stroke-width="2"/><path d="M-62 74H62Q40 100 0 100Q-40 100 -62 74Z" fill="#C9A24A"/>{inner}</g>'
                      for cx, dy, inner in ((252, -a * 2.6, l), (548, a * 2.6, r))) + '</g>')

def alg4():
    zq = dict(SCHOLAR, coat="#5B6B4A")
    sp = lambda x, y=52: bird(x * .82, y, .5, "#B88A5A", False)
    sw = lambda x, y=54: bird(x * .78, y, .4, "#3E5A6E", False)
    P = []
    book = doc(400, 80, 160, 200, "九章算術", 5, 6, "#EFE3C6")
    P.append((bg("map") + slap(book, .2) + pup(90, 210, **zq, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上，讀書人紙偶指著《九章算術》",
              [("nar", "大約兩千年前，《九章算術》的〈方程〉卷裡有一題。"),
               ("書生", "五隻麻雀和六隻燕子，分別放在秤的兩邊。"),
               ("exp", "題目說，五隻麻雀那一邊比較重。")]))
    P.append((bg("desk") + slap(scale(-9, "".join(sp(-44 + i * 22) for i in range(5)), "".join(sw(-50 + i * 20) for i in range(6))), .15) + expl("think", "flat"),
              "一座天平，左邊五隻麻雀比較低，右邊六隻燕子比較高",
              [("書生", "麻雀那邊沉下去了。"),
               ("exp", "一隻麻雀比一隻燕子重。書裡接著做了一件事：左右各拿一隻，互相交換。")]))
    P.append((bg("desk") + slap(scale(0, "".join(sp(-44 + i * 22) for i in range(4)) + sw(44), "".join(sw(-50 + i * 20) for i in range(5)) + sp(50)), .15)
              + pup(20, 250, s=.75, **zq, arm=-50, mouth="open") + expl("stop", "angry"),
              "交換一隻之後，天平兩邊一樣高",
              [("書生", "一隻麻雀換一隻燕子，兩邊平了！"),
               ("exp", "先停。只換了一隻，兩邊的重量就都變了。變的是多少？")]))
    P.append(last(zq, "把麻雀和燕子換成珠子：拿走 1 顆 2 克的紅珠，放進 1 顆 4 克的藍珠，整袋會怎樣？下面第 1 站換換看。"))
    section("alg-u4", "五隻麻雀，六隻燕子", P, "代數拾光四〈六顆珠子有多重〉九章方程 五雀六燕")

def alg5():
    ca = dict(hat="beret", coat="#6E3B2E", hair="#6B5038", skin="#EFC49E")
    bar = lambda a, y=170, k=34: (f'<g filter="url(#cm-cut)"><rect x="190" y="{y}" width="{a*k}" height="44" fill="#F6E7B0"/></g><g filter="url(#cm-cut)"><rect x="{190+a*k+4}" y="{y}" width="{(10-a)*k}" height="44" fill="#BFD3E6"/></g>'
                                 + zh(190 + a * k / 2, y + 30, str(a), 22) + zh(194 + a * k + (10 - a) * k / 2, y + 30, str(10 - a), 22))
    P = []
    P.append((bg("map") + slap(doc(400, 80, 160, 200, "大技術", 5, 6, "#EFE3C6"), .2) + pup(90, 210, **ca, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上，卡當紙偶指著他的書《大技術》",
              [("nar", "1545 年，義大利的卡當出版《大技術》。"),
               ("卡當", "我是醫生，也寫數學，還很會賭博。"),
               ("exp", "這本書專門教人解方程式，裡面有一題很短。")]))
    P.append((bg("desk") + slap(bar(1), .15) + slap(bar(3, 240), .4) + slap(label(360, 120, "把 10 分成兩份", -2, "#FFFDF6"), .1) + expl("think", "flat"),
              "方格紙上兩條紙條，一條分成 1 和 9，一條分成 3 和 7",
              [("卡當", "把 10 分成兩份，再把兩份乘起來。"),
               ("exp", "分成 1 和 9，乘起來是 9。換一種分法，乘起來就不一樣。")]))
    P.append((bg("desk") + slap(label(360, 130, "兩份乘起來要是 40", -2, "#F6E7B0", size=22), .15) + slap('<g filter="url(#cm-cut)"><rect x="230" y="190" width="260" height="110" fill="#FFFDF6"/></g>' + zh(360, 260, "？ × ？ ＝ 40", 32), .4)
              + pup(20, 250, s=.75, **ca, arm=-60, mouth="frown", sweat=True) + expl("stop", "angry"),
              "卡當對著一張寫著「？乘以？等於 40」的紙冒汗",
              [("卡當", "我想要乘起來剛好是 40。奇怪，怎麼分都不對……"),
               ("exp", "先停。40 等一下再說，從小一點的數開始看。")]))
    P.append(last(ca, "兩邊加起來一直是 10。乘起來的面積從 9 慢慢變大，符合的兩個數會怎麼移動？下面第 1 站拉拉看。"))
    section("alg-u5", "把 10 分成兩份", P, "代數拾光五〈兩個答案何時碰在一起〉卡當《大技術》第 37 章")

def alg6():
    pi_ = dict(hat="turban", coat="#C8803D", shirt="#FBF6E6", skin="#C98F63")
    def syl(x, y, pat):
        out = ""
        for c in pat:
            w = 78 if c == "1" else 34
            out += f'<g filter="url(#cm-cut)"><rect x="{x}" y="{y}" width="{w}" height="26" rx="4" fill="{"#C8553D" if c == "1" else "#3E6E9E"}"/></g>'
            x += w + 16
        return out
    P = []
    P.append((bg("map") + slap(doc(400, 80, 160, 200, "詩律經", 5, 6, "#EFE3C6"), .2) + pup(90, 210, **pi_, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上，平加拉紙偶指著一本講詩歌節奏的書",
              [("nar", "兩千多年前的印度，平加拉在研究詩怎麼唸才好聽。"),
               ("平加拉", "每一個音，不是短，就是長。"),
               ("exp", "他活在哪一年，學者的說法不一樣，大約是西元前最後幾百年。")]))
    P.append((bg("desk") + slap(syl(210, 130, "010") + zh(480, 150, "短 長 短", 18), .2) + slap(syl(210, 210, "001") + zh(480, 230, "短 短 長", 18), .5) + expl("think", "smile"),
              "方格紙上兩排紙條，一排是短長短，一排是短短長",
              [("平加拉", "三個音排在一起，換一個長短，唸起來就不同。"),
               ("exp", "兩排都只有一個長音，可是位置不一樣，算兩種。")]))
    P.append((bg("map") + slap('<g filter="url(#cm-cut)"><rect x="240" y="90" width="320" height="220" fill="#FFFDF6"/></g>' + "".join("".join(f'<rect x="{275+j*88}" y="{118+i*50}" width="66" height="26" rx="5" fill="none" stroke="#B9A07A" stroke-width="2.4" stroke-dasharray="6 5"/>' for j in range(3)) for i in range(4)), .2)
              + pup(50, 240, s=.85, **pi_, arm=-40, mouth="o") + expl("stop", "angry"),
              "一張大紙上畫著一排排還沒填的虛線格子",
              [("平加拉", "把所有的唸法都列出來，一種都不能漏。"),
               ("exp", "先停。有兩個長音的，會有幾種？")]))
    P.append(last(pi_, "把短音當 0 分、長音當 1 分。三站各選 0 分或 1 分，總分剛好 2 分，有幾種走法？下面第 1 站走走看。"))
    section("alg-u6", "長音和短音", P, "代數拾光六〈同一個次方有幾條路〉平加拉的詩律")

def alg7():
    sz = dict(SCHOLAR, coat="#3E5A6E")
    P = []
    P.append((bg("map") + slap(doc(400, 80, 160, 200, "孫子算經", 5, 6, "#EFE3C6"), .2) + pup(90, 210, **sz, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上，讀書人紙偶指著《孫子算經》",
              [("nar", "一千五百多年前，《孫子算經》裡有一捆東西。"),
               ("書生", "方方的一根一根，捆成一大束。"),
               ("exp", "寫這本書的孫子，和寫兵法的孫子不是同一個人。")]))
    P.append((bg("desk") + slap(squares(250, 80, 27, 9, hollow=7), .2) + slap(label(372, 208, "裡面看不到", -3, "#FBF6E6"), .5) + expl("think", "flat"),
              "方格紙上一捆方形的東西，只畫出最外面一圈，中間寫著裡面看不到",
              [("書生", "最外面一圈數得到，一共三十二枚。"),
               ("exp", "裡面的被擋住了，不能一枚一枚數。")]))
    P.append((bg("desk") + slap(squares(300, 120, 34, 3, hollow=1), .15) + slap(squares(334, 154, 34, 1, "#C8553D", "#8E2A24"), .4) + pup(20, 250, s=.75, **sz, arm=-50, mouth="o") + expl("stop", "angry"),
              "中央一枚紅色的，外面包了一圈黃色的",
              [("書生", "那就從最裡面一枚開始，一圈一圈往外包！"),
               ("exp", "先停。包第一圈要用八枚，第二圈呢？")]))
    P.append(last(sz, "中央一格，第 1 圈新增 8 格。第 2 圈會新增幾格？先猜，再到下面第 1 站包包看。"))
    section("alg-u7", "一捆看不到裡面的東西", P, "代數拾光七〈方格一圈圈長大〉孫子算經 方物一束")

def alg8():
    ada = dict(hat=None, wig=True, coat="#6A4E7A", shirt="#EFE6F2", hair="#4A3526", skin="#F2CBA7")
    card = lambda x, y, t, c, r=0: f'<g transform="rotate({r} {x+60} {y+40})"><g filter="url(#cm-cut)"><rect x="{x}" y="{y}" width="120" height="80" rx="5" fill="#F7F1E1"/></g><g fill="{c}"><circle cx="{x+18}" cy="{y+16}" r="5"/><circle cx="{x+38}" cy="{y+16}" r="5"/><circle cx="{x+102}" cy="{y+66}" r="5"/></g>{zh(x+60, y+52, t, 22, c)}</g>'
    P = []
    gears = "".join(f'<g filter="url(#cm-cut)"><circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/></g><circle cx="{x}" cy="{y}" r="{r*.35}" fill="#EFE3C6"/>' for x, y, r, c in ((430, 160, 52, "#B08D4A"), (510, 220, 40, "#8C6D3A"), (420, 260, 36, "#C9A24A")))
    P.append((bg("map") + slap(gears, .2) + pup(90, 210, **ada, arm=-50, mouth="smile") + expl("point", "smile"),
              "紙地圖上一堆大齒輪，愛達紙偶指著它們",
              [("nar", "1843 年，英國的愛達．勒芙蕾絲替一台機器寫了很長的筆記。"),
               ("愛達", "這是巴貝奇設計的分析機，要用齒輪來算數。"),
               ("exp", "機器一直沒有真的做完，可是她先把怎麼用寫出來了。")]))
    P.append((bg("desk") + slap(card(200, 140, "加 2", "#3E6E9E", -4), .2) + slap(card(370, 150, "乘以 3", "#C8553D", 4), .45) + expl("think", "smile"),
              "方格紙上兩張打了洞的卡片，一張寫加 2，一張寫乘以 3",
              [("愛達", "要做什麼運算，就放一張打了洞的卡片。"),
               ("exp", "機器不會想，照著卡片的順序一張一張做。")]))
    arrows = '<g fill="none" stroke="#5A4630" stroke-width="4" stroke-linecap="round"><path d="M270 120Q360 60 450 120"/><path d="M438 108L450 120L434 126"/><path d="M450 280Q360 340 270 280"/><path d="M282 292L270 280L286 274"/></g>'
    P.append((bg("desk") + slap(card(200, 150, "乘以 3", "#C8553D", 3), .15) + slap(card(400, 150, "加 2", "#3E6E9E", -3), .3) + slap(arrows, .6) + pup(20, 260, s=.72, **ada, arm=-40, mouth="o") + expl("stop", "angry"),
              "兩張卡片的位置對調了，中間有交換的箭頭",
              [("愛達", "糟糕，兩張卡片放反了。"),
               ("exp", "先停。卡片還是那兩張，順序不同，算出來會一樣嗎？")]))
    P.append(last(ada, "把 4 放進去。先加 2 再乘以 3，和先乘以 3 再加 2，哪一個比較大？下面第 1 站放放看。"))
    section("alg-u8", "放反的兩張卡", P, "代數拾光八〈算式機能交換嗎〉愛達與分析機的卡片")

def alg9():
    sn = dict(hat="top", coat="#2F3E4E", hair="#5A4630", skin="#F2CBA7")
    pump = lambda x, y, c: f'<g filter="url(#cm-cut)"><rect x="{x-12}" y="{y-46}" width="24" height="60" rx="4" fill="{c}"/><rect x="{x-20}" y="{y+12}" width="40" height="10" fill="#5A4630"/></g><path d="M{x+12} {y-34}q26 2 24 22M{x-10} {y-40}l-26 -18" stroke="{c}" stroke-width="6" fill="none" stroke-linecap="round"/>'
    street = '<g stroke="#D9C39A" stroke-width="16" stroke-linecap="round"><path d="M200 210H600M290 100V320M480 90V330"/></g>'
    P = []
    P.append((bg("map") + slap(street, .1) + slap(pump(290, 200, "#3E6E9E"), .3) + slap(pump(480, 200, "#C8553D"), .45) + pup(60, 230, s=.9, **sn, arm=-40, mouth="flat") + expl("point", "flat"),
              "紙地圖上幾條街道，立著一藍一紅兩支打水的泵浦",
              [("nar", "1854 年，倫敦。很多人家裡沒有自來水，要到街上的水泵打水。"),
               ("斯諾", "這一區很多人生病了。我猜問題在水裡。"),
               ("exp", "約翰．斯諾是醫生。他把有人因病過世的房子，一戶一戶標在地圖上。")]))
    dots = "".join(dot((x, y), 5, "#2B2621") for x, y in ((460, 150), (500, 160), (520, 230), (470, 250), (445, 190), (505, 280), (540, 200), (455, 290), (330, 170)))
    P.append((bg("map") + street + pump(290, 200, "#3E6E9E") + pump(480, 200, "#C8553D") + slap(dots, .3) + expl("think", "flat"),
              "地圖上點了許多黑點，大多靠近紅色的水泵",
              [("斯諾", "大家都去最近的水泵。那麼，誰會去這一支？"),
               ("exp", "要回答這個，得先知道每一戶離哪一支比較近。")]))
    P.append((bg("map") + street + pump(290, 200, "#3E6E9E") + pump(480, 200, "#C8553D") + slap(zh(385, 160, "？", 70, "#5939A4", 800), .3) + pup(40, 240, s=.85, **sn, arm=-60, mouth="o") + expl("stop", "angry"),
              "兩支水泵中間有一個大問號",
              [("斯諾", "我在地圖上畫了一條線，線上的人走到兩邊一樣遠。"),
               ("exp", "先停。線要畫在哪裡？先從只有一支水泵、一條直路開始想。")]))
    P.append(last(sn, "一條數線，車站在 2。離車站剛好 3 格的位置有幾個？下面第 1 站插旗子找找看。"))
    section("alg-u9", "離哪一支水泵比較近", P, "代數拾光九〈離哪個點比較近〉約翰．斯諾的水泵地圖")

def alg10():
    kid = dict(hat="cap", coat="#C8553D", shirt="#FFFDF6", skin="#F2CBA7", hair="#2B2621")
    stall = lambda x, c, t: (f'<g filter="url(#cm-cut)"><rect x="{x}" y="180" width="150" height="110" fill="#F7F1E1"/><path d="M{x-12} 180L{x+10} 120H{x+140}L{x+162} 180Z" fill="{c}"/></g>' + zh(x + 75, 165, t, 26, "#FFFDF6", 800))
    P = []
    P.append((bg("map") + slap(stall(230, "#3E6E9E", "甲攤"), .2) + slap(stall(430, "#C8553D", "乙攤"), .4) + pup(40, 236, s=.9, **kid, arm=-40, mouth="open") + expl("point", "smile"),
              "紙地圖上兩個園遊會的攤位，藍色的甲攤和紅色的乙攤",
              [("nar", "金門，學校的園遊會。兩個攤位賣同一種票。"),
               ("同學", "我們班要一起買，去哪一攤比較省？"),
               ("exp", "這是編出來的故事，票價也是為了好算。")]))
    P.append((bg("desk") + slap(label(300, 130, "甲：每張 12 元", -3, "#BFD3E6", size=20), .15) + slap(label(375, 220, "乙：先付 30 元，每張 6 元", 2, "#F3C9BC", size=20), .4) + expl("think", "flat"),
              "兩張價目表，甲每張十二元，乙先付三十元，每張六元",
              [("同學", "乙攤每張才 6 元，當然選乙！"),
               ("exp", "等一下，乙攤還沒拿到票，就先收了 30 元。")]))
    tk = lambda x, y, r: f'<g transform="rotate({r} {x+45} {y+25})"><g filter="url(#cm-cut)"><rect x="{x}" y="{y}" width="90" height="50" rx="4" fill="#F6E7B0"/></g>{zh(x+45, y+33, "票", 22)}</g>'
    P.append((bg("desk") + slap("".join(tk(230 + k * 58, 150 + (k % 2) * 46, -8 + k * 5) for k in range(5)), .15) + slap(label(370, 310, "買幾張？", -2, "#FFFDF6", size=24), .5) + pup(20, 250, s=.75, **kid, arm=-40, mouth="o", sweat=True) + expl("stop", "angry"),
              "方格紙上散著幾張票，下面寫著買幾張",
              [("同學", "可是我們還沒決定要買幾張……"),
               ("exp", "先停。張數不同，比較省的那一攤會不會換邊？")]))
    P.append(last(kid, "甲攤每張 12 元；乙攤先付 30 元，每張 6 元。乙從第幾張開始比較省？下面第 1 站算算看。"))
    section("alg-u10", "每張比較便宜的那一攤", P, "代數拾光十〈多買一張，哪種票划算〉園遊會（在地）")

if __name__ == "__main__":
    gp13(); gp42(); gp52(); gp62(); gp82(); gp84()
    g7b1(); g9a2(); g8a5(); g9a1()
    g7a1(); g7a2s(); g7a2f(); g7a2m(); g8a1()
    g7b2(); g7b3(); g7b4(); g7b5(); g7b6()
    g8a11(); g8a2(); g8a3(); g8a3g1(); g8a3g2(); g8a4()
    g8b1(); g8b1r(); g8b2(); g8b3(); g8b4(); g9a3(); g9b1(); g9b2(); g9b3()
    alg1(); alg2(); alg3(); alg4(); alg5(); alg6(); alg7(); alg8(); alg9(); alg10()
