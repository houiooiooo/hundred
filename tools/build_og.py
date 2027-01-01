#!/usr/bin/env python3
"""百千報：替每期產生社群分享縮圖 news/og/<id>.jpg（1200×630；2026-12-24 以前的期數是 .png，保留不轉）。

用法（在 repo 根目錄）：
  python3 tools/build_og.py            # 只替第 11 期起、還沒有縮圖的期數產生（舊期不補）
  python3 tools/build_og.py --only ID  # 只處理指定期數（可重複）
  python3 tools/build_og.py --force    # 已有縮圖也重畫
每一篇（單篇頁 news/a/<id>-<欄>.html）另有自己的縮圖 news/og/a/<id>-<欄>.jpg：當期的畫＋那一篇的標題
（2026-11-16 主編定，所有中文篇都做，包括舊期；英文版沿用預設圖）。
IG 限動直式圖不再存檔（主編 2026-12-24「照這樣改」）：限動鍵按下去由手機上的 story.js 照 render_story 的版面現做，
這裡只提供 story_spec()／issue_story_spec() 給 build_news_pages.py 寫進頁面與 news/story.json。
找不到中文明體字型時不產生任何圖片、印出警告並正常結束；
沒有縮圖的期數，文字頁會自動沿用網站預設分享圖。
"""
import argparse, glob, json
from datetime import datetime, timezone, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ISSUES = ROOT / "news" / "issues"
OUT = ROOT / "news" / "og"
W, H = 1200, 630
PAPER, INK, INK2, INK3, LINE, SEAL = "#f4f0e8", "#1b1a18", "#55514a", "#8d877c", "#d9d2c4", "#b0342a"
TPE = timezone(timedelta(hours=8))
WD = ["星期一", "星期二", "星期三", "星期四", "星期五", "星期六", "星期日"]

# 依序找：Noto Serif CJK（Debian/Ubuntu 套件 fonts-noto-cjk）的繁中字面
FONT_CANDIDATES = {
    "black": ["/usr/share/fonts/opentype/noto/NotoSerifCJK-Black.ttc"],
    "semibold": ["/usr/share/fonts/opentype/noto/NotoSerifCJK-SemiBold.ttc",
                 "/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc"],
    "regular": ["/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc"],
}


def find_font(kind):
    for p in FONT_CANDIDATES[kind] + sorted(glob.glob("/usr/share/fonts/**/NotoSerifCJK*.ttc", recursive=True)):
        if Path(p).exists():
            return p
    return None


def load(ImageFont, path, size):
    # .ttc 內含 JP/KR/SC/TC/HK；找出 TC 那一個字面
    for i in range(10):
        try:
            f = ImageFont.truetype(path, size, index=i)
        except OSError:
            break
        if "TC" in " ".join(f.getname()):
            return f
    return ImageFont.truetype(path, size)


def when(x):
    try:
        t = datetime.fromisoformat(x["published"]).astimezone(TPE)
        return f"{t.year} 年 {t.month} 月 {t.day} 日　{WD[t.weekday()]}"
    except Exception:
        return x.get("date", "")


def wrap(draw, text, font, maxw):
    """逐字換行（中文不靠空白斷行）；避免標點出現在行首。"""
    lines, cur = [], ""
    for ch in text:
        if draw.textlength(cur + ch, font=font) <= maxw or not cur:
            cur += ch
        else:
            if ch in "，。、：；！？」』）》〉…—,.":
                cur += ch  # 標點掛在行尾
                continue
            lines.append(cur)
            cur = ch
    if cur:
        lines.append(cur)
    return lines


ART_DIR = ROOT / "news" / "art"
LEGACY_ROTATION = 20  # 只給沒寫 art 的舊期輪流用，固定不改；畫的張數只記在 meta/editor.art_count
DARK, CREAM, CREAM2, CREAM3, SEAL_D = "#121110", "#ebe6dc", "#b3ac9f", "#7a7469", "#d0574a"


