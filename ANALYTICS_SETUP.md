# Ziloof analytics setup

Status: built and tested locally. Not committed, deployed or verified in Google accounts.
This file is published with the site (the whole repo is), so keep secrets out of it.

## Architecture
- One module, `js/analytics.js`: consent banner, GTM loader, events.
- Container: **GTM-WBH3M2NK** (only one). GA4 is configured inside GTM. No GA4 script on the site.
- Canonical site: https://ziloof.com. Tracking runs only on `ziloof.com` and `www.ziloof.com`.
- No Netlify environment variables: the site has no build step. The IDs are public values.
- Loader: Google's install snippet (dataLayer, `gtag('js', ...)`, `gtm.js`), injected only after consent.
  No `noscript` iframe, because it cannot respect consent.

## Adding a page
Put `<script src="/js/analytics.js?v=3" defer></script>` in `<head>`. Include `.footer-nav` with a `/privacy` link; Cookie settings is added by script.
Raise `?v=` on any script you change, because `/js` is cached for a day.
Add `data-unverified-listing` to a product link whose destination is not confirmed: no product details are sent for it.
Markup the module reads:

| Attribute | Effect |
|---|---|
| `data-product-group`, `data-variant`, `data-size`, `data-pack`, `data-sku`, `data-price` | Product details (put on the product card or product page block) |
| `data-item-list="name"` | Sends `view_item_list`; clicks in its cards send `select_item` |
| `data-view-item` | On a product page block: sends `view_item` |
| `data-view-event="name"` | Sends the event once when half visible |
| `data-event="name"` | Sends the event on click |
| `data-cta-location="name"` | Location reported for clicks inside |
| `details.sp-faq` or `details[data-faq]` | Sends `faq_expand` |

Product details come from this markup, so there is no separate analytics catalogue.
Marketplace, WhatsApp and social links are detected by their address.

## Events
`page_view` is sent by the GA4 Google tag, not by the site.

| Event | When | Parameters |
|---|---|---|
| single_press_section_view | Section text half visible, once | cta_location |
| single_press_learn_more | Educational CTA | cta_location |
| explore_products | Buy Now / Explore buttons | cta_location |
| view_item_list | Product cards visible | ecommerce.items |
| select_item | Link in a product card | product fields, ecommerce.items |
| view_item | Product page (none yet) | ecommerce.items |
| marketplace_click | Amazon, Meesho, Blinkit, Flipkart link | marketplace, product fields, cta_location |
| whatsapp_click | WhatsApp link | product fields, cta_location |
| faq_expand | FAQ opened | question (site text) |
| social_click | Facebook, Instagram, YouTube | social_network |
| generate_lead | Contact form accepted by Formspree | form_name |

Product fields: product_type, product_variant, bottle_size, pack_quantity, sku, product_group_id.
They are sent only where the page or a verified link identifies the product. No Amazon or Blinkit link carries any.
CTA locations: homepage_hero, header_buy_now, header, single_press_section, educational_page, product_card, buy_now_section, why_ziloof_section, contact_form, footer, other.
Challenge Club events and parameters (`/challenges/`): see `docs/CHALLENGE_CLUB_GTM_GA4.md`.
Seasonal greetings (`seasonal_celebration_view`, `seasonal_celebration_dismiss`): see `assets/celebrations/README.md`.

Reserved for later: product_details, sticky_buy_bar. No price is sent because the site shows none.

## Homepage shopping events (added 31 Dec 2026)
No new event names. Every event now carries `page_type` (home, education, privacy, challenge, other).

| Action | Event | cta_location |
|---|---|---|
| Hero Buy Now | explore_products | homepage_hero |
| "Discover why we press only once" | single_press_learn_more | homepage_hero |
| Range section seen | view_item_list | |
| Range card button | select_item (black also sends whatsapp_click, as it opens WhatsApp) | product_range |
| Instagram and other social icons | social_click (`social_network`) | header, mobile_menu, contact, footer |

In GA4 add `page_type` as an event-scoped custom dimension. Do not mark social_click or select_item as key events.

## Consent and privacy
- Basic opt-in: nothing is requested from Google Analytics or Tag Manager before Accept.
- Consent Mode v2: all four types default to denied; only analytics_storage is granted. Ad consent stays denied.
- Reject or withdraw: stored in the browser; withdrawing deletes `_ga` cookies and reloads the page.
- Events before consent are dropped, not replayed.
- On every page load, before any Google code can exist, the script cleans the address bar and `document.referrer`:
  only utm_ tags with plain values are kept (no email addresses, symbols or runs of 7+ digits), unknown #fragments are
  removed, and outside referrers are cut to their origin. Real page anchors stay. Ad click IDs (gclid etc.) are removed.
  Limit: a person's name typed as a campaign value cannot be detected, so never put personal data in campaign links.
