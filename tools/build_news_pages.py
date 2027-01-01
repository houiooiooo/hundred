#!/usr/bin/env python3
"""百千報：產生每期的靜態文字頁、往期目錄與 sitemap，讓搜尋引擎讀得到。

用法（在 repo 根目錄）：python3 tools/build_news_pages.py
每次新增或修改 news/issues/*.json 之後跑一次，再一起 commit。
"""
import html, json, re
from urllib.parse import quote
from datetime import datetime, timezone, timedelta
from pathlib import Path
import sys as _sys
_sys.path.insert(0, str(Path(__file__).resolve().parent))
import own_en
from build_og import story_spec, issue_story_spec, ABOUT_STORY  # 限動圖改手機現做（主編 2026-12-24「照這樣改」）
STORY = {}  # news/story.json：滑卡（news/index.html）的限動鍵用，代號 → 畫圖資料，圖片路徑相對於網站根目錄

ROOT = Path(__file__).resolve().parent.parent
NEWS = ROOT / "news"
ISSUES = NEWS / "issues"
OUT = NEWS / "p"
SITE = "https://houiooiooo.github.io/hundred/"
TPE = timezone(timedelta(hours=8))
WD = ["星期一", "星期二", "星期三", "星期四", "星期五", "星期六", "星期日"]

esc = lambda s: html.escape(str(s if s is not None else ""), quote=True)


def when(x):
    try:
        t = datetime.fromisoformat(x["published"]).astimezone(TPE)
        if EN:
            return f"{t:%A} {t.day} {t:%B %Y}, {t:%H:%M}"
        return f"{t.year}年{t.month}月{t.day}日 {WD[t.weekday()]} {t:%H:%M}"
    except Exception:
        return x.get("date", "")


URL_RE = re.compile(r"https?://[^\s<>\"'，。；：、（）「」『』【】《》〈〉！？\u3000]+")


INL_RE = re.compile(r"\[([^\[\]\n]{1,80})\]\((https://[^\s()<>]+|mailto:[\w.+-]+@[\w.-]+)\)")


def inlinks(h):
    """正文句子裡的連結「[文字](https://…)」或 mailto（2027-01-01〈We're No Here〉起，與滑卡 news/index.html 的 inlinks 一致）。吃已經 esc 過的字串。"""
    return INL_RE.sub(lambda m: f'<a href="{m[2]}"' + (' target="_blank" rel="noopener"' if m[2].startswith("http") else "") + f">{m[1]}</a>", h)


GO_RE = re.compile(r"([^\n｜]{1,20})｜(https://houiooiooo\.github\.io/hundred/[\w/#.?=&-]*)")


def linkify(s):
    """附註裡的網址：照樣顯示完整網址原文，網址本身變成另開分頁的連結（2026-12-12 主編定；與滑卡 news/index.html 的 linkify 一致）。"""
    s = str(s if s is not None else "")
    out, last = [], 0
    for m in URL_RE.finditer(s):
        u = m.group(0)
        while u and (u[-1] in ".,;:!?'\"" or (u[-1] == ")" and u.count(")") > u.count("("))):
            u = u[:-1]
        if len(u) <= len("https://"):
            continue
        out.append(esc(s[last:m.start()]))
        out.append(f'<a href="{esc(u)}" target="_blank" rel="noopener">{esc(u)}</a>')
        last = m.start() + len(u)
    out.append(esc(s[last:]))
    return "".join(out)


def paras(s):
    out = []
    for p in re.split(r"\n\s*\n", str(s or "")):
        p = p.strip()
        if not p:
            continue
        if p.startswith("### "):  # 章節裡的小節標題（2026-12-12《音箱搬到中央》附記起）
            out.append(f'<h4 class="chap sec" style="font-size:1.1em;font-weight:500;line-height:1.5;margin:28px 0 12px;letter-spacing:.02em">{esc(p[4:].strip())}</h4>')
            continue
        if p.startswith("## "):  # 正文裡的章節標題（2026-12-08《囝仔人，有耳無嘴》起）
            out.append(f'<h3 class="chap" style="font-size:1.3em;font-weight:500;line-height:1.5;margin:36px 0 16px;letter-spacing:.02em">{esc(p[3:].strip())}</h3>')
            continue
        g = GO_RE.fullmatch(p)
        if g:  # 正文裡單獨一段「文字｜本站網址」＝一顆按鈕（2026-12-23《百千世界如何玩？》起，與滑卡 news/index.html 的 paras 一致）
            out.append(f'<p class="go"><a class="bkb" href="{esc(g[2])}" target="_blank" rel="noopener">{esc(g[1])} →</a></p>')
            continue
        p = inlinks(esc(p)).replace("\n", "<br>")
        p = re.sub(r" ?\[(\d{1,2})\]" if EN else r"\[(\d{1,2})\]", r'<sup class="fn">\1</sup>', p)
        out.append(f"<p>{p}</p>")
    return "".join(out)


def body_html(s):
    """正文；有「背景｜標題」段落時，從那段到結尾顯示成獨立方框（與滑卡 news/index.html 的 bodyHtml 一致）。"""
    ps = [p.strip() for p in re.split(r"\n\s*\n", str(s or "")) if p.strip()]
    i = next((k for k, p in enumerate(ps) if re.match(r"(背景|小筆記|一眼看懂)｜|(Background|Note|At a glance) \| ", p)), -1)
    if i < 0:
        return f'<div class="body">{paras(s)}</div>'
    head = re.sub(r" ?\[(\d{1,2})\]" if EN else r"\[(\d{1,2})\]", r'<sup class="fn">\1</sup>', esc(ps[i]))
    return (f'<div class="body">{paras((chr(10)*2).join(ps[:i]))}</div>'
            f'<aside class="bg"><div class="bgt">{head}</div><div class="body">{paras((chr(10)*2).join(ps[i+1:]))}</div></aside>')


EN = False  # 英文版（每期 JSON 的 lang 為 "en"）時切換介面文字


COL_EN = {"新聞": "News", "反方": "Counterpoint", "入門": "Primer", "意識科學": "Science of consciousness", "刺青": "Tattoo", "音樂": "Music", "此刻": "Now",
          "塔羅與占星": "Tarot & Astrology", "百千": "Hundred", "文學": "Literature", "興趣的藝術": "Arts", "遠方": "Far away", "停留": "Stay", "夜刊": "Night edition"}
EN_NAMES = ({"news": "News", "main": "Main", "lesson": "Thread", "tattoo": "Tattoo", "music": "Music",
             "own": "Hundred", "craft": "Arts", "lit": "Literature", "far": "Far away", "now": "Now", "astro": "Tarot & Astrology", "work": "Stay"})


CUR = None  # 正在產生的那一期 id；section() 用它組出單篇網址
SPECIAL = None  # 正在產生的那一期若是特輯（中文版），放特輯名；column()／article_tags() 用它給特輯的文章掛特輯標籤

KEYS = ["news", "main", "lesson", "tattoo", "music", "own", "craft", "lit", "far", "now", "astro", "work"]
COL = {"news": "新聞", "tattoo": "刺青", "music": "音樂", "own": "百千", "craft": "興趣的藝術", "lit": "文學", "far": "遠方", "now": "此刻", "astro": "塔羅與占星", "work": "停留"}
CON = ("反方", "Counterpoint")


# 固定欄位（標籤頁「欄位」區照這個順序）。每篇的第一個標籤就是它所在的欄（2026-12-16 主編：想看同一欄的人要能一次看到全部）
COLUMNS = ["新聞", "反方", "入門", "意識科學", "刺青", "音樂", "此刻", "塔羅與占星", "百千", "文學", "興趣的藝術", "遠方", "停留", "夜刊"]


def series(sp):
    """特輯名去掉副標：「rave 特輯：SUB」→「rave 特輯」、「世界的晶片（一）・兩道門之間」→「世界的晶片」。"""
    return re.split(r"[：:（(・]", str(sp))[0].strip() or str(sp)


def column(key, o):
    """欄位標籤：讀者在頁面上看到的欄名。特輯裡不是固定欄的卡（如「1933」「水盤」）歸到那個特輯。"""
    c = _column(key, o)
    if EN:
        return COL_EN.get(c, c)
    if SPECIAL and c not in COLUMNS:
        return series(SPECIAL)
    return c


def _column(key, o):
    if re.fullmatch(r"n\d+", key):  # 夜刊
        return {"回顧": "意識科學", "聽": "音樂"}.get(o.get("tag"), o.get("tag") or "夜刊")
    if o.get("sub") in CON or o.get("series") in CON or o.get("label") in CON:
        return "反方"
    if o.get("tag"):  # 特輯自己標的欄名（例如「rave 特輯」），單篇與標籤頁照它歸欄
        return o["tag"]
    if key == "main":
        return {"Primer": "入門"}.get(o.get("label"), o.get("label") or "反方")
    if key == "lesson":
        return o.get("series") or "意識科學"
    return COL.get(key, key)


def article_tags(o, key):
    ts = [column(key, o)]
    if SPECIAL and series(SPECIAL) not in ts:  # 特輯的每一篇都掛特輯標籤
        ts.append(series(SPECIAL))
    for t in o.get("tags") or []:
        t = str(t).strip()
        if t and t not in ts:
            ts.append(t)
    return ts


def tag_href(t, prefix="../"):
    if EN:  # 英文版的標籤連到英文目錄頁，用 # 帶進搜尋
        return f"{prefix}en/index.html#{quote(t)}"
    return f"{prefix}t/{quote(t)}.html"


def tag_chips(o, key, prefix="../"):
    """單篇網址＋標籤（欄位標籤在前、主題標籤在後）。"""
    if not CUR or not key:
        return ""
    ts = article_tags(o, key)
    chips = "".join(f'<a class="chip" href="{tag_href(t, prefix)}">#{esc(t)}</a>' for t in ts)
    one = ("Permalink" if EN else "單篇網址")
    return f'<div class="meta"><a href="{prefix}a/{esc(CUR)}-{esc(key)}.html">{one}</a>{chips}</div>'


SVC = {"tattoo": ("百 Hundred 刺青", "預約刺青", SITE + "tattoo-booking.html"),
       "tarot": ("十一塔羅", "預約塔羅與占星", SITE + "tarot-booking.html"),
       "music": ("DJ IOO", "Sound 頁", SITE + "sound.html")}


def svc_kind(o, key):
    """文末預約卡要放哪一種（規則與滑卡 news/index.html 的 svcKind 一致，改一邊要改另一邊）。
    刺青欄（key tattoo）→ 刺青；音樂欄 → DJ IOO／Sound 頁；塔羅與占星欄（key astro）或標籤有「塔羅」「占星」→ 塔羅與占星。人類圖不放。
    該篇 JSON 可寫 "service": "tattoo"／"tarot"／"none" 改掉預設。只放中文版。"""
    if EN:
        return None
    k = o.get("service")
    if k is None:
        ts = o.get("tags") or []
        if key == "work":  # 停留欄只放作品，不放預約卡
            k = None
        elif key == "tattoo":
            k = "tattoo"
        elif column(key, o) == "音樂":  # 音樂欄（2026-12-19 主編定）：連 Sound 頁
            k = "music"
        elif key == "astro" or "塔羅" in ts or "占星" in ts:
            k = "tarot"
    return k if k in SVC else None


def svc(o, key):
    """文末預約卡（2026-12-19 主編定，取代 12/16 的淡色小字）：放在來源下面、標籤上面，一行標題、一顆預約按鈕，由產生器自動放，上線時不用手動加。"""
    k = svc_kind(o, key)
    if not k:
        return ""
    t, b, u = SVC[k]
    return f'<aside class="bk"><div class="bkt">{esc(t)}</div><a class="bkb" href="{esc(u)}">{esc(b)} →</a></aside>'


def section(label, sub, o, key=None):
    if not o:
        return ""
    # 特輯可在欄位裡寫 tag／sub 改卡片標籤（例如把第二篇反方放在 craft 欄、標成「主線・反方」）
    label = o.get("tag") or label
    sub = o.get("sub") if o.get("sub") is not None else sub
    h = [f'<section><div class="tag"><b>{esc(label)}</b><span>{esc(sub)}</span></div>']
    if key == "work":
        return "".join(h) + work_html(o) + svc(o, key) + tag_chips(o, key) + "</section>"
    if o.get("title"):
        h.append(f"<h2>{esc(o['title'])}</h2>")
    h.append(inner(o))
    h.append(svc(o, key))
    h.append(tag_chips(o, key))
    h.append("</section>")
    return "".join(h)


