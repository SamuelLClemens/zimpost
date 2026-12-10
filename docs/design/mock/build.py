#!/usr/bin/env python3
"""ZP-DESIGN1 mock builder: writes the standalone mock pages for the three look directions.

Docs only. Nothing here is shipped: Cloudflare Pages publishes `site/` only. Sample data only.
No external fonts, scripts or CDNs. One markup set per screen; each look is a token file
(tokens-<d>.css, same `--name: #hex` form as site/css/tokens.css, so scripts/check_contrast.py
can measure it) plus a small override file (look-<d>.css).
Run: python3 -I docs/design/mock/build.py   then   python3 -I docs/design/mock/capture.py
"""
from pathlib import Path

HERE = Path(__file__).resolve().parent
DIRS = {"a": "Calm paper", "b": "Bold bands", "c": "Glance tiles"}

# Original simple line icons drawn for these mocks (24 px grid). No third-party icon set.
ICON = {
    "today": '<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
    "news": '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M7 9h10M7 12.5h10M7 16h6"/>',
    "calendar": '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>',
    "lists": '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="M3.5 6.5l1.5 1.5 2.5-3M3.5 12l1.5 1.5 2.5-3M3.5 17.5l1.5 1.5 2.5-3"/>',
    "money": '<path d="M3.5 18.5l5-6 4 3.5 7.5-9"/><path d="M15 7h5v5"/>',
    "tools": '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8 7.5h8M8.5 12h1M11.5 12h1M14.5 12h1M8.5 15.5h1M11.5 15.5h1M14.5 15.5h1"/>',
    "settings": '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
    "more": '<circle cx="5.5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18.5" cy="12" r="1.5"/>',
    "plus": '<path d="M12 5v14M5 12h14"/>',
    "sun": '<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5"/>',
    "cloud": '<path d="M7 18.5h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 18.5z"/>',
    "rain": '<path d="M7 15.5h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 15.5z"/><path d="M9 18.5l-1 2M13 18.5l-1 2M17 18.5l-1 2"/>',
    "check": '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
}


CUR = ' aria-current="page"'
CURT = ' aria-current="true"'
CURD = ' aria-current="date"'


def sub(t):
    return f'<span class="row-sub">{t}</span>'


def icon(name, cls="ic"):
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true">{ICON[name]}</svg>'


NAV = [("today", "Today"), ("news", "News"), ("calendar", "Calendar"), ("lists", "Lists"), ("money", "Money"), ("tools", "Tools"), ("settings", "Settings")]
TABS = [("today", "Today"), ("news", "News"), ("calendar", "Calendar"), ("lists", "Lists"), ("more", "More")]


def shell(d, screen, title, body, rtl=False):
    rail = "".join(
        f'<a class="rail-link" href="{k}.html"{CUR if k == screen else ""}>{icon(k)}<span>{t}</span></a>' for k, t in NAV)
    tabs = "".join(
        f'<a class="tab" href="{k if k != "more" else "tools"}.html"{CUR if k == screen or (k == "more" and screen in ("money", "tools", "settings")) else ""}>{icon(k)}<span>{t}</span></a>' for k, t in TABS)
    return f"""<!doctype html>
<html lang="{'he' if rtl else 'en'}" dir="{'rtl' if rtl else 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Mock {DIRS[d]}: {title}</title>
<link rel="stylesheet" href="../base.css">
<link rel="stylesheet" href="../tokens-{d}.css">
<link rel="stylesheet" href="../look-{d}.css">
</head>
<body class="look-{d} screen-{screen}">
<div class="app">
<nav class="rail" aria-label="Main"><p class="brand">Zimpost</p>{rail}<p class="rail-foot">Version 2026.12 (mock)</p></nav>
<div class="page">
<header class="top"><p class="brand">Zimpost</p><a class="icon-btn" href="settings.html" aria-label="Settings">{icon("settings")}</a></header>
<main class="main">
{body}
</main>
</div>
<nav class="tabbar" aria-label="Main">{tabs}</nav>
</div>
</body>
</html>
"""


