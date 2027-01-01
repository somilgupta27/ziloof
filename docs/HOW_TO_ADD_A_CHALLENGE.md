# How to Add a New Ziloof Challenge

## Before you start
The repository is public and everything in it can be downloaded, including drafts.
Commit a solution only when you are happy for it to be seen.

## Steps
1. **Choose an ID**, for example `sarson-singh-02`. Lower case and hyphens. Never change it after sharing.
2. **Add the pictures** in `images/challenges/sarson-singh-02/`: `challenge.webp` and `solution.webp`.
   Same size and shape, no cropping, about 1080-1600 px wide, WebP quality 85 or higher (squoosh.app does this).
3. **Add one entry** to the `challenges` list in `data/challenges.json`:

```json
{
  "id": "sarson-singh-02",
  "status": "published",
  "title": "Find Sarson Singh: round two",
  "description": "He has found a new hiding place.",
  "category": "find-sarson-singh",
  "difficulty": "medium",
  "publishedDate": "2027-01-08",
  "challengeImage": "/images/challenges/sarson-singh-02/challenge.webp",
  "solutionImage": "/images/challenges/sarson-singh-02/solution.webp",
  "imageWidth": 1122,
  "imageHeight": 1402,
  "challengeAlt": "Find Sarson Singh hidden among yellow mustard seeds",
  "solutionAlt": "Sarson Singh's hiding place highlighted by a red circle",
  "solutionFocus": { "x": 0.5, "y": 0.5, "zoom": 4.5 },
  "solution": { "description": "Sarson Singh was hiding near the middle." }
}
```

The `find-sarson-singh` category already supplies the headlines, poll and share text.

4. **Set the close-up.** `x` is the hiding place's distance from the left edge divided by the picture width;
   `y` is its distance from the top divided by the height. Change the sample `0.5` values.
   `zoom`: larger is closer. `imageWidth` / `imageHeight` are the picture's real pixel size.
5. **Check:** `python3 tools/check_challenges.py`
6. **Commit and deploy:** branch, pull request, look at the Netlify preview, merge to `main`.
7. **Share:**
   - Puzzle: `https://ziloof.com/challenges/?view=challenge#sarson-singh-02`
   - Answer: `https://ziloof.com/challenges/#sarson-singh-02`

No template, CSS or JavaScript change is needed.

## Settings
An entry overrides its category, and the category overrides `defaults`.
Required: `id`, `title`, `category`, `publishedDate`, `status`, something to solve (`challengeImage` or `question`)
and an answer (`solutionImage` or `solution.description`).

| Setting | Use |
|---|---|
| `status` | `published` or `draft` (hidden, but not secret) |
| `eyebrow`, `headline`, `subtitle`, `puzzleHeadline`, `puzzleSubtitle` | Page wording |
| `solution.title`, `solution.description`, `explanation` | Answer card |
| `solutionFocus` | Close-up; leave out to have none |
| `poll` | `question` and `options` (`id`, `label`, `feedback`); `"enabled": false` hides it |
| `sharing` | `text`; `"enabled": false` hides the button |
| `featuredProduct` | A key in `products`; `""` hides the card |
| `featured`, `sortOrder`, `relatedIds`, `thumbnail` | Order, related picks, directory picture |

`products` holds each card's picture, headline, description, statement, Amazon and Blinkit addresses.
The product wording mentions Sarson Singh: add a second product entry for challenges that are not about him.

A replaced picture needs a new file name (`solution-v2.webp`), because images are cached for a year.
After editing `js/challenges.js` or `css/challenges.css`, raise the `?v=` number in `challenges/index.html`.

## Choice puzzles (odd one out, guess the spice, three ingredients one dish, kitchen sound, regional cuisine)
Set `"format": "choice"`. Copy the `odd-ingredient-01` entry and its category in `data/challenges.json`.
No code change is needed.

1. Add pictures (square, about 640 px, WebP) in `assets/challenges/<id>/`.
2. Add one entry with `"status": "draft"`: a new `id`, `challengeNumber`, `title`, `titleHi`, `publishedDate`.
3. Fill `options` (`id` A-D, `value` for analytics, `name`, `nameHi`, `image`, `alt`) and set `answer` to one `id`.
4. Fill `solution` (`title`, `titleHi`, `description`, `descriptionHi`) and `sharing` (`text`, `campaign`).
   The share text must not give the answer away.
5. Optional: `question`, `challengeImage` (with `challengeAlt`), `audio` (a sound file), `video` (`src`, `poster`),
   `relatedIds`, `thumbnail`, `shopProduct`, `messages`, `analytics`.
6. Set `"status": "published"` and run `python3 tools/check_challenges.py`.

Visitors always see the unsolved puzzle first, from `#id` or `?view=challenge#id`.
Use a category per puzzle kind and change its `type` (for example `guess_the_spice`) so reports can tell them apart.
A puzzle with three clue ingredients uses `question` or `challengeImage` for the clues and `options` for the dishes.

## Challenge #02 media
`python3 tools/prepare_challenge_images.py "Four Walnut Bowls of Whole Spices.png"` remakes the pictures.
The video is `challenge.mp4` with `video-poster.webp` in the same folder. Give a replaced file a new name.

## Other types
Picture puzzles, spot-the-difference and written riddles use the original format above.

## Social links
`?` parts always come before `#`. For the puzzle, start with `view=challenge&`.

- Facebook: `https://ziloof.com/challenges/?view=challenge&utm_source=facebook&utm_medium=social&utm_campaign=sarson_singh_01#sarson-singh-01`
- Instagram: `https://ziloof.com/challenges/?view=challenge&utm_source=instagram&utm_medium=social&utm_campaign=sarson_singh_01#sarson-singh-01`
- WhatsApp: `https://ziloof.com/challenges/?view=challenge&utm_source=whatsapp&utm_medium=social&utm_campaign=sarson_singh_01#sarson-singh-01`
- To reveal the answer instead, remove `view=challenge&`.
- For an advert, use `utm_medium=paid_social` and add `&utm_content=creative_01`.

The Share button makes its own puzzle link with `utm_source=challenge_share&utm_medium=referral`.
Use these tags only on links coming into the site, never between your own pages.
Every link shows the same preview picture, which gives no answer away.