def fig_html(fig):
    if not isinstance(fig, dict) or not re.match(r"^https://", fig.get("src") or ""):
        return ""
    img = f'<img src="{esc(fig["src"])}" alt="{esc(fig.get("alt") or "")}" loading="lazy" decoding="async">'
    if re.match(r"^https?://", fig.get("href") or ""):
        img = f'<a href="{esc(fig["href"])}" rel="noopener">{img}</a>'
    return f'<figure class="work">{img}<figcaption>{esc(fig.get("caption") or "")}</figcaption></figure>'


def audio_html(a):
    if not re.match(r"^https://player-widget\.mixcloud\.com/widget/iframe/", a.get("embed") or ""):
        return ""
    cap = esc(a.get("caption") or "")
    if re.match(r"^https?://", a.get("href") or ""):
        cap += f'　<a href="{esc(a["href"])}" rel="noopener">{esc(a.get("href_label") or "歌單")}</a>'
    return (f'<figure class="work"><iframe src="{esc(a["embed"])}" title="{esc(a.get("title") or "混音")}" width="100%" height="60" '
            f'loading="lazy" allow="encrypted-media; fullscreen; autoplay; idle-detection; speaker-selection; web-share" style="border:0;display:block;border-radius:6px"></iframe>'
            f'<figcaption>{cap}</figcaption></figure>')


def sound_html(a):
    """現場錄音小播放器（2026-12-12《音箱搬到中央》起）：正文單獨一段「【音N】」＝該篇 sounds 第 N 段，只放本站 news/snd/ 的 mp3。"""
    if not isinstance(a, dict) or not re.match(r"^https://houiooiooo\.github\.io/hundred/news/snd/[\w.-]+\.mp3$", a.get("src") or ""):
        return ""
    return (f'<figure class="work snd"><audio controls preload="none" src="{esc(a["src"])}" title="{esc(a.get("title") or "現場錄音")}" '
            f'style="width:100%;display:block"></audio><figcaption>{esc(a.get("caption") or "")}</figcaption></figure>')


def clip_html(c):
    """本站的靜音短片（2027-01-01〈We're No Here〉起）：正文單獨一段「【影N】」＝該篇 clips 第 N 支 {src, poster, title, w, h}，只放本站 news/fig/ 的 mp4；自動循環、沒有聲音，按一下停／播。"""
    R = r"^https://houiooiooo\.github\.io/hundred/news/fig/[\w.-]+\."
    if not isinstance(c, dict) or not re.match(R + "mp4$", c.get("src") or "") or not re.match(R + "(webp|jpg)$", c.get("poster") or ""):
        return ""
    return (f'<figure class="work clip"><video src="{esc(c["src"])}" poster="{esc(c["poster"])}" width="{int(c["w"])}" height="{int(c["h"])}" aria-label="{esc(c.get("title") or "短片")}" '
            f'autoplay muted loop playsinline preload="metadata" onclick="this.paused?this.play():this.pause()" style="display:block;width:100%;height:auto;border-radius:6px;background:#000"></video>'
            + (f'<figcaption>{esc(c["caption"])}</figcaption>' if c.get("caption") else "") + "</figure>")


def spotify_list(o):
    """該篇 spotify 欄：歌曲網址字串，或 {url, caption}；可放多首。"""
    v = o.get("spotify") or []
    return v if isinstance(v, list) else [v]


SPOTIFY_RE = re.compile(r"^https://open\.spotify\.com/(?:intl-[a-z]{2}(?:-[a-z]{2})?/)?(track|album|episode)/([A-Za-z0-9]{22})(?:[/?#].*)?$")


def spotify_html(sp):
    if isinstance(sp, str):
        sp = {"url": sp}
    m = SPOTIFY_RE.match((sp or {}).get("url") or "")
    if not m:
        return ""
    kind, sid = m.groups()
    src = f"https://open.spotify.com/embed/{kind}/{sid}"
    hgt = 152 if kind == "track" else 352
    cap = esc(sp.get("caption") or "")
    return (f'<figure class="work snd"><iframe src="{esc(src)}" title="{esc(sp.get("title") or "Spotify")}" width="100%" height="{hgt}" '
            f'loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" style="border:0;display:block;border-radius:12px"></iframe>'
            + (f"<figcaption>{cap}</figcaption>" if cap else "") + "</figure>")


def _listen_fig(src, title, hgt, cap, href=""):
    cap = esc(cap or "")
    if re.match(r"^https?://", href or ""):
        cap += f'　<a href="{esc(href)}" rel="noopener">{"Official page" if EN else "官方頁面"}</a>'
    return (f'<figure class="work snd"><iframe src="{esc(src)}" title="{esc(title)}" width="100%" height="{hgt}" '
            f'loading="lazy" allow="autoplay; encrypted-media" style="border:0;display:block;border-radius:6px"></iframe>'
            + (f"<figcaption>{cap}</figcaption>" if cap else "") + "</figure>")


def bandcamp_html(it):
    """bandcamp 欄：{embed: Bandcamp 分享選單給的 https://bandcamp.com/EmbeddedPlayer/... 網址, href: 歌曲頁, title, caption}。"""
    it = {"embed": it} if isinstance(it, str) else (it or {})
    e = it.get("embed") or ""
    if not re.match(r"^https://bandcamp\.com/EmbeddedPlayer/(?:album|track)=\d+[\w=/#.-]*$", e):
        return ""
    return _listen_fig(e, it.get("title") or "Bandcamp", 120, it.get("caption"), it.get("href"))


def soundcloud_html(it):
    """soundcloud 欄：歌曲網址字串，或 {url, title, caption}。"""
    it = {"url": it} if isinstance(it, str) else (it or {})
    u = (it.get("url") or "").split("?")[0]
    if not re.match(r"^https://soundcloud\.com/[\w-]+/[\w-]+(?:/s-[\w]+)?/?$", u):
        return ""
    src = "https://w.soundcloud.com/player/?url=" + quote(u, safe="") + "&color=%23b0342a&auto_play=false&hide_related=true&show_comments=false&show_reposts=false&show_teaser=false&visual=false"
    return _listen_fig(src, it.get("title") or "SoundCloud", 166, it.get("caption"), u)


# ───────── 停留欄（work，2027-01-01 主編定：夜刊併入日刊，星期二、四一件）─────────
# 欄位 {title 作品名, artist, year, media:{type, url, credit, alt（可省）}, body 兩三句, source}。
# 畫面：圖放滿一張卡、不裁；音樂、影片用官方播放器；下面只有作品名、作者・年份、兩三句，授權署名用小字。
# 滑卡 news/index.html 的 workPlayer()／workHtml() 照這裡，改一邊要改另一邊。

def work_player(url):
    """音樂、影片的官方網址 → 官方播放器；認不得的回空字串。"""
    u = str(url or "").strip()
    yt = (re.match(r"^https://(?:www\.|m\.|music\.)?youtube\.com/(?:watch\?(?:[^#]*&)?v=|embed/|shorts/)([\w-]{11})(?![\w-])", u)
          or re.match(r"^https://(?:www\.)?youtube-nocookie\.com/embed/([\w-]{11})(?![\w-])", u) or re.match(r"^https://youtu\.be/([\w-]{11})(?![\w-])", u))
    vm = re.match(r"^https://(?:vimeo\.com/|player\.vimeo\.com/video/)(\d+)(?:(?:/|\?h=)([0-9a-f]+))?", u)
    e = (f"https://www.youtube-nocookie.com/embed/{yt[1]}" if yt else
         f"https://player.vimeo.com/video/{vm[1]}" + (f"?h={vm[2]}" if vm[2] else "") if vm else
         u if re.match(r"^https://www\.nfb\.ca/[^\s\"<>]*embed", u) else "")
    if e:
        return (f'<figure class="work vid one"><div class="vf"><iframe src="{esc(e)}" title="{"Player" if EN else "播放器"}" loading="lazy" allow="autoplay; fullscreen; picture-in-picture" '
                f'allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div></figure>')
    return spotify_html(u) or bandcamp_html(u) or soundcloud_html({"url": u}).replace(f'<figcaption>　<a href="{esc(u.split("?")[0])}" rel="noopener">{"Official page" if EN else "官方頁面"}</a></figcaption>', "")


def work_media(o):
    """作品本身：圖或播放器；網站畫不出來的回空字串（check_final.py 用同一支判斷，會擋）。"""
    m = o.get("media") if isinstance(o.get("media"), dict) else {}
    u = str(m.get("url") or "").strip()
    if m.get("type") == "圖":
        if not re.match(r"^https://[^\s\"<>]+$", u):
            return ""
        alt = m.get("alt") or ", ".join(x for x in (o.get("title"), o.get("artist"), str(o.get("year") or "")) if x)
        return f'<figure class="work one"><img src="{esc(u)}" alt="{esc(alt)}" decoding="async"></figure>'
    return work_player(u)


def work_by(o):
    return (", " if EN else "，").join(str(x) for x in (o.get("artist"), o.get("year")) if x)


def work_html(o, h="h2"):
    m = o.get("media") if isinstance(o.get("media"), dict) else {}
    out = [work_media(o), f'<{h} class="onet">{esc(o.get("title"))}</{h}>']
    if work_by(o):
        out.append(f'<p class="oneb">{esc(work_by(o))}</p>')
    out.append(body_html(o.get("body")))
    notes = o.get("notes") or []
    if notes:
        out.append('<div class="notes"><div class="nt">' + ("Notes" if EN else "附註") + "</div><ol>" + "".join(f"<li>{linkify(n)}</li>" for n in notes) + "</ol></div>")
    src = o.get("source") or {}
    link = f'<a href="{esc(src["url"])}" rel="noopener">{esc(src.get("title") or src["url"])}</a>' if re.match(r"^https?://", src.get("url") or "") else ""
    small = "<br>".join(x for x in (linkify(m.get("credit")), link) if x)
    if small:
        out.append(f'<p class="onec">{small}</p>')
    return "".join(out)


UNTRANSLATED = ('<aside class="pre"><p>Hou Bai-Cian\'s own work is not translated. Please copy the Chinese and come to your own understanding of it.</p>'
                '<p><button type="button" class="sh cp" style="padding:0 16px" onclick="var b=this,t=b.closest(\'.zhwrap\').querySelector(\'.zhtext\').innerText;'
                'navigator.clipboard.writeText(t).then(function(){b.textContent=\'Copied\';},function(){b.textContent=\'Select the text below to copy it\';})">Copy the Chinese text</button></p></aside>')