# Colour roles kept from site/css/tokens.css (logo palette, decision 29); only ground, surfaces and
# the new up/down roles change per look. scripts/check_contrast.py measures each tokens-<d>.css.
SHARED_LIGHT = """--text: #0F1420; --muted: #46506B; --border-strong: #6B7390;
  --accent-fill: #D45F00; --on-accent: #0F1420; --accent: #A34800; --danger: #B3261C;
  --up: #236B28; --down: #46506B;
  --stripe-today: #9C6A00; --stripe-money: #1C2F6B; --stripe-world: #2B6CC4; --stripe-home: #6A3FA6;
  --cal-sun: #9C6A00; --cal-navy: #1C2F6B; --cal-sky: #2B6CC4; --cal-purple: #6A3FA6;
  --cal-green: #2E7D32; --cal-teal: #00796B; --cal-pink: #A3336E; --cal-slate: #4F5B66;
  --cat-food: #9C6A00; --cat-home: #6A3FA6; --cat-transport: #2B6CC4; --cat-shopping: #2E7D32; --cat-other: #6B7390;
  --cat-x1: #B0306A; --cat-x2: #00796B; --cat-x3: #7A4A2A; --cat-x4: #1C2F6B; --cat-x5: #6E7400; --cat-x6: #A21CAF;
  --src-days: #1E7A5A; --on-days: #FFFFFF;"""
SHARED_DARK = """--text: #FFF3D6; --muted: #BDB5A2; --border-strong: #7E89A8;
    --accent-fill: #F58220; --on-accent: #0F1420; --accent: #FF9A4A; --danger: #FF6A5C;
    --up: #6CCB73; --down: #BDB5A2;
    --stripe-today: #FFC21A; --stripe-money: #5C7BE0; --stripe-world: #6EC1FF; --stripe-home: #C88AD8;
    --cal-sun: #FFC21A; --cal-navy: #5C7BE0; --cal-sky: #6EC1FF; --cal-purple: #C88AD8;
    --cal-green: #6CCB73; --cal-teal: #4FD1C5; --cal-pink: #F28DC0; --cal-slate: #A9B6C2;
    --cat-food: #FFC21A; --cat-home: #C88AD8; --cat-transport: #6EC1FF; --cat-shopping: #7BD88F; --cat-other: #BDB5A2;
    --cat-x1: #FF8FC0; --cat-x2: #4DD8C8; --cat-x3: #E0A878; --cat-x4: #8C9EFF; --cat-x5: #D4DC5A; --cat-x6: #FFFFFF;
    --src-days: #5FD3A4; --on-days: #0F1420;"""
LOOKS = {
    # ground light, surface light, surface-2 light, line light, ground dark, surface dark, surface-2 dark, line dark
    "a": dict(ground=("#FBF6EA", "#FFFDF8", "#F3EAD3", "#E6DAC0", "#0F1420", "#171E2E", "#222B40", "#2C3650"),
              fs="13 15 17 20 28 48", r="10 16 24", elev="none", elev_d="none"),
    "b": dict(ground=("#FFF3D6", "#FFFBF0", "#F6E7C3", "#E9D7AE", "#0F1420", "#18213A", "#22304F", "#2C3A5C"),
              fs="13 15 17 22 32 64", r="12 24 32", elev="0 1px 2px rgba(15, 20, 32, 0.06), 0 4px 12px rgba(15, 20, 32, 0.06)",
              elev_d="0 1px 2px rgba(0, 0, 0, 0.4)"),
    "c": dict(ground=("#F7F1E3", "#FFFFFF", "#EFE5CC", "#E4D8BC", "#0B0F18", "#1A2133", "#232C42", "#2E3852"),
              fs="13 15 17 20 26 40", r="12 20 28", elev="none", elev_d="none"),
}


