# Home page redesign: brief and test rules (2026-12-25)

Status: used. The owner picked the ring with a picture inside; plan and model wait for the owner's yes (`docs/home-plan.md`).
Request and answers: `docs/IDEAS.md`, "rethink the home page". Outside prompt: `docs/home-outside-prompt.md`.

## Must hold in every design
- One line (one time axis) with weather, schedule, sunrise, sunset, moonrise and moonset at true times.
- No "night" label.
- The cards under the start screen and the look and type are clearly different from the held screen (PR 202).
- 375 px and 320 px, 44 px targets, contrast 4.5:1, light and dark, reduced motion, 200 percent text, screen reader.
- Everything in `CLAUDE.md`: strict content policy, no CDN, works offline, saved layouts never reset.

## Council (2026-12-25; five roles, cost left out, a designer added)
| Role | Stance | Main risk named |
|---|---|---|
| Designer | The Thread: one vertical line is the page | Long scrolling, crowding at 320 px |
| Architect | The line is the spine; widgets become flat sections under it, timeless ones under "Anytime" | Time order silently overriding the person's own order |
| User | One sky picture, one plain sentence, then a vertical line of hours; no cards, no drawer | Empty days are a long blank; busy days crowd |
| Skeptic | One round only, with hard data days fixed first | Polished pictures with ideal data; critic scores too noisy to separate designs |
| Security | Allowed, with private items hidden until tapped and all fonts and images on our own server | More on the first screen means more seen over a shoulder |

Agreement: three of the five choose one line as the page itself, without white cards. Open dispute: whether other
widgets sit on the line or under it.

## What the held screen shows (pictures at 375 px, made-up data, looked at 2026-12-25)
- The line is in pieces: sun and moon curves on the photo, a separate slider with events, and the weather in its own strip
  below the Now card. The request is one line.
- "What is next" appears twice, once on the photo and again in the Now card.
- Two dark panels cover much of the photo. The word above the date (Afternoon, Evening) is the kind of label to drop.

## Directions to draw (structure differs, not only colour)
- **A. The Thread.** Short sky, one plain sentence, then a vertical line of hours: weather on one side, events on the
  other, sun and moon marks at their times. Empty hours fold. Widgets without a time sit under "Anytime".
- **B. The Almanac.** A printed daily page: very large type, one ruled strip for the line, no boxes. Not a postcard.
- **C. The Dial.** A 24-hour ring: events as arcs, sun and moon on the rim, weather in the centre, a list below as an
  equal way in.
- The best idea from Gemini or ChatGPT may replace the weakest of the three.

## Test days (invented place and events, the same for every design)
1. Busy: nine events, five of them between 08:00 and 11:00, two overlapping; rain from 14:00 to 17:00; moon up in daytime.
2. Empty: no events, no moonrise that day.
3. Hard: no town saved and no connection, long event names, 200 percent text.
Each at 07:00, 13:00, sunset and 02:00, in light and dark, at 375 px. Day 1 also at 320 px and on a desktop.

## Blind test (proposed)
- Neutral letters, shuffled order, the held screen hidden among them. Judges see no names, authors or preferences.
- Fresh critics score out of 100: next thing found in 5 seconds (25), the line reads correctly (25), original look and
  type (25), calm (15), legibility (10). The owner picks from the same unlabelled pictures.
- Two reviewers who do not see each other must both pass the winner (85 or more) and the plan.
- Stop rule: one round. If nothing passes, the owner chooses between the favourite with its faults fixed and the
  held screen. After release: seven days of real use before any new redesign.

## Scores of the plan and the final model (blind pairs, mark 85)
| Round | Design | Plan |
|---|---|---|
| Earlier | [score kept private] | [score kept private] at `b6b7957`, before the places were added |
| Last | [score kept private] at `6711a2f` | [score kept private] at `2529cb3`, then [score kept private] at `e6d5bf5` |

Neither passed in its last round. The proven faults were corrected in `2529cb3` (design) and `8f536b3` (plan) and not scored again. Going on is the owner's decision.
Lesson: each new pair found other points and the scores hardly moved [score kept private]. After two rounds, correct the proven faults and ask people.

## Known and left as taste
Place lines above "Next"; the label "Temperature" beside the ring; the night picture with light on the horizon (a new one needs a download yes);
no hint that a finger can read the ring; large text has no pictures on the ring; sun and moon stand on the ring and in the row.

## Tools
What was looked at and why it is not used: `docs/home-plan.md`, section 8. Outside ideas: `docs/mockups/home-2026-12-25/outside-ideas.md`.
