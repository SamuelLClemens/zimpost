# Outside design prompt: home screen (2026-12-25)

Purpose: get blind ideas from Gemini and from ChatGPT. Paste the block once into each, in a new chat, with nothing else
attached. Save each whole answer and bring it back. It holds the goal, the users and the hard limits only. Add nothing:
no names, place, pictures, links or keys.

```text
You are a world-class product designer. Invent the home screen of a personal daily app. I want your most original
idea that still works every day, not a safe average and not a variation of existing dashboard apps.

Goal
- In a few seconds a person sees their day: the time now, what is next, when they are free, the weather as it will
  change through the day, and where the sun and the moon are.
- The screen is opened every morning and many times a day, mostly one-handed on a phone.

Users
- Adults organising their own day, later sharing parts of it with their household. Not technical.
- Many are visual learners and lose focus easily: calm, clear, one obvious next step, very little text.

Hard limits
- One single line (or one continuous time axis) carries weather, schedule, sunrise, sunset, moonrise and moonset
  together. You may choose its shape and direction.
- Sunrise, sunset, moonrise and moonset sit at their true times. The sun and the moon can be up at the same time, and
  some days have no moonrise or no moonset.
- Do not write "night" or "day" as a label: the picture and the time must make it obvious.
- Phone first: 375 px wide, also works at 320 px and on a desktop. Touch targets at least 44 px.
- Text contrast at least 4.5:1, also over any picture. Light and dark. Reduced motion respected.
- Plain HTML, CSS and JavaScript. No framework, no build step, nothing loaded from another server. Works offline.
- Private: data stays on the device. No accounts, tracking or ads.
- No streaks, guilt or "missed" counters.

Give me
1. Three ideas that differ in structure, not just colour. One of them must be a round 24-hour day: a picture inside the
   circle, and weather around the circle that a person can switch between weather items (temperature, rain, wind, cloud
   and so on) and units. Say also whether a straight line of the day under the circle helps or is too much. The other two
   ideas are free, and must not be circles. For each: its name, one sentence on what makes it unlike
   anything else, a text wireframe at 375 px, how the one line works, how it looks at 07:00, 13:00, sunset and 02:00,
   and its biggest weakness.
2. Your pick of the three, in full: typefaces (free licence), hex colours, spacing, gestures, what happens with no
   location, no events, no connection, and with a screen reader.
3. Recent or little-known tools and browser features you would use to design, build and test it. For each: what for,
   free or paid, and whether data leaves the device or an account is needed. Say which you are unsure about.

Be specific and short. No praise and no filler. Name any app you borrow from and what you take. Do not ask me
questions: decide and say so.
```