def tokens_css(d):
    L = LOOKS[d]; g = L["ground"]
    small, ui, body, title, display, hero = L["fs"].split()
    ctl, card, big = L["r"].split()
    return f"""/* Look {d.upper()} ({DIRS[d]}) tokens. ZP-DESIGN1 proposal, docs only.
   Same --name: #hex form as site/css/tokens.css so scripts/check_contrast.py can measure it. */
:root {{
  color-scheme: light dark;
  --bg: {g[0]}; --surface: {g[1]}; --surface-2: {g[2]}; --line: {g[3]};
  {SHARED_LIGHT}
  --fs-small: {small}px; --fs-ui: {ui}px; --fs-body: {body}px; --fs-title: {title}px; --fs-display: {display}px; --fs-hero: {hero}px;
  --lh-body: 1.45; --lh-snug: 1.3; --lh-tight: 1.15;
  --sp-1: 4px; --sp-2: 8px; --sp-3: 12px; --sp-4: 16px; --sp-5: 24px; --sp-6: 32px; --sp-7: 48px;
  --r-ctl: {ctl}px; --r-card: {card}px; --r-big: {big}px; --r-pill: 999px;
  --elev-1: {L["elev"]};
  --font: -apple-system, system-ui, "Segoe UI", Roboto, sans-serif;
  --t-fast: 120ms; --t-slow: 240ms;
}}
@media (prefers-color-scheme: dark) {{
  :root {{
    --bg: {g[4]}; --surface: {g[5]}; --surface-2: {g[6]}; --line: {g[7]};
    {SHARED_DARK}
    --elev-1: {L["elev_d"]};
  }}
}}
"""


def card(group, title, inner, extra="", action=""):
    return f"""<section class="card g-{group} {extra}"><div class="card-head"><span class="dot" aria-hidden="true"></span><h2 class="card-title">{title}</h2>{action}</div><div class="card-body">{inner}</div></section>"""


def more_link(label, href):
    return f'<a class="more" href="{href}">{label}</a>'


HOURS = [("Now", "sun", 12), ("11", "sun", 13), ("12", "cloud", 14), ("13", "cloud", 14), ("14", "rain", 12), ("15", "rain", 11)]
EVENTS = [("09:30", "Team call", "Video, 30 min", "sky"), ("13:00", "Lunch break", "Sample Cafe", "sun"), ("15:00", "Dentist", "Main Street 12", "purple"), ("16:30", "School pickup", "Every weekday", "navy")]
TODOS = [("Call the dentist", "Today", False), ("Pay the water bill", "Friday", False), ("Book train tickets", "", False), ("Return the library book", "", True)]
SHOP = [("Milk", False), ("Bread", False), ("Apples", False), ("Coffee", True)]
STOCKS = [("SAMPLEA", "Sample Company A", "182.40", "+1.32", "+0.73%", "up", "4,12 8,10 12,11 16,7 20,8 24,5 28,6 32,3"),
          ("SAMPLEB", "Sample Company B", "61.05", "-0.84", "-1.36%", "down", "4,4 8,5 12,4 16,7 20,6 24,9 28,8 32,11"),
          ("SAMPLEC", "Sample Company C", "412.90", "+3.10", "+0.76%", "up", "4,10 8,11 12,8 16,9 20,6 24,7 28,5 32,4")]
NEWS = [("World", "Sample headline: talks resume after a pause", "Delegations met for a second day.", "Reported by 4 outlets", "1 h ago"),
        ("My places", "Sample headline: floods close a main road", "Heavy rain cut the road on Tuesday night.", "Reported by 2 outlets", "2 h ago"),
        ("Topics", "Sample headline: city opens a new library", "The library opens on Monday with longer hours.", "Single source", "3 h ago"),
        ("World", "Sample headline: new rail link plan published", "The plan lists six new stations.", "Reported by 3 outlets", "4 h ago"),
        ("Topics", "Sample headline: museum extends winter hours", "Open until 8 pm on Thursdays.", "Single source", "5 h ago")]


def weather_block(big=True):
    hours = "".join(f'<li class="hour"><span class="hour-t">{t}</span>{icon(i, "ic wx")}<span class="hour-v">{v}°</span></li>' for t, i, v in HOURS)
    return f"""<div class="wx-now"><div><p class="place">Sample City</p><p class="temp">12°</p><p class="cond">Partly cloudy</p></div>{icon("cloud", "ic wx-big")}</div>
<p class="hilo"><span>High 14°</span><span>Low 6°</span><span>Rain 20%</span></p>
<ul class="hours" aria-label="Next hours">{hours}</ul>"""


