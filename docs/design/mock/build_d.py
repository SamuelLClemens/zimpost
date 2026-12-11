#!/usr/bin/env python3
"""ZP-DESIGN2 mock builder: look D, "merged look", built on look C with patterns from the leaders.

Docs only. Nothing here is shipped: Cloudflare Pages publishes `site/` only. Sample data only.
Same pattern as build.py (shared base.css, a token file in the `--name: #hex` form that
scripts/check_contrast.py reads, a small look file), kept in its own file so that running it never
changes the A, B and C pages. It reuses the sample data, icons and blocks of build.py.
Run: python3 -I docs/design/mock/build_d.py   then   python3 docs/design/mock/capture_d.py
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import build as B  # noqa: E402

D = "d"
TITLE = "Merged look"

# Extra original line icons for D (24 px grid). No third-party icon set.
ICON = dict(B.ICON)
ICON.update({
    "search": '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    "refresh": '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/>',
    "pin": '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    "units": '<rect x="3" y="8" width="18" height="8" rx="1.5"/><path d="M7 8v3M11 8v4M15 8v3M19 8v4"/>',
    "grid": '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    "shield": '<path d="M12 3.5l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9v-5z"/>',
    "key": '<circle cx="8" cy="15" r="3.5"/><path d="M10.5 12.5L19 4M16 7l2.5 2.5"/>',
    "timer": '<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V10M10 3h4"/>',
    "info": '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.5v.5"/>',
    "dots": '<circle cx="5.5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18.5" cy="12" r="1.5"/>',
})


def icon(name, cls="ic"):
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true">{ICON[name]}</svg>'


def chip(name):
    """The D group mark: a small rounded square in the group colour with a line icon (Apple Settings, Todoist projects)."""
    return f'<span class="chip-ic" aria-hidden="true">{icon(name)}</span>'


# Words a person reads on Today. English, plus a Hebrew set for the right-to-left proof (mock text only).
EN = dict(
    lang="en", nav=["Today", "News", "Calendar", "Lists", "Money", "Tools", "Settings"], more="More",
    search="Search", settings="Settings", search_ph="Search Zimpost", version="Version 2026.12 (mock)",
    day="Wednesday", date="10 December", summary="Next: Lunch break at 13:00. 3 tasks, light rain at 14:00.",
    weather="Weather", place="Sample City", cond="Partly cloudy", hi="High 14°", lo="Low 6°", rain="Rain 20%", now="Now",
    next="Next up", next_t="Lunch break", next_s="Sample Cafe", next_in="In 2 h 55 min", next_all="Next up: 13:00 Lunch break, Sample Cafe, in 2 hours 55 minutes",
    stocks="Stocks", stk_s="SAMPLEA · 10:05", stk_f="Information only, may be delayed.",
    todo="To-do", add_ph="Add a task", add="Add", all_lists="All lists",
    tasks=[("Call the dentist", "Due today"), ("Pay the water bill", "Due Friday"), ("Book train tickets", "")],
    later="Later today", cal="Calendar",
    events=[("15:00", "Dentist", "Main Street 12", "purple"), ("16:30", "School pickup", "Every weekday", "navy")],
    news="News", all_news="All news",
    stories=[(k, h, f"{c} · {a}") for k, h, _, c, a in B.NEWS[:3]],
    tools="Tools", tool_list=["Calculator", "Timer", "Converter", "Tip split"],
)
HE = dict(
    lang="he", nav=["היום", "חדשות", "יומן", "רשימות", "כסף", "כלים", "הגדרות"], more="עוד",
    search="חיפוש", settings="הגדרות", search_ph="חיפוש ב-Zimpost", version="גרסה 2026.12 (דוגמה)",
    day="יום רביעי", date="10 בדצמבר", summary="הבא: הפסקת צהריים ב-13:00. 3 משימות, גשם קל ב-14:00.",
    weather="מזג אוויר", place="עיר לדוגמה", cond="מעונן חלקית", hi="גבוה 14°", lo="נמוך 6°", rain="גשם 20%", now="עכשיו",
    next="הבא בתור", next_t="הפסקת צהריים", next_s="בית קפה לדוגמה", next_in="בעוד 2:55 שעות", next_all="הבא בתור: 13:00 הפסקת צהריים, בית קפה לדוגמה",
    stocks="מניות", stk_s="SAMPLEA · 10:05", stk_f="מידע בלבד, ייתכן עיכוב.",
    todo="משימות", add_ph="הוספת משימה", add="הוספה", all_lists="כל הרשימות",
    tasks=[("להתקשר לרופא השיניים", "להיום"), ("לשלם את חשבון המים", "עד יום שישי"), ("להזמין כרטיסי רכבת", "")],
    later="בהמשך היום", cal="יומן",
    events=[("15:00", "רופא שיניים", "רחוב הראשי 12", "purple"), ("16:30", "איסוף מבית הספר", "בכל יום חול", "navy")],
    news="חדשות", all_news="כל החדשות",
    stories=[("עולם", "כותרת לדוגמה: השיחות מתחדשות אחרי הפסקה", "דווח ב-4 כלי תקשורת · לפני שעה"),
             ("המקומות שלי", "כותרת לדוגמה: שיטפון סוגר כביש ראשי", "דווח ב-2 כלי תקשורת · לפני שעתיים"),
             ("נושאים", "כותרת לדוגמה: העירייה פותחת ספרייה חדשה", "מקור יחיד · לפני 3 שעות")],
    tools="כלים", tool_list=["מחשבון", "טיימר", "ממיר", "חלוקת טיפ"],
)

NAV_KEYS = ["today", "news", "calendar", "lists", "money", "tools", "settings"]
TAB_KEYS = ["today", "news", "calendar", "lists", "more"]


def shell(screen, title, body, s=EN, extra=""):
    rtl = s["lang"] == "he"
    labels = dict(zip(NAV_KEYS, s["nav"]))
    labels["more"] = s["more"]
    rail = "".join(f'<a class="rail-link" href="{k}.html"{B.CUR if k == screen else ""}>{icon(k)}<span>{labels[k]}</span></a>' for k in NAV_KEYS)
    tabs = "".join(
        f'<a class="tab" href="{k if k != "more" else "tools"}.html"{B.CUR if k == screen or (k == "more" and screen in ("money", "tools", "settings")) else ""}>{icon(k)}<span>{labels[k]}</span></a>'
        for k in TAB_KEYS)
    return f"""<!doctype html>