def inner(o):
    """一篇的內文（副標、正文、提問、附註、來源）；每期頁和單篇頁共用。"""
    if EN and o.get("untranslated"):  # 侯百千的作品不翻譯（2026-12-23 主編定）：英文版放中文原文，加一句請讀者複製去自己理解
        o = {k: v for k, v in o.items() if k != "untranslated"}
        t = f'<p>{esc(o.get("title"))}</p>'
        return (f'<div class="zhwrap">{UNTRANSLATED}<div lang="zh-Hant"><div class="zhtext"><div style="position:absolute;left:-9999px" aria-hidden="true">{t}</div>{inner({**o, "source": None})}</div></div>'
                + inner({"source": o.get("source")}).replace('<div class="body"></div>', "") + "</div>")
    h = []
    if o.get("target"):
        h.append(f'<div class="target">{esc(o["target"])}</div>')
    figs = o.get("figure") or []
    figs = figs if isinstance(figs, list) else [figs]
    # 正文裡單獨一段「【圖N】」＝把第 N 張圖放在那裡（2026-12-08《囝仔人，有耳無嘴》起）；沒被引用的圖照舊放在正文前
    inline = {int(m) for m in re.findall(r"(?m)^【圖(\d{1,2})】$", str(o.get("body") or ""))}
    for n, fig in enumerate(figs, 1):  # 作品圖（2026-11-20 夜刊起：公眾領域館藏圖，熱連結官方原圖；2026-11-27 起可為陣列）
        if n not in inline:
            h.append(fig_html(fig))
    vid = o.get("video") or {}
    if re.match(r"^https://(www\.nfb\.ca|www\.youtube-nocookie\.com|player\.vimeo\.com)/", vid.get("embed") or ""):  # 影片作品（2026-11-26 夜刊起：只嵌官方播放器）
        cap = esc(vid.get("caption") or "")
        if re.match(r"^https?://", vid.get("href") or ""):
            cap += f'　<a href="{esc(vid["href"])}" rel="noopener">{"Official page" if EN else "官方頁面"}</a>'
        h.append(f'<figure class="work vid"><div class="vf"><iframe src="{esc(vid["embed"])}" title="{esc(vid.get("title") or "影片")}" loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><figcaption>{cap}</figcaption></figure>')
    for sp in spotify_list(o):  # Spotify 官方播放器（2026-12-19 主編定：音樂欄要有聲音，Spotify 常駐；欄位 spotify 放歌曲網址即可）
        h.append(spotify_html(sp))
    for key, fn in (("bandcamp", bandcamp_html), ("soundcloud", soundcloud_html)):  # Bandcamp、SoundCloud 官方播放器（2026-12-19 主編同意）
        v = o.get(key) or []
        for it in (v if isinstance(v, list) else [v]):
            h.append(fn(it))
    if o.get("pre"):  # 讀前小卡：正文前的獨立導讀（2026-11-18《世界的晶片》兩集試行）
        h.append(f'<aside class="pre"><div class="pret">{"Before you read" if EN else "讀前｜這篇在說什麼"}</div>{paras(o["pre"])}</aside>')
    snds = o.get("sounds") or []
    clips = o.get("clips") or []
    if inline or re.search(r"(?m)^【(播放器|空|[音影]\d{1,2})】$", str(o.get("body") or "")):
        chunk = []
        for p in re.split(r"\n\s*\n", str(o.get("body") or "")):
            m = re.fullmatch(r"【圖(\d{1,2})】", p.strip())
            ms = re.fullmatch(r"【音(\d{1,2})】", p.strip())
            mc = re.fullmatch(r"【影(\d{1,2})】|【空】", p.strip())
            if mc:  # 本站靜音短片「【影N】」、換場景留白「【空】」（2027-01-01 起）
                if chunk:
                    h.append(body_html("\n\n".join(chunk)))
                    chunk = []
                k = int(mc.group(1) or 0)
                h.append('<div class="gap" aria-hidden="true"></div>' if not k else clip_html(clips[k - 1]) if k <= len(clips) else "")
                continue
            if ms:  # 現場錄音小播放器（2026-12-12 起；資料在該篇 sounds 欄）
                if chunk:
                    h.append(body_html("\n\n".join(chunk)))
                    chunk = []
                k = int(ms.group(1))
                h.append(sound_html(snds[k - 1]) if 0 < k <= len(snds) else "")
            elif p.strip() == "【播放器】":  # 正文中間的混音播放器（2026-12-08 起，只嵌 Mixcloud 官方小播放器；資料在該篇 audio 欄）
                if chunk:
                    h.append(body_html("\n\n".join(chunk)))
                    chunk = []
                h.append(audio_html(o.get("audio") or {}))
            elif m:
                if chunk:
                    h.append(body_html("\n\n".join(chunk)))
                    chunk = []
                k = int(m.group(1))
                h.append(fig_html(figs[k - 1]) if 0 < k <= len(figs) else "")
            else:
                chunk.append(p)
        if chunk:
            h.append(body_html("\n\n".join(chunk)))
    else:
        h.append(body_html(o.get("body")))
    if o.get("question"):
        h.append(f'<div class="q{" en" if EN else ""}">{esc(o["question"])}</div>')
    notes = o.get("notes") or []
    if notes or o.get("ednote"):  # 編按 ednote 放在附註區、不進正文（2026-11-27 主編定）
        h.append('<div class="notes"><div class="nt">' + ("Notes" if EN else "附註") + '</div>'
                 + (f'<p class="ednote">{linkify(o["ednote"])}</p>' if o.get("ednote") else "")
                 + ("<ol>" + "".join(f"<li>{linkify(n)}</li>" for n in notes) + "</ol>" if notes else "") + "</div>")
    src = o.get("source") or {}
    if re.match(r"^https?://", src.get("url") or ""):
        h.append(f'<div class="src">{"Source: " if EN else "來源："}<a href="{esc(src["url"])}" rel="noopener">{esc(src.get("title") or src["url"])}</a></div>')
    return f'<div class="airy">{"".join(h)}</div>' if o.get("airy") else "".join(h)  # airy：這一篇排鬆一點（2027-01-01 起，樣式 CSS_AIRY）


def sections(x):
    if x.get("edition") == "night":
        s = "".join(section(it.get("tag", ""), it.get("sub", ""), it, f"n{i + 1}") for i, it in enumerate(x.get("items") or []))
        if x.get("sleep"):
            s += f'<section><div class="tag"><b>{"To take into sleep" if EN else "帶進睡眠"}</b></div><div class="body">{paras(x["sleep"])}</div></section>'
        return s
    les = x.get("lesson") or {}
    sub = (les.get("series") or "") + ((f", lesson {les['no']}" if EN else f"・第 {les['no']} 課") if les.get("no") else "")
    g = lambda k, f, d="": (x.get(k) or {}).get(f) or d
    T = (EN_NAMES if EN else
         {"news": "新聞", "main": "主食", "lesson": "主線", "tattoo": "刺青", "music": "音樂",
          "own": "百千", "craft": "興趣的藝術", "lit": "文學", "far": "調味", "now": "此刻", "astro": "塔羅與占星", "work": "停留"})
    parts = [
        ("news", section(T["news"], "Worth knowing" if EN else "值得知道", x.get("news"), "news")),
        ("main", section(T["main"], g("main", "label", "Counterpoint" if EN else "反方"), x.get("main"), "main")),  # 特輯的主食可另標（如「入門」）
        ("lesson", section(T["lesson"], sub, x.get("lesson"), "lesson")),
        ("tattoo", section(T["tattoo"], g("tattoo", "topic"), x.get("tattoo"), "tattoo")),
        ("music", section(T["music"], g("music", "topic"), x.get("music"), "music")),
        ("own", section(T["own"], g("own", "kind", "" if EN else "自己寫的"), x.get("own"), "own")),
        ("craft", section(T["craft"], g("craft", "domain"), x.get("craft"), "craft")),
        ("lit", section(T["lit"], g("lit", "kind", "" if EN else "讀"), x.get("lit"), "lit")),
        ("far", section(T["far"], "" if EN else "遠方", x.get("far"), "far")),
        ("now", section(T["now"], "", x.get("now"), "now")),
        ("astro", section(T["astro"], g("astro", "domain"), x.get("astro"), "astro")),  # 2026-12-16 起每期固定欄
        ("work", section("Stay" if EN else "停留", "", x.get("work"), "work")),  # 2027-01-05 起，星期二、四
    ]
    # 期數 JSON 有 order 時照它排；沒有 order 的舊期維持原順序
    order = x.get("order")
    if isinstance(order, list):
        pos = lambda i: order.index(parts[i][0]) if parts[i][0] in order else 99 + i
        parts = [parts[i] for i in sorted(range(len(parts)), key=pos)]
    return "".join(h for _, h in parts)


def lang_btn(href):
    """右上角中英切換（2026-12-23 主編要跟首頁同一顆）：字、位置照 lang.js，選擇記在同一個 localStorage「hundred-lang」。中英文各有網址，所以是連結，不是同頁換字。"""
    if not href:
        return ""
    to, txt, lab_ = ("zh", "中", "切換成中文") if EN else ("en", "EN", "Switch to English")
    return f'<a class="lg" href="{esc(href)}" data-to="{to}" title="{lab_}" aria-label="{lab_}">{txt}</a>'


# 在首頁或報上按過 EN／中的人，打開另一種語言的頁時直接換過去；沒按過的照連結給的語言。切換後停在差不多的位置
LANG_JS = """<script>(function(){var K='hundred-lang',P=K+'-pos',me='%s',to='%s',l=null;try{l=localStorage.getItem(K);}catch(e){}
if(%d&&(l==='zh'||l==='en')&&l!==me){location.replace(to+location.hash);return;}
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a.lg');if(!a)return;var d=document.documentElement;
try{localStorage.setItem(K,a.dataset.to);sessionStorage.setItem(P,String(scrollY/Math.max(1,d.scrollHeight-innerHeight)));}catch(x){}});
addEventListener('load',function(){var r=null;try{r=sessionStorage.getItem(P);sessionStorage.removeItem(P);}catch(x){}
if(r&&!location.hash){var d=document.documentElement;scrollTo(0,r*(d.scrollHeight-innerHeight));}});})();</script>
"""