def events_block(n=3):
    return '<ul class="rows">' + "".join(
        f'<li class="row ev ev-{c}"><span class="ev-time">{t}</span><span class="ev-bar" aria-hidden="true"></span><span class="row-main"><span class="row-title">{name}</span><span class="row-sub">{sub}</span></span></li>'
        for t, name, sub, c in EVENTS[:n]) + "</ul>"


def todo_block(items=TODOS, n=3, show_done=True):
    rows = "".join(
        f'<li class="row task{" is-done" if done else ""}"><span class="tick" role="checkbox" aria-checked="{"true" if done else "false"}" tabindex="0">{icon("check", "ic tick-ic")}</span><span class="row-main"><span class="row-title">{t}</span>{sub("Due " + due) if due else ""}</span></li>'
        for t, due, done in items[:n])
    return f'<ul class="rows">{rows}</ul>'


def stocks_block(n=3, spark=True):
    rows = "".join(
        f'<li class="row stk"><span class="row-main"><span class="row-title sym">{s}</span><span class="row-sub">{name}</span></span>'
        + (f'<svg class="spark sp-{d}" viewBox="0 0 36 14" aria-hidden="true"><polyline points="{pts}"/></svg>' if spark else "")
        + f'<span class="px"><span class="px-v">{p}</span><span class="chg chg-{d}"><span aria-hidden="true">{"▲" if d == "up" else "▼"}</span> {c} ({pc})</span></span></li>'
        for s, name, p, c, pc, d, pts in STOCKS[:n])
    return f'<ul class="rows">{rows}</ul><p class="fine">Information only, may be delayed. As of 10 Dec, 10:05.</p>'


def news_block(n=3, summary=False):
    return '<ul class="rows news">' + "".join(
        f'<li class="row story"><a class="row-main" href="news.html"><span class="kicker">{k}</span><span class="row-title headline">{h}</span>{sub(s) if summary else ""}<span class="row-meta">{cov} · {age}</span></a></li>'
        for k, h, s, cov, age in NEWS[:n]) + "</ul>"


def home():
    tools = "".join(f'<a class="chip" href="tools.html">{t}</a>' for t in ("Calculator", "Timer", "Converter", "Tip split"))
    body = f"""<div class="hello"><p class="eyebrow">Wednesday</p><h1 class="display">10 December</h1><p class="lede">4 events, 3 tasks, light rain at 14:00.</p></div>
<div class="grid home-grid">
{card("today", "Weather", weather_block(), "span-2 c-weather")}
{card("today", "Next up", events_block(3), "c-cal", more_link("Calendar", "calendar.html"))}
{card("home", "To-do", todo_block(), "c-todo", more_link("All lists", "lists.html"))}
{card("money", "Stocks", stocks_block(3), "c-stocks", more_link("Money", "money.html"))}
{card("world", "News", news_block(3), "span-2 c-news", more_link("All news", "news.html"))}
{card("me", "Tools", f'<div class="chips">{tools}</div>', "c-tools")}
</div>"""
    return "Today", body


def news():
    tabs = "".join(f'<a class="seg{" is-on" if i == 0 else ""}" href="news.html"{CURT if i == 0 else ""}>{t}</a>' for i, t in enumerate(("Top", "World", "My places", "Topics", "Saved")))
    body = f"""<div class="hello"><h1 class="display">News</h1><p class="lede">Updated 10:05. Five stories so far today.</p></div>
<div class="segs" role="navigation" aria-label="News sections">{tabs}</div>
<div class="grid news-grid">
<section class="card g-world c-newslist"><div class="card-body">{news_block(5, summary=True)}<p class="end">That is today's news. Updated 10:05.</p></div></section>
<aside class="card g-world c-detail"><div class="card-head"><span class="dot" aria-hidden="true"></span><h2 class="card-title">Key points</h2></div><div class="card-body"><p class="kicker">World</p><p class="detail-h">Sample headline: talks resume after a pause</p><ul class="bullets"><li>Delegations met for a second day.</li><li>A joint statement is expected on Friday.</li><li>Reported by 4 outlets, sources listed below.</li></ul><p class="fine">Sources: Sample Outlet 1, Sample Outlet 2, Sample Outlet 3, Sample Outlet 4.</p><a class="btn" href="news.html">Read the full story</a></div></aside>
</div>"""
    return "News", body