<html lang="{s['lang']}" dir="{'rtl' if rtl else 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Mock {TITLE}: {title}</title>
<link rel="stylesheet" href="../base.css">
<link rel="stylesheet" href="../tokens-d.css">
<link rel="stylesheet" href="../look-d.css">
</head>
<body class="look-d screen-{screen}">
<div class="app">
<nav class="rail" aria-label="Main"><p class="brand">Zimpost</p><form class="search rail-search" role="search"><label class="sr" for="rail-q">{s['search']}</label>{icon("search")}<input id="rail-q" type="search" placeholder="{s['search_ph']}"></form>{rail}<p class="rail-foot">{s['version']}</p></nav>
<div class="page">
<header class="top"><p class="brand">Zimpost</p><span class="top-acts"><a class="icon-btn" href="news.html" aria-label="{s['search']}">{icon("search")}</a><a class="icon-btn" href="settings.html" aria-label="{s['settings']}">{icon("settings")}</a></span></header>
<main class="main">
{body}
</main>
</div>
{extra}<nav class="tabbar" aria-label="Main">{tabs}</nav>
</div>
</body>
</html>
"""


def card(group, ic, title, inner, extra="", action="", tag="section"):
    return (f'<{tag} class="card g-{group} {extra}"><div class="card-head">{chip(ic)}<h2 class="card-title">{title}</h2>{action}</div>'
            f'<div class="card-body">{inner}</div></{tag}>')


def more_link(label, href):
    return f'<a class="more" href="{href}">{label}</a>'


def tile(group, ic, title, href, full, num, label, subs):
    """A glance tile: one fact, large. The whole tile is a link and carries the full text, so a label cut at two lines stays reachable."""
    sub = "".join(f'<span class="row-sub">{x}</span>' for x in subs)
    return (f'<a class="card tile g-{group}" href="{href}" title="{full}"><span class="card-head">{chip(ic)}<span class="card-title">{title}</span></span>'
            f'<span class="tile-num">{num}</span><span class="tile-label">{label}</span>{sub}</a>')


def tasks_block(items, menu=False, s=EN):
    rows = ""
    for t, due, *done in items:
        d = bool(done and done[0])
        btn = f'<button class="icon-btn row-menu" type="button" aria-label="More for {t}">{icon("dots")}</button>' if menu else ""
        rows += (f'<li class="row task{" is-done" if d else ""}"><span class="tick" role="checkbox" aria-checked="{"true" if d else "false"}" tabindex="0" aria-label="{t}">{icon("check", "ic tick-ic")}</span>'
                 f'<span class="row-main"><span class="row-title">{t}</span>{B.sub(due) if due else ""}</span>{btn}</li>')
    return f'<ul class="rows">{rows}</ul>'


def quick_add(s=EN, primary=True):
    cls = "btn" if primary else "btn btn-quiet"
    return (f'<form class="add"><label class="sr" for="add-t">{s["add_ph"]}</label><input id="add-t" type="text" placeholder="{s["add_ph"]}">'
            f'<button class="{cls}" type="button">{icon("plus")}<span>{s["add"]}</span></button></form>')


def events_rows(events, now=None):
    out = ""
    for i, (t, name, subt, c) in enumerate(events):
        if now is not None and i == now:
            out += '<li class="now-line" aria-label="Now, 10:05"><span>Now 10:05</span></li>'
        out += (f'<li class="row ev ev-{c}"><span class="ev-time">{t}</span><span class="ev-bar" aria-hidden="true"></span>'
                f'<span class="row-main"><span class="row-title">{name}</span><span class="row-sub">{subt}</span></span></li>')
    return f'<ul class="rows">{out}</ul>'


def sub(x):
    return f'<span class="row-sub">{x[0]}</span>' if x else ""


def stories(items, lead=False):
    return '<ul class="rows news">' + "".join(
        f'<li class="row story{" lead" if lead and i == 0 else ""}"><a class="row-main" href="news.html"><span class="kicker">{k}</span><span class="row-title headline">{h}</span>{sub(x)}<span class="row-meta">{m}</span></a></li>'
        for i, (k, h, m, *x) in enumerate(items)) + "</ul>"


def weather(s=EN):
    hours = "".join(f'<li class="hour"><span class="hour-t">{s["now"] if t == "Now" else t}</span>{icon(i, "ic wx")}<span class="hour-v">{v}°</span></li>' for t, i, v in B.HOURS)
    return (f'<div class="wx-now"><div><p class="temp">12°</p><p class="cond">{s["cond"]}</p></div>{icon("cloud", "ic wx-big")}</div>'
            f'<p class="hilo"><span>{s["hi"]}</span><span>{s["lo"]}</span><span>{s["rain"]}</span></p><ul class="hours" aria-label="Next hours">{hours}</ul>')


def home(s=EN):
    tools = "".join(f'<a class="chip" href="tools.html">{t}</a>' for t in s["tool_list"])
    body = f"""<div class="hello"><p class="eyebrow">{s['day']}</p><h1 class="display">{s['date']}</h1><p class="lede summary">{s['summary']}</p></div>