CSS = """
:root{--paper:#f4f0e8;--ink:#1b1a18;--ink2:#55514a;--ink3:#8d877c;--line:#d9d2c4;--seal:#b0342a;--card:#fbf8f2}
html.dark{--paper:#121110;--ink:#ebe6dc;--ink2:#b3ac9f;--ink3:#7a7469;--line:#2c2a26;--seal:#d0574a;--card:#1a1917}
.mode{position:fixed;top:10px;right:14px;display:flex;align-items:center;gap:0;font-size:11px;color:var(--ink3);letter-spacing:.06em;background:var(--paper);padding:2px 4px;border-radius:6px}
.mode a.ic{display:inline-flex;align-items:center;justify-content:center;width:40px;height:44px;margin:-13px 0;color:var(--ink2)}
.mode a.lg{display:inline-flex;align-items:center;justify-content:center;min-width:36px;height:44px;margin:-13px 0;color:var(--ink2);text-decoration:none;font-family:"Cormorant Garamond","Noto Serif TC",serif;font-size:14px;letter-spacing:.12em}
.mode a.ic svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.mode button{font:inherit;font-family:"Noto Serif TC",serif;font-size:11px;line-height:1;padding:3px 5px;border:1px solid var(--line);border-radius:4px;background:transparent;color:var(--ink3);cursor:pointer}
.mode button{width:16px;height:16px;padding:0;border:1.5px solid var(--ink2);border-radius:50%;color:transparent;font-size:0;background:transparent}.mode button{position:relative;margin:0 2px 0 12px}.mode button::after{content:"";position:absolute;inset:-14px -13px}@media(max-width:360px){.mode a.ic{width:32px}.mode button{margin-left:8px}.mode button::after{inset:-14px -8px}}
html.dark .mode button{background:var(--ink);border-color:var(--ink)}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font-family:"Noto Sans TC",system-ui,sans-serif;font-size:17px;line-height:1.85;overflow-wrap:anywhere}
main{max-width:640px;margin:0 auto;padding:40px 22px 80px}a{color:var(--ink2)}
.artp{display:block;height:42vh;max-height:420px;width:auto;max-width:100%;object-fit:cover;border-radius:10px;margin:22px auto 8px}
.art{width:100%;height:38vh;max-height:360px;margin:22px auto 8px;background:var(--ink);-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:center;mask-position:center;-webkit-mask-size:contain;mask-size:contain}
.brand{font-family:"Noto Serif TC",serif;font-weight:900;letter-spacing:.3em;color:var(--seal);text-decoration:none}
.brand .en{font-size:.62em;font-weight:400;letter-spacing:.1em;color:var(--ink3);margin-left:.5em}
.date{color:var(--ink2);font-family:"Noto Serif TC",serif;margin:6px 0 18px}
h1{font-family:"Noto Serif TC",serif;font-weight:600;font-size:26px;line-height:1.6;margin:0 0 10px}
.open{font-family:"Noto Serif TC",serif;font-size:19px;color:var(--ink2);margin:0 0 10px}
.swipe{font-size:14px;margin-bottom:24px}
.wl{display:inline-flex;align-items:center;gap:7px;padding:9px 0;margin:10px 0 0;font-size:15px;line-height:1.4;color:var(--seal);text-decoration:none}.wl svg{width:18px;height:18px;margin-left:-4px;flex:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round}.swipe+.wl{margin:-18px 0 0}
section{border-top:1px solid var(--line);padding-top:24px;margin-top:28px}
.tag{display:flex;gap:10px;align-items:baseline;margin-bottom:8px}.tag b{font-family:"Noto Serif TC",serif;font-weight:900;font-size:14px;color:var(--seal);letter-spacing:.18em}.tag span{font-size:12px;color:var(--ink3)}
h2{font-family:"Noto Serif TC",serif;font-weight:600;font-size:22px;line-height:1.5;margin:0 0 12px}
.target{font-size:13px;color:var(--ink2);border-left:2px solid var(--seal);padding-left:10px;margin:0 0 14px}
.work{margin:6px 0 24px}.work img{display:block;width:100%;height:auto;border-radius:6px;background:var(--card)}.work figcaption{font-size:12px;line-height:1.6;color:var(--ink2);margin-top:8px}.vid .vf{position:relative;aspect-ratio:16/9;border-radius:6px;overflow:hidden;background:#000}.vid iframe{position:absolute;inset:0;width:100%;height:100%;border:0}.pre{background:var(--card);border:1px solid var(--line);border-left:3px solid var(--seal);border-radius:8px;padding:12px 16px 0;margin:4px 0 22px;font-size:15px;line-height:1.8;color:var(--ink2)}.pre .pret{font-size:12px;font-weight:600;color:var(--seal);letter-spacing:.12em;margin-bottom:6px}.pre p{margin:0 0 12px}
.body p{margin:0 0 14px}.intro p{text-wrap:pretty}@media(max-width:560px){.intro p br{display:none}}sup.fn{color:var(--seal);font-size:11px;font-weight:600}
.bg{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:14px 16px 2px;margin:20px 0 8px;font-size:15px;color:var(--ink2)}
.bg .bgt{font-family:"Noto Serif TC",serif;font-weight:600;color:var(--ink);margin-bottom:8px}
.q{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:14px 16px;font-family:"Noto Serif TC",serif}.q::before{content:"問　";color:var(--seal);font-weight:900}.q.en::before{content:"Q  "}
.notes{font-size:14px;color:var(--ink2);margin-top:14px}.nt{color:var(--ink3);font-size:13px}.notes ol{padding-left:20px;margin:6px 0}.notes p.ednote{margin:6px 0}.notes a{color:inherit;text-decoration:none}.notes a:hover,.notes a:active{text-decoration:underline}
.src{font-size:13px;color:var(--ink3);margin-top:10px}
.bk{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:16px 18px 18px;margin:22px 0 0}.bk .bkt{font-family:"Noto Serif TC",serif;font-weight:900;font-size:14px;color:var(--seal);letter-spacing:.18em}.go a.bkb{display:inline-block;height:42px;line-height:40px;padding:0 22px;border:1px solid var(--seal);border-radius:999px;color:var(--seal);text-decoration:none;font-size:15px;letter-spacing:.06em}.bk a.bkb{display:inline-block;margin-top:12px;height:36px;line-height:34px;padding:0 18px;border:1px solid var(--seal);border-radius:999px;color:var(--seal);text-decoration:none;font-size:14px;letter-spacing:.06em}
.meta{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:13px;margin-top:14px;color:var(--ink3)}.meta a{color:var(--ink3);text-decoration:none}.meta a:first-child{color:var(--seal)}
.chip{white-space:nowrap}a.chip:hover,.meta a:hover{text-decoration:underline}
.crumb{font-size:14px;color:var(--ink2);margin:6px 0 18px}.crumb a{color:var(--ink2)}
.cloud{display:flex;flex-wrap:wrap;gap:8px 14px;margin:8px 0 22px}.cloud.cols{gap:10px 18px}.cloud.cols a{font-family:"Noto Serif TC",serif;font-weight:600;font-size:18px}.cloud a{text-decoration:none;color:var(--ink)}.cloud small{color:var(--ink3);margin-left:3px}
h3.sub{font-family:"Noto Serif TC",serif;font-weight:600;font-size:15px;color:var(--ink3);letter-spacing:.12em;margin:26px 0 6px}
input.find{display:block;width:100%;padding:10px 12px;font:inherit;font-size:16px;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:8px;margin:6px 0 4px}
ul.list li .tg{font-size:12px;color:var(--ink3)}
.share{display:flex;align-items:center;gap:10px;margin:0 0 16px}.share.end{margin:22px 0 0}
button.sh{font:inherit;font-size:14px;padding:6px 16px;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--ink);cursor:pointer}
button.sh{display:inline-flex;align-items:center;gap:4px;height:36px;line-height:1}button.sh{padding:0 12px;color:var(--seal)}.shm{font-size:13px;color:var(--ink3)}
nav.pn{display:flex;justify-content:space-between;gap:12px;border-top:1px solid var(--line);margin-top:40px;padding-top:18px;font-size:14px}
.toc{margin:8px 0 2px;border:1px solid var(--line);border-radius:10px;background:var(--card)}.toc summary{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:44px;padding:6px 14px;cursor:pointer;list-style:none;color:var(--ink)}.toc summary::-webkit-details-marker{display:none}.toc summary i{flex:none;font-style:normal;color:var(--seal)}.toc summary i::after{content:"展開目錄"}.toc[open] summary i::after{content:"收起"}.toc.en summary i::after{content:"Contents"}.toc.en[open] summary i::after{content:"Close"}.toc ol{list-style:none;margin:0;padding:0 14px 6px}.toc li{border-top:1px solid var(--line)}.toc li>*{display:block;padding:9px 0;color:var(--ink);text-decoration:none;font-size:15px;line-height:1.55}.toc small{display:block;font-size:12px;color:var(--ink3)}.toc li>span{color:var(--ink3)}.toc em{font-style:normal;font-size:12px;color:var(--seal);margin-left:8px;white-space:nowrap}
footer{margin-top:30px;font-size:13px;color:var(--ink3)}
.intro .body ul{padding-left:20px;margin:0 0 14px}.intro .body li{margin-bottom:6px}
.letter h3{font-family:"Noto Serif TC",serif;font-weight:600;font-size:18px;margin:0 0 12px}
form.msg input,form.msg textarea{display:block;width:100%;margin:0 0 10px;padding:10px 12px;font:inherit;font-size:15px;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:8px}
form.msg .row{display:flex;justify-content:space-between;align-items:center;gap:12px}.hintx{font-size:13px;color:var(--ink3)}
form.msg button{font:inherit;font-size:15px;padding:8px 20px;border:0;border-radius:8px;background:var(--seal);color:#fff;cursor:pointer}
ul.list{list-style:none;padding:0}ul.list li{border-bottom:1px solid var(--line);padding:10px 2px}ul.list small{display:block;color:var(--ink3)}ul.list a.sw{float:right;margin:2px 0 0 12px;color:var(--ink2);line-height:0}ul.list a.sw svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
"""


# 停留欄的版面，只有放了作品的頁面才帶（舊期的頁不用重寫）
CSS_ONE = ".work.one{margin:6px 0 18px}.work.one img{border-radius:0;background:none;max-height:88vh;object-fit:contain}.onet{margin:0 0 2px}.oneb{margin:0 0 14px;color:var(--ink2);font-size:15px}.onec{margin:16px 0 0;font-size:12px;line-height:1.7;color:var(--ink3)}.onec a{color:inherit}@media(max-width:640px){.work.one{margin-left:-22px;margin-right:-22px}.work.one.snd{margin-left:0;margin-right:0}.work.one.vid .vf{border-radius:0}}"

# 排鬆的一篇（JSON 寫 "airy": true）：段距、行距拉開，手機上圖和短片滿版；只有用到的頁面才帶（2027-01-01〈We're No Here〉起，滑卡 news/index.html 有同名樣式）
CSS_AIRY = ".airy .body{line-height:2}.airy .body p{margin:0 0 26px}.airy .target{margin-bottom:24px}.airy .work{margin:38px 0 42px}.airy .target+.work{margin-top:0}.airy .work figcaption:empty{display:none}.airy .gap{height:64px}.airy .gap+.work{margin-top:0}.airy .work+.gap{height:30px}@media(max-width:640px){.airy .work{margin-left:-22px;margin-right:-22px}.airy .work img,.airy .work video{border-radius:0!important}.airy .work figcaption{padding:0 22px}}"

MODE_JS = """<script>
/* 日夜：依台北日出日落自動切換；按「日」「夜」手動切換，維持到下一次日出或日落 */
(function(){
  var LAT=25.04, LON=121.56, R=Math.PI/180;
  function sun(dayMs){ // dayMs: 該日任一時刻；回傳 [日出ms, 日落ms]
    var jd=Math.floor((dayMs+28800000)/86400000)+2440588;
    var n=Math.ceil(jd-2451545.0+0.0008), js=n-LON/360;
    var M=(357.5291+0.98560028*js)%360, C=1.9148*Math.sin(M*R)+0.02*Math.sin(2*M*R)+0.0003*Math.sin(3*M*R);
    var L=(M+C+180+102.9372)%360, jt=2451545+js+0.0053*Math.sin(M*R)-0.0069*Math.sin(2*L*R);
    var d=Math.asin(Math.sin(L*R)*Math.sin(23.4397*R));
    var w=Math.acos((Math.sin(-0.833*R)-Math.sin(LAT*R)*Math.sin(d))/(Math.cos(LAT*R)*Math.cos(d)))/R;
    var ms=function(j){return (j-2440587.5)*86400000;};
    return [ms(jt-w/360), ms(jt+w/360)];
  }
  function state(now){
    var t=sun(now), r=t[0], s=t[1];
    if(now<r){ var y=sun(now-86400000); if(now<y[1]) return {day:true,next:y[1]}; return {day:false,next:r}; }
    if(now<s) return {day:true,next:s};
    return {day:false,next:sun(now+86400000)[0]};
  }
  function get(){ try{ return JSON.parse(localStorage.getItem('hundred-mode')||'null'); }catch(e){ return null; } }
  function put(v){ try{ localStorage.setItem('hundred-mode',JSON.stringify(v)); }catch(e){} }
  function apply(){
    var now=Date.now(), st=state(now), o=get(), day=st.day;
    if(o && now<o.until) day=(o.m==='day'); else if(o) put(null);
    document.documentElement.classList.toggle('dark',!day);
    var b=document.getElementById('modebtn');
    if(b){ b.textContent=day?'日':'夜'; b.setAttribute('aria-label',day?'目前日間，按一下切換到夜間':'目前夜間，按一下切換到日間'); }
    window.hundredDay=day;
  }
  window.hundredMode=function(m){ if(m==='toggle') m=window.hundredDay?'night':'day'; put({m:m,until:state(Date.now()).next}); apply(); };
  apply();
  document.addEventListener('DOMContentLoaded',function(){ apply(); setInterval(apply,60000); });
})();
</script>"""

MODE_HTML = '<div class="mode"><a class="ic" href="../../search.html" title="搜尋" aria-label="搜尋"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5 14 14"/></svg></a><button type="button" id="modebtn" onclick="hundredMode(\'toggle\')" aria-label="切換日夜">日</button></div>'
# 單篇頁右上角多一個 # 標籤按鈕，連到標籤頁（主編 2026-12-19 要，跟滑卡整期頁一樣）
MODE_HTML_TAGS = MODE_HTML.replace('</a><button', '</a><a class="ic" href="../tags.html" title="欄位與標籤" aria-label="欄位與標籤"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 2.5 4.8 13.5M11.2 2.5 10 13.5M2.5 5.8h11M2 10.2h11"/></svg></a><button', 1)


def intro_html():
    """楔子只寫在 news/index.html 的 INTRO 一處；單頁從那裡讀，改一處兩邊一起變。"""
    src = (NEWS / "index.html").read_text("utf-8")
    m = re.search(r"const INTRO = (.*?);\n", src, re.S)
    if not m:
        return ""
    return "".join(re.findall(r"'((?:[^'\\]|\\.)*)'", m.group(1)))



def about_intro():
    """「關於本報」頁沿用楔子內文（去掉標頭與連回關於本報的那行），楔子改了這頁跟著變。"""
    h = intro_html()
    h = re.sub(r'^<div class="tag">.*?</div><div class="body[^"]*">', "", h)
    h = re.sub(r'<p><a href="[^"]*about\.html">[^<]*</a></p></div>$', "", h)
    return '<div class="intro">' + h.replace("\\'", "'") + '</div>'


