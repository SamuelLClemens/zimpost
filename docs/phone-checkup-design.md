# Phone Checkup: feature design

Status: the battery part was removed on 2026-12-08 (PLAN decision 34); sections below that mention the battery are history. Original status: design only. Decided 2026-12-04: guided checkup, no AI, nothing uploaded.
Owner answers 2026-12-04: show only (no sharing); built inside this repo on zimpost.com (route `/checkup`), not a second site. Battery wording still needs review by the internal legal contact before launch.

## In one picture

```mermaid
flowchart LR
  A[User opens zimpost.com/checkup] --> B[Pick phone: iPhone, Pixel, Samsung, other Android]
  B --> C[Zimpost shows where to look in Settings]
  C --> D[User types 3 to 5 numbers]
  D --> E[Fixed rules run inside the browser]
  E --> F[Personal plan: battery and storage steps]
  F --> G[Optional: copy or share the plan]
```

Nothing in this flow leaves the phone. No server sees the numbers.

## Why it works this way

- A website cannot read a phone's battery health, storage or apps. iPhone browsers expose no battery data at all. Android browsers expose only the charge level.
- An iPhone app cannot read battery health either, because Apple does not offer that data to apps.
- The guided checkup works on every phone, needs no install and keeps all data with the user.

## What the user is asked for

| Field | iPhone | Android |
|---|---|---|
| Phone type | iPhone 15 or later / iPhone 14 or earlier | Pixel / Samsung / other |
| Battery maximum capacity (%) | Yes | Pixel 8a and later only |
| Battery status word | No | Pixel: Normal or Reduced. Samsung: Normal, Weak or Bad |
| Cycle count | iPhone 15 and later | Pixel 8a and later |
| Total storage and storage used (GB) | Yes | Yes |
| Largest storage category | Yes (choose from a list) | Yes (choose from a list) |

Every field is optional. The plan works with whatever the user enters.

### Never ask for

The screens users open also show private identifiers. The form has no field for any of these, and the page says not to type them:

- IMEI, serial number, phone number, or model number
- Apple ID, Google account, or any account name or password
- Screenshots or file uploads of any kind
- Names of apps, contacts, or photo contents

## Where users find the numbers

Paths come from official vendor pages. Each path varies by model and OS version, so the page shows the variant for the chosen phone. Items marked UNCONFIRMED must be checked on a real device before launch.