<div class="grid home-grid">
{card("today", "sun", s["weather"], weather(s), "c-weather", f'<span class="head-note">{s["place"]}</span>')}
{card("home", "lists", s["todo"], quick_add(s) + tasks_block(s["tasks"]), "c-todo", more_link(s["all_lists"], "lists.html"))}
{tile("today", "calendar", s["next"], "calendar.html", s["next_all"], "13:00", s["next_t"], [s["next_s"], s["next_in"]])}
{tile("money", "money", s["stocks"], "money.html", "SAMPLEA 182.40, up 1.32 (0.73 percent). Information only, may be delayed.", "182.40", '<span class="chg chg-up"><span aria-hidden="true">▲</span> +0.73%</span>', [s["stk_s"], s["stk_f"]])}
{card("today", "calendar", s["later"], events_rows(s["events"]), "c-later", more_link(s["cal"], "calendar.html"))}
{card("world", "news", s["news"], stories(s["stories"]), "c-news", more_link(s["all_news"], "news.html"))}
{card("me", "tools", s["tools"], f'<div class="chips">{tools}</div>', "c-tools")}
</div>"""
    return "Today", body


def search_field(ph, fid):
    return f'<form class="search" role="search"><label class="sr" for="{fid}">{ph}</label>{icon("search")}<input id="{fid}" type="search" placeholder="{ph}"></form>'


def refresh_row(text):
    return f'<div class="refresh"><span>{text}</span><button class="btn btn-quiet" type="button">{icon("refresh")}<span>Refresh</span></button></div>'


def news():
    tabs = "".join(f'<a class="seg{" is-on" if i == 0 else ""}" href="news.html"{B.CURT if i == 0 else ""}>{t}</a>' for i, t in enumerate(("Top", "World", "My places", "Saved")))
    items = [(k, h, f"{c} · {a}", x) for k, h, x, c, a in B.NEWS]
    body = f"""<div class="hello"><h1 class="display">News</h1><p class="lede">Five stories so far today.</p></div>
{search_field("Search news", "q-news")}
<div class="segs" role="navigation" aria-label="News sections">{tabs}</div>
<div class="grid news-grid">
<section class="card g-world c-newslist"><div class="card-body">{stories(items, lead=True)}<p class="end">That is today's news.</p>{refresh_row("Updated 10:05")}</div></section>
<aside class="card g-world c-detail"><div class="card-head">{chip("news")}<h2 class="card-title">Key points</h2></div><div class="card-body"><p class="kicker">World</p><p class="detail-h">Sample headline: talks resume after a pause</p><ul class="bullets"><li>Delegations met for a second day.</li><li>A joint statement is expected on Friday.</li><li>Reported by 4 outlets, sources listed below.</li></ul><p class="fine">Sources: Sample Outlet 1, Sample Outlet 2, Sample Outlet 3, Sample Outlet 4.</p><a class="btn" href="news.html">Read the full story</a></div></aside>
</div>"""
    return "News", body


def calendar():
    days = [("Mon", "8", 1), ("Tue", "9", 2), ("Wed", "10", 4), ("Thu", "11", 1), ("Fri", "12", 3), ("Sat", "13", 0), ("Sun", "14", 1)]
    strip = "".join(f'<a class="day{" is-today" if n == "10" else ""}" href="calendar.html"{B.CURD if n == "10" else ""}><span class="day-w">{w}</span><span class="day-n">{n}</span><span class="day-dots" aria-label="{c} events">{"".join("<i></i>" for _ in range(min(c, 3)))}</span></a>' for w, n, c in days)
    week = "".join(
        f'<div class="wk-col{" is-today" if n == "10" else ""}"><p class="wk-h">{w} {n}</p>' + "".join(
            f'<p class="wk-ev ev-{c}"><span class="ev-time">{t}</span> {name}</p>' for t, name, _, c in (B.EVENTS if n == "10" else B.EVENTS[:c][::-1] if c else [])) + "</div>"
        for w, n, c in days)
    body = f"""<div class="hello row-hello"><div><p class="eyebrow">December 2026</p><h1 class="display">Calendar</h1></div><a class="btn" href="calendar.html">{icon("plus")}<span>Add event</span></a></div>
