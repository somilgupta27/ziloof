# Seasonal celebrations

Festival greetings for ziloof.com. You manage them by editing one file, `celebration-calendar.json`.
This repository is public, so anyone can read the calendar, including greetings scheduled for later.

| File | What it is |
|---|---|
| `celebration-calendar.json` | Schedule, greetings, theme list and on/off switches |
| `celebration-engine.js` | Picks the active campaign and shows it. No need to edit |
| `celebration.css` | Greeting card. No need to edit |
| `themes/*.js` | One animation each. Only the active one is downloaded |
| `/celebration-preview/` | Internal preview page (not linked, not indexed, not password protected) |
| `tools/check_celebrations.py` | Checks the calendar |

The engine script is on the homepage, `/why-single-pressed-mustard-oil`, `/privacy` and `/challenges/`.
A new page needs `<script src="/assets/celebrations/celebration-engine.js" defer></script>` above the analytics script.

## Schedule a festival

Every festival already has a disabled entry. Find it, confirm the date from an authoritative calendar, then set:

```json
"enabled": true,
"startAt": "2027-10-28T00:00:00+05:30",
"endAt": "2027-10-31T00:00:00+05:30"
```

Dates are never calculated for you. The greeting shows from `startAt` up to, but not including, `endAt`.
The dates above only show the format. Confirm the real ones.

### Complete example: a new future campaign, no code

Add this inside the `celebrations` list, with a comma between it and its neighbour:

```json
{
  "id": "monsoon_offer_2028",
  "name": "Monsoon 2028",
  "enabled": true,
  "startAt": "2028-07-01T00:00:00+05:30",
  "endAt": "2028-07-08T00:00:00+05:30",
  "priority": 50,
  "theme": "floral_petals",
  "greeting": {
    "title": "HELLO MONSOON",
    "headline": "",
    "message": "Pakora weather is here.",
    "signature": "— Team Ziloof"
  },
  "display": { "pages": ["/"], "frequency": "once_per_day", "intensity": "festive" },
  "analyticsEnabled": true
}
```

For next year's festival, copy an entry and give it a new `id` (for example `diwali_2028`).

## Fields

| Field | Meaning |
|---|---|
| `id` | Unique; a-z, 0-9, `_`, `-`. Visit history is kept per id, so a new id shows again to everyone |
| `name` | Shown in the preview page and to screen readers |
| `enabled` | `true` or `false` |
| `startAt`, `endAt` | `YYYY-MM-DDTHH:MM:SS+05:30`. Without the `+05:30` part the time is read in `timezone` |
| `timezone` | Optional. Default `Asia/Kolkata` |
| `priority` | Higher wins when campaigns overlap |
| `theme` | A theme id from the `themes` list |
| `palette` | Optional list of `#rrggbb` colours replacing the theme's |
| `greeting.title` | Required |
| `greeting.headline`, `.message`, `.signature` | Optional |
| `display.pages` | For example `["/"]`, `["/", "/privacy"]` or `["*"]` |
| `display.frequency` | `once_per_campaign`, `once_per_day`, `once_per_session`, `every_visit` |
| `display.intensity` | `subtle`, `festive`, `grand` (see Intensity) |
| `analyticsEnabled` | `true` to send GA4 events |

## Change a greeting

Edit the text under `greeting`. Try it first in the preview page, which can show the JSON to paste back.

## Intensity

Intensity sets how much and how long; the theme sets what it looks like. Choose either independently.

| | subtle | festive | grand |
|---|---|---|---|
| Particles desktop / tablet / mobile | 70 / 50 / 35 | 170 / 115 / 75 | 280 / 180 / 120 |
| Animation | 5 s | 6.5 s | 7.8 s |
| Banner | 5 s | 5.5 s | 5.5 s |

The presets are under `intensityPresets` at the top of the calendar. To change one campaign only, put any of these in its `display`:

```json
"intensity": "grand",
"particles": { "desktop": 260, "mobile": 100 },
"composition": { "seed": 45, "ribbon": 30, "dot": 15, "sparkle": 10 },
"burst": 0.35,
"emissionMs": 4500,
"durationMs": 7800,
"size": [5, 14],
"speed": [130, 310],
"greetingDurationMs": 6000,
"shimmer": true,
"decorations": ["seeds", "sparkles", "flourishes"]
```

Colours are the campaign's `palette`. `composition` shapes: `seed`, `ribbon`, `dot`, `sparkle`, and `theme` (the theme's own drawing).
Large shapes (kites, diyas, feathers, powder) show fewer pieces than the numbers above, and weak devices show fewer too.
The greeting starts about half a second after the page is visible. Closing it also ends the confetti.

## Themes

The `themes` list in the calendar shows each id and its effect. To use one, set `"theme"`.

To make a new theme (no change to engine or CSS):
1. Copy a file in `themes/`. Name it after the id with hyphens: `rose_petals` becomes `rose-petals.js`.
2. Change the id in `registerTheme`, then `palette`, `density` (share of the preset's particle count), `size` (pixels),
   `speed` (85 is normal), `motion: 'rise'` to float up, `upright: true` to stop spinning, `draw(ctx, size, particle, seconds)`,
   and optionally `composition` to mix in the built-in shapes.
3. Add the id and a description to `themes` in the calendar.

Keep decorations respectful: no deities, sacred symbols or religious text.

## Overlaps

Only campaigns that are enabled, valid, inside their dates and listed for the current page are considered. One is chosen:
1. highest `priority`;
2. then the later `startAt`;
3. then the `id` that comes first alphabetically.

If the winner has already been seen, nothing else is shown in its place. One greeting at most per page visit.
The dates are checked when a page loads, using the visitor's device clock. A page left open does not change at midnight.

## Preview

- `https://ziloof.com/celebration-preview/`: pick a campaign or theme, desktop or mobile, edit a draft.
- Or add `?celebration_preview=new_year_2027` to a page address. It ignores dates and the enabled switches.
- Previews record no visit history and send no analytics (the whole visit to that address is unmeasured).
- `"previewEnabled": false` turns off the address preview. The preview page still works.
- Devices with "reduce motion" switched on show the banner without animation.
- "Compare intensities" plays subtle, festive and grand side by side.
- The preview page needs a web server. On your computer: `python3 -m http.server 8000 --bind 127.0.0.1`, then open `http://localhost:8000/celebration-preview/`.

## Turn off

- One campaign: `"enabled": false` in that entry.
- Everything: `"enabled": false` at the top of the file.

## Check and deploy

1. Edit the calendar.
2. `python3 tools/check_celebrations.py`. Fix every ERROR; read the warnings.
3. Commit on a branch, push, open a pull request. Netlify builds a deploy preview; check `/celebration-preview/` there.
4. Merge to `main`. Netlify publishes it, and visitors get the new calendar on their next page load.

A mistake cannot break the website: an invalid campaign is skipped, and an unreadable calendar shows no greeting.

## Engagement in GA4

| Event | When |
|---|---|
| `seasonal_celebration_view` | Greeting shown to a visitor who has accepted analytics |
| `seasonal_celebration_dismiss` | Visitor closed it (`dismiss_method`: `close_button` or `escape_key`). Automatic closing is not counted |

Parameters: `celebration_id`, `celebration_theme`, `dismiss_method`. (`campaign_id` is avoided: GA4 uses it for traffic sources.)
Visitors who have not accepted, or who reject, are not counted. The event is sent if they accept while the card is still open.

Setup, once:
1. In GTM, import `gtm/ziloof-gtm-import.json` (steps in `ANALYTICS_SETUP.md`). If you imported it earlier, merge it again and keep only the
   seasonal tag, trigger and three variables. Unpause `GA4 – Seasonal Celebration` and publish.
2. In GA4 > Admin > Custom definitions, add event dimensions `celebration_id`, `celebration_theme`, `dismiss_method`.

Then: Reports > Engagement > Events, or an Exploration with `celebration_id` as rows and event count as the value.
New custom dimensions can take a day or two to fill.
