# Sky photos in the app (ZP-RD2-1)

The four photos behind the weekday on Today. They are files of the app (`site/img/sky/`), served from our own
address: no other site is called when the page opens.

Owner rule (2026-12-23): public domain only (CC0 or a public-domain mark). No photo that needs a credit line or
has a "share alike" condition. The owner approved these four files by form on 2026-12-23.

The licence in the table is the one stated on each Wikimedia Commons file page, read on 2026-12-23. It is a record
of what the page says, not legal advice. A new photo needs a new row here before it ships, and the owner's yes
before any download.

| File | Shown when | Source page | Author | Licence on the page |
|---|---|---|---|---|
| `sky-sunrise.jpg` | 30 minutes before sunrise to 45 after | https://commons.wikimedia.org/wiki/File:Sunrise_on_Vereda_del_Lago.jpg | Wilfredo Rodríguez (Wilfredor) | CC0 1.0 |
| `sky-day.jpg` | day | https://commons.wikimedia.org/wiki/File:Quill-shaped_cirrus_cloud.jpg | W.carter | CC0 1.0 |
| `sky-sunset.jpg` | 45 minutes before sunset to 30 after | https://commons.wikimedia.org/wiki/File:Sunset_over_Trommekilen_from_Norrkila_6.jpg | W.carter | CC0 1.0 |
| `sky-night.jpg` | night | https://commons.wikimedia.org/wiki/File:Deathvalleysky_nps_big.jpg | Dan Duriscoe, U.S. National Park Service | Public domain (work of the U.S. federal government) |

## What was changed
Each file was made smaller on this machine: longest side 1,000 px, JPEG quality 60
(`sips -Z 1000 -s format jpeg -s formatOptions 60`). The night photo is a crop. Nothing else was edited.

| File | Bytes |
|---|---|
| `sky-sunrise.jpg` | 155,298 |
| `sky-day.jpg` | 52,768 |
| `sky-sunset.jpg` | 88,087 |
| `sky-night.jpg` | 165,258 |

Total 461,411 bytes. The service worker stores all four at install, so the header works offline.

## Rules for the code
- The page picks the photo from the sun times of the saved place (`skyState` in `site/js/lib/skyline-calc.js`).
  With no saved place the phone's clock picks day (6 to 18) or night. No location is asked for.
- Words on a photo are white on a dark veil that belongs to the words. The browser test measures the brightest
  pixel behind them: at least 4.5 to 1 (`scripts/browser/test_skyline.py`).
- A photo that cannot load is left out: dark ink, white words.
- A person's own photo (slice ZP-RD2-4) comes from the phone's photo picker, stays on the device, and never
  enters this folder or the repository.