<nav class="days" aria-label="This week">{strip}</nav>
<div class="grid cal-grid">
{card("today", "calendar", "Wednesday 10 December", events_rows(B.EVENTS, now=1) + '<p class="fine">Holidays: none today. Sunrise 07:10, sunset 16:40.</p>', "c-agenda")}
{card("today", "calendar", "This week", f'<div class="week">{week}</div>', "c-week")}
</div>"""
    return "Calendar", body


def snackbar(text):
    return f'<div class="snack" role="status"><span>{text}</span><button class="snack-act" type="button">Undo</button></div>\n'


def lists():
    tabs = "".join(f'<a class="seg{" is-on" if i == 0 else ""}" href="lists.html"{B.CURT if i == 0 else ""}>{t}</a>' for i, t in enumerate(("To-do", "Shopping", "Notes")))
    todo = [("Call the dentist", "Due today"), ("Pay the water bill", "Due Friday"), ("Book train tickets", "")]
    shop = [(t, "", d) for t, d in B.SHOP]
    body = f"""<div class="hello"><h1 class="display">Lists</h1><p class="lede">3 tasks open. 1 done today.</p></div>
<div class="segs" role="navigation" aria-label="Lists">{tabs}</div>
<div class="grid lists-grid">
{card("home", "lists", "To-do", quick_add() + tasks_block(todo, menu=True) + '<details class="done"><summary>1 done</summary>' + tasks_block([("Return the library book", "", True)]) + "</details>", "c-todo-full")}
{card("home", "lists", "Shopping", tasks_block(shop), "c-shop")}
{card("me", "lists", "Notes", '<p class="note-t">Gift ideas</p><p class="row-sub">A scarf, a board game, the sample cookbook.</p><p class="note-t">Trip packing</p><p class="row-sub">Charger, passport, rain jacket.</p>', "c-notes")}
</div>"""
    return "Lists", body


def money():
    big = B.STOCKS[0]
    chart = '<svg class="chart" viewBox="0 0 300 120" role="img" aria-label="Sample price line, rising over the day"><polyline class="chart-line" points="0,90 30,84 60,88 90,70 120,74 150,60 180,64 210,48 240,52 270,38 300,34"/><line class="chart-base" x1="0" y1="80" x2="300" y2="80"/></svg>'
    rng = "".join(f'<a class="seg{" is-on" if i == 0 else ""}" href="money.html">{t}</a>' for i, t in enumerate(("Day", "Week", "Month", "Year")))
    body = f"""<div class="hello"><h1 class="display">Money</h1><p class="lede">Your 3 picks. Information only, may be delayed.</p></div>
