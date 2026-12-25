# The Ziloof Challenge Club

Unlisted campaign page at https://ziloof.com/challenges/. Public to anyone with the link, not private.

## A. How it works
| File | Job |
|---|---|
| `challenges/index.html` | The single page: header, footer, meta tags |
| `data/challenges.json` | All content: challenges, categories, products |
| `js/challenges.js` | Reads the file and draws the gallery, puzzle and solution |
| `css/challenges.css` | Styles for this page only |
| `js/analytics.js` | Existing consent, GTM and events (small additions) |
| `tools/check_challenges.py` | Checks the data and the unlisted rules before a commit |

The URL holds the state: `#id` picks the challenge, `?view=challenge` hides the answer, no `#` shows the gallery.

Rules: never link here from the rest of the site, never add it to `sitemap.xml`, never block it in `robots.txt`.
The page is `noindex, follow`.

**Nothing in this repository is secret.** The repo is public and the data file and images are served to anyone,
including drafts. Commit a solution only when you are content for it to be seen.

## B. Add a challenge
1. Pick a permanent ID, for example `sarson-singh-02`. Never change it after publishing.
2. Create `images/challenges/sarson-singh-02/` with `challenge.webp` and `solution.webp`.
   Keep the original shape, do not crop, about 1080-1600 px wide, WebP quality 85 or higher.
   One way to convert: `cwebp -q 88 original.png -o challenge.webp` (or squoosh.app in a browser).
3. Add this to the `challenges` list in `data/challenges.json`:

```json
{
  "id": "sarson-singh-02",
  "status": "published",
  "title": "Find Sarson Singh",
  "description": "He has found a new hiding place.",
  "category": "find-sarson-singh",
  "difficulty": "medium",
  "publishedDate": "2027-01-08",
  "challengeImage": "/images/challenges/sarson-singh-02/challenge.webp",
  "solutionImage": "/images/challenges/sarson-singh-02/solution.webp",
  "challengeAlt": "Find Sarson Singh hidden among yellow mustard seeds",
  "solutionAlt": "Sarson Singh's hiding place highlighted by a red circle"
}
```

4. Run `python3 tools/check_challenges.py`.
5. Commit and push (section F). It appears in the gallery and at `/challenges/#sarson-singh-02`.

`defaults` apply to every challenge, `categories` to every challenge in that category, and the entry itself wins.
Required: `id`, `title`, `category`, `publishedDate`, `status`, `challengeImage`, `solutionImage`, plus both alt texts.

Optional: `thumbnail`, `explanation` (text or list), `relatedIds`, `featured`, `sortOrder`, `solutionLead`,
`solutionHeading`, `solutionMessage`, `solutionNote`, `productHeadline`, `productReference`, `cta`.
`challengeImage` and `solutionImage` may be lists for several pictures.

Not built yet: multiple choice, typed answers, timers, custom buttons. A new `type` alone does not add them.
Every challenge currently needs a solution picture.

## C. Manage challenges
| To | Do this |
|---|---|
| Publish / unpublish | `status`: `published` or `draft` |
| Change text | Edit `title`, `description` or the solution fields |
| Change order | Newest first by default. `featured: true` goes first; `sortOrder` (1, 2...) comes next |
| Change a picture | Save it under a **new file name** (`solution-v2.webp`) and update the path. Images are cached for a year |
| Product buttons | `cta`: `showHomepage`, `showAmazon`, `showBlinkit` |
| Marketplace addresses | `products` in the data file. Keep in step with `index.html` |

After changing `js/challenges.js` or `css/challenges.css`, raise its `?v=` number in `challenges/index.html`.

## D. Campaign links
| Use | Link |
|---|---|
| Solution | `https://ziloof.com/challenges/#sarson-singh-01` |
| Puzzle only | `https://ziloof.com/challenges/?view=challenge#sarson-singh-01` |
| Facebook | `https://ziloof.com/challenges/?utm_source=facebook&utm_medium=organic_social&utm_campaign=sarson_singh_01#sarson-singh-01` |
| Instagram | `https://ziloof.com/challenges/?utm_source=instagram&utm_medium=organic_social&utm_campaign=sarson_singh_01#sarson-singh-01` |
| WhatsApp | `https://ziloof.com/challenges/?utm_source=whatsapp&utm_medium=messaging&utm_campaign=sarson_singh_01#sarson-singh-01` |
| Facebook paid | `https://ziloof.com/challenges/?utm_source=facebook&utm_medium=paid_social&utm_campaign=sarson_singh_01&utm_content=creative_01#sarson-singh-01` |

To post a puzzle without its answer, add `view=challenge&` right after the `?`.

