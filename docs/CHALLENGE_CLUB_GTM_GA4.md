# Challenge Club: GTM and GA4 setup

Nothing below has been done in your accounts. Container: **GTM-WBH3M2NK** only. Add no second Google tag.
Base setup and consent: `ANALYTICS_SETUP.md`. Nothing is sent unless the visitor presses Accept.

## Events
| Event | When | Extra parameters |
|---|---|---|
| challenge_view | A published challenge is displayed | |
| challenge_solution_view | Solution picture has loaded and is on screen | |
| challenge_image_zoom | Solution lightbox opened | |
| challenge_poll_response | A different poll answer chosen | poll_response |
| challenge_share_click | "Challenge your friends" pressed | share_target |
| challenge_share | Phone share completed, or link copied | share_method (`native`, `copy_link`), share_target |
| challenge_retry | "Try the original challenge again" | |
| challenge_explore_click | Discover Ziloof, Explore Ziloof, logo or ziloof.com | cta_location, destination |
| challenge_directory_view | Challenge list displayed | |
| challenge_answer_select | Ingredient chosen or changed (choice puzzles) | selected_option, selected_ingredient, is_correct |
| challenge_next_click | Another challenge opened from a challenge | next_challenge_id, destination |
| challenge_video_start / _complete | Optional video played / finished, once per visit to the puzzle | |
| marketplace_click | Amazon or Blinkit (existing event, sent once) | marketplace, product_id, cta_location `challenge_product_card` |

Shared parameters: `challenge_id`, `challenge_title`, `challenge_type`, `challenge_mode` (`solution`, `puzzle`),
`page_section`.

Limits: a completed share does not mean anyone received it. A share that only showed a "copy this link" box is
not counted. A view before Accept is sent on Accept only if still on screen. A marketplace click is not a purchase.

This replaces the earlier event names (`challenge_hub_view`, `challenge_homepage_click`,
`challenge_amazon_click`, `challenge_blinkit_click`, `challenge_solution_click`, `challenge_next_click`).
The site no longer sends them.

## Choice puzzles
- The brief's `challenge_solution_reveal` is the existing `challenge_solution_view`; for choice puzzles it adds
  `selected_option`, `selected_ingredient`, `is_correct`, `reveal_method` and `time_to_reveal_seconds` (a number).
- The brief's `challenge_brand_click` is the existing `challenge_explore_click`.
- `share_method` is `native_share` or `copy_link`; Sarson Singh keeps `native`.
- Every challenge event also carries `challenge_number` and `placement` (`challenge_club`).

Extra GA4 definitions: event-scoped dimensions `selected_option`, `selected_ingredient`, `is_correct`,
`reveal_method`, `challenge_number`, `next_challenge_id`; custom metric `time_to_reveal_seconds` (unit: seconds).
`share_method`, `challenge_id` and `challenge_type` are listed below.

Measures (filter `challenge_id` = `odd-ingredient-01`, count users):
| Measure | Calculation |
|---|---|
| Answer distribution | challenge_solution_view by `selected_option`, reveal_method = answer_selected |
| Correct-answer % | is_correct = true / all with reveal_method = answer_selected |
| Reveal rate | challenge_solution_view / challenge_view |
| Average time to reveal | sum of time_to_reveal_seconds / challenge_solution_view count |
| Share rate | challenge_share / challenge_view |
| Other challenges | challenge_next_click / challenge_view |
| Homepage and marketplace click-through | challenge_explore_click, marketplace_click / challenge_view |
| Traffic by platform | Session source / medium, campaign `challenge_02` |

## GTM
1. Admin > Export container (backup).
2. Admin > Import container > `gtm/ziloof-gtm-import.json` > your workspace > **Merge** > **Rename conflicting**.
   With only your base tag present, expect 7 tags, 7 triggers, 36 variables. The file is not import-tested.
   **If you already imported an earlier version,** choose **Overwrite conflicting** instead, check the preview
   shows your base tag unchanged, then delete Data Layer variables nothing uses any more.
3. Set `CONST – GA4 Measurement ID` to the base tag's ID and unpause the six event tags.
4. What it contains for this page: variables `DLV – Challenge Id`, `Challenge Title`, `Challenge Type`,
   `Challenge Mode`, `Page Section`, `Poll Response`, `Share Method`, `Share Target`, `Destination`, `Product Id`;
   trigger `CE – Challenge Club` (custom event regex
   `^challenge_(view|solution_view|image_zoom|poll_response|share_click|share|retry|explore_click|directory_view|answer_select|next_click|video_start|video_complete)$`,
   hostname ziloof.com); and one tag `GA4 – Challenge Club` named `{{Event}}`.
5. Preview on https://ziloof.com/challenges/#sarson-singh-01, press Accept, try each action. Each should fire one
   tag once, with one `page_view`. Then repeat with Reject: no tags. Publish only when both pass.

## GA4
Admin > Custom definitions, **event** scope:
`challenge_id`, `challenge_type`, `challenge_mode`, `poll_response`, `share_method`, `cta_location`.
Add `marketplace` if it is not already registered. Titles follow from IDs, so do not register them.

Data stream > Enhanced measurement: keep "page changes based on browser history events" **off** (otherwise every
puzzle/answer switch counts a page view) and outbound clicks **off**.

Check in Admin > DebugView while GTM Preview is connected. Campaigns: Reports > Realtime shows source and medium.

### Key events (recommended)
Mark `marketplace_click` and `challenge_explore_click`. Optionally `challenge_share`.
Leave views, zooms and poll answers as ordinary events.

## Explorations
**Challenge performance** (Free form). Rows: `challenge_id`. Values: Total users, Event count. Filter or column:
Event name. This gives visitors, solution views, zooms, poll answers and shares. For polls, rows `poll_response`.
Add "Average engagement time per session" filtered to page path `/challenges/`.
Repeat engagement: add the "New / returning" dimension.

**Commerce funnel** (Funnel exploration, breakdown `challenge_id`):
1. challenge_view
2. challenge_solution_view
3. challenge_image_zoom OR challenge_poll_response OR challenge_share_click
4. challenge_explore_click OR marketplace_click

Answer links show the solution at once, so step 2 is nearly the same as step 1 for them.
Puzzle links show the drop between 1 and 2.

**Social media** (Free form). Rows: Session source / medium, then Session campaign. Values: Total users,
Engagement rate, Event count by event name. Rates = users with the event / users with challenge_view, for
poll response, share, explore click and marketplace click. `facebook`, `instagram`, `whatsapp` come from your
links; `challenge_share` is people arriving from a visitor's share.

GA4 cannot see purchases made on Amazon or Blinkit. Use those sellers' own reports, and compare trends only.
