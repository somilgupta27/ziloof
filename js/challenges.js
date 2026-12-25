// Ziloof Challenge Club: renders /challenges/ from /data/challenges.json.
// Adding a challenge needs no change here. Guide: docs/CHALLENGE_CLUB.md
(function () {
  'use strict';
  var app = document.getElementById('cc-app');
  var zoom = document.getElementById('cc-zoom');
  var data, list = [], byId = {};
  var shown = { key: null };   // what is on screen, and which view events it has already sent
  var filters = { category: '', difficulty: '' };
  var firstRender = true;

  // ---- Data ----
  var REQUIRED = ['id', 'title', 'category', 'publishedDate', 'status', 'challengeImage', 'solutionImage'];

  function prepare(json) {
    data = json;
    var seen = {};
    list = (json.challenges || []).map(function (raw) {
      return Object.assign({}, json.defaults, (json.categories || {})[raw.category], raw);
    }).filter(function (c) {
      var missing = REQUIRED.filter(function (k) { return !c[k]; });
      if (missing.length || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.id || '') || seen[c.id]) {
        console.warn('[challenges] skipped entry', c.id, missing.length ? 'missing ' + missing.join(', ') : 'bad or duplicate id');
        return false;
      }
      seen[c.id] = true;
      return c.status === 'published';
    });
    // Featured first, then any manual sortOrder, then newest
    var order = function (c) { return typeof c.sortOrder === 'number' ? c.sortOrder : Infinity; };
    list.sort(function (a, b) {
      return (!!b.featured - !!a.featured) || (order(a) === order(b) ? 0 : order(a) - order(b)) ||
        String(b.publishedDate).localeCompare(String(a.publishedDate));
    });
    list.forEach(function (c) { byId[c.id] = c; });
  }

  // ---- Helpers ----
  function h(tag, attrs) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (attrs[k] === undefined || attrs[k] === false) return;
      el.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    });
    Array.prototype.slice.call(arguments, 2).forEach(function add(child) {
      if (Array.isArray(child)) child.forEach(add);
      else if (child) el.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    });
    return el;
  }
  function many(v) { return v ? [].concat(v) : []; }
  function label(c) { return c.categoryLabel || c.category.replace(/-/g, ' '); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function modified(e) { return e.metaKey || e.ctrlKey || e.shiftKey; }

  // ---- URL: ?view=challenge and #id are the only state; utm_ tags are carried along ----
  function read() {
    var id = location.hash.slice(1);
    try { id = decodeURIComponent(id); } catch (e) {}
    return { id: id, mode: new URLSearchParams(location.search).get('view') === 'challenge' ? 'challenge' : 'solution' };
  }
  function urlFor(id, mode) {
    var q = new URLSearchParams(location.search);
    q.delete('view');
    if (id && mode === 'challenge') q.set('view', 'challenge');
    var s = q.toString();
    return '/challenges/' + (s ? '?' + s : '') + (id ? '#' + id : '');
  }
  function shareUrl(id) { return location.origin + '/challenges/?view=challenge#' + id; }

  function go(id, mode, entry) {
    history.pushState({ entry: entry }, '', urlFor(id, mode));
    render(true);
  }

  // ---- Analytics (consent is handled by analytics.js) ----
  function params(c, entry) {
    return c ? {
      challenge_id: c.id, challenge_title: c.title, challenge_category: c.category,
      challenge_type: c.type, challenge_difficulty: c.difficulty, entry_type: entry || shown.entry
    } : {};
  }
  function track(name, c, extra, entry) {
    var a = window.ziloofAnalytics;
    return a ? a.track(name, Object.assign(params(c, entry), extra)) : false;
  }
  // Sends each view event once per selection. Runs again when consent is given.
  function flush() {
    if (!shown.key) return;
    var c = byId[shown.id];
    if (shown.hub && !shown.sentHub) shown.sentHub = track('challenge_hub_view', null);
    if (c) {
      if (!shown.sentView) shown.sentView = track('challenge_view', c);
      if (shown.solutionVisible && !shown.sentSolution) shown.sentSolution = track('challenge_solution_view', c);
    }
  }
  document.addEventListener('ziloof:consent', flush);

  // Challenge details are added to marketplace_click and other shared events
  function connect() {
    if (window.ziloofAnalytics) window.ziloofAnalytics.context = function () {
      var c = byId[shown.id];
      return c ? Object.assign(params(c), { product_id: c.productReference }) : {};
    };
  }

  // ---- Pieces ----
  function picture(src, alt, opts) {
    opts = opts || {};
    var box = h('div', { 'class': 'cc-pic' });
    var img = h('img', { alt: alt || '', decoding: 'async', loading: opts.lazy ? 'lazy' : undefined, fetchpriority: opts.eager ? 'high' : undefined });
    img.addEventListener('error', function () {
      box.textContent = '';
      box.classList.add('cc-broken');
      box.appendChild(h('p', {}, 'This picture could not load.'));
      if (!opts.thumb) box.appendChild(action('Try again', function () { box.replaceWith(picture(src, alt, opts)); }));
    });
    if (opts.onLoad) img.addEventListener('load', function () { opts.onLoad(img); });
    img.src = src;
    if (opts.thumb) box.appendChild(img);
    else {
      var open = h('button', { type: 'button', 'class': 'cc-enlarge', 'aria-label': 'Enlarge image: ' + (alt || '') }, img);
      open.addEventListener('click', function () {
        var big = zoom.querySelector('img');
        big.src = src; big.alt = alt || '';
        zoom.classList.remove('cc-actual');
        if (zoom.showModal) zoom.showModal(); else window.open(src, '_blank', 'noopener');
      });
      box.appendChild(open);
      box.appendChild(h('p', { 'class': 'cc-hint' }, 'Tap the picture to enlarge'));
    }
    return box;
  }
  zoom.querySelector('img').addEventListener('click', function () { zoom.classList.toggle('cc-actual'); });

  function watchSolution(img, key) {
    var seen = function () { if (shown.key === key) { shown.solutionVisible = true; flush(); } };
    if (!('IntersectionObserver' in window)) return seen();
    var io = new IntersectionObserver(function (entries) {
      if (!entries.some(function (x) { return x.isIntersecting && x.intersectionRatio >= 0.3; })) return;
      io.disconnect();
      seen();
    }, { threshold: 0.3 });
    io.observe(img);
  }

  function action(text, fn, cls) {
    var b = h('button', { type: 'button', 'class': cls || 'cc-btn2' }, text);
    b.addEventListener('click', fn);
    return b;
  }

  function shareButton(c) {
    var note = h('p', { 'class': 'cc-note', role: 'status' });
    var btn = action('Share challenge', function () {
      var url = shareUrl(c.id);
      var manual = function () {
        note.textContent = 'Copy this link: ';
        var field = h('input', { readonly: true, value: url, 'aria-label': 'Challenge link' });
        note.appendChild(field); field.select();
      };
      var copy = function () {
        if (!navigator.clipboard) return manual();
        navigator.clipboard.writeText(url).then(function () {
          note.textContent = 'Link copied. It opens the puzzle without the answer.';
          track('challenge_share', c, { share_method: 'copy_link' });
        }, manual);
      };
      if (!navigator.share) return copy();
      navigator.share({ title: c.title, text: 'Can you solve this? ' + c.title, url: url }).then(
        function () { track('challenge_share', c, { share_method: 'native' }); },
        function (err) { if (!err || err.name !== 'AbortError') copy(); });
    });
    return [btn, note];
  }

  function card(c, entry) {
    var choose = function (mode) {
      return function (e) {
        if (modified(e)) return;
        e.preventDefault();
        if (shown.id) track('challenge_next_click', c, {}, entry);
        if (mode === 'solution') track('challenge_solution_click', c, {}, entry);
        go(c.id, mode, entry);
      };
    };
    var view = h('a', { 'class': 'cc-btn', href: urlFor(c.id, 'challenge') }, 'View Challenge');
    var reveal = h('a', { 'class': 'cc-btn2', href: urlFor(c.id, 'solution') }, 'Reveal Solution');
    view.addEventListener('click', choose('challenge'));
    reveal.addEventListener('click', choose('solution'));
    return h('li', { 'class': 'cc-card' },
      picture(c.thumbnail || many(c.challengeImage)[0], c.challengeAlt, { thumb: true, lazy: true }),
      h('div', { 'class': 'cc-card-body' },
        h('p', { 'class': 'cc-tags' }, label(c) + (c.difficulty ? ' · ' + cap(c.difficulty) : '')),
        h('h3', {}, c.title),
        c.description && h('p', {}, c.description),
        h('div', { 'class': 'cc-actions' }, view, reveal)));
  }

  function gallery() {
    var section = h('section', { 'class': 'cc-wrap cc-section', 'aria-labelledby': 'cc-gallery' },
      h('h2', { id: 'cc-gallery', tabindex: '-1' }, 'More ways to challenge your tevar.'));
    if (!list.length) {
      section.appendChild(h('p', { 'class': 'cc-status' }, 'The first challenge is on its way. Check back soon.'));
      return section;
    }
    var grid = h('ul', { 'class': 'cc-grid' });
    var draw = function () {
      grid.textContent = '';
      var found = list.filter(function (c) {
        return (!filters.category || c.category === filters.category) && (!filters.difficulty || c.difficulty === filters.difficulty);
      });
      found.forEach(function (c) { grid.appendChild(card(c, 'gallery')); });
      if (!found.length) grid.appendChild(h('li', { 'class': 'cc-status' }, 'No challenges match these filters yet.'));
    };
    ['category', 'difficulty'].forEach(function (key) {
      var values = list.map(function (c) { return c[key]; }).filter(function (v, i, all) { return v && all.indexOf(v) === i; });
      if (values.length < 2) { filters[key] = ''; return; }
      var row = h('div', { 'class': 'cc-filters', role: 'group', 'aria-label': 'Filter by ' + key });
      [''].concat(values).forEach(function (v) {
        var name = !v ? (key === 'category' ? 'All categories' : 'Any level') :
          key === 'category' ? label(list.filter(function (c) { return c.category === v; })[0]) : cap(v);
        var chip = action(name, function () {
          filters[key] = v;
          row.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === chip)); });
          draw();
        }, 'cc-chip');
        chip.setAttribute('aria-pressed', String(filters[key] === v));
        row.appendChild(chip);
      });
      section.appendChild(row);
    });
    draw();
    section.appendChild(grid);
    return section;
  }

  function productSection(c) {
    var p = (data.products || {})[c.productReference];
    if (!p) return null;
    var cta = c.cta || {};
    var out = function (text, href, event, destination, cls) {
      var a = h('a', { 'class': cls, href: href, target: '_blank', rel: 'noopener noreferrer', 'data-unverified-listing': true }, text);
      a.addEventListener('click', function () { track(event, c, { destination: destination, link_url: href, product_id: c.productReference }); });
      return a;
    };
    return h('section', { 'class': 'cc-product', 'data-cta-location': 'challenge_products', 'aria-labelledby': 'cc-product' },
      h('div', { 'class': 'cc-wrap cc-product-in' },
        h('img', { src: p.image, alt: p.name + ' bottle', width: '600', height: '900', loading: 'lazy', decoding: 'async' }),
        h('div', {},
          h('h2', { id: 'cc-product' }, c.productHeadline || 'Now discover Ziloof.'),
          p.intro && h('p', {}, p.intro),
          p.tagline && h('p', { 'class': 'cc-tagline' }, p.tagline),
          h('div', { 'class': 'cc-actions' },
            cta.showHomepage !== false && h('a', { 'class': 'cc-btn', href: '/', 'data-home': true }, 'Explore Ziloof'),
            cta.showAmazon !== false && p.amazon && out('Shop on Amazon', p.amazon, 'challenge_amazon_click', 'amazon', 'cc-btn'),
            cta.showBlinkit !== false && p.blinkit && out('Find us on Blinkit', p.blinkit, 'challenge_blinkit_click', 'blinkit', 'cc-btn2')))));
  }

  function detail(c, mode, key) {
    var solved = mode === 'solution';
    var wrap = h('article', { 'class': 'cc-wrap cc-detail', 'data-cta-location': 'challenge_solution' },
      h('h2', { id: 'cc-heading', tabindex: '-1' }, c.title),
      solved && h('h3', {}, c.solutionLead || 'Here is the answer.'));
    var others = c.relatedIds ? c.relatedIds.map(function (id) { return byId[id]; }).filter(Boolean)
      : list.filter(function (o) { return o !== c; });

    if (solved) {
      many(c.solutionImage).forEach(function (src, i) {
        wrap.appendChild(picture(src, c.solutionAlt, { eager: i === 0, onLoad: function (img) { watchSolution(img, key); } }));
      });
      wrap.appendChild(h('p', { 'class': 'cc-success' }, [c.solutionHeading, c.solutionMessage].filter(Boolean).join(' ')));
      if (c.solutionNote) wrap.appendChild(h('p', {}, c.solutionNote));
      many(c.explanation).forEach(function (t) { wrap.appendChild(h('p', {}, t)); });
    } else {
      if (c.description) wrap.appendChild(h('p', {}, c.description));
      many(c.challengeImage).forEach(function (src, i) { wrap.appendChild(picture(src, c.challengeAlt, { eager: i === 0 })); });
    }

    var actions = h('div', { 'class': 'cc-actions' });
    if (solved) actions.appendChild(action('View original challenge', function () { go(c.id, 'challenge', shown.entry); }));
    else actions.appendChild(action('Reveal Solution', function () {
      track('challenge_solution_click', c);
      go(c.id, 'solution', shown.entry);
    }, 'cc-btn'));
    shareButton(c).forEach(function (el) { actions.appendChild(el); });
    if (others.length) actions.appendChild(action('Explore more challenges', function () {
      var more = document.getElementById('cc-more');
      more.scrollIntoView({ block: 'start' }); more.focus({ preventScroll: true });
    }));
    actions.appendChild(action('Back to Challenge Club', function () { go('', 'solution', 'gallery'); }));
    wrap.appendChild(actions);

    var nodes = [wrap];
    if (solved) nodes.push(productSection(c));
    if (others.length) nodes.push(h('section', { 'class': 'cc-wrap cc-section', 'aria-labelledby': 'cc-more' },
      h('h2', { id: 'cc-more', tabindex: '-1' }, 'Try another challenge'),
      h('ul', { 'class': 'cc-grid' }, others.slice(0, 3).map(function (o) { return card(o, 'related_challenge'); }))));
    return nodes;
  }

  // ---- Router ----
  function render(moved) {
    var at = read(), key = at.id ? at.id + '|' + at.mode : 'hub';
    if (key === shown.key) return;
    var c = byId.hasOwnProperty(at.id) ? byId[at.id] : null;
    var same = !!c && shown.id === at.id; // switching between puzzle and solution of one challenge
    var state = history.state || {};
    var entry = state.entry || (at.mode === 'challenge' ? 'direct_challenge' : 'direct_solution');
    shown = { key: key, id: c ? c.id : null, hub: !at.id, entry: entry, sentView: same && shown.sentView,
      sentSolution: same && shown.sentSolution };

    if (zoom.open) zoom.close();
    app.textContent = '';
    if (c) detail(c, at.mode, key).forEach(function (n) { if (n) app.appendChild(n); });
    else {
      if (at.id) app.appendChild(h('div', { 'class': 'cc-wrap cc-missing', role: 'alert' },
        h('h2', { id: 'cc-heading', tabindex: '-1' }, 'We couldn’t find that challenge.'),
        h('p', {}, list.length ? 'The link may be incomplete, or the challenge is no longer available. Pick another one below.'
          : 'The link may be incomplete, or the challenge is not available yet.')));
      app.appendChild(gallery());
    }
    app.setAttribute('aria-busy', 'false');
    document.title = (c ? c.title + (at.mode === 'solution' ? ': solution' : '') + ' | ' : '') + 'The Ziloof Challenge Club';
    flush();

    // Bring a linked or newly chosen challenge into view and move focus to it
    var target = document.getElementById('cc-heading');
    if (target) {
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
      target.focus({ preventScroll: true });
    } else if (moved || !firstRender) window.scrollTo({ top: 0, behavior: 'instant' });
    firstRender = false;
  }

  // Homepage and Challenge Club links in the header, footer and product section
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (!a) return;
    if (a.hasAttribute('data-home')) track('challenge_homepage_click', byId[shown.id], { destination: 'homepage' });
    else if (a.hasAttribute('data-hub') && data && !modified(e)) { e.preventDefault(); go('', 'solution', 'gallery'); }
  });

  fetch('/data/challenges.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (json) {
      prepare(json);
      connect();
      history.scrollRestoration = 'manual';
      window.addEventListener('popstate', function () { render(); });
      window.addEventListener('hashchange', function () { render(); });
      render();
    })
    .catch(function (err) {
      console.error('[challenges]', err);
      app.textContent = '';
      app.setAttribute('aria-busy', 'false');
      app.appendChild(h('div', { 'class': 'cc-status', role: 'alert' },
        h('p', {}, 'The challenges could not load. Please check your connection.'),
        action('Try again', function () { location.reload(); }, 'cc-btn')));
    });
})();