def calendar():
    days = [("Mon", "8", 1), ("Tue", "9", 2), ("Wed", "10", 4), ("Thu", "11", 1), ("Fri", "12", 3), ("Sat", "13", 0), ("Sun", "14", 1)]
    strip = "".join(f'<a class="day{" is-today" if n == "10" else ""}" href="calendar.html"{CURD if n == "10" else ""}><span class="day-w">{w}</span><span class="day-n">{n}</span><span class="day-dots" aria-label="{c} events">{"".join("<i></i>" for _ in range(min(c, 3)))}</span></a>' for w, n, c in days)
    week = "".join(
        f'<div class="wk-col{" is-today" if n == "10" else ""}"><p class="wk-h">{w} {n}</p>' + "".join(
            f'<p class="wk-ev ev-{c}"><span class="ev-time">{t}</span> {name}</p>' for t, name, _, c in (EVENTS if n == "10" else EVENTS[:c][::-1] if c else [])) + "</div>"
        for w, n, c in days)
    body = f"""<div class="hello row-hello"><div><p class="eyebrow">December 2026</p><h1 class="display">Calendar</h1></div><a class="btn" href="calendar.html">{icon("plus")}<span>Add event</span></a></div>
<nav class="days" aria-label="This week">{strip}</nav>
<div class="grid cal-grid">
<section class="card g-today c-agenda"><div class="card-head"><span class="dot" aria-hidden="true"></span><h2 class="card-title">Wednesday 10 December</h2></div><div class="card-body">{events_block(4)}<p class="fine">Holidays: none today. Sunrise 07:10, sunset 16:40.</p></div></section>
<section class="card g-today c-week"><div class="card-head"><span class="dot" aria-hidden="true"></span><h2 class="card-title">This week</h2></div><div class="card-body"><div class="week">{week}</div></div></section>
</div>"""
    return "Calendar", body


def lists():
    tabs = "".join(f'<a class="seg{" is-on" if i == 0 else ""}" href="lists.html"{CURT if i == 0 else ""}>{t}</a>' for i, t in enumerate(("To-do", "Shopping", "Notes")))
    add = '<form class="add"><label class="sr" for="add-t">New task</label><input id="add-t" type="text" placeholder="Add a task"><button class="btn" type="button">Add</button></form>'
    shop = "".join(f'<li class="row task{" is-done" if d else ""}"><span class="tick" role="checkbox" aria-checked="{"true" if d else "false"}" tabindex="0">{icon("check", "ic tick-ic")}</span><span class="row-main"><span class="row-title">{t}</span></span></li>' for t, d in SHOP)
    body = f"""<div class="hello"><h1 class="display">Lists</h1><p class="lede">3 tasks open. 1 done today.</p></div>
<div class="segs" role="navigation" aria-label="Lists">{tabs}</div>
<div class="grid lists-grid">
<section class="card g-home c-todo-full"><div class="card-head"><span class="dot" aria-hidden="true"></span><h2 class="card-title">To-do</h2></div><div class="card-body">{add}{todo_block(TODOS, 3)}<details class="done"><summary>1 done</summary>{todo_block(TODOS[3:], 1)}</details></div></section>
<section class="card g-home c-shop"><div class="card-head"><span class="dot" aria-hidden="true"></span><h2 class="card-title">Shopping</h2></div><div class="card-body"><ul class="rows">{shop}</ul></div></section>
<section class="card g-me c-notes"><div class="card-head"><span class="dot" aria-hidden="true"></span><h2 class="card-title">Notes</h2></div><div class="card-body"><p class="note-t">Gift ideas</p><p class="row-sub">A scarf, a board game, the sample cookbook.</p><p class="note-t">Trip packing</p><p class="row-sub">Charger, passport, rain jacket.</p></div></section>
</div>"""
    return "Lists", body