FORMSPREE = "https://formspree.io/f/mreyadad"


def letter_form_en(label, iid):
    return (f'<section class="letter"><h3>Write to Hou Bai-Cian</h3>'
            f'<form class="msg" action="{FORMSPREE}" method="POST">'
            f'<input type="hidden" name="_subject" value="百千報讀者來信（{esc(label)}）">'
            f'<input type="hidden" name="issue" value="{esc(label)} {esc(iid)}">'
            '<input type="text" name="name" placeholder="Your name" required>'
            '<input type="email" name="email" placeholder="Email (he will reply here)" required>'
            '<textarea name="message" rows="4" placeholder="Thoughts, disagreements, ideas" required></textarea>'
            '<div class="row"><span class="hintx"></span><button type="submit">Send</button></div></form></section>')


def letter_form(label, iid, head="寫信給侯百千"):
    return (f'<section class="letter"><h3>{head}</h3>'
            f'<form class="msg" action="{FORMSPREE}" method="POST">'
            f'<input type="hidden" name="_subject" value="百千報讀者來信（{esc(label)}）">'
            f'<input type="hidden" name="issue" value="{esc(label)} {esc(iid)}">'
            '<input type="text" name="name" placeholder="你的名字" required>'
            '<input type="email" name="email" placeholder="Email（他會回信到這裡）" required>'
            '<textarea name="message" rows="4" placeholder="讀完想說的話、反駁、題目建議都可以" required></textarea>'
            '<div class="row"><span class="hintx"></span><button type="submit">送出</button></div></form></section>')


# 有 JavaScript 時留在原頁顯示結果；沒有 JavaScript 時表單照常送出到 Formspree
FORM_JS = """<script>
document.querySelectorAll('form.msg').forEach(f=>f.addEventListener('submit',async e=>{
  e.preventDefault();const h=f.querySelector('.hintx');h.textContent='送出中⋯';
  try{const r=await fetch(f.action,{method:'POST',body:new FormData(f),headers:{'Accept':'application/json'}});
    if(r.ok){f.reset();h.textContent='收到了，謝謝你。';}else h.textContent='沒送出，稍後再試，或寄信到 monbaician@gmail.com';}
  catch(err){h.textContent='沒送出，稍後再試，或寄信到 monbaician@gmail.com';}
}));
</script>"""


def ld_tag(ld):
    if not ld:
        return ""
    return '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace("</", "<\\/") + "</script>\n"


def world_link(anchor, text):
    """到百千世界裡的同一期、同一篇（2026-12-23 主編：百千報各頁都要能連過去）；滑卡那份在 news/index.html 的 worldHtml()"""
    return (f'<a class="wl" href="../../world/#{esc(anchor)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 21c0-5 8-5 8-10S9 7 9 3"/>'
            f'<path d="M14 21c1-4 6-5 6-10S15 7 15 3"/></svg>{text}</a>')


FOOT = f'<a href="../../">侯百千</a>主編、發行。・<a href="{SITE}news/about.html">關於本報</a>・<a href="../../world/">百千世界</a><br>© 侯百千。歡迎附上原文連結分享、引用；轉載全文或商業使用請先來信。・<a href="{SITE}news/feed.xml">RSS 訂閱</a>'
FOOT_EN = ('Edited and published by <a href="../../">Hou Bai-Cian</a>.<br>© Hou Bai-Cian. You are welcome to share and quote with a link to the original; '
           'please write first before reprinting in full or using commercially.')


def en_text(h):
    """英文頁：把共用按鈕與程式裡給人看的中文換成英文（只在 EN 時用）。"""
    for a, b in (("送出中⋯", "Sending…"), ("收到了，謝謝你。", "Received. Thank you."), ("沒送出，稍後再試，或寄信到 ", "Not sent. Try again later, or write to "),
                 ("已複製連結", "Link copied"), ("複製這個連結", "Copy this link"),
                 ('title="搜尋" aria-label="搜尋"', 'title="Search" aria-label="Search"'), ('title="欄位與標籤" aria-label="欄位與標籤"', 'title="Issues and tags" aria-label="Issues and tags"'),
                 ('aria-label="切換日夜">日<', 'aria-label="Switch day and night">日<'), ("目前日間，按一下切換到夜間", "Day. Press for night"), ("目前夜間，按一下切換到日間", "Night. Press for day"),
                 ('href="../../search.html"', 'href="../en/index.html"'), ('href="../tags.html"', 'href="../en/index.html"'), ('class="brand" href="../"', 'class="brand" href="../#en"'),
                 ('aria-label="侯百千的畫"', 'aria-label="Painting by Hou Bai-Cian"')):
        h = h.replace(a, b)
    return h


def page(title, desc, canonical, body, og=None, ld=None, tags_btn=False, pair=None, sw=None, auto=True):
    """pair＝(中文網址, 英文網址)：同一篇有兩種語言時，兩頁都標 hreflang。sw＝另一種語言那頁的相對網址，右上角放 EN／中；auto＝照讀者選過的語言自動換頁。"""
    alt_tags = "".join(f'<link rel="alternate" hreflang="{k}" href="{esc(u)}">\n' for k, u in (("zh-Hant", pair[0]), ("en", pair[1]), ("x-default", pair[0]))) if pair else ""
    if EN:
        return en_text(_page(title, desc, canonical, body, og, ld, False, alt_tags, sw, auto)).replace('<html lang="zh-Hant">', '<html lang="en">', 1)
    return _page(title, desc, canonical, body, og, ld, tags_btn, alt_tags, sw, auto)


def _page(title, desc, canonical, body, og=None, ld=None, tags_btn=False, alt_tags="", sw=None, auto=True):
    bar = (MODE_HTML_TAGS if tags_btn else MODE_HTML).replace("<button", lang_btn(sw) + "<button", 1)
    lang_js = LANG_JS % ("en" if EN else "zh", sw, auto) if sw else ""
    if og:
        img = (f'<meta property="og:image" content="{esc(og["url"])}">\n'
               f'<meta property="og:image:width" content="1200">\n'
               f'<meta property="og:image:height" content="630">\n'
               f'<meta property="og:image:alt" content="{esc(og["alt"])}">\n'
               f'<meta name="twitter:card" content="summary_large_image">\n'
               f'<meta name="twitter:image" content="{esc(og["url"])}">')
    else:
        img = f'<meta property="og:image" content="{SITE}news/og/default.png">'
    return f"""<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
{lang_js}<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="author" content="侯百千">
<link rel="canonical" href="{esc(canonical)}">
{alt_tags}<link rel="icon" href="../../favicon.ico" sizes="any"><link rel="icon" type="image/png" href="../../icon-192.png"><link rel="apple-touch-icon" href="../../apple-touch-icon.png">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:url" content="{esc(canonical)}">
{img}
<style>{CSS}{CSS_ONE if 'class="onet"' in body else ''}{CSS_AIRY if 'class="airy"' in body else ''}</style>
{ld_tag(ld)}<link rel="alternate" type="application/rss+xml" title="百千報 The Hundred" href="{SITE}news/feed.xml">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-SGQ2CTBMT4"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments);}}gtag('js',new Date());gtag('config','G-SGQ2CTBMT4');</script>
{MODE_JS}
</head>
<body>{bar}<main>
{body}
<footer>{FOOT_EN if EN else FOOT}</footer>
</main></body>
</html>
"""


def lab(i):
    """特輯（index.json 有 special）不佔期數，標「特輯・名稱」。"""
    if i.get("lang") == "en":
        return (i["special"] if "special" in i["special"].lower() else f'Special: {i["special"]}') if i.get("special") else f'Issue {i.get("issue_no")}' + (", night edition" if i.get("edition") == "night" else "")
    return f'特輯・{i["special"]}' if i.get("special") else f'第 {i.get("issue_no")} 期'


# ───────── 單篇頁與標籤 ─────────
ARTS = NEWS / "a"
TAGS = NEWS / "t"
COL_ORDER = COLUMNS


def labels(x, key, o):
    """卡片上的欄名與小標，跟 sections() 一致。"""
    if re.fullmatch(r"n\d+", key):
        return o.get("tag", ""), o.get("sub", "")
    T = (EN_NAMES if EN else
         {"news": "新聞", "main": "主食", "lesson": "主線", "tattoo": "刺青", "music": "音樂",
          "own": "百千", "craft": "興趣的藝術", "lit": "文學", "far": "調味", "now": "此刻", "astro": "塔羅與占星", "work": "停留"})
    sub = {"news": "Worth knowing" if EN else "值得知道", "main": o.get("label") or ("Counterpoint" if EN else "反方"),
           "lesson": (o.get("series") or "") + ((f", lesson {o['no']}" if EN else f"・第 {o['no']} 課") if o.get("no") else ""),
           "tattoo": o.get("topic") or "", "music": o.get("topic") or "", "own": o.get("kind") or ("" if EN else "自己寫的"),
           "craft": o.get("domain") or "", "lit": o.get("kind") or ("" if EN else "讀"), "far": "" if EN else "遠方", "now": "", "astro": o.get("domain") or "", "work": ""}[key]
    label = o.get("tag") or T[key]
    sub = o.get("sub") if o.get("sub") is not None else sub
    return label, sub


def collect(x, meta, headline, L, og):
    """一期裡的每一篇（有正文的欄位），照這一期的卡片順序。"""
    out = []
    if x.get("items"):
        keyed = [(f"n{i + 1}", it) for i, it in enumerate(x["items"])]
    else:
        ks = list(KEYS)
        if isinstance(x.get("order"), list):
            ks.sort(key=lambda k: x["order"].index(k) if k in x["order"] else 99 + KEYS.index(k))
        keyed = [(k, x[k]) for k in ks if isinstance(x.get(k), dict)]
    for n, (k, o) in enumerate(keyed):
        if not o.get("body") or not o.get("title"):
            continue
        lab_, sub = labels(x, k, o)
        out.append({"slug": f"{meta['id']}-{k}", "iid": meta["id"], "key": k, "o": o, "label": lab_, "sub": sub,
                    "col": column(k, o), "tags": article_tags(o, k), "sp": series(SPECIAL) if SPECIAL else None, "published": x.get("published") or meta.get("published"),
                    "when": when(x), "L": L, "en": EN, "og": og, "n": n, "alt": (x.get("alt") or {}).get("id"),
                    "spec": None if EN else story_spec(meta, x, k, o)})
        if not EN:
            STORY[f"{meta['id']}-{k}"] = story_spec(meta, x, k, o, "")
    return out


def toc(a, arts):
    """單篇文末的當期目錄：原生 details，照那一期刊出的順序，本文只標位置（2026-12-23 主編交給 ChatGPT 與 Claude 定）。只有一篇的期不放。"""
    L = [b for b in arts if b["iid"] == a["iid"] and b["en"] == a["en"]]
    if len(L) < 2:
        return ""
    EN = a["en"]
    row = lambda b: (f'<span aria-current="page"><small>{esc(b["label"])}</small>{esc(b["o"]["title"])}<em>{"This piece" if EN else "這篇"}</em></span>' if b is a else
                     f'<a href="{esc(b["slug"])}.html"><small>{esc(b["label"])}</small>{esc(b["o"]["title"])}</a>')
    head = f'{esc(a["L"])}: {L.index(a) + 1} of {len(L)}' if EN else f'{esc(a["L"])}共 {len(L)} 篇，這是第 {L.index(a) + 1} 篇'
    return (f'<details class="toc{" en" if EN else ""}"><summary>{head}<i></i></summary>'
            f'<ol>{"".join(f"<li>{row(b)}</li>" for b in L)}</ol></details>')


def first_para(s, n=110):
    p = next((q.strip() for q in re.split(r"\n\s*\n", str(s or "")) if q.strip() and not re.fullmatch(r"【([圖音影]\d{1,2}|播放器|空)】", q.strip())), "")  # 放圖、短片的位置標記不當摘要
    p = INL_RE.sub(r"\1", re.sub(r"\s*\[\d{1,2}\]", "", p))
    return p if len(p) <= n else p[:n].rstrip() + "⋯"


