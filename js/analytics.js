// Ziloof analytics: consent banner, Google Tag Manager loader and event tracking.
// Every page needs only: <script src="/js/analytics.js?v=7" defer></script>
// Setup, event list and testing: ANALYTICS_SETUP.md
(function () {
  'use strict';
  if (window.ziloofAnalytics) return;

  var GTM_ID = 'GTM-WBH3M2NK';
  var LIVE_HOSTS = ['ziloof.com', 'www.ziloof.com'];
  var KEY = 'ziloof-analytics-consent'; // 'granted' or 'denied'
  var PARAMS = ['marketplace', 'product_type', 'product_variant', 'bottle_size', 'pack_quantity', 'sku',
    'product_group_id', 'cta_location', 'social_network', 'question', 'form_name',
    'challenge_id', 'challenge_title', 'challenge_type', 'challenge_mode', 'page_section', 'poll_response',
    'share_method', 'share_target', 'destination', 'product_id',
    'celebration_id', 'celebration_theme', 'dismiss_method', 'page_type',
    'challenge_number', 'selected_option', 'selected_ingredient', 'is_correct', 'reveal_method',
    'time_to_reveal_seconds', 'next_challenge_id', 'placement'];

  var PAGE_TYPES = { '': 'home', 'why-single-pressed-mustard-oil': 'education', privacy: 'privacy', challenges: 'challenge' };
  var pageType = PAGE_TYPES[location.pathname.split('/')[1].replace(/\.html$/, '').replace(/^index$/, '')] || 'other';

  var isLive = LIVE_HOSTS.indexOf(location.hostname) !== -1;
  var debug = !isLive && /[?&]analytics_debug=1\b/.test(location.search);
  var previewing = /[?&]celebration_preview=/.test(location.search); // celebration previews are never measured
  var loaded = false;
  var consent = null;
  try { consent = localStorage.getItem(KEY); } catch (e) {}

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  // ---- URL sanitising ----
  // Only utm_ tags with plain values survive: no email addresses, long numbers (phones) or free symbols.
  // A name typed as a campaign value cannot be detected.
  function safeValue(v) {
    return /^[A-Za-z0-9_.~ -]{1,80}$/.test(v) && !/\d{7,}/.test(v.replace(/[ _.~-]/g, ''));
  }
  function safeQuery(search) {
    var keep = new URLSearchParams();
    new URLSearchParams(search).forEach(function (v, k) {
      if (/^utm_(source|medium|campaign|term|content|id)$/.test(k) && safeValue(v)) keep.append(k, v);
      if (k === 'view' && v === 'challenge') keep.append(k, v); // Challenge Club puzzle-only links
      if (k === 'celebration_preview' && /^[a-z0-9_-]{1,60}$/.test(v)) keep.append(k, v);
    });
    var q = keep.toString();
    return q ? '?' + q : '';
  }
  function safePath(path) {
    var p = path;
    try { p = decodeURIComponent(path); } catch (e) { return '/'; }
    return /@|\d{7,}/.test(p) ? '/' : path;
  }
  function cleanUrl(url) {
    try {
      var u = new URL(url);
      return u.origin + safePath(u.pathname) + safeQuery(u.search);
    } catch (e) { return ''; }
  }

  // Runs on every page load, before any Google code can exist: the address bar and referrer are
  // cleaned, so every tag (including the base GA4 tag) can only read safe values.
  var referrer = '';
  try {
    if (document.referrer) {
      var r = new URL(document.referrer);
      referrer = r.host === location.host ? cleanUrl(document.referrer) : r.origin + '/';
    }
    Object.defineProperty(document, 'referrer', { configurable: true, get: function () { return referrer; } });
  } catch (e) {}
  function cleanAddress() {
    var id = location.hash.slice(1);
    var challenge = document.body && document.body.hasAttribute('data-challenge-page') &&
      /^[a-z0-9-]{1,80}$/.test(id) && !/\d{7,}/.test(id.replace(/-/g, '')); // Challenge Club IDs
    var hash = id && (challenge || document.getElementById(id)) ? location.hash : ''; // keep only real page anchors
    var next = safePath(location.pathname) + safeQuery(location.search) + hash;
    if (next !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', next);
  }
  cleanAddress();
  window.addEventListener('hashchange', cleanAddress);

  function load() {
    if (previewing || loaded || !isLive || consent !== 'granted') return;
    loaded = true;
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
    gtag('consent', 'update', { analytics_storage: 'granted' });
    var page = { page_location: cleanUrl(location.href), page_referrer: referrer };
    gtag('set', page);
    window.dataLayer.push(page);
    gtag('js', new Date());
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_ID;
    document.head.appendChild(s);
  }

  // Events that happen without consent are dropped, never queued.
  function track(name, params, items, listName) {
    if (previewing || consent !== 'granted') return false;
    var data = { event: name, page_type: pageType };
    var page = window.ziloofAnalytics.context ? window.ziloofAnalytics.context() : {};
    PARAMS.forEach(function (p) { if (p !== 'page_type') data[p] = params && params[p] !== undefined ? params[p] : page[p]; });
    window.dataLayer.push({ ecommerce: null }); // never carry items into a later event
    if (items) {
      data.ecommerce = { items: items };
      if (listName) data.ecommerce.item_list_name = listName;
    }
    window.dataLayer.push(data);
    if (debug) console.log('[analytics]', name, JSON.parse(JSON.stringify(data)));
    return true;
  }

  // ---- Product details come from the page's own product markup ----
  function productOf(el) {
    if (el && el.closest('[data-unverified-listing]')) return {};
    var p = el && el.closest('[data-product-group]');
    if (!p) return {};
    var d = p.dataset, out = { product_type: 'mustard_oil', product_group_id: d.productGroup };
    if (d.variant) out.product_variant = d.variant;
    if (d.size) out.bottle_size = d.size;
    if (d.pack) out.pack_quantity = Number(d.pack);
    if (d.sku) out.sku = d.sku;
    return out;
  }

  function itemOf(el) {
    var d = el.dataset, h = el.querySelector('h1, h2, h3');
    var item = { item_id: d.sku || d.productGroup, item_name: h ? h.textContent.trim() : d.sku,
      item_brand: 'Ziloof', item_category: 'Mustard Oil', item_variant: d.variant };
    if (d.price) item.price = Number(d.price); // only if the page states a price (INR)
    return item;
  }

  function locationOf(el) {
    var set = el.closest('[data-cta-location]');
    if (set) return set.getAttribute('data-cta-location');
    if (el.closest('footer')) return 'footer';
    if (el.closest('header')) return el.classList.contains('nav-buy') ? 'header_buy_now' : 'header';
    return 'other';
  }

  var SHOPS = { amazon: /(^|\.)(amzn\.(in|to)|amazon\.in|amazon\.com)$/, meesho: /(^|\.)meesho\.com$/,
    blinkit: /(^|\.)blinkit\.com$/, flipkart: /(^|\.)flipkart\.com$/ };
  var SOCIAL = { facebook: /(^|\.)facebook\.com$/, youtube: /(^|\.)(youtube\.com|youtu\.be)$/, instagram: /(^|\.)instagram\.com$/ };

  function match(map, host) {
    return Object.keys(map).filter(function (k) { return map[k].test(host); })[0];
  }

  function onClick(e) {
    var el = e.target.closest && e.target.closest('a, button');
    if (!el) return;

    if (el.hasAttribute('data-consent')) { setConsent(el.getAttribute('data-consent')); return; }
    if (el.hasAttribute('data-consent-open')) {
      showBanner();
      if (banner.parentNode !== document.body) { banner.scrollIntoView({ block: 'nearest' }); banner.querySelector('button').focus(); }
      return;
    }

    var params = productOf(el);
    params.cta_location = locationOf(el);

    var card = el.closest('[data-product-group]');
    var list = el.closest('[data-item-list]');
    if (card && list && !el.hasAttribute('data-unverified-listing')) track('select_item', params, [itemOf(card)], list.getAttribute('data-item-list'));

    var named = el.getAttribute('data-event');
    if (named) track(named, params);

    if (el.tagName !== 'A') return;
    var url;
    try { url = new URL(el.href, location.href); } catch (err) { return; }
    var shop = match(SHOPS, url.hostname);
    var social = match(SOCIAL, url.hostname);
    // Link URLs and WhatsApp message text are never sent.
    if (/(^|\.)(wa\.me|whatsapp\.com)$/.test(url.hostname)) track('whatsapp_click', params);
    else if (shop) { params.marketplace = shop; track('marketplace_click', params); }
    else if (social) { params.social_network = social; track('social_click', params); }
  }

  // Fires once per page view, when at least `ratio` of the element is on screen.
  // Checked again when consent is granted, so nobody has to scroll away and back.
  var pending = [];
  function onceVisible(el, ratio, fn) {
    if (!('IntersectionObserver' in window)) return;
    var entry = { visible: false, done: false };
    var io = new IntersectionObserver(function (changes) {
      var last = changes[changes.length - 1];
      entry.visible = last.isIntersecting && last.intersectionRatio >= ratio - 0.01;
      entry.run();
    }, { threshold: [0, ratio] });
    entry.run = function () {
      if (!entry.done && entry.visible && fn()) { entry.done = true; io.disconnect(); }
    };
    pending.push(entry);
    io.observe(el);
  }

  function viewItem() {
    var detail = document.querySelector('[data-view-item]'); // future product pages
    if (detail && !viewItem.done) viewItem.done = track('view_item', productOf(detail), [itemOf(detail)]);
  }

  function watch() {
    document.querySelectorAll('[data-view-event]').forEach(function (el) {
      onceVisible(el, 0.5, function () { return track(el.getAttribute('data-view-event'), { cta_location: locationOf(el) }); });
    });
    document.querySelectorAll('[data-item-list]').forEach(function (list) {
      onceVisible(list, 0.25, function () {
        var items = Array.prototype.map.call(list.querySelectorAll('[data-product-group]'), itemOf);
        return track('view_item_list', {}, items, list.getAttribute('data-item-list'));
      });
    });
    document.querySelectorAll('details.sp-faq, details[data-faq]').forEach(function (d) {
      var done = false;
      d.addEventListener('toggle', function () {
        if (d.open && !done) done = track('faq_expand', { question: d.querySelector('summary').textContent.trim(), cta_location: locationOf(d) });
      });
    });
    viewItem();
  }

  // ---- Consent ----
  function save(value) {
    consent = value;
    try { localStorage.setItem(KEY, value); } catch (e) {}
  }

  function deleteGaCookies() {
    var root = location.hostname.split('.').slice(-2).join('.');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!/^(_ga|_gid|_gat|_gcl)/.test(name)) return;
      ['', '; domain=' + location.hostname, '; domain=.' + root].forEach(function (d) {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  }

  function setConsent(value) {
    save(value);
    hideBanner();
    if (value === 'granted') {
      load();
      pending.forEach(function (p) { p.run(); });
      viewItem();
      document.dispatchEvent(new CustomEvent('ziloof:consent'));
      return;
    }
    if (loaded) {
      gtag('consent', 'update', { analytics_storage: 'denied' });
      deleteGaCookies();
      location.reload(); // removes Google's scripts from the page
    } else {
      deleteGaCookies();
    }
  }

  var banner;
  function hideBanner() { if (banner) { banner.remove(); banner = null; } }
  function showBanner() {
    if (banner) return;
    banner = document.createElement('section');
    banner.className = 'consent';
    banner.setAttribute('aria-label', 'Analytics cookies');
    banner.innerHTML = '<p>May we use analytics cookies to see how this site is used? ' +
      '<a href="/privacy">Privacy</a></p><div class="consent-actions">' +
      '<button type="button" data-consent="denied">Reject</button>' +
      '<button type="button" data-consent="granted">Accept</button></div>';
    (document.querySelector('[data-consent-slot]') || document.body).appendChild(banner); // in the page flow where there is a slot
  }

  function addFooterControls() {
    var nav = document.querySelector('.footer-nav');
    if (!nav) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'consent-open';
    btn.setAttribute('data-consent-open', '');
    btn.textContent = 'Cookie settings';
    nav.appendChild(btn);
  }

  window.ziloofAnalytics = { track: track };

  function start() {
    if (previewing) return; // no banner, events or cookie changes during a preview
    if (consent !== 'granted') deleteGaCookies(); // anything written while the last page unloaded
    load();
    addFooterControls();
    if (consent !== 'granted' && consent !== 'denied') showBanner();
    document.addEventListener('click', onClick);
    document.addEventListener('ziloof:lead', function (e) {
      track('generate_lead', { form_name: e.detail && e.detail.form_name, cta_location: 'contact_form' });
    });
    window.addEventListener('storage', function (e) {
      if (e.key === KEY && loaded && e.newValue !== 'granted') location.reload();
    });
    watch();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
