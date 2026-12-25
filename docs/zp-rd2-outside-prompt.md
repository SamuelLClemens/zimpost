# Outside design prompt (owner idea, 2026-12-23)

Purpose: ask Gemini and GPT for their own plan, blind, then compare with ours
(`docs/zp-rd2-build.md`) and mix the best. The prompt tells them nothing about what exists.
Paste it as it is, once per model, in a new chat. Save each answer and bring it back.
It holds no personal data. Do not add any (no city, names, calendar links or keys).

```text
You are a world-class product designer and mobile UX lead. Design the home screen ("Today")
of a personal daily dashboard app. I want your own best idea, not a safe average.

The product
- A phone-first web app (installable PWA) one person opens every morning and many times a day.
- It is made of widgets: weather, calendar, to-do, news, meals, sports, stocks, notes. Each
  widget is a card the person can open, fold, move and edit. Later a household shares some cards.
- "Today" is the first screen: what matters now, what is next, and a fast way to add a task or
  event by typing one line.

What the owner asked for, in their words
- "Stunning", "really ambitious", unique, never generic and never looking machine-made.
- A sky photo behind the day of the week that changes with the real sunrise, day, sunset and
  night of the person's place. The person can also use their own photos from the phone's photo
  library, only with their permission, and those photos stay on the phone.
- Large tiles that fold and reopen. The most customisable look and layout you can design.
- New features that are truly useful every day.
- The best style and the best UX. No gimmick, and no pill "chips" everywhere.
- Design for easy focus: calm, clear, one obvious next step, little text.

Hard limits
- Phone first: 375 px wide, one thumb, touch targets at least 44 px. Must also work at 320 px
  and on a desktop.
- Text contrast at least 4.5:1, also on top of any photo. Light and dark themes. Reduced motion
  respected.
- One accent colour. Red only for danger. No streaks, no guilt, no "missed" counters.
- Plain HTML, CSS and JavaScript modules. No framework, no build step, nothing loaded from a
  CDN. Works offline. Small and fast.
- Private: data stays on the device. No accounts, no tracking, no ads.

Give me, in this order
1. Your design idea in three sentences: what makes it unlike every other dashboard.
2. The Today screen from top to bottom, section by section, at 375 px. Include a simple text
   wireframe.
3. The look: typefaces (free licence), colours as hex values for light and dark, spacing,
   corner radius, and how words stay readable on a photo.
4. The sky header: the four states, how they change, and what it shows with no location.
5. Ten features ranked by daily usefulness. One line each on why. Mark which are new ideas.
6. Customising: everything the person can change, and how the settings stay simple.
7. Motion and touch: gestures and transitions, and what happens with reduced motion.
8. Empty, loading, offline and error states.
9. The three biggest risks of your own design, and what you would cut first.
10. A build order in six small steps, each one usable on its own.
11. Tools: which tools you would use to design, build, test and check this (design tools, code
    helpers, test and accessibility tools, image tools). For each: what it is for, free or paid,
    and whether anything leaves the device or needs an account. Mark the three that matter most.

Rules for your answer
- Be specific: sizes, hex values, exact words on the screen. No filler and no praise.
- Name the apps you borrowed an idea from, and what you took.
- If two of my wishes fight each other, say which one you chose and why.
- Do not ask me questions. Make the choice and state it.
```

## After the answers come back
Slice ZP-RD2-COMPARE (Fable, high): score each outside plan and ours on the owner's five words
with a fresh critic, list what each does better, write one mixed design into
`docs/zp-rd2-build.md`, check every suggested tool with the tool radar rules (one tool at a time, only
for a current problem, owner yes for paid plans, accounts or data leaving the machine), and ask the owner by form before any build slice starts.