Naming: lower case, underscores. `utm_source` = platform; `utm_medium` = `organic_social`, `paid_social` or
`messaging`; `utm_campaign` = challenge ID with underscores; `utm_content` = `creative_01`, `creative_02`.
`?` parts always come before `#`. Never put names, emails or phone numbers in a link.
The visitor's Share button gives a puzzle-only link without tags.

**Link previews:** every link shows the same Challenge Club picture, because apps do not read the `#` part.
For a picture per challenge, add a small static page per challenge (for example `challenges/s/sarson-singh-02.html`)
with its own `og:` tags that forwards to the `#` link, and share that. This is not built.

## E. Analytics
Container GTM-WBH3M2NK only. Base setup, consent and testing: `ANALYTICS_SETUP.md`. Nothing is sent before Accept.
A view that happened before Accept is sent on Accept if it is still on screen.

### Events
| Event | When |
|---|---|
| challenge_hub_view | Gallery shown |
| challenge_view | A challenge shown (puzzle or solution), once per selection |
| challenge_solution_click | Reveal Solution pressed (page or gallery card) |
| challenge_solution_view | Solution picture loaded and on screen, once per selection |
| challenge_share | Native share completed, or link copied |
| challenge_next_click | Another challenge chosen while on a challenge |
| challenge_homepage_click | Explore Ziloof, logo or footer home link |
| challenge_amazon_click | Shop on Amazon |
| challenge_blinkit_click | Find us on Blinkit |

`challenge_answer_submit` is not sent: there are no quizzes yet. A manually copied fallback link is not counted.

Parameters: `challenge_id`, `challenge_title`, `challenge_category`, `challenge_type`, `challenge_difficulty`,
`entry_type` (`direct_solution`, `direct_challenge`, `gallery`, `related_challenge`), `product_id`,
`destination`, `link_url` (marketplace address only), `share_method` (`native`, `copy_link`).

**Counting marketplace clicks:** one Amazon or Blinkit click sends both `marketplace_click` and
`challenge_amazon_click` / `challenge_blinkit_click`. Use `marketplace_click` for total outbound clicks
(filter by `challenge_id` for the Challenge Club's share). Use the `challenge_` events for the challenge funnel.
Never add the two together. A click is not a purchase.

### GTM (manual; nothing has been published)
1. Admin > Export container, as a backup.
2. Admin > Import container > `gtm/ziloof-gtm-import.json` > current workspace > **Merge** > **Rename conflicting**.
   Expect 6 tags, 6 triggers, 24 variables, with your base tag untouched. The file has not been import-tested.
   If you imported an earlier copy of this file, choose **Overwrite conflicting** for these items only.
3. Set `CONST – GA4 Measurement ID` to the base tag's ID. Unpause the six event tags.

What the file creates for the Challenge Club, if you prefer to build it by hand:
- Variables (Data Layer, version 2): `DLV – Challenge Id`, `Challenge Title`, `Challenge Category`,
  `Challenge Type`, `Challenge Difficulty`, `Entry Type`, `Product Id`, `Destination`, `Link URL`, `Share Method`,
  each reading the parameter of the same name.
- Trigger `CE – Challenge Club`: Custom Event, regex
  `^challenge_(hub_view|view|solution_click|solution_view|share|next_click|homepage_click|amazon_click|blinkit_click)$`,
  Page Hostname matches `^(www\.)?ziloof\.com$`.
- One tag `GA4 – Challenge Club`: GA4 Event, name `{{Event}}`, the variables above as event parameters.
  No tag per challenge, and no new Google tag.

4. Preview on https://ziloof.com/challenges/ after deploying: press Accept, then check each action fires one tag once
   and there is one `page_view`. Publish only when this passes.

### GA4
Admin > Custom definitions > Create custom dimension, **event** scope, name = parameter:
`challenge_id`, `challenge_title`, `challenge_category`, `challenge_type`, `challenge_difficulty`, `entry_type`,
`destination`, `share_method`. Do not register `link_url` (GA4 already has Link URL).
Data stream > Enhanced measurement: keep "browser history events" and outbound clicks **off**.

DebugView: with GTM Preview running, open Admin > DebugView and repeat the actions; check the parameters.

Suggested reports (Explore): views, solution views and shares by `challenge_id`; session source / medium / campaign
against `challenge_solution_view`; a funnel of challenge_view > solution_view > marketplace_click; weekly trend.

## F. Deployment
Netlify publishes the repository root with no build step. Work on a branch, open a pull request, check the Netlify
deploy preview, then merge to `main`. Tracking does not run on preview addresses; add `?analytics_debug=1` there,
press Accept and watch the browser console.
