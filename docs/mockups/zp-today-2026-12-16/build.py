"""Builds a.html, b.html, c.html (static mock-ups, sample data only). Run: python3 build.py"""
from pathlib import Path
OUT = Path(__file__).resolve().parent

ICONS = {
 "today": '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 "news": '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h5"/>',
 "calendar": '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 "list": '<path d="M10 6h10M10 12h10M10 18h10M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
 "more": '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
 "settings": '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
 "check": '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 "plus": '<path d="M12 5v14M5 12h14"/>',
 "chev": '<path d="M6 9l6 6 6-6"/>',
 "cloud": '<path d="M7 18h10a4 4 0 0 0 .6-7.96A5.5 5.5 0 0 0 7.2 9.2 4.4 4.4 0 0 0 7 18z"/>',
 "wallet": '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/>',
 "stocks": '<path d="M4 17l5-5 4 4 7-8M15 8h5v5"/>',
 "people": '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.1-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.6.8 2.7 2.4 3 5.2"/>',
 "habits": '<path d="M4 11V9a3 3 0 0 1 3-3h11M15 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H6M9 21l-3-3 3-3"/>',
 "sports": '<circle cx="12" cy="12" r="9"/><path d="M5.5 5.5c3 2.5 3 10.5 0 13M18.5 5.5c-3 2.5-3 10.5 0 13M3 12h18"/>',
 "notes": '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
 "moon": '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
 "shield": '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
 "clock": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 "todo": '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
}
def ic(n, cls="i"): return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#{n}"/></svg>'
SPRITE = '<svg class="sprite" width="0" height="0" aria-hidden="true">' + "".join(
    f'<symbol id="{k}" viewBox="0 0 24 24">{v}</symbol>' for k, v in ICONS.items()) + '</svg>'

def chip(g, n): return f'<span class="chip" data-g="{g}">{ic(n)}</span>'

# cards: id, title, group, icon, one-line summary, opened text
CARDS = [
 ("Calendar","today","calendar","Piano lesson at 17:00","Piano 17:00, Dinner at Maya's 19:30."),
 ("To-do","today","todo","3 open, 1 done","Call the dentist, Pay water bill, Buy stamps."),
 ("Weather","world","cloud","18 degrees, rain from 4 pm","Rain 16:00 to 19:00. Take a coat."),
 ("Habits","today","habits","2 of 3 done today","Water, Walk done. Stretch still open."),
 ("People","home","people","Noam's birthday on Friday","Noam turns 40 on Fri 18 Dec."),
 ("Budget","money","wallet","Food: 212 of 400 this month","212 spent, 188 left in Food."),
 ("Stocks","money","stocks","SAMPLEA up 1.2 percent","SAMPLEA and SAMPLEB. Information only."),
 ("News","world","news","4 new stories","Top: harbour reopens after repairs."),
 ("Sports","world","sports","Next game: Saturday 20:00","Sample FC against Sample United."),
 ("Notes","today","notes","2 notes, last edited today","Shopping, Trip ideas."),
 ("Moon","world","moon","Waxing, 62 percent","Full moon in 5 days."),
 ("Checkup","home","shield","All good","Storage fine. App is up to date."),
]
C = {c[0]: c for c in CARDS}

def tabbar():
    tabs = [("today","Today",True),("news","News",False),("calendar","Calendar",False),("list","Lists",False),("more","More",False)]
    return '<nav class="tabbar" aria-label="Main">' + "".join(
        f'<a class="tab" href="#"{" aria-current=\"page\"" if cur else ""}><span class="p">{ic(i)}</span>{n}</a>' for i, n, cur in tabs) + '</nav>'

def head(date="Wednesday 16 December"):
    return (f'<div class="band"></div><header class="top"><div><h1>Zimpost</h1><p>{date}</p></div><span class="sp"></span>'
            f'<a class="icon-btn" href="#" aria-label="Settings">{ic("settings")}</a></header>')

NOTE = ('<p><b>Motion:</b> with reduced motion on, nothing fades or slides. The Later list opens at once and the tick '
        'changes colour with no animation. This is the calm static version.</p>')
def foot(extra=""):
    return f'<footer class="foot">{extra}{NOTE}<p>Zimpost version 2026.12.16 · up to date</p></footer>'

def sel(label, opts, idv):
    o = "".join(f"<option>{x}</option>" for x in opts)
    return f'<label class="sel"><span class="sr" hidden>{label}</span><select class="f" id="{idv}" aria-label="{label}">{o}</select>{ic("chev")}</label>'
def dat(label, idv, val="2026-12-17"):
    return f'<label class="dat"><input class="f" type="date" id="{idv}" aria-label="{label}" value="{val}">{ic("calendar")}</label>'

def tick(done=False, big=False, label="Mark done"):
    return f'<button class="tick{" big" if big else ""}" aria-pressed="{"true" if done else "false"}" aria-label="{label}">{ic("check")}</button>'

def trow(title, meta, done=False):
    return f'<div class="row">{tick(done)}<div class="t"><b>{title}</b></div><span class="m">{meta}</span></div>'

def crow(name, open_=False):
    n, g, i, s, body = C[name]
    return (f'<details class="card crow"{" open" if open_ else ""}><summary>{chip(g,i)}<span class="t"><b>{n}</b><span>{s}</span></span>'
            f'<span class="fold">{ic("chev")}</span></summary><div class="body"><p>{body}</p></div></details>')

def tile(name):
    n, g, i, s, _ = C[name]
    return f'<a class="tile" href="#">{chip(g,i)}<span class="t"><b>{n}</b><span>{s}</span></span></a>'