def share_btn(title, url, end=False, story=None, spec=None):
    t = f"{title}｜百千報"
    label = "Share" if EN else "分享"
    src = (f'data-story="{esc(json.dumps(spec, ensure_ascii=False, separators=(",", ":")))}"' if spec else f'data-img="{esc(story)}"')
    ig = (f'<button type="button" class="sh ig" data-u="{esc(url)}" {src} data-name="{esc(story.rsplit("/", 1)[-1])}" aria-label="分享到 IG 限動" title="分享到 IG 限動"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" stroke-dasharray="3.2 2.4"/><path d="M12 8v8M8 12h8"/></svg></button>'
          if story else "")
    return (f'<div class="share{" end" if end else ""}"><button type="button" class="sh" data-t="{esc(t)}" data-u="{esc(url)}" aria-label="{label}" title="{label}">'
            f'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M8 11H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-2"/></svg></button>{ig}<span class="shm"></span></div>')


# 手機叫出系統分享選單（Threads、IG、LINE…）；不支援時複製連結
SHARE_JS = """<script>
document.querySelectorAll('button.sh:not(.ig):not(.cp)').forEach(function(b){b.onclick=async function(){
  var t=b.dataset.t,u=b.dataset.u,m=b.nextElementSibling;
  if(navigator.share){try{await navigator.share({title:t,text:t,url:u});return;}catch(e){if(e&&e.name==='AbortError')return;}}
  try{await navigator.clipboard.writeText(t+' '+u);m.textContent='已複製連結';}
  catch(e){window.prompt('複製這個連結',u);}
  setTimeout(function(){m.textContent='';},2500);
};});
</script>
<script>
/* 分享到 IG 限動：複製這篇的網址，再把直式限動圖交給手機的分享選單（選 Instagram → 限時動態，再加「連結」貼紙貼上網址）。
   手機不支援分享圖片時，改成下載圖片＋複製網址。圖先預載，點下去才不會因為等下載而被瀏覽器擋掉。 */
(function(){
  var cache = {};
  /* data-story：手機現做（story.js）；data-img：網站上現成的圖 */
  function key(b){ return b.dataset.story || b.dataset.img; }
  function load(b){ var k = key(b); if(!cache[k]) cache[k] = (b.dataset.story && window.hundredStoryBlob ? window.hundredStoryBlob(JSON.parse(b.dataset.story)) : fetch(b.dataset.img).then(function(r){ if(!r.ok) throw 0; return r.blob(); })).then(function(bl){ cache[k+'#b'] = bl; return bl; }); return cache[k]; }
  window.hundredStoryPreload = function(root){ (root||document).querySelectorAll('button.ig').forEach(function(b){ if(key(b)) load(b).catch(function(){}); }); };
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('button.ig'); if(!b) return;
    var u = b.dataset.u, src = key(b), name = b.dataset.name || 'hundred-story.jpg';
    var m = b.parentNode.querySelector('.shm');
    var say = function(t){ if(m){ m.textContent = t; clearTimeout(m._t); m._t = setTimeout(function(){ m.textContent=''; }, 6000); } };
    try{ navigator.clipboard.writeText(u); }catch(err){}
    var blob = cache[src+'#b'];
    if(!blob){ say('圖片準備中，請再按一次'); load(b).then(function(){ say('準備好了，再按一次'); }).catch(function(){ say('圖片載入失敗'); }); return; }
    var file = new File([blob], name, {type:'image/jpeg'});
    if(navigator.canShare && navigator.canShare({files:[file]})){
      say('網址已複製：選 Instagram →「限時動態」，再加「連結」貼紙貼上');
      navigator.share({files:[file]}).catch(function(err){ if(!err || err.name !== 'AbortError') say('沒分享出去，可以再試一次'); });
    } else {
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      say('已下載限動圖，網址也複製好了');
    }
  });
})();
hundredStoryPreload();
</script>"""



SOUND = ROOT / "sound.html"
SOUND_MARK = ("<!-- hundred-music:start -->", "<!-- hundred-music:end -->")


def build_sound_list(arts, n=5):
    """Sound 頁「百千報・音樂」（2026-12-19 主編定）：混音下面列最新 5 篇音樂欄，只有日期與標題，下面「看全部 →」連 #音樂 標籤頁。
    每次產生頁面時改寫 sound.html 兩個標記之間的內容，以後新的音樂欄自動進來。"""
    if not SOUND.exists():
        return
    s = SOUND.read_text("utf-8")
    a0, a1 = SOUND_MARK
    if a0 not in s or a1 not in s:
        return
    ms = sorted((a for a in arts if not a["en"] and a["col"] == "音樂"), key=lambda a: str(a["published"]), reverse=True)[:n]
    rows = []
    for a in ms:
        t = datetime.fromisoformat(a["published"]).astimezone(TPE)
        rows.append(f'      <div class="piece-item"><a class="piece-link piece-header" href="news/a/{esc(a["slug"])}.html">'
                    f'<div class="piece-meta"><span class="piece-date">{t.month}月{t.day}日</span>'
                    f'<span class="piece-title">{esc(a["o"].get("title"))}</span></div><span class="piece-toggle">→</span></a></div>')
    block = (a0 + '\n  <section class="section">\n    <span class="section-label">The Hundred</span>\n'
             '    <h2 class="section-title">百千報・音樂</h2>\n    <div class="piece-list">\n' + "\n".join(rows) + '\n    </div>\n'
             f'    <div class="links-block"><a href="news/{tag_href("音樂", "")}" class="ext-link">看全部 →</a></div>\n  </section>\n  ' + a1)
    i, j = s.index(a0), s.index(a1) + len(a1)
    new = s[:i] + block + s[j:]
    if new != s:
        SOUND.write_text(new, "utf-8")


def build_en_index(en, urls):
    """英文目錄 news/en/index.html：期別、欄位、搜尋（標題、標籤、期數、開頭一段）。# 後面的字會帶進搜尋框。"""
    global EN
    if not en:
        return
    EN = True
    (NEWS / "en").mkdir(exist_ok=True)
    by = {}
    for a in en:
        by.setdefault(a["iid"], []).append(a)
    cols = [COL_EN[c] for c in COLUMNS if any(a["col"] == COL_EN[c] for a in en)]
    cloud = "".join(f'<a href="#{quote(c)}">{esc(c)}<small>{sum(a["col"] == c for a in en)}</small></a>' for c in cols)
    rows = ""
    for iid, xs in sorted(by.items(), key=lambda kv: str(kv[1][0]["published"]), reverse=True):
        rows += (f'<section class="iss"><h3 class="sub"><a href="../p/{esc(iid)}.html">{esc(xs[0]["L"])}</a>　{esc(xs[0]["when"].split(",")[0])}</h3><ul class="list">'
                 + "".join(f'<li data-s="{esc((a["o"]["title"] + " " + " ".join(a["tags"]) + " " + a["L"] + " " + first_para(a["o"].get("body"), 400)).lower())}">'
                           f'<a href="../a/{esc(a["slug"])}.html">{esc(a["o"]["title"])}</a><small>{esc(" · ".join(a["tags"] + (["in Chinese"] if a["o"].get("untranslated") else [])))}</small></li>' for a in xs) + "</ul></section>")
    js = """<script>
(function(){var q=document.getElementById('q'),ls=document.querySelectorAll('ul.list li'),n=document.getElementById('n');
function f(){var w=q.value.trim().toLowerCase().split(/\\s+/).filter(Boolean),c=0;
ls.forEach(function(l){var s=l.getAttribute('data-s'),ok=w.every(function(x){return s.indexOf(x)>=0;});l.style.display=ok?'':'none';if(ok)c++;});
document.querySelectorAll('.iss').forEach(function(s){s.style.display=[].some.call(s.querySelectorAll('li'),function(l){return l.style.display!=='none';})?'':'none';});
n.textContent=c+(c===1?' piece':' pieces')+(w.length?' found':'');}
function h(){var v=decodeURIComponent(location.hash.slice(1));if(v){q.value=v;}f();}
q.addEventListener('input',f);addEventListener('hashchange',h);h();})();
</script>"""
    url = f"{SITE}news/en/index.html"
    body = ('<a class="brand" href="../">百千報<span class="en">The Hundred</span></a><h1>The Hundred, in English</h1>'
            '<p class="open">A private paper, edited and published by Hou Bai-Cian in Taipei.</p>'
            '<input class="find" id="q" type="search" placeholder="Search titles, tags or issue numbers" aria-label="Search">'
            '<div class="tg" id="n" style="font-size:13px;color:var(--ink3)"></div>'
            f'<div class="cloud cols" style="margin-top:14px">{cloud}</div>{rows}{js}')
    (NEWS / "en" / "index.html").write_text(page("The Hundred (百千報), English edition", "The Hundred (百千報) in English: a private paper edited and published by Hou Bai-Cian in Taipei.",
                                                url, body, pair=(f"{SITE}news/archive.html", url), sw="../archive.html", auto=False), "utf-8")
    urls.append(url)
    EN = False