| What | Phone | Path | Source |
|---|---|---|---|
| Battery health and cycles | iPhone 15 and later (iOS 17.4+) | Settings > Battery > Battery Health | [Apple 106348](https://support.apple.com/en-us/106348) |
| Battery health | iPhone 11 to 14 | Settings > Battery > Battery Health & Charging | [Apple 106348](https://support.apple.com/en-us/106348) |
| Cycle count | iPhone 14 and earlier | UNCONFIRMED: do not ask | |
| Storage | iPhone | Settings > General > iPhone Storage | [Apple 108429](https://support.apple.com/en-us/108429) |
| Charge limit | iPhone 15 and later | Settings > Battery > Charging | [Apple 108055](https://support.apple.com/en-us/108055) |
| Optimized charging | iPhone 14 and earlier | Settings > Battery > Battery Health & Charging > Optimized Battery Charging | [Apple 108055](https://support.apple.com/en-us/108055) |
| Low Power Mode | iPhone 15 and later / 14 and earlier | Settings > Battery > Power Mode / Settings > Battery (excerpt only, verify) | [Apple 101604](https://support.apple.com/en-us/101604) |
| Battery health | Pixel 8a and later | Settings > Battery > Battery health | [Google 15738128](https://support.google.com/pixelphone/answer/15738128) |
| Cycle count | Pixel 8a and later | Settings > About phone > Battery information | [Google 15738128](https://support.google.com/pixelphone/answer/15738128) |
| Storage | Pixel and generic Android | Settings > Storage > Free up space | [Google 7431795](https://support.google.com/android/answer/7431795) |
| Battery status | Samsung | Samsung Members > Support > Phone diagnostics > Battery status | [Samsung ANS10013266](https://www.samsung.com/us/support/answer/ANS10013266/) |
| Storage | Samsung | Settings > Battery and device care > Storage (excerpt only, verify) | [Samsung device care](https://www.samsung.com/uk/support/mobile-devices/how-do-i-use-device-care/) |
| Battery protection | Samsung, One UI 6.1+ | Settings > Battery > Battery protection | [Samsung SG](https://www.samsung.com/sg/support/mobile-devices/galaxy-battery-protection-feature-in-one-ui-6-1/) |
| Battery health | Other Android | UNCONFIRMED: no standard screen, ask only for storage | |

## Rules (the "no AI" guarantee)

The advice comes from a fixed table in `rules/checkup-rules.json`, versioned and reviewed like code. The same inputs always give the same plan. No model, no server call.

| Rule | Condition | Advice | Basis |
|---|---|---|---|
| B1 | iPhone 14 or earlier, capacity 80% or more | Battery is within Apple's design range | Apple: 80% at 500 cycles ([101575](https://support.apple.com/en-us/101575)) |
| B2 | iPhone, capacity below 80% | Consider a battery service at an authorised provider | Apple 101575 |
| B3 | iPhone 15 or later, cycles under 1000 and capacity 80% or more | Within design range | Apple: 80% at 1000 cycles (101575) |
| B4 | Pixel status Reduced, or Samsung status Weak or Bad | Consider an official battery service | Vendor status word |
| B5 | Any phone | Turn on the charge limit or battery protection setting | Apple 108055, Samsung SG |
| S1 | Free space under 10% | Urgent cleanup plan | ESTIMATED: Zimpost choice, not a vendor figure |
| S2 | Free space 10% to 20% | Light cleanup plan | ESTIMATED: Zimpost choice |
| S3 | Largest category is Photos | Backup first, then Recently Deleted, then Optimize Storage | Apple 108429, 108922 |
| S4 | Largest category is Apps | Offload Unused Apps (iPhone) or Free up space (Android) | Apple 108429, Google 7431795 |

## Advice safety rules

These hold for every rule and every future edit. A test checks the rules file against them.

1. Never recommend third-party "cleaner", "booster" or "battery saver" apps.
2. Never advise force-closing apps to save battery. Apple says quitting apps does not extend battery life ([109359](https://support.apple.com/en-us/109359), excerpt only).
3. A backup step always comes before any step that deletes photos, apps or messages.
4. No factory reset advice.
5. No hidden dialer codes or developer settings.
6. Battery service advice points only to the maker or its authorised providers.

## "Help do it", stated honestly

- Zimpost gives a numbered, step-by-step plan for the user's own phone model, with screenshots per OS.
- The site cannot delete, move or change anything on the phone. The page says so plainly.
- No deep links into Settings until each one is tested on a real device. Browser support for them is unreliable.

## Security and privacy controls

"Nothing uploaded" is enforced by the page, not only promised:

- CSP on the checkup page: `connect-src 'self'` since ZP-I18N1 (2026-12-11; it was `'none'`): the only request is the string layer's GET of `strings/en.json`, same origin, no data in it. No inline scripts, no third-party scripts. `scripts/test_checkup.js` pins both.
- No analytics on the checkup route.
- Inputs never go in the URL.
- Saving is off by default. If the user chooses "Remember on this phone", the data goes to local storage inside try/catch, and a visible "Clear my data" button removes it.
- A CI test fails if the checkup page gains a network call, an analytics tag or a URL parameter.

## Open questions for the owner

1. "Shares phone health": answered, show only. Any sharing waits for the household design (slice 16).
2. Wording and legal review of the battery service advice: ask the internal legal contact.
3. Site-wide shape: settled. It uses the Zimpost stack, Cloudflare Pages hosting and update delivery; the page-level CSP above still applies.