<div class="grid money-grid">
<section class="card g-money c-quote"><div class="card-head">{chip("money")}<h2 class="card-title">{big[0]} · {big[1]}</h2></div><div class="card-body"><p class="temp">{big[2]}</p><p class="chg chg-up big-chg"><span aria-hidden="true">▲</span> {big[3]} ({big[4]}) today</p>{chart}<div class="segs small" role="navigation" aria-label="Range">{rng}</div>
<dl class="facts"><div><dt>Open</dt><dd>181.08</dd></div><div><dt>Day range</dt><dd>180.20 to 183.10</dd></div><div><dt>Consensus</dt><dd>&ldquo;Moderate&rdquo; (the provider&rsquo;s own label), 12 of 20 analysts</dd></div><div><dt>Provider</dt><dd>Sample data provider, as of 9 Dec</dd></div></dl>
<p class="fine"><span class="tag">Indicator</span> 20-day average of the readings on this phone: 176.50. The latest reading is above it.</p><p class="fine">Information only, may be delayed. As of 10 Dec, 10:05.</p></div></section>
{card("money", "money", "Your picks", B.stocks_block(3), "c-picks")}
</div>"""
    return "Money", body


def tools():
    keys = "".join(f'<span class="key{" key-op" if k in "÷×-+=" else ""}">{k}</span>' for k in ("7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "-", "0", ".", "=", "+"))
    body = f"""<div class="hello"><h1 class="display">Tools</h1><p class="lede">Small helpers that work offline.</p></div>