def build_articles(arts):
    global EN, CUR, SPECIAL
    CUR = SPECIAL = None
    ARTS.mkdir(exist_ok=True)
    TAGS.mkdir(exist_ok=True)
    arts.sort(key=lambda a: (str(a["published"]), a["n"]))
    zh = [a for a in arts if not a["en"]]
    en = [a for a in arts if a["en"]]
    by_slug = {a["slug"]: a for a in arts}
    urls, keep_a, keep_t = [], set(), set()

    for a in arts:
        EN = a["en"]
        o = a["o"]
        chain = [b for b in (en if EN else zh) if b["col"] == a["col"]]
        i = chain.index(a) if a in chain else None
        prev_ = chain[i - 1] if i else None
        next_ = chain[i + 1] if i is not None and i + 1 < len(chain) else None
        chips = "".join(f'<a class="chip" href="{tag_href(t)}">#{esc(t)}</a>' for t in a["tags"])
        url = f"{SITE}news/a/{a['slug']}.html"
        story = f"{a['slug']}.jpg" if a.get("spec") else None  # 限動圖由手機現做（story.js），這裡只是存檔時的檔名
        if EN:
            pn = lambda b, arrow: (f'<a href="{esc(b["slug"])}.html">{arrow}{esc(b["L"])}: {esc(b["o"]["title"])}</a>' if b else "")
            nav = (f'<nav class="pn" style="flex-direction:column;gap:8px">'
                   + (f'<div class="tg" style="color:var(--ink3);font-size:13px">More in {esc(a["col"])}</div><div>{pn(prev_, "← ")}</div><div>{pn(next_, "→ ")}</div>' if prev_ or next_ else "")
                   + toc(a, en) + f'<div style="margin-top:6px"><a href="../p/{esc(a["iid"])}.html">Read the whole issue ({esc(a["L"])})</a> · <a href="../en/index.html">All English issues</a></div></nav>')
            form = letter_form_en(f'{a["L"]}・{o["title"]}', a["slug"])
        else:
            pn = lambda b, arrow: (f'<a href="{esc(b["slug"])}.html">{arrow}{esc(b["L"])}・{esc(b["o"]["title"])}</a>' if b else "")
            nav = (f'<nav class="pn" style="flex-direction:column;gap:8px">'
                   f'<div class="tg" style="color:var(--ink3);font-size:13px">同一欄的{"上一篇、下一篇" if prev_ or next_ else "文章"}（{esc(a["col"])}）</div>'
                   f'<div>{pn(prev_, "← ")}</div><div>{pn(next_, "→ ")}</div>'
                   f'{toc(a, zh)}<div style="margin-top:6px"><a href="../p/{esc(a["iid"])}.html">讀整期（{esc(a["L"])}）</a>・<a href="../tags.html">標籤索引</a>・<a href="../archive.html">所有期數</a></div></nav>')
            form = letter_form(f'{a["L"]}・{o["title"]}', a["slug"])
        body = (f'<a class="brand" href="../">百千報<span class="en">The Hundred</span></a>'
                f'<div class="crumb"><a href="../p/{esc(a["iid"])}.html">{esc(a["L"])}</a>　{esc(a["when"])}</div>'
                f'<div class="tag"><b>{esc(a["label"])}</b><span>{esc(a["sub"])}</span></div>'
                + (work_html(o, "h1") if a["key"] == "work" else  # 停留欄：作品先出場，標題在下面
                   f'<h1>{esc(o["title"])}</h1>{share_btn(o["title"], url, story=story, spec=a.get("spec"))}{inner(o)}') +
                f'{svc(o, a["key"])}<div class="meta">{chips}</div>'
                f'{share_btn(o["title"], url, end=True, story=story, spec=a.get("spec"))}{"" if EN else world_link(a["slug"], "在百千世界裡讀這篇")}{'<script src="../../story.js"></script>' if story else ""}{SHARE_JS}'
                f'{nav}{form}{FORM_JS}')
        other = f"{a['alt']}-{a['key']}" if a.get("alt") else None
        au = lambda q: f"{SITE}news/a/{q}.html"
        pair = ((au(other), url) if EN else (url, au(other))) if other in by_slug and a["key"] != "own" else None
        canon = au(other) if EN and o.get("untranslated") and other in by_slug else url  # 沒翻譯的原文，正本是中文頁
        title = (f'{o["title"]}｜百千報 The Hundred {a["L"]}' if not EN else f'{o["title"]} | The Hundred (百千報)')
        desc = first_para(f"{work_by(o)}{'. ' if EN else '。'}{o.get('body')}" if a["key"] == "work" else o.get("body"))
        ld = {"@context": "https://schema.org", "@type": "Article", "headline": o["title"], "url": url,
              "datePublished": a["published"], "inLanguage": "en" if EN else "zh-Hant", "keywords": a["tags"],
              "articleSection": a["col"], "author": {"@type": "Person", "name": "Hou Bai-Cian" if EN else "侯百千", "url": SITE},
              "publisher": {"@type": "Person", "name": "侯百千", "url": SITE},
              "isPartOf": {"@type": "Periodical", "name": "百千報", "alternateName": "The Hundred", "url": SITE + "news/"}}
        og = a["og"]
        if (NEWS / "og" / "a" / f"{a['slug']}.jpg").exists():  # 單篇縮圖：當期的畫＋這一篇的標題（tools/build_og.py）
            og = {"url": f"{SITE}news/og/a/{a['slug']}.jpg", "alt": f"百千報 The Hundred {a['L']}：{o['title']}"}
        if og:
            ld["image"] = og["url"]
        (ARTS / f"{a['slug']}.html").write_text(page(title, desc, canon, body, og, ld, tags_btn=True, pair=pair, sw=f"{other}.html" if other in by_slug else None), "utf-8")
        keep_a.add(f"{a['slug']}.html")
        urls.append(url)
    EN = False
    build_en_index(en, urls)

    # 合併掉的單篇：舊網址留一頁轉到新位置，不留死連結（issue JSON 的 "moved": {"舊欄": "新欄"}；2026-12-12 起）
    for f in sorted(ISSUES.glob("*.json")):
        if f.name == "index.json":
            continue
        for old, new in (json.loads(f.read_text("utf-8")).get("moved") or {}).items():
            slug, to = f"{f.stem}-{old}", f"{f.stem}-{new}.html"
            (ARTS / f"{slug}.html").write_text(
                f'<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>這篇已併入新頁面｜百千報</title>'
                f'<link rel="canonical" href="{SITE}news/a/{to}"><meta name="robots" content="noindex">'
                f'<meta http-equiv="refresh" content="0;url={to}"></head>'
                f'<body><p><a href="{to}">這篇已併入新頁面 →</a></p></body></html>\n', "utf-8")
            keep_a.add(f"{slug}.html")

    # 標籤頁：只收中文文章（英文版從中文頁的連結進入）
    groups = {}
    for a in zh:
        for t in a["tags"]:
            groups.setdefault(t, []).append(a)
    li = lambda a: (f'<li><a href="../a/{esc(a["slug"])}.html">{esc(a["o"]["title"])}</a>'
                    f'<small>{esc(a["L"])}・{esc(a["col"])}・{esc(a["when"])}</small></li>')
    for t, xs in groups.items():
        body = (f'<a class="brand" href="../">百千報<span class="en">The Hundred</span></a>'
                f'<div class="crumb"><a href="../tags.html">標籤索引</a></div>'
                f'<h1>#{esc(t)}</h1><p class="open">{len(xs)} 篇</p>'
                f'<ul class="list">{"".join(li(a) for a in reversed(xs))}</ul>'
                '<nav class="pn"><span></span><a href="../tags.html">所有標籤</a><span></span></nav>')
        url = f"{SITE}news/t/{quote(t)}.html"
        (TAGS / f"{t}.html").write_text(page(f"#{t}｜百千報 The Hundred", f"百千報裡標成「{t}」的 {len(xs)} 篇文章。", url, body), "utf-8")
        keep_t.add(f"{t}.html")
        urls.append(url)

    cols = [t for t in COL_ORDER if t in groups]
    # 特輯：每個特輯一個標籤，新的在前
    sps = {a["sp"] for a in zh if a.get("sp")}
    sps = sorted(sps, key=lambda t: max(str(a["published"]) for a in groups[t]), reverse=True)
    topics = sorted((t for t in groups if t not in cols and t not in sps), key=lambda t: (-len(groups[t]), t))
    cloud = lambda ts, c="cloud": f'<div class="{c}">' + "".join(
        f'<a href="t/{quote(t)}.html">#{esc(t)}<small>{len(groups[t])}</small></a>' for t in ts) + "</div>"
    rows = "".join(
        f'<li data-s="{esc((a["o"]["title"] + " " + " ".join(a["tags"]) + " " + a["L"]).lower())}">'
        f'<a href="a/{esc(a["slug"])}.html">{esc(a["o"]["title"])}</a>'
        f'<small>{esc(a["L"])}・{esc(a["when"])}</small><span class="tg">{" ".join("#" + esc(t) for t in a["tags"])}</span></li>'
        for a in reversed(zh))
    find_js = """<script>
(function(){var q=document.getElementById('q'),ls=document.querySelectorAll('#all li'),n=document.getElementById('n');
function f(){var w=q.value.trim().toLowerCase().replace(/#/g,'').split(/\\s+/).filter(Boolean),c=0;
ls.forEach(function(l){var s=l.getAttribute('data-s'),ok=w.every(function(x){return s.indexOf(x)>=0;});l.style.display=ok?'':'none';if(ok)c++;});
n.textContent=w.length?('找到 '+c+' 篇'):('共 '+ls.length+' 篇');}
q.addEventListener('input',f);var h=decodeURIComponent(location.hash.slice(1));if(h){q.value=h;}f();})();
</script>"""
    body = ('<a class="brand" href="./">百千報<span class="en">The Hundred</span></a><h1>標籤索引</h1>'
            '<p class="open">每一篇都有自己的網址。用欄位或主題找，也可以直接搜標題。</p>'
            '<input class="find" id="q" type="search" placeholder="搜尋標題或標籤，例如：女性　刺青" aria-label="搜尋">'
            '<div class="tg" id="n" style="font-size:13px;color:var(--ink3)"></div>'
            f'<h3 class="sub">欄位</h3>{cloud(cols, "cloud cols")}'
            + (f'<h3 class="sub">特輯</h3>{cloud(sps)}' if sps else "") +
            f'<h3 class="sub">主題</h3>{cloud(topics)}'
            f'<h3 class="sub">所有文章</h3><ul class="list" id="all">{rows}</ul>'
            '<nav class="pn"><a href="./">最新一期</a><a href="archive.html">所有期數</a><a href="feed.xml">RSS 訂閱</a></nav>' + find_js)
    html_ = page("標籤索引｜百千報 The Hundred", "百千報所有文章的標籤索引與搜尋：新聞、反方、意識科學、刺青、音樂、文學與侯百千的作品。",
                 f"{SITE}news/tags.html", body, sw="en/index.html" if en else None, auto=False)
    (NEWS / "tags.html").write_text(html_.replace('href="../../', 'href="../'), "utf-8")
    urls.append(f"{SITE}news/tags.html")

    # RSS：最新 60 篇單篇（中文），讀者可以用閱讀器訂閱
    from email.utils import format_datetime
    items = []
    for a in list(reversed(zh))[:60]:
        try:
            pd = format_datetime(datetime.fromisoformat(str(a["published"])))
        except Exception:
            pd = ""
        link = f"{SITE}news/a/{a['slug']}.html"
        cats = "".join(f"<category>{esc(t)}</category>" for t in a["tags"])
        items.append(f"<item><title>{esc(a['o']['title'])}</title><link>{link}</link><guid isPermaLink=\"true\">{link}</guid>"
                     f"<pubDate>{pd}</pubDate>{cats}<description>{esc(first_para((work_by(a['o']) + "。" if a['key'] == "work" else "") + str(a['o'].get('body') or ""), 160))}</description></item>")
    rss = ('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>'
           f'<title>百千報 The Hundred</title><link>{SITE}news/</link>'
           f'<atom:link href="{SITE}news/feed.xml" rel="self" type="application/rss+xml"/>'
           '<description>百千報＝100%私人報。侯百千每天早上編輯，以照顧自己的意識健康；公開的原因是因為可以。每期有新聞、反方、意識科學、刺青、音樂、百千。</description>'
           '<language>zh-Hant</language>' + "".join(items) + '</channel></rss>\n')
    (NEWS / "feed.xml").write_text(rss, "utf-8")

    for d, keep in ((ARTS, keep_a), (TAGS, keep_t)):
        for f in d.glob("*.html"):
            if f.name not in keep:
                f.unlink()
    print(f"單篇 {len(keep_a)} 頁，標籤 {len(keep_t)} 個")
    return urls


def sync_night_art(issues):
    """2026-11-20 主編定：夜刊封面共用同期日刊的畫。夜刊 JSON 沒寫 art 時，從同期數的日刊抄進去並存檔，滑卡、單篇頁、縮圖都讀同一個欄位。"""
    morning = {}
    for i in issues:
        if i.get("edition") != "night" and not i.get("special"):
            try:
                a = json.loads((ISSUES / f"{i['id']}.json").read_text("utf-8")).get("art")
            except FileNotFoundError:
                continue
            if isinstance(a, int) and a >= 1:
                morning[i.get("issue_no")] = a
    for i in issues:
        if i.get("edition") != "night":
            continue
        f = ISSUES / f"{i['id']}.json"
        x = json.loads(f.read_text("utf-8"))
        if not x.get("art") and morning.get(x.get("issue_no")):
            x["art"] = morning[x["issue_no"]]
            f.write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n", "utf-8")


