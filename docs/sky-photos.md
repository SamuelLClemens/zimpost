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

Total 461,411 bytes. Correction (2026-12-25): the service worker does not store these files at install (`img/` is not in
the manifest). Without a connection the sky header shows dark ink, white words. The ring saves its own five, see below.

## The ring's five pictures (2026-12-25)
The look "Ring" of Today (`site/js/lib/sky-photo.js`) shows one of these in its middle, by the height of the sun at the saved
place, under a flat dark veil: white words keep 4.5 to 1 on the brightest pixel (`scripts/browser/test_ring.py`). They
never state the weather. No saved place: no picture.

| Light | File |
|---|---|
| day | `sky-day.jpg` |
| sunrise | `sky-sunrise.jpg` |
| sunset | `sunset-denali.jpg` |
| dawn, the 30 minutes before sunrise | `sunset-lake.jpg` |
| night | `night-tatra.jpg` |

The page saves the five on the phone when it is still, in a store of their own (`zimpost-sky`) that an update does not
clear; `site/sw.js` answers from it. When a file changes, give it a new name: a saved picture is not fetched again.

Three of them are from the six the owner chose on 2026-12-25; the licence is what each page said that day:

| File | What it shows (looked at) | Source page | Author | Licence on the page | Bytes |
|---|---|---|---|---|---|
| `night-tatra.jpg` | Mountain at the right, Milky Way, orange glow over a lake at the left | https://commons.wikimedia.org/wiki/File:Starry_sky_over_the_Tatras_(Unsplash).jpg | Štefan Štefančík | CC0; the page is marked "review needed" | 93,093 |
| `sunset-denali.jpg` | Orange sky, dark mountains at the bottom; calm in the middle | https://commons.wikimedia.org/wiki/File:The_sky_and_mountains_glow_orange_as_the_sun_%22sets%22_during_the_summer_solstice_on_Wednesday,_June_21,_2017._During_the_summer_(6e8a6360-9c8c-455c-81b0-af9079cff4f5).JPG | Emily Mesner, NPS | Public domain (U.S. National Park Service) | 37,033 |
| `sunset-lake.jpg` | Pink sky and a snow mountain in a still lake, frosty stones in front. The page title says open water at sunset | https://commons.wikimedia.org/wiki/File:Open_Water_During_Sunset_(Unsplash).jpg | Ruston Youngblood | CC0; the page is marked "review needed" | 91,527 |

## Rules for the code
- The page picks the photo from the sun times of the saved place (`skyState` in `site/js/lib/skyline-calc.js`).
  With no saved place the phone's clock picks day (6 to 18) or night. No location is asked for.
- Words on a photo are white on a dark veil that belongs to the words. The browser test measures the brightest
  pixel behind them: at least 4.5 to 1 (`scripts/browser/test_skyline.py`).
- A photo that cannot load is left out: dark ink, white words.
- A person's own photo (slice ZP-RD2-4) comes from the phone's photo picker, stays on the device, and never
  enters this folder or the repository.

## Three more pictures, chosen by the owner on 2026-12-25 (offered in Settings since HR-2)
The owner allowed six downloads and wants all of them offered in Settings. Three are in the ring (above). The other three are
now in `site/img/sky/` too, copied from `docs/mockups/home-2026-12-25/sky-choices/` (no new download). The licence is what each
page said on 2026-12-25. Each original matched the checksum Wikimedia lists. Then: longest side 1,000 px, JPEG quality 60,
camera details removed. No other edit.

| File | What it shows (looked at) | Source page | Author | Licence on the page | Bytes |
|---|---|---|---|---|---|
| `night-joshua.jpg` | One big dark tree in the middle, Milky Way, green sky, a small lamp at the lower left | https://commons.wikimedia.org/wiki/File:Joshua_tree_at_Night_(53433006777).jpg | Anna Cirimele, NPS | Public domain (U.S. National Park Service) | 112,275 |
| `night-joshua-wide.jpg` | Dark tree low in the middle, grey sky with stars; nearly without colour | https://commons.wikimedia.org/wiki/File:Stars_and_Milky_Way_above_a_Joshua_tree_(53433923406).jpg | Anna Cirimele, NPS | Public domain (U.S. National Park Service); the page is marked "review needed" | 85,852 |
| `sunset-valley.jpg` | Blue sky, a few pink clouds, desert plain in the lower third | https://commons.wikimedia.org/wiki/File:Queen_Valley_and_Ryan_Mountain_at_sunset_(50785620012).jpg | Emily Hassell, NPS | Public domain (U.S. National Park Service) | 73,859 |

- First choice when nothing is chosen: `night-tatra.jpg` and `sunset-denali.jpg`, measured inside the ring. In
  `night-joshua.jpg` the tree stands where the reading is written.
- The two present pictures (night and sunset) stay as choices too, so nothing is taken away.

## Choosing (HR-2, Settings, "Sky pictures")
- Sunset: `sunset-denali`, `sky-sunset`, `sunset-lake`, `sunset-valley`. Night: `night-tatra`, `sky-night`, `night-joshua`,
  `night-joshua-wide` is in the repository but not offered: its page is marked "review needed" (held 2026-12-28 for the owner). Sunrise and day have one picture each.
- "Usual" (nothing chosen) keeps each look's own: the ring Denali and Tatra, the sky header `sky-sunset` and `sky-night`.
  A choice shows in both. With the lake chosen for sunset, the ring's dawn takes the valley.
- The choice stays on the device (`site/js/lib/sky-choice.js`) and goes into the backup file.