def money():
    big = STOCKS[0]
    chart = '<svg class="chart" viewBox="0 0 300 120" role="img" aria-label="Sample price line, rising over the day"><polyline class="chart-line" points="0,90 30,84 60,88 90,70 120,74 150,60 180,64 210,48 240,52 270,38 300,34"/><line class="chart-base" x1="0" y1="80" x2="300" y2="80"/></svg>'
    rng = "".join(f'<a class="seg{" is-on" if i == 0 else ""}" href="money.html">{t}</a>' for i, t in enumerate(("Day", "Week", "Month", "Year")))
    body = f"""<div class="hello"><h1 class="display">Money</h1><p class="lede">Your 3 picks. Information only, may be delayed.</p></div>
<div class="grid money-grid">
<section class="card g-money c-quote span-2"><div class="card-body"><p class="eyebrow">{big[0]} · {big[1]}</p><p class="temp">{big[2]}</p><p class="chg chg-up big-chg"><span aria-hidden="true">▲</span> {big[3]} ({big[4]}) today</p>{chart}<div class="segs small" role="navigation" aria-label="Range">{rng}</div>
<dl class="facts"><div><dt>Open</dt><dd>181.08</dd></div><div><dt>Day range</dt><dd>180.20 to 183.10</dd></div><div><dt>Consensus</dt><dd>&ldquo;Moderate&rdquo; (the provider&rsquo;s own label), 12 of 20 analysts</dd></div><div><dt>Provider</dt><dd>Sample data provider, as of 9 Dec</dd></div></dl>
<p class="fine"><span class="tag">Indicator</span> 20-day average of the readings on this phone: 176.50. The latest reading is above it.</p></div></section>
{card("money", "Your picks", stocks_block(3), "c-picks")}
</div>"""
    return "Money", body