def main():
    own_en.main()  # 英文版的百千欄先換成書櫃的英文（主編 2026-12-26「也換掉」）
    issues = json.loads((ISSUES / "index.json").read_text("utf-8"))["issues"]
    raw = list(issues)  # 寫回 index.json 時維持原來的順序
    issues.sort(key=lambda i: str(i.get("published")))
    regular = [i for i in issues if not i.get("special") and i.get("lang") != "en"]
    ids = {i["id"] for i in issues}
    OUT.mkdir(exist_ok=True)
    keep = set()
    INTRO = intro_html()
    global EN, CUR, SPECIAL
    sync_night_art(issues)
    arts = []
    for n, meta in enumerate(issues):
        iid = meta["id"]
        x = json.loads((ISSUES / f"{iid}.json").read_text("utf-8"))
        EN = x.get("lang") == "en" or meta.get("lang") == "en"
        CUR = iid
        SPECIAL = None if EN else meta.get("special")
        alt = x.get("alt") or {}
        # 標題跟滑卡一致：有 order 就用第一張卡的標題（2026-11-15 主編定），沒有 order 的舊期照 index.json
        # 第 12 期起開場白跟著第一張卡走；特輯與第 11 期以前照原本標題
        first = None if meta.get("special") or not isinstance(x.get("issue_no"), int) or x["issue_no"] < 12 else \
            next((x.get(k) for k in (x.get("order") or []) if isinstance(x.get(k), dict) and x[k].get("title")), None)
        word = (x.get("opening") or "").strip()  # 標語：一個詞，整期的大標（主編 2026-12-24 定；以前借第一篇的標題，下面另有一句開場）。沒有標語的（夜刊）照舊
        if word:
            meta["title"] = word  # index.json 的整期標題自動跟著標語走，上線時不用手動寫
        headline = word or (first or {}).get("title") or meta.get("title") or (x.get("main") or {}).get("title") or ""
        meta["_headline"] = headline
        no = x.get("issue_no", meta.get("issue_no"))
        L = lab(meta)
        L_ = ("Special" if EN else "特輯") if headline == x.get("opening") == meta.get("special") else L  # 特輯名就是標語（聖誕夜）：頁首只出現一次
        title = f"{headline}｜百千報 The Hundred {L_}" if not EN else f"{headline} | The Hundred (百千報)"
        url = f"{SITE}news/p/{iid}.html"
        if EN:
            en_when = when(x)
        # 上一期／下一期只在常規期之間跳；特輯頁沒有上下期，只連回所有期數
        r = regular.index(meta) if meta in regular else None
        prev_ = regular[r - 1] if r else None
        next_ = regular[r + 1] if r is not None and r + 1 < len(regular) else None
        pn = '<nav class="pn"><span>' + (
            f'<a href="{prev_["id"]}.html">← 第 {prev_["issue_no"]} 期</a>' if prev_ else "") + \
            '</span><a href="../archive.html">所有期數</a><span>' + (
            f'<a href="{next_["id"]}.html">第 {next_["issue_no"]} 期 →</a>' if next_ else "") + "</span></nav>"
        LEGACY_ROTATION = 20  # 只給沒寫 art 的舊期輪流用，固定不改；畫的張數只記在 meta/editor.art_count
        a = x.get("art")
        art_n = (int(a) if isinstance(a, int) and a >= 1 else 0) if x.get("edition") == "night" else (int(a) if isinstance(a, int) and a >= 1 else ((int(no) - 1) % LEGACY_ROTATION + 1 if isinstance(no, int) and no > 0 else 0))
        art = (f'<div class="art" role="img" aria-label="侯百千的畫" style="-webkit-mask-image:url(../art/{art_n:02d}.webp);mask-image:url(../art/{art_n:02d}.webp)"></div>' if art_n else "")
        if x.get("cover"):  # 這一期自己的封面圖（與滑卡 news/index.html 一致）；沒寫 cover 的照舊用畫
            art = f'<img class="artp"{' style="height:auto;max-height:min(42vh,420px)"' if x.get("cover_caption") else ""} src="{esc(x["cover"])}" alt="{esc(x.get("cover_alt") or "")}">' + (f'<p style="font-size:12px;line-height:1.6;color:var(--ink3);text-align:center;margin:0 0 14px">{esc(x["cover_caption"])}</p>' if x.get("cover_caption") else "")  # 有圖說的封面（別人的作品、展場照）不裁，下面放一行圖說
        if EN:
            body = (f'<a class="brand" href="../">百千報<span class="en">The Hundred</span></a>{art}'
                    f'<div class="date">{esc(L_)}　{esc(en_when)}</div>'
                    f"<h1>{esc(headline)}</h1>"
                    f'<div class="swipe"><a href="../#{esc(iid)}">Read this issue as cards, or write to Hou Bai-Cian →</a></div>'
                    f"{sections(x)}"
                    f'{letter_form_en(L, iid)}<nav class="pn"><span></span><a href="../en/index.html">All English issues</a><span></span></nav>{FORM_JS}')
        else:
          body = (f'<a class="brand" href="../">百千報<span class="en">The Hundred</span></a>{art}'
                f'<div class="date">{esc(L_)}　{esc(when(x))}{"　夜刊" if x.get("edition") == "night" else ""}</div>'
                f"<h1>{esc(headline)}</h1>"
                f'<div class="swipe"><a href="../#{esc(iid)}">用滑卡讀這一期，也可以寫信給侯百千 →</a></div>{world_link(iid, "在百千世界裡讀這一期")}'
                f"{sections(x)}"
                f'<section class="intro">{INTRO}</section>'
                f"{letter_form(L, iid)}{pn}{FORM_JS}")
        og = None
        ogf = next((f"{iid}.{e}" for e in ("png", "jpg") if (NEWS / "og" / f"{iid}.{e}").exists()), None)  # 2026-12-24 起新的存 JPEG，舊期是 PNG
        if ogf:
            og = {"url": f"{SITE}news/og/{ogf}", "alt": f"百千報 The Hundred {L_}：{headline}"}
        mine = collect(x, meta, headline, L, og)
        meta["_titles"] = [a["o"]["title"] for a in mine]
        desc = ("; " if EN else "、").join(meta["_titles"]) or headline  # 網頁摘要：各篇標題（標語已經在網頁標題裡）
        other = alt.get("id") if alt.get("id") in ids else None
        pu = lambda i: f"{SITE}news/p/{i}.html"
        pair = ((pu(other), pu(iid)) if EN else (pu(iid), pu(other))) if other else None
        (OUT / f"{iid}.html").write_text(page(title, desc, url, body, og, pair=pair, sw=f"{other}.html" if other else None), "utf-8")
        keep.add(f"{iid}.html")
        arts += mine
        if not EN and issue_story_spec(meta, x):
            STORY[iid] = issue_story_spec(meta, x)
    EN = False
    (ISSUES / "index.json").write_text(json.dumps({"issues": [{k: v for k, v in i.items() if k[0] != "_"} for i in raw]}, ensure_ascii=False, sort_keys=True, separators=(",", ":")), "utf-8")
    (NEWS / "story.json").write_text(json.dumps(STORY, ensure_ascii=False, separators=(",", ":"), sort_keys=True), "utf-8")
    for f in OUT.glob("*.html"):
        if f.name not in keep:
            f.unlink()

    en_home = "en/index.html" if any(i.get("lang") == "en" for i in issues) else None
    items = "".join(
        f'<li><a class="sw" href="./#{i["id"]}" title="滑卡" aria-label="用滑卡讀"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4" y="2.5" width="8" height="11" rx="1.5"/><path d="M1.5 4.5v7M14.5 4.5v7"/></svg></a><a href="p/{i["id"]}.html">{esc(lab(i))}{"　" + esc(i.get("_headline") or i.get("title")) if not i.get("special") or i.get("title") != i["special"] else ""}</a>'
        f'<small>{esc(when(i))}{"・夜刊" if i.get("edition") == "night" else ""}{"<br>" + esc("、".join(i["_titles"])) if len(i.get("_titles") or []) > 1 else ""}</small></li>'
        for i in reversed(issues) if i.get("lang") != "en")  # 英文版不另列，從中文頁的連結進入
    archive = page("所有期數｜百千報 The Hundred", "百千報往期目錄：侯百千主編、發行。一期一期出的白話小報，新聞、反方、意識科學、刺青、音樂與侯百千的作品。",
                   f"{SITE}news/archive.html",
                   '<a class="brand" href="./">百千報<span class="en">The Hundred</span></a><h1>所有期數</h1>'
                   '<p class="open">一期一期出的白話小報。最新一期用滑卡讀：<a href="./">百千報</a>。每一篇都有自己的網址，可以從<a href="tags.html">標籤索引</a>找。</p>'
                   f'<ul class="list">{items}</ul>', sw=en_home, auto=False)
    (NEWS / "archive.html").write_text(archive.replace('href="../../', 'href="../'), "utf-8")

    # 關於本報：侯百千原文，一字不動（2026-12-01 起「關於本報」內文獨立寫在這裡，不再沿用楔子）
    about = page("關於本報｜百千報 The Hundred", '立意100%私人報。不是以公眾服務出發，但若服務到了，那也很好。自由捐款、自由閱讀、自由略過。',
                 f"{SITE}news/about.html",
                 '<a class="brand" href="./">百千報<span class="en">The Hundred</span></a><h1>關於本報</h1>'
                 + share_btn("關於本報", f"{SITE}news/about.html", story="about.jpg", spec=dict(ABOUT_STORY, art="../" + ABOUT_STORY["art"])) +
                 '<div class="about">'
                 '<p><b>立意100%私人報</b></p><div class="intro"><p>本報起源自侯百千每天早上醒來之後，<br>希望醒來的意識，可以自由選擇自己決定好的內容，<br>而非讓演算法任意決定侯百千的意識資訊飲食健康。</p><p>於是每天早上編輯此報，<br>以照顧侯百千本人的意識健康。</p><p>就是那麼個人的理由，<br>所以是100%私人報。</p><p>公開的原因是因為</p><p>可以。</p><p>內容包含但不限：</p><ul><li><b>新聞</b>：一件值得知道的事。問題照實寫，也寫誰在回應、有沒有用。</li><li><b>反方</b>：挑一個常見的信念，整理反對它的理由，也講支持的一方怎麼回應。</li><li><b>意識科學</b>：一堂連載的課，問意識是什麼。</li><li><b>刺青</b>：技法、美學、工具與身體，每期一個具體的細節。</li><li><b>音樂</b>：以電子音樂為主，每期一個具體的細節。</li><li><b>此刻</b>：讀這段文字的當下，正在發生卻沒察覺的一件事。</li><li><b>塔羅與占星</b>：一張牌、一顆行星、一個星座或一個宮位。先詳細介紹，再看它在音樂、文學、電影裡的身影與美學。</li><li><b>百千</b>：侯百千自己寫的一篇作品。</li></ul><p>另外三欄輪流，每期一篇：<b>文學</b>、<b>興趣的藝術</b>（畫、電影）、<b>遠方</b>（很遠的地方發生的真事）。</p></div><h3 class="sub">核心與募款</h3><p>不是以公眾服務出發<br>但若服務到了<br>那也很好</p><p>收受資金<br>以本報編者的客家節儉精神<br>節省行政成本<br>依法律最低限度公開</p><p>不保證任何有形或無形的對價關係</p><p>唯一保障的就是本報本身<br>自由捐款（請來信）<br>自由閱讀<br>自由略過<br>自由提供你的看法</p><p>百千報內容<br>觀者自由詮釋<br>自由考證<br>自由負責</p><p>本報觀自在</p>'
                 '</div>'
                 + share_btn("關於本報", f"{SITE}news/about.html", end=True, story="about.jpg", spec=dict(ABOUT_STORY, art="../" + ABOUT_STORY["art"]))
                 + letter_form("關於本報", "about", head="來信給侯百千")
                 + '<nav class="pn"><a href="./">讀最新一期</a><a href="archive.html">所有期數</a><a href="tags.html">標籤索引</a></nav>'
                 + FORM_JS + '<script src="../story.js"></script>' + SHARE_JS)
    (NEWS / "about.html").write_text(about.replace('href="../../', 'href="../'), "utf-8")

    urls = [SITE] + [SITE + p.name for p in sorted(ROOT.glob("*.html")) if p.name not in ("index.html", "writing.html") and not p.name.startswith("google")]
    urls += [SITE + "news/", SITE + "news/archive.html", SITE + "news/about.html"]
    urls += [f"{SITE}news/p/{i['id']}.html" for i in issues]
    urls += build_articles(arts)
    build_sound_list(arts)
    # 作品單頁 w/*.html（由 build_works.py 產生）：照磁碟上現有的檔案寫進來，重建時才不會被洗掉（2026-12-15）
    urls += [f"{SITE}w/{p.name}" for p in sorted((ROOT / "w").glob("*.html"))]
    # 文字作品單篇 writing/*.html（由 build_writing.py 產生，2026-12-16）
    urls += [f"{SITE}writing/{p.name}" for p in sorted((ROOT / "writing").glob("*.html"))]
    # 聲音單頁 sound/*.html（2026-12-16 補進 sitemap）
    urls += [f"{SITE}sound/{p.name}" for p in sorted((ROOT / "sound").glob("*.html"))]
    # 百千世界公開版 world/（2026-12-23）
    urls += [SITE + d for d in ("world/", "try/", "dj/", "beast/", "draw/", "stars/")]
    sm ='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    sm += "".join(f"  <url><loc>{esc(u)}</loc></url>\n" for u in urls) + "</urlset>\n"
    (ROOT / "sitemap.xml").write_text(sm, "utf-8")
    print(f"{len(issues)} 期，sitemap {len(urls)} 個網址")
    import build_search  # 全站搜尋索引 search.json（2026-12-09 起，每次生成都更新）
    build_search.main()


if __name__ == "__main__":
    main()