def page(title, body, rm=""):
    return (f'<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
            f'<meta name="color-scheme" content="light dark"><title>{title}</title>'
            f'<link rel="stylesheet" href="tokens.css"><link rel="stylesheet" href="mock.css"></head><body>{SPRITE}{body}{tabbar()}</body></html>\n')

# ---------- A: conservative ----------
def full_card(name, inner, sub=None):
    n, g, i, s, _ = C[name]
    return (f'<section class="card"><div class="head">{chip(g,i)}<div class="t"><b>{n}</b><span>{sub or s}</span></div>'
            f'<span class="fold">{ic("chev")}</span></div><div class="body flush">{inner}</div></section>')

def a_page():
    cal_rows = ('<div class="row"><div class="t ind2"><b>Piano lesson</b><span>Today</span></div><span class="m">17:00</span></div>'
                '<div class="row"><div class="t ind2"><b>Dinner at Maya\'s</b><span>Today</span></div><span class="m">19:30</span></div>'
                '<div class="row"><div class="t ind2"><b>Noam\'s birthday</b><span>Friday</span></div><span class="m">all day</span></div>')
    todo = (trow("Call the dentist", "today") + trow("Pay water bill", "Thu") + trow("Buy stamps", "Fri") + trow("Water the plants", "done", True) +
            '<div class="body addpad"><div class="addrow"><input class="f full" type="text" placeholder="Add a task" aria-label="Add a task">'
            + sel("List", ["Home","Work","Errands"], "ls") + dat("Due date", "dd") + '</div></div>')
    later = ["Budget","Stocks","News","Sports","Notes","Moon","Checkup"]
    body = (head() + '<main>'
      '<section class="sec"><h2>Now</h2>' + full_card("Calendar", cal_rows, "Next: Piano lesson at 17:00") + full_card("To-do", todo, "3 open, 1 done") + '</section>'
      '<section class="sec"><h2>Next</h2><div class="stack">' + "".join(crow(n) for n in ["Weather","Habits","People"]) + '</div></section>'
      '<section class="sec"><details class="later"><summary><span class="n">Later</span><span class="cnt">7 cards</span>' + ic("chev") +
      '</summary><div class="list stack">' + "".join(crow(n) for n in later) + '</div></details></section>'
      '</main>' + foot())
    return page("Zimpost Today, variant A", body)

# ---------- B / C ----------
def now_card():
    return ('<section class="now" aria-labelledby="nowt"><p class="lab">Now</p><h3 id="nowt">Call the dentist</h3><p>Book a check-up. 5 minutes.</p>'
            f'<div class="acts"><button class="btn go">{ic("check")}Done</button><button class="btn">{ic("clock")}Tonight</button></div></section>')

def next_list(add=True):
    r1 = f'<div class="row"><div class="t ind4"><b>Piano lesson</b><span>17:00 · 1 hour</span></div>{ic("calendar")}</div>'
    r2 = trow("Pay water bill", "Thu")
    out = f'<section class="sec"><h2>Next</h2><div class="card">{r1}{r2}</div>'
    if add:
        out += ('<div class="addrow mt"><input class="f full" type="text" placeholder="Add a task" aria-label="Add a task">'
                + sel("List", ["Home","Work","Errands"], "ls") + dat("Due date", "dd") + '</div>')
    return out + '</section>'

LATER9 = [("Buy stamps","Fri",0),("Noam's birthday","Fri",1),("Book train tickets","Sat",0),("Sample FC game","Sat 20:00",1),
          ("Return library books","Sun",0),("Plan the week","Sun",0),("Renew passport form","Mon",0),("Call Dana","Tue",0),("Trip ideas note","Wed",0)]
def later9():
    rows = ""
    for t, m, ev in LATER9:
        if ev: rows += f'<div class="row"><div class="t ind4"><b>{t}</b></div><span class="m">{m}</span></div>'
        else: rows += trow(t, m)
    return ('<section class="sec"><details class="later"><summary><span class="n">Later this week</span><span class="cnt">9 more</span>' + ic("chev") +
            f'</summary><div class="list card">{rows}</div></details></section>')

def cards_tiles():
    return ('<section class="sec"><h2>Your cards <small>12</small></h2><div class="tiles">' + "".join(tile(c[0]) for c in CARDS) + '</div></section>')

def b_page():
    body = head() + '<main>' + now_card() + next_list(True) + later9() + cards_tiles() + '</main>' + foot()
    return page("Zimpost Today, variant B", body)

def c_page():
    quick = ('<section class="quick" aria-label="Quick add"><div class="line"><input class="f" type="text" value="Dentist Friday 9am" aria-label="Quick add a task or event">'
             f'<button class="plusbtn" aria-label="Add">{ic("plus")}</button></div>'
             f'<p class="preview">{ic("check")}<span><b>Dentist</b> · Fri 18 Dec, 09:00 · Home</span></p>'
             '<div class="addrow">' + dat("Date", "qd", "2026-12-18") + sel("List", ["Home","Work","Errands"], "ql") + '</div></section>')
    summary = '<p class="sumline"><b>4 things today.</b> 1 done, 3 to go.</p>'
    body = head() + '<main>' + quick + summary + now_card() + next_list(False) + later9() + cards_tiles() + '</main>' + foot()
    return page("Zimpost Today, variant C", body)

for name, fn in (("a", a_page), ("b", b_page), ("c", c_page)):
    (OUT / f"{name}.html").write_text(fn(), encoding="utf-8")
print("built")