def paste_art(img, Image, n, box):
    """把侯百千的畫（米白線、透明底）縮放貼進 box=(x0,y0,x1,y1)，置中。"""
    p = ART_DIR / f"{n:02d}.webp"
    if not p.exists():
        return
    art = Image.open(p).convert("RGBA")
    bw, bh = box[2] - box[0], box[3] - box[1]
    art.thumbnail((bw, bh), Image.LANCZOS)
    color = Image.new("RGBA", art.size, CREAM)
    color.putalpha(art.getchannel("A"))
    img.paste(color, (box[0] + (bw - art.width) // 2, box[1] + (bh - art.height) // 2), color)


def cover_photo(x, Image):
    """這一期自己的封面圖（JSON 的 cover，本站網址）；沒寫就回 None，照舊用畫。"""
    c = x.get("cover")
    p = ROOT / c.split("/hundred/", 1)[1] if c and "/hundred/" in c else None
    return Image.open(p).convert("RGB") if p and p.exists() else None


def render_cover(photo, title, x, fonts, ImageFont, Image, ImageDraw, head=""):
    """有自己封面圖的期（2026-12-23 主編：使用說明用截圖當封面）：左邊滿版截圖，右邊報頭、篇名（整期縮圖是標語）。head 是報頭下面那行小字。"""
    img = Image.new("RGB", (W, H), DARK)
    d = ImageDraw.Draw(img)
    k = max(560 / photo.width, H / photo.height)
    s = photo.resize((round(photo.width * k), round(photo.height * k)), Image.LANCZOS)
    img.paste(s.crop(((s.width - 560) // 2, 0, (s.width - 560) // 2 + 560, H)), (0, 0))
    L, R = 630, W - 70
    brand = load(ImageFont, fonts["black"], 40)
    d.text((L, 70), "百 千 報", font=brand, fill=SEAL_D)
    d.text((L + d.textlength("百 千 報", font=brand) + 18, 86), "The Hundred", font=load(ImageFont, fonts["regular"], 22), fill=CREAM3)
    small = load(ImageFont, fonts["regular"], 26)
    d.text((L, 134), head or ("特刊" if x.get("special") else when(x)), font=small, fill=CREAM2)
    for size in (56, 50, 44, 38):
        f = load(ImageFont, fonts["semibold"], size)
        lines = wrap(d, title, f, R - L)
        if len(lines) <= 3:
            break
    y = 235
    for ln in lines:
        d.text((L, y), ln, font=f, fill=CREAM)
        y += int(size * 1.45)
    if x.get("cover_caption"):  # 封面是別人的作品或展場照時，縮圖也印圖說
        d.text((L, 500), x["cover_caption"], font=load(ImageFont, fonts["regular"], 20), fill=CREAM3)
    d.text((L, 540), "侯百千 主編", font=small, fill=CREAM3)
    return img


def render(meta, x, fonts, ImageFont, Image, ImageDraw):
    """2026-11-12 主編定：分享縮圖用侯百千的畫，不放新聞標題，與滑卡封面同一張。
    2026-12-24 主編改：開場白換成標語（一個詞，JSON 的 opening，不加標籤）；沒有標語的（夜刊）印標題。"""
    photo = cover_photo(x, Image)
    if photo:
        t = x.get("opening") or meta.get("title") or meta.get("special") or ""
        return render_cover(photo, t, x, fonts, ImageFont, Image, ImageDraw, meta["special"] if meta.get("special") not in (None, t) else "")
    img = Image.new("RGB", (W, H), DARK)
    d = ImageDraw.Draw(img)
    no_i = int(x.get("issue_no") or meta.get("issue_no") or 0)
    try:
        art_n = int(x.get("art") or 0)
    except (TypeError, ValueError):
        art_n = 0
    if art_n < 1 and x.get("edition") == "night":
        art_n = night_art(no_i)
    if art_n < 1 or not (ART_DIR / f"{art_n:02d}.webp").exists():
        art_n = (no_i - 1) % LEGACY_ROTATION + 1 if no_i > 0 else 0
    if art_n:
        paste_art(img, Image, art_n, (50, 50, 570, 580))
    L, R = 630, W - 70
    brand = load(ImageFont, fonts["black"], 40)
    d.text((L, 70), "百 千 報", font=brand, fill=SEAL_D)
    en = load(ImageFont, fonts["regular"], 22)
    d.text((L + d.textlength("百 千 報", font=brand) + 18, 86), "The Hundred", font=en, fill=CREAM3)
    small = load(ImageFont, fonts["regular"], 26)
    head = meta['special'] if meta.get("special") else f"第 {no_i} 期"
    line = f"{head}　{when(x)}"
    if d.textlength(line, font=small) > R - L:  # 特輯名稱太長時日期換到下一行，避免被裁掉
        d.text((L, 134), head, font=small, fill=CREAM2)
        d.text((L, 168), when(x), font=small, fill=CREAM2)
    else:
        d.text((L, 134), line, font=small, fill=CREAM2)
    word = x.get("opening") or ""
    text = word or meta.get("title") or ""
    for size in ((92, 84, 76, 68, 60) if word else (46, 42, 38, 34, 30)):
        f = load(ImageFont, fonts["semibold"], size)
        lines = wrap(d, text, f, R - L)
        if len(lines) <= (1 if word else 6):
            break
    lh = int(size * 1.55)
    top = 200 + (470 - 200 - lh * len(lines)) // 2 + 20
    for i, ln in enumerate(lines):
        d.text((L, top + i * lh), ln, font=f, fill=CREAM)
    credit = "侯百千 主編"
    d.text((L, 540), credit, font=small, fill=CREAM3)
    return img


KEYS = ["news", "main", "lesson", "tattoo", "music", "own", "craft", "lit", "far", "now", "astro", "work"]
COL = {"news": "新聞", "tattoo": "刺青", "music": "音樂", "own": "百千", "craft": "興趣的藝術", "lit": "文學", "far": "遠方", "now": "此刻", "astro": "塔羅與占星", "work": "停留"}


def column(key, o):
    """欄名，跟 build_news_pages.py 的 column() 一致。"""
    if key[0] == "n" and key[1:].isdigit():
        return {"回顧": "意識科學", "聽": "音樂"}.get(o.get("tag"), o.get("tag") or "夜刊")
    if "反方" in (o.get("sub"), o.get("series"), o.get("label")) or "Counterpoint" in (o.get("series"), o.get("label")):
        return "反方"
    if o.get("tag"):  # 特輯自己標的欄名（例如「rave 特輯」），跟 build_news_pages.py 一致
        return o["tag"]
    if key == "main":
        return o.get("label") or "反方"
    if key == "lesson":
        return o.get("series") or "意識科學"
    return COL.get(key, key)


def articles(x):
    if x.get("items"):
        return [(f"n{i + 1}", it) for i, it in enumerate(x["items"]) if it.get("title")]
    return [(k, x[k]) for k in KEYS if isinstance(x.get(k), dict) and x[k].get("title") and x[k].get("body")]


def night_art(no_i):
    """夜刊沒寫 art 時，回傳同期數日刊的 art（跟 build_news_pages.sync_night_art 同一規則）。"""
    import json
    for f in sorted((ROOT / "news" / "issues").glob("*.json")):
        try:
            d = json.loads(f.read_text())
        except Exception:
            continue
        if d.get("edition") != "night" and not d.get("special") and d.get("issue_no") == no_i and isinstance(d.get("art"), int) and d["art"] >= 1:
            return d["art"]
    return 0


def art_of(meta, x):
    no_i = int(x.get("issue_no") or meta.get("issue_no") or 0)
    try:
        n = int(x.get("art") or 0)
    except (TypeError, ValueError):
        n = 0
    if n < 1 or not (ART_DIR / f"{n:02d}.webp").exists():
        n = (no_i - 1) % LEGACY_ROTATION + 1 if no_i > 0 else 0
    if x.get("edition") == "night" and not (isinstance(x.get("art"), int) and x["art"] >= 1):
        n = night_art(no_i) or 3  # 夜刊共用同期日刊的畫；build_news_pages 的 sync_night_art 還沒跑時，這裡自己去同期日刊找
    return n, no_i


def wrap_words(draw, text, font, maxw):
    """跟 wrap() 一樣逐字換行，但英文單字、數字不拆開。"""
    import re
    toks = re.findall(r"[A-Za-z0-9'’&.\-]+|\s+|.", text)
    lines, cur = [], ""
    for t in toks:
        if draw.textlength(cur + t, font=font) <= maxw or not cur.strip():
            cur += t
        elif t.isspace():
            lines.append(cur.rstrip()); cur = ""
        elif len(t) == 1 and t in "，。、：；！？」』）》〉…—,.":
            cur += t
        else:
            head = re.search(r"[「『（《〈]*$", cur).group(0)  # 開頭的括號不掛在行尾，帶到下一行
            head = head if head != cur else ""
            lines.append(cur[:len(cur) - len(head)].rstrip()); cur = head + t
        while draw.textlength(cur.rstrip("，。、：；！？」』）》〉…—,."), font=font) > maxw and len(cur) > 1:  # 行尾標點可以超出一點，不掉到下一行開頭；  # 單字比整行還長才拆
            k = len(cur)
            while k > 1 and draw.textlength(cur[:k], font=font) > maxw:
                k -= 1
            lines.append(cur[:k]); cur = cur[k:]
    if cur.strip():
        lines.append(cur.strip())
    if len(lines) == 2 and len(lines[1]) == 1 and "・" in text:  # 只剩一個字掉到第二行：改在「・」後面換行
        i = text.index("・") + 1
        if draw.textlength(text[:i], font=font) <= maxw and draw.textlength(text[i:], font=font) <= maxw:
            lines = [text[:i], text[i:].strip()]
    return lines


def render_article(meta, x, key, o, fonts, ImageFont, Image, ImageDraw):
    """單篇縮圖：當期的畫＋報頭＋期數・欄名＋這一篇的標題。"""
    photo = cover_photo(x, Image)
    if photo:
        return render_cover(photo, o.get("title") or "", x, fonts, ImageFont, Image, ImageDraw)
    img = Image.new("RGB", (W, H), DARK)
    d = ImageDraw.Draw(img)
    art_n, no_i = art_of(meta, x)
    if art_n:
        paste_art(img, Image, art_n, (50, 50, 570, 580))
    L, R = 630, W - 70
    brand = load(ImageFont, fonts["black"], 40)
    d.text((L, 70), "百 千 報", font=brand, fill=SEAL_D)
    en = load(ImageFont, fonts["regular"], 22)
    d.text((L + d.textlength("百 千 報", font=brand) + 18, 86), "The Hundred", font=en, fill=CREAM3)
    small = load(ImageFont, fonts["regular"], 26)
    head = meta["special"] if meta.get("special") else f"第 {no_i} 期"
    if column(key, o) == head:  # 欄名就是特輯名時不重複
        head = ""
    col = load(ImageFont, fonts["semibold"], 26)
    d.text((L, 134), column(key, o), font=col, fill=SEAL_D)
    d.text((L + d.textlength(column(key, o), font=col) + 16, 134), head, font=small, fill=CREAM2)
    text = o.get("title") or ""
    for size in (50, 46, 42, 38, 34, 30):
        f = load(ImageFont, fonts["semibold"], size)
        lines = wrap_words(d, text, f, R - L)
        if len(lines) <= 5:
            break
    lh = int(size * 1.5)
    top = 200 + (500 - 200 - lh * len(lines)) // 2 + 10
    for i, ln in enumerate(lines):
        d.text((L, top + i * lh), ln, font=f, fill=CREAM)
    d.text((L, 540), "侯百千 主編", font=small, fill=CREAM3)
    return img


SW, SH = 1080, 1920


def render_story(meta, x, key, o, fonts, ImageFont, Image, ImageDraw):
    """IG 限動用直式圖（1080×1920）：上半當期的畫，下半報頭、欄名・期數、篇名。連結貼紙由發的人自己加，所以下方留白。"""
    img = Image.new("RGB", (SW, SH), DARK)
    d = ImageDraw.Draw(img)
    L, R = 110, SW - 110
    text = o.get("title") or ""
    # 只印標題後字變少：一行放得下就用大字，兩行以內用次大字；整塊再往下移一點，下面不會空一大塊（2026-12-24）
    for size, most in ((120, 1), (96, 2), (94, 1), (84, 2), (76, 5), (68, 5), (62, 5), (56, 5), (50, 5), (44, 99)):
        f = load(ImageFont, fonts["semibold"], size)
        lines = wrap_words(d, text, f, R - L)
        if len(lines) <= most and len(lines[-1].strip()) > 1:  # 不讓最後一行只剩一個字
            break
    lh = int(size * 1.45)
    dy = max(0, min(100, (SH - 220 - (1230 + len(lines) * lh + 90)) // 2))
    art_n, no_i = art_of(meta, x)
    photo = cover_photo(x, Image)
    if photo:
        photo.thumbnail((SW - 280, 740), Image.LANCZOS) if photo.height > 740 else None
        m = Image.new("L", (photo.width * 2, photo.height * 2), 0)
        ImageDraw.Draw(m).rounded_rectangle((0, 0, photo.width * 2 - 1, photo.height * 2 - 1), 48, fill=255)
        img.paste(photo, ((SW - photo.width) // 2, 220 + dy), m.resize(photo.size, Image.LANCZOS))
    elif art_n:
        paste_art(img, Image, art_n, (140, 230 + dy, SW - 140, 930 + dy))
    brand = load(ImageFont, fonts["black"], 60)
    d.text((L, 1020 + dy), "百 千 報", font=brand, fill=SEAL_D)
    en = load(ImageFont, fonts["regular"], 32)
    d.text((L + d.textlength("百 千 報", font=brand) + 24, 1044 + dy), "The Hundred", font=en, fill=CREAM3)
    small = load(ImageFont, fonts["regular"], 38)
    col = load(ImageFont, fonts["semibold"], 38)
    c = column(key, o)
    head = meta["special"] if meta.get("special") else f"第 {no_i} 期"
    if head in (c, o.get("title")):  # 欄名或篇名就是特輯名時不重複
        head = ""
    d.text((L, 1120 + dy), c, font=col, fill=SEAL_D)
    d.text((L + d.textlength(c, font=col) + 22, 1120 + dy), head, font=small, fill=CREAM2)
    for i, ln in enumerate(lines):
        d.text((L, 1230 + dy + i * lh), ln, font=f, fill=CREAM)
    d.text((L, 1230 + dy + len(lines) * lh + 40), "侯百千 主編", font=small, fill=CREAM3)
    return img


def story_spec(meta, x, key, o, root="../../"):
    """手機現做限動圖要的資料：跟 render_story 畫同一張圖，交給網頁上的 story.js 在手機上畫。
    root 是從那一頁回到網站根目錄的相對路徑（單篇頁是 ../../；news/story.json 用空字串，由讀的那頁補）。"""
    art_n, no_i = art_of(meta, x)
    c = x.get("cover")
    cover = c.split("/hundred/", 1)[1] if c and "/hundred/" in c else None
    if cover and not (ROOT / cover).exists():
        cover = None
    col = column(key, o)
    head = meta["special"] if meta.get("special") else f"第 {no_i} 期"
    if head in (col, o.get("title")):  # 欄名或篇名就是特輯名時不重複，跟 render_story 一致
        head = ""
    spec = {"k": "news", "col": col, "head": head, "title": o.get("title") or ""}
    if cover:
        spec["cover"] = root + cover
    elif art_n:
        spec["art"] = root + f"news/art/{art_n:02d}.webp"
    return spec


def issue_story_spec(meta, x, root=""):
    """整期限動圖（滑卡封面的「整期限動」鍵）：上半當期的畫，下半特輯名或期數、標題。
    大字印標語（一個詞，JSON 的 opening，主編 2026-12-24 定）；沒有標語的（夜刊）印標題：特輯用整期標題，日刊用第一篇的標題，夜刊用該篇標題，
    都是 news/issues/index.json 那一期的 title（最早十期是頭條那篇的標題）。沒有標題就回 None。"""
    word = x.get("opening") or ""
    title = word or meta.get("title") or ""
    if not title:
        return None
    _, no_i = art_of(meta, x)
    tag = "特輯" if meta.get("special") else ("夜刊" if x.get("edition") == "night" else f"第 {no_i} 期")
    if word and meta.get("special") and meta["special"] != word:
        tag = meta["special"]
    spec = story_spec(meta, x, "issue", {"title": title, "tag": tag}, root)
    if word:
        spec["head"] = ""  # tag 已經寫了期數或特輯名
    return spec


ABOUT_STORY = {"k": "news", "col": "關於本報", "head": "", "title": "百千報＝100%私人報", "art": "news/art/03.webp"}  # 跟 render_about_story 同一張


def render_about_story(fonts, ImageFont, Image, ImageDraw):
    """「關於本報」頁的限動直式圖 news/og/s/about.jpg：一張畫＋報頭＋「百千報＝100%私人報」。"""
    img = Image.new("RGB", (SW, SH), DARK)
    d = ImageDraw.Draw(img)
    paste_art(img, Image, 3, (140, 230, SW - 140, 930))
    L = 110
    brand = load(ImageFont, fonts["black"], 60)
    d.text((L, 1020), "百 千 報", font=brand, fill=SEAL_D)
    en = load(ImageFont, fonts["regular"], 32)
    d.text((L + d.textlength("百 千 報", font=brand) + 24, 1044), "The Hundred", font=en, fill=CREAM3)
    col = load(ImageFont, fonts["semibold"], 38)
    d.text((L, 1120), "關於本報", font=col, fill=SEAL_D)
    f = load(ImageFont, fonts["semibold"], 76)
    d.text((L, 1230), "百千報＝100%私人報", font=f, fill=CREAM)
    small = load(ImageFont, fonts["regular"], 38)
    d.text((L, 1230 + 110 + 40), "侯百千 主編", font=small, fill=CREAM3)
    return img


def render_default(fonts, ImageFont, Image, ImageDraw):
    """網站預設分享圖 news/og/default.png：一張畫＋報頭。"""
    img = Image.new("RGB", (W, H), DARK)
    d = ImageDraw.Draw(img)
    paste_art(img, Image, 3, (50, 50, 570, 580))
    L = 630
    brand = load(ImageFont, fonts["black"], 64)
    d.text((L, 210), "百 千 報", font=brand, fill=SEAL_D)
    en = load(ImageFont, fonts["regular"], 30)
    d.text((L + 4, 300), "The Hundred", font=en, fill=CREAM3)
    small = load(ImageFont, fonts["regular"], 28)
    d.text((L + 4, 380), "侯百千 主編", font=small, fill=CREAM2)
    return img


def soft_patch(path):
    """封面畫有沒有轉檔弄出來的模糊反白（2026-12-23 第 53 期）：整塊平滑的中間調，沒有筆觸。
    成因是估紙色時把大片墨黑當成紙；重轉時估紙色的範圍要比最大的黑塊大，或直接用整張的紙色。"""
    try:
        import numpy as np
        from PIL import Image, ImageFilter as F
    except ImportError:
        return False
    im = Image.open(path).convert("RGBA").getchannel("A")
    arr = lambda i: np.asarray(i, dtype=np.float32)
    a, g = arr(im), arr(im.filter(F.GaussianBlur(2.2)))
    gy, gx = np.gradient(g)
    m = np.hypot(gx, gy)
    hf = arr(Image.fromarray(np.clip(np.abs(a - arr(im.filter(F.GaussianBlur(1.5)))) * 8, 0, 255).astype("uint8")).filter(F.BoxBlur(4))) / 8
    ok = (g > 45) & (g < 235) & (hf < 2.2) & (m > 1) & (m < 16)
    h, w = (ok.shape[0] // 8) * 8, (ok.shape[1] // 8) * 8
    return int((ok[:h, :w].reshape(h // 8, 8, w // 8, 8).mean((1, 3)) > .9).sum()) >= 3


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", action="append", default=[])
    ap.add_argument("--force", action="store_true")
    a = ap.parse_args()
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        print("警告：沒有 Pillow（pip install pillow），略過縮圖")
        return
    fonts = {k: find_font(k) for k in FONT_CANDIDATES}
    if not all(fonts.values()):
        print("警告：找不到 Noto Serif CJK 字型（apt 套件 fonts-noto-cjk），略過縮圖；文字頁會沿用預設分享圖")
        return
    if a.force or not (OUT / "default.png").exists():
        OUT.mkdir(exist_ok=True)
        render_default(fonts, ImageFont, Image, ImageDraw).save(OUT / "default.png", optimize=True)
        print("預設分享圖：news/og/default.png")
    issues = json.loads((ISSUES / "index.json").read_text("utf-8"))["issues"]
    OUT.mkdir(exist_ok=True)
    made = 0
    for meta in issues:
        iid = meta["id"]
        if a.only and iid not in a.only:
            continue
        if meta.get("lang") == "en":
            continue  # 英文版沿用預設分享圖
        if not a.only and not meta.get("special") and int(meta.get("issue_no") or 0) < 11:
            continue  # 2026-11-11 他定：從第 11 期開始，舊期不補
        png, out = OUT / f"{iid}.png", OUT / f"{iid}.jpg"  # 新的存 JPEG（2026-12-24）；舊期的 PNG 留著，重畫時也照原格式
        if (png.exists() or out.exists()) and not a.force:
            continue
        if png.exists():
            out = png
        x = json.loads((ISSUES / f"{iid}.json").read_text("utf-8"))
        art = ROOT / "news" / "art" / f"{x.get('art') or 0:02d}.webp" if isinstance(x.get("art"), int) else None
        if art and art.exists() and soft_patch(art):
            print(f"警告：封面畫 {art.name} 裡有一塊模糊的反白，多半是轉檔弄出來的，先對原作再上線")
        im = render(meta, x, fonts, ImageFont, Image, ImageDraw)
        if out.suffix == ".png":
            im.save(out, optimize=True)
        else:
            im.convert("RGB").save(out, "JPEG", quality=86, optimize=True, progressive=True)
        made += 1
        print(f"縮圖：news/og/{out.name}")
    print(f"產生 {made} 張縮圖")
    # 單篇縮圖：所有中文篇，缺的才畫（--force 全部重畫；--only 只畫那幾期）
    (OUT / "a").mkdir(exist_ok=True)
    made_a = 0
    for meta in issues:
        iid = meta["id"]
        if meta.get("lang") == "en" or (a.only and iid not in a.only):
            continue
        x = json.loads((ISSUES / f"{iid}.json").read_text("utf-8"))
        for key, o in articles(x):
            out = OUT / "a" / f"{iid}-{key}.jpg"
            if out.exists() and not a.force:
                continue
            render_article(meta, x, key, o, fonts, ImageFont, Image, ImageDraw).save(out, "JPEG", quality=86, optimize=True, progressive=True)
            made_a += 1
    print(f"產生 {made_a} 張單篇縮圖")
    # 限動直式圖不再產生（2026-12-24）：改由手機現做，見 story.js 與 story_spec()

if __name__ == "__main__":
    main()