def tools():
    keys = "".join(f'<span class="key{" key-op" if k in "÷×-+=" else ""}">{k}</span>' for k in ("7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "-", "0", ".", "=", "+"))
    body = f"""<div class="hello"><h1 class="display">Tools</h1><p class="lede">Small helpers that work offline.</p></div>
<div class="grid tools-grid">
{card("me", "Calculator", f'<p class="calc-out">1,284.50</p><div class="keys">{keys}</div>', "c-calc")}
{card("me", "Timer", '<p class="temp">05:00</p><div class="chips"><a class="chip" href="tools.html">1 min</a><a class="chip" href="tools.html">5 min</a><a class="chip" href="tools.html">10 min</a></div><a class="btn" href="tools.html">Start</a>', "c-timer")}
{card("me", "Converter", '<p class="row-title">10 km = 6.21 miles</p><p class="row-sub">Length, weight, temperature, money (sample rate).</p>', "c-conv")}
</div>"""
    return "Tools", body


def settings():
    rows = [("Places", "Sample City"), ("Calendars", "2 calendars"), ("Units", "Celsius, km"), ("Cards on Today", "6 shown, 2 hidden"), ("Back up everything", "Last backup: never"), ("App key", "Saved on this device")]
    lst = "".join(f'<li class="row set"><a class="row-main" href="settings.html"><span class="row-title">{t}</span><span class="row-sub">{v}</span></a><span class="chev" aria-hidden="true">›</span></li>' for t, v in rows)
    body = f"""<div class="hello"><h1 class="display">Settings</h1></div>
<div class="grid settings-grid"><section class="card g-me"><div class="card-body"><ul class="rows">{lst}</ul></div></section></div>"""
    return "Settings", body


def setup():
    tiles = [("today", "Weather", "Your city, rain alerts", True), ("calendar", "Calendars", "Add a calendar link", True), ("lists", "To-do and shopping", "Lists on this phone", True),
             ("money", "Stocks", "Up to 10 picks", True), ("news", "News", "Top stories, your places", True), ("lists", "Notes", "Quick notes and voice notes", False)]
    t = "".join(f'<label class="pick{" is-on" if on else ""}"><input type="checkbox"{" checked" if on else ""}>{icon(i)}<span class="row-main"><span class="row-title">{n}</span><span class="row-sub">{s}</span></span><span class="tick" aria-hidden="true">{icon("check", "ic tick-ic")}</span></label>' for i, n, s, on in tiles)
    body = f"""<div class="steps" aria-label="Step 2 of 4"><i class="is-done"></i><i class="is-on"></i><i></i><i></i></div>
<div class="hello"><p class="eyebrow">Step 2 of 4</p><h1 class="display">What should Today show?</h1><p class="lede">Pick what you want. You can change it any time.</p></div>
<div class="picks">{t}</div>
<div class="cta"><a class="btn btn-wide" href="setup.html">Add all 6</a><a class="btn-text" href="setup.html">Add the 5 picked</a><a class="btn-text" href="today.html">Skip for now</a></div>"""
    return "Set up", body


def flow():
    """The first-run 'add everything' path as one image: four phone frames."""
    frames = [
        ("1 Welcome", '<h2 class="f-h">Your day on one page</h2><p class="row-sub">Weather, calendar, lists, stocks and news. Everything stays on this phone.</p><span class="btn btn-wide">Start</span><span class="btn-text">I will set it up later</span>'),
        ("2 Pick", '<h2 class="f-h">What should Today show?</h2>' + "".join(f'<p class="f-pick">{icon("check", "ic f-ic")} {n}</p>' for n in ("Weather", "Calendars", "To-do and shopping", "Stocks", "News", "Notes")) + '<span class="btn btn-wide">Add all 6</span>'),
        ("3 Fill in", '<h2 class="f-h">Three quick ones</h2><p class="f-lab">Your city</p><p class="f-in">Sample City</p><p class="f-lab">Stocks: type a company</p><p class="f-in">Sample Company A</p><p class="f-lab">Calendar link (you paste it, it stays on this phone)</p><p class="f-in">Paste link</p><p class="row-sub">Notes need nothing. Skip any line.</p><span class="btn btn-wide">Done</span>'),
        ("4 Today", '<h2 class="f-h">All set</h2><p class="f-card">Weather 12°, partly cloudy</p><p class="f-card">Next up: Team call 09:30</p><p class="f-card">To-do: 3 open</p><p class="f-card">Stocks: 3 picks</p><p class="f-card">News: 5 stories</p><p class="row-sub">Hold a card to move it. Tap its title to edit.</p>'),
    ]
    inner = "".join(f'<figure class="frame"><figcaption class="f-cap">{c}</figcaption><div class="f-screen">{b}</div></figure>' for c, b in frames)
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>First run flow</title>
<link rel="stylesheet" href="../base.css"><link rel="stylesheet" href="../tokens-a.css"><link rel="stylesheet" href="../look-a.css"></head>
<body class="look-a flow-page"><h1 class="display flow-title">First run: add everything in four steps</h1><div class="flow">{inner}</div></body></html>
"""


SCREENS = {"today": home, "news": news, "calendar": calendar, "lists": lists, "money": money, "tools": tools, "settings": settings, "setup": setup}


def main():
    for d in DIRS:
        (HERE / f"tokens-{d}.css").write_text(tokens_css(d), encoding="utf-8")
        out = HERE / d
        out.mkdir(exist_ok=True)
        for name, fn in SCREENS.items():
            title, body = fn()
            (out / f"{name}.html").write_text(shell(d, name, title, body), encoding="utf-8")
    title, body = home()
    (HERE / "a" / "today-rtl.html").write_text(shell("a", "today", title, body, rtl=True), encoding="utf-8")
    (HERE / "a" / "flow.html").write_text(flow(), encoding="utf-8")
    print("wrote", len(DIRS) * len(SCREENS) + 2, "pages")


if __name__ == "__main__":
    main()
