"""把學校的 IGP 空白表格（.docx）轉成網頁用的範本 igp-template.json。
用法：python3 _原始碼/igp-template.py 空白表格.docx
表格改版時重跑一次；找不到原本的欄位會直接報錯，不會默默產出錯的範本。只能用「沒有填過」的空白表格（repo 是公開的）。

範本裡的記號（igp.js 會換掉）：⟦B:編號⟧ 勾選框、⟦NAME⟧ 等文字欄、⟦COURSES⟧ 課程方案、⟦NOTES⟧ 晤談紀錄。"""
import base64, copy, json, pathlib, re, sys, zipfile
from lxml import etree

NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
W = "{%s}" % NS
src = zipfile.ZipFile(sys.argv[1])
root = etree.fromstring(src.read("word/document.xml"))
body = root[0]
text = lambda e: "".join(t.text or "" for t in e.iter(W + "t"))
rows = lambda t: t.findall(W + "tr")
cells = lambda r: r.findall(W + "tc")
nosp = lambda s: re.sub(r"\s+", "", s)


def table(marker):
    hit = [t for t in body.findall(W + "tbl") if marker in nosp(text(t))]
    assert len(hit) == 1, "表格裡找不到（或不只一個）：" + marker
    return hit[0]


def put(tc, token, size=24, middle=False):
    """在空白儲存格放記號"""
    if middle:
        etree.SubElement(tc.find(W + "tcPr"), W + "vAlign").set(W + "val", "center")
    assert not text(tc).strip(), "儲存格不是空的：" + text(tc)
    p = tc.find(W + "p")
    r = etree.SubElement(p, W + "r")
    pr = etree.SubElement(r, W + "rPr")
    f = etree.SubElement(pr, W + "rFonts")
    for k in ("ascii", "eastAsia", "hAnsi", "cs"):
        f.set(W + k, "標楷體")
    for k in ("sz", "szCs"):
        etree.SubElement(pr, W + k).set(W + "val", str(size))
    t = etree.SubElement(r, W + "t")
    t.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
    t.text = token


def grow(tr):
    """固定列高改成「至少」，內容多的時候才不會被切掉"""
    h = tr.find(W + "trPr/" + W + "trHeight")
    if h is not None:
        h.set(W + "hRule", "atLeast")


boxes = []


def mark(tc, prefix, nested=False):
    """把儲存格裡每個 □ 換成記號，依序記下編號。nested：「內容調整（」後面的算它的細項"""
    ts = [t for p in tc.findall(W + "p") for t in p.iter(W + "t")]
    joined = "".join((t.text or "") for t in ts)
    labels = [nosp(re.split(r"[（）：]", x)[0]) for x in joined.split("□")[1:]]
    opens = ["（" in x for x in joined.split("□")[1:]]
    ids, parent = [], ""
    for lab, op in zip(labels, opens):
        if nested and op:
            parent = lab
            ids.append(prefix + "|" + lab)
        else:
            ids.append(prefix + "|" + (parent + "|" if parent else "") + lab)
    assert len(set(ids)) == len(ids), ids
    it = iter(ids)
    for t in ts:
        if t.text:
            t.text = re.sub("□", lambda m: "⟦B:" + next(it) + "⟧", t.text)
    boxes.extend(ids)


# 一、基本資料；（四）教育轉銜的國中校名
put(cells(rows(table("（一）基本資料"))[1])[1], "⟦NAME⟧", 24, True)
r = [x for x in rows(table("教育轉銜紀錄")) if nosp(text(cells(x)[0])) == "國中"]
assert len(r) == 1
put(cells(r[0])[1], "⟦SCHOOL⟧", 20, True)

# 三、優弱勢能力評析
t = table("優勢能力勾選")
c = cells(rows(t)[2])
assert len(c) == 6
for i, tc in enumerate(c):
    mark(tc, ("優" if i < 3 else "弱") + "|" + ["認知特質", "情意特質", "學科能力"][i % 3])
last = rows(t)[-1]
assert "質性描述" in text(rows(t)[-2]) and len(cells(last)) == 2
grow(last)
put(cells(last)[0], "⟦STRONG⟧", 22)
put(cells(last)[1], "⟦WEAK⟧", 22)