- Link addresses, WhatsApp text and form fields are never sent.
- `privacy.html` is a draft for the owner to approve.

## Set up GTM
The owner's base tag `GA4 – Google Tag` (type Google Analytics, trigger Initialization – All Pages) is saved in the
workspace, not published. **Keep it. Add no other base tag.** The site's `gtag('js')` call has no `config`, and the code loads
GTM only on the live hostnames after consent, so the tag needs no hostname trigger.

### 1. Check the existing tag
- Its Measurement ID is the intended property (note it).
- Sending a page view on load is on, so each page is counted once.
- No change to the tag is needed for privacy: the site cleans the address before GTM loads. Setting
  `page_location` and `page_referrer` on it to the imported variables is an optional second safeguard.

### 2. Import (not yet import-tested)
1. Admin > Export container, as a backup.
2. Admin > Import container > `gtm/ziloof-gtm-import.json` > **your current workspace** (so the existing tag stays) > **Merge** > **Rename conflicting**. Never Overwrite.
3. The preview of changes should show 7 tags, 7 triggers and 28 variables added, nothing modified or deleted.
4. Variables > `CONST – GA4 Measurement ID`: enter the same ID as the base tag.
5. The seven event tags arrive paused. Unpause them.

| Tag (GA4 event, name `{{Event}}`) | Custom Event trigger | Events |
|---|---|---|
| GA4 – Marketplace Click | CE – Marketplace Click | marketplace_click |
| GA4 – WhatsApp Click | CE – WhatsApp Click | whatsapp_click |
| GA4 – Product Events (ecommerce from Data Layer) | CE – Product Events | view_item_list, select_item, view_item |
| GA4 – Single Pressing Engagement | CE – Single Pressing Engagement | single_press_section_view, single_press_learn_more |
| GA4 – Site Engagement | CE – Site Engagement | explore_products, faq_expand, social_click, generate_lead |

Variables: `DLV – <name>` for each parameter, plus the constant. Built-ins: Event, Page Hostname.
Triggers only match on `ziloof.com` and `www.ziloof.com`.

### 3. Consent
The site sets Consent Mode v2. In Admin > Container settings, enable consent overview. Each GA4 tag should list built-in
`analytics_storage` checks. Add no extra consent requirement and no consent-setting tag.

### 4. Validate, then publish
Preview needs the site code live on ziloof.com. After deploying: Preview, press Accept, confirm the base tag fires once,
each event fires its own tag once, and DebugView shows one page_view per page. Publish the container only when this passes.

## Set up GA4
1. Property: currency INR, time zone India. Web stream URL https://ziloof.com.
2. Enhanced measurement: keep page views and scrolls. Turn **off** outbound clicks (they would record the WhatsApp message text and duplicate our events), form interactions, site search, and under page views "browser history events".
3. Admin > Data retention: 14 months.
4. Custom definitions (event scope): marketplace, cta_location, product_variant, bottle_size, sku, product_group_id, social_network, question, form_name, product_type. Custom metric or dimension: pack_quantity.
5. Key events: marketplace_click, whatsapp_click, generate_lead (purchase later). They appear after data arrives, or create them by name.
6. Search Console: verify the domain by DNS, then GA4 Admin > Product links > Search Console.
7. Keep Google signals and ads features off.

## Testing
- Before release, on a preview or local server: add `?analytics_debug=1`, press Accept, watch the browser console. Nothing is sent to Google.
- After release: GTM Preview (Tag Assistant) on https://ziloof.com, press Accept, then GA4 Admin > DebugView and Reports > Realtime.
- Marketplace check: click each buy link; confirm marketplace, cta_location and, for Meesho and product cards, sku.

## Future Shopify events
add_to_cart, remove_from_cart, view_cart, begin_checkout, add_shipping_info, add_payment_info, purchase. None are active.
Checkout runs on Shopify, so choose one purchase source (Shopify's Google integration or GTM pixel), never both.
purchase needs a real transaction_id, value and currency INR. `track()` would need those fields added.

## Test results, 23 Dec 2026
Local browser checks with Google requests intercepted and a stand-in for gtm.js: 33 analytics/consent/layout checks,
32 correction checks (D1 to D5, URL cleaning, stale values, withdrawal, footer links, sitemap), 7 regression checks.
Not tested: live GTM/GA4, Tag Assistant, DebugView, GTM import, Netlify deploy preview, PageSpeed.

## Troubleshooting
- No data: check Accept was pressed, you are on ziloof.com, tags are unpaused and the container is published.
- Double page views: check browser history events are off and there is only one base Analytics tag.
- Old script: `/js` is cached for one day; raise the `?v=` number.

## Rollback
- Fast: pause the tags in GTM and publish.
- Site: restore the previous deploy in Netlify, or `git revert` the release commit.