<div class="grid tools-grid">
{card("me", "timer", "Timer", '<p class="temp">05:00</p><div class="chips"><a class="chip" href="tools.html">1 min</a><a class="chip" href="tools.html">5 min</a><a class="chip" href="tools.html">10 min</a></div><a class="btn btn-wide" href="tools.html">Start</a>', "c-timer")}
{card("me", "tools", "Calculator", f'<p class="calc-out">1,284.50</p><div class="keys">{keys}</div>', "c-calc")}
{card("me", "units", "Converter", '<p class="row-title">10 km = 6.21 miles</p><p class="row-sub">Length, weight, temperature, money (sample rate).</p>', "c-conv")}
</div>"""
    return "Tools", body


def settings():
    groups = [("Your day", [("pin", "today", "Places", "Sample City"), ("calendar", "today", "Calendars", "2 calendars"),
                            ("units", "world", "Units", "Celsius, km"), ("grid", "home", "Cards on Today", "6 shown, 2 hidden")]),
              ("Safety", [("shield", "me", "Back up everything", "Last backup: never"), ("key", "money", "App key", "Saved on this device")]),
              ("About", [("info", "world", "Version", "2026.12 (mock)")])]
    out = ""
    for head, rows in groups:
        lst = "".join(f'<li class="row set g-{g}"><a class="row-link" href="settings.html">{chip(i)}<span class="row-main"><span class="row-title">{t}</span><span class="row-sub">{v}</span></span><span class="chev" aria-hidden="true">›</span></a></li>' for i, g, t, v in rows)
        out += f'<h2 class="group-h">{head}</h2><section class="card set-card"><ul class="rows">{lst}</ul></section>'
    body = f"""<div class="hello"><h1 class="display">Settings</h1></div>
<div class="settings-col">{search_field("Search settings", "q-set")}{out}</div>"""
    return "Settings", body


def setup():
    tiles = [("sun", "today", "Weather", "Your city, rain alerts", True), ("calendar", "today", "Calendars", "Add a calendar link", True),
             ("lists", "home", "To-do and shopping", "Lists on this phone", True), ("money", "money", "Stocks", "Up to 10 picks", True),
             ("news", "world", "News", "Top stories, your places", True), ("lists", "me", "Notes", "Quick notes and voice notes", False)]
    t = "".join(f'<label class="pick g-{g}{" is-on" if on else ""}"><input type="checkbox"{" checked" if on else ""}>{chip(i)}<span class="row-main"><span class="row-title">{n}</span><span class="row-sub">{s}</span></span><span class="tick" aria-hidden="true">{icon("check", "ic tick-ic")}</span></label>' for i, g, n, s, on in tiles)
    body = f"""<div class="steps" aria-label="Step 2 of 4"><i class="is-done"></i><i class="is-on"></i><i></i><i></i></div>
<div class="hello"><p class="eyebrow">Step 2 of 4</p><h1 class="display">What should Today show?</h1><p class="lede">Pick what you want. You can change it any time.</p></div>
<div class="picks">{t}</div>
<div class="cta"><a class="btn btn-wide" href="setup.html">Add all 6</a><a class="btn-text" href="setup.html">Add the 5 picked</a><a class="btn-text" href="today.html">Skip for now</a></div>"""
    return "Set up", body


def states():
    """Catalogue page for patterns that a still picture of one screen cannot show."""
    skel = '<div class="skel" aria-busy="true" aria-label="Loading news"><i class="sk sk-k"></i><i class="sk sk-h"></i><i class="sk sk-h2"></i><i class="sk sk-k"></i><i class="sk sk-h"></i></div>'
    empty = f'<div class="empty">{icon("lists", "ic empty-ic")}<p class="row-title">No tasks yet</p><p class="row-sub">Tasks you add stay on this phone.</p><a class="btn" href="lists.html">{icon("plus")}<span>Add your first task</span></a></div>'
    swipe = (f'<ul class="rows"><li class="row task swiped"><span class="tick" role="checkbox" aria-checked="false" tabindex="0" aria-label="Water bill">{icon("check", "ic tick-ic")}</span>'
             '<span class="row-main"><span class="row-title">Water bill</span><span class="row-sub">Due Friday</span></span>'
             '<span class="swipe-acts"><button class="sw sw-done" type="button">Done</button><button class="sw sw-del" type="button">Delete</button></span></li>'
             f'<li class="row task"><span class="tick" role="checkbox" aria-checked="false" tabindex="0" aria-label="Book train tickets">{icon("check", "ic tick-ic")}</span><span class="row-main"><span class="row-title">Book train tickets</span></span>'
             f'<button class="icon-btn row-menu" type="button" aria-label="More for Book train tickets">{icon("dots")}</button></li></ul>'
             '<p class="fine">Swipe left shows Done and Delete. The same two actions are in the ⋯ button on every row, so nothing needs the gesture.</p>')
    undo = '<div class="snack snack-static" role="status"><span>Removed “Book train tickets”.</span><button class="snack-act" type="button">Undo</button></div><p class="fine">Stays 10 seconds, longer while a finger or the pointer rests on it. Removed items also wait 30 days in Settings.</p>'
    body = f"""<div class="hello"><h1 class="display">States</h1><p class="lede">How look D handles loading, empty, swipe, undo and refresh.</p></div>
