# Start screen (owner request, 2026-12-24; `docs/IDEAS.md` six points)

Verdict: **build**. The leader study of 2026-12-23 (check register `zimpost-today-leaders`, table in
`docs/mockups/zp-rd2-2026-12-23/index.html`) found no leader that switches a real photo at the local sunrise.

## Cut
- **ZP-START-1 (this slice, ships first):** the sky hero: photo by the light of the hour (the four public-domain
  photos we ship), a still overlay of the current weather and clouds, the sun and the moon placed over the day with
  real rise and set, the calendar day line kept, Stocks small until asked.
- **ZP-START-2:** the person's own photos (system picker, several; brightness and warmth read on the device to sort
  each into day, evening or night; stored on the device only, never uploaded; left out of nothing silently: the backup
  question is the open one from ZP-RD2-4), more provided photos (owner's yes before any download), more integrations.

## Rules for ZP-START-1
- Order: sky, Now card, weather strip, quick add, Next, Later. The next item stays on the first screen.
- One time axis: sun, moon, events and the dot share the clock axis of the day line. Arc height follows altitude.
- The moon is shown only while it is above the horizon; the phase icon stays `moonOn()`. Rise and set are
  computed on the phone from the saved town; a day with no moonrise or no moonset says so.
- Dragging the dot moves the whole hero together (photo, overlay, sun, moon, words). "Back to now" returns it.
- Overlay: a still layer above the photo and under the words. Cloud share and weather code come from the reading
  the weather card already holds (`lib/daywx.js` path, chosen source). No new network call, no location request.
- No town, no weather card, or no forecast hour for that minute: no overlay, and the words below the sky say why.
- Stocks: one small line with "Information only, may be delayed"; the full card opens only on a tap. Saved layouts
  keep their order.
- New maths and drawing load after first paint (boot budget). Tickers and places never enter a URL, log or commit.

## Edge cases
| Case | Behaviour |
|---|---|
| No town typed | Photo by the phone clock; no sun or moon; one line says how to add a town |
| Weather offline or old | Overlay follows the forecast hour; over 60 minutes old it says how old; none, no overlay |
| No moonrise or no moonset that day | The line lists only the rises and sets that happen; up all day or never up is said in words |
| Polar day or night | Sun stays up or down, no rise or set written |
| Town in another zone | Axis is the phone clock; a line says how far ahead or behind the town is |
| Clock change day | Times come from instants, so the gap or repeat shows the right local time |
| Photo fails to load | Dark ink, white words |
| Contrast | Words 4.5 to 1, icons 3 to 1, on every photo under the strongest overlay; measured in a browser test |
| Reduced motion | Overlay is still; the photo swaps without a fade |
| 375 px, 200 percent text | No sideways scroll; the next thing is named on the first screen at 100 percent |
| Hebrew and other languages | Words from `strings/en.json`; the time axis stays left to right |
| Screen reader | One sentence gives sun, moon, sky and time; icons are hidden from it |