# 四、教育需求評估
t = table("領域學習課程")
need = {"領域學習課程": ("領域", False), "特殊需求課程": ("特需", False), "認知教學方面": ("認知", True),
        "情意輔導方面": ("情意", True), "技能培訓方面": ("技能", True)}
for r in rows(t)[1:]:
    c = cells(r)
    k = need.pop(nosp(text(c[1])), None)
    if k:
        for tc in c[2:]:
            mark(tc, *k)
assert not need, need


def fragment(e):
    """單獨序列化時 lxml 會重複宣告命名空間；放回同一份文件裡，不需要"""
    e = copy.deepcopy(e)
    for x in e.iter():                  # 段落編號在同一份文件裡不能重複
        for k in [k for k in x.attrib if k.endswith(("}paraId", "}textId"))]:
            del x.attrib[k]
    return re.sub(r'(<w:\w+)((?: xmlns:\w+="[^"]*")+)', r"\1", etree.tostring(e, encoding="unicode", with_tail=False), count=1)


# 五、課程方案：「(一)XX課程」＋表格，變成可以重複的一段
head = [p for p in body.findall(W + "p") if "XX課程" in text(p)]
assert len(head) == 1
head = head[0]
tbl = head.getnext()
assert tbl.tag == W + "tbl" and "課程設計" in text(tbl)
hold = etree.Element(W + "p")
head.addprevious(hold)
blank = fragment(head) + fragment(tbl)
# 週次列的最上面多一列「全學期」，寫這門課大方向的教育目標與輔導重點（表格沒有專屬欄位）
gr = copy.deepcopy(rows(tbl)[1])
grow(gr)
gc = cells(gr)
for tc in gc:
    for p in tc.findall(W + "p")[1:]:
        tc.remove(p)
put(gc[0], "全學期", 22, True)
put(gc[1], "⟦GOAL⟧", 22)
rows(tbl)[1].addprevious(gr)
ts = [x for x in head.iter(W + "t")]
ts[0].text = "⟦COURSE⟧"
for x in ts[1:]:
    x.text = ""
course = fragment(head) + fragment(tbl)
body.remove(head)
body.remove(tbl)

# 八、晤談或輔導紀錄：一列可以重複
hit = [p for p in body.findall(W + "p") if "晤談或輔導紀錄" in text(p)]
assert len(hit) == 1
t = hit[0].getnext()
while t.tag != W + "tbl":
    t = t.getnext()
rs = rows(t)
empty = fragment(rs[1])
nblank = len(rs) - 1
nr = copy.deepcopy(rs[1])
grow(nr)
for tc, k in zip(cells(nr), ["N_DATE", "N_WHO", "N_TOPIC", "N_TEXT", "N_BY"]):
    put(tc, "⟦" + k + "⟧", 20)
hold2 = etree.Element(W + "tr")
rs[1].addprevious(hold2)
for x in rs[1:]:
    t.remove(x)

hold.text = "⟦COURSES⟧"
hold2.text = "⟦NOTES⟧"
doc = etree.tostring(root, encoding="unicode")
doc = doc.replace("<w:p>⟦COURSES⟧</w:p>", "⟦COURSES⟧").replace("<w:tr>⟦NOTES⟧</w:tr>", "⟦NOTES⟧")
assert "<w:p>⟦" not in doc and "<w:tr>⟦" not in doc
doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + doc

files = {}
for n in src.namelist():
    if n == "word/document.xml":
        files[n] = {"t": doc}
    elif n == "docProps/core.xml":      # 不留作者姓名
        files[n] = {"t": re.sub(r"(<(dc:creator|cp:lastModifiedBy)>)[^<]*", r"\1", src.read(n).decode())}
    elif n.endswith((".xml", ".rels")):
        files[n] = {"t": src.read(n).decode("utf-8")}
    else:
        files[n] = {"b": base64.b64encode(src.read(n)).decode()}

here = pathlib.Path(__file__).resolve().parent
data = json.dumps({"boxes": boxes, "course": course, "courseBlank": blank, "note": fragment(nr), "noteBlank": empty, "noteRows": nblank, "files": files}, ensure_ascii=False, separators=(",", ":"))
for d in (here, here.parent):
    (d / "igp-template.json").write_text(data, encoding="utf-8")
print(len(boxes), "個勾選框，", len(data) // 1024, "KB")