<div class="grid states-grid">
{card("world", "news", "Loading", skel + '<p class="fine">Grey shapes only while a whole screen loads for more than 1 second.</p>', "c-load")}
{card("home", "lists", "Empty", empty, "c-empty")}
{card("home", "lists", "Swipe, with a visible button", swipe, "c-swipe")}
{card("home", "lists", "Undo after remove", undo, "c-undo")}
{card("world", "refresh", "Refresh", refresh_row("Updated 10:05") + '<p class="fine">A button, not a pull gesture. It never reloads a page while you are typing.</p>', "c-refresh")}
</div>"""
    return "States", body


SCREENS = {"today": home, "news": news, "calendar": calendar, "lists": lists, "money": money,
           "tools": tools, "settings": settings, "setup": setup, "states": states}

L, DK = B.LOOKS["c"]["ground"][:4], B.LOOKS["c"]["ground"][4:]


def tokens_css():
    return f"""/* Look D (merged look) tokens. ZP-DESIGN2 proposal, docs only.
   Ground and surfaces from look C. Same --name: #hex form as site/css/tokens.css. */
:root {{
  color-scheme: light dark;
  --bg: {L[0]}; --surface: {L[1]}; --surface-2: {L[2]}; --line: {L[3]};
  {B.SHARED_LIGHT}
  --on-stripe: #FFFFFF; --inv-bg: #0F1420; --inv-text: #FFF3D6; --inv-accent: #F58220; --skel: #E4D8BC;
  --fs-small: 13px; --fs-ui: 15px; --fs-body: 17px; --fs-title: 22px; --fs-display: 28px; --fs-hero: 48px;
  --lh-body: 1.45; --lh-snug: 1.3; --lh-tight: 1.15;
  --sp-1: 4px; --sp-2: 8px; --sp-3: 12px; --sp-4: 16px; --sp-5: 24px; --sp-6: 32px; --sp-7: 48px;
  --r-ctl: 12px; --r-card: 20px; --r-big: 28px; --r-pill: 999px; --r-chip: 9px;
  --elev-1: none;
  --font: -apple-system, system-ui, "Segoe UI", Roboto, sans-serif;
  --t-fast: 120ms; --t-slow: 240ms;
}}
@media (prefers-color-scheme: dark) {{
  :root {{
    --bg: {DK[0]}; --surface: {DK[1]}; --surface-2: {DK[2]}; --line: {DK[3]};
    {B.SHARED_DARK}
    --on-stripe: #0F1420; --inv-bg: #FFF3D6; --inv-text: #0F1420; --inv-accent: #A34800; --skel: #2E3852;
  }}
}}
"""


def main():
    (HERE / "tokens-d.css").write_text(tokens_css(), encoding="utf-8")
    out = HERE / D
    out.mkdir(exist_ok=True)
    for name, fn in SCREENS.items():
        title, body = fn()
        extra = snackbar("Removed “Buy stamps”.") if name == "lists" else ""
        (out / f"{name}.html").write_text(shell(name, title, body, extra=extra), encoding="utf-8")
    title, body = home(HE)
    (out / "today-rtl.html").write_text(shell("today", title, body, s=HE), encoding="utf-8")
    print("wrote", len(SCREENS) + 1, "pages")


if __name__ == "__main__":
    main()
