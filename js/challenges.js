// Ziloof Challenge Club: renders /challenges/ from /data/challenges.json.
// Adding a challenge needs no change here. Guide: docs/HOW_TO_ADD_A_CHALLENGE.md
(function () {
  'use strict';
  var app = document.getElementById('cc-app');
  var data, list = [], byId = {};
  var shown = { key: null };   // what is on screen, and which view events it has already sent
  var filters = { category: '', difficulty: '' };
  var votes = {};              // poll answers: id -> { option, sent }

  // ---- Data ----
  var REQUIRED = ['id', 'title', 'category', 'publishedDate', 'status'];
  var NESTED = ['solution', 'poll', 'sharing', 'messages', 'analytics'];

  function merge(a, b) {
    var out = Object.assign({}, a, b);
    NESTED.forEach(function (k) { if ((a || {})[k] || (b || {})[k]) out[k] = Object.assign({}, (a || {})[k], (b || {})[k]); });
    return out;
  }
  function prepare(json) {
    data = json;
    var seen = {};
    list = (json.challenges || []).map(function (raw) {
      return merge(merge(json.defaults, (json.categories || {})[raw.category]), raw);
    }).filter(function (c) {
      var playable = c.format === 'choice'
        ? (c.options || []).length > 1 && c.options.some(function (o) { return o.id === c.answer; }) && c.solution && c.solution.description
        : (c.challengeImage || c.question) && (c.solutionImage || (c.solution && c.solution.description));
      var bad = REQUIRED.some(function (k) { return !c[k]; }) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.id || '') || seen[c.id] || !playable;
      if (bad) { console.warn('[challenges] skipped entry', c.id); return false; }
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
  function action(text, fn, cls) {
    var b = h('button', { type: 'button', 'class': cls || 'cc-btn2' }, text);
    b.addEventListener('click', fn);
    return b;
  }

  // ---- URL: ?view=challenge and #id are the only state; utm_ tags are carried along ----
  function read() {
    var id = location.hash.slice(1);
    try { id = decodeURIComponent(id); } catch (e) {}
    return { id: id, mode: new URLSearchParams(location.search).get('view') === 'challenge' ? 'puzzle' : 'solution' };
  }
  function urlFor(id, mode) {
    var q = new URLSearchParams(location.search);
    q.delete('view');
    if (id && mode === 'puzzle') q.set('view', 'challenge');
    var s = q.toString();
    return '/challenges/' + (s ? '?' + s : '') + (id ? '#' + id : '');
  }
  // Shared links always open the puzzle, tagged as a visitor share. Nothing about the visitor is included.
  function shareUrl(c) {
    var s = c.sharing || {};
    var q = new URLSearchParams();
    if (c.format !== 'choice') q.set('view', 'challenge'); // choice puzzles never open on the answer
    q.set('utm_source', s.source || 'challenge_share');
    q.set('utm_medium', 'referral');
    q.set('utm_campaign', s.campaign || c.id.replace(/-/g, '_'));
    if (s.content) q.set('utm_content', s.content);
    return location.origin + '/challenges/?' + q + '#' + c.id;
  }
  function go(id, mode) {
    history.pushState(null, '', urlFor(id, mode));
    render(true);
  }

  // ---- Analytics (consent is handled by analytics.js). Nothing here draws anything. ----
  function params(c) {
    return c ? { challenge_id: c.id, challenge_title: c.title, challenge_type: c.type, challenge_mode: shown.mode,
      challenge_number: c.challengeNumber, placement: (c.analytics || {}).placement } : {};
  }
  function track(name, section, c, extra) {
    var a = window.ziloofAnalytics;
    return a ? a.track(name, Object.assign(params(c), { page_section: section }, extra)) : false;
  }
  // Sends each view event once per display. Runs again when consent is given.
  function flush() {
    if (!shown.key) return;
    var c = byId[shown.id];
    if (shown.hub && !shown.sentHub) shown.sentHub = track('challenge_directory_view', 'directory');
    if (!c) return;
    if (!shown.sentView) shown.sentView = track('challenge_view', c.format === 'choice' ? 'puzzle' : shown.mode, c);
    if (shown.reveal && !shown.sentSolution) shown.sentSolution = track('challenge_solution_view', 'solution', c, shown.reveal);
    if (shown.solutionVisible && !shown.sentSolution) shown.sentSolution = track('challenge_solution_view', 'solution', c);
  }
  document.addEventListener('ziloof:consent', flush);
  // marketplace_click is sent by analytics.js; this adds the challenge details to it
  function connect() {
    if (window.ziloofAnalytics) window.ziloofAnalytics.context = function () {
      var c = byId[shown.id];
      return c ? Object.assign(params(c), { page_section: 'product', product_id: c.shopProduct || c.featuredProduct }) : {};
    };
  }
  function watchSolution(el, key) {
    var seen = function () { if (shown.key === key) { shown.solutionVisible = true; flush(); } };
    if (!('IntersectionObserver' in window)) return seen();
    var io = new IntersectionObserver(function (entries) {
      if (!entries.some(function (x) { return x.isIntersecting && x.intersectionRatio >= 0.3; })) return;
      io.disconnect();
      seen();
    }, { threshold: 0.3 });
    io.observe(el);
  }

  // ---- Lightbox ----
  var zoom = document.getElementById('cc-zoom');
  var zoomImg = zoom.querySelector('img'), zoomScroll = zoom.querySelector('.cc-zoom-scroll');
  var zoomToggle = zoom.querySelector('[data-zoom-toggle]');
  var opener = null, focusAt = { x: 0.5, y: 0.5 };

  function setZoom(on, at) {
    zoom.classList.toggle('cc-actual', on);
    zoomToggle.setAttribute('aria-pressed', String(on));
    zoomToggle.textContent = on ? 'Fit to screen' : 'Zoom in';
    if (!on) return;
    zoomScroll.scrollLeft = zoomImg.offsetWidth * at.x - zoomScroll.clientWidth / 2;
    zoomScroll.scrollTop = zoomImg.offsetHeight * at.y - zoomScroll.clientHeight / 2;
  }
  function openZoom(src, alt, trigger, focus) {
    if (!zoom.showModal) return window.open(src, '_blank', 'noopener');
    opener = trigger; focusAt = focus || { x: 0.5, y: 0.5 };
    zoomImg.src = src; zoomImg.alt = alt || '';
    setZoom(false);
    document.documentElement.classList.add('cc-locked');
    zoom.showModal();
  }
  zoomToggle.addEventListener('click', function () { setZoom(!zoom.classList.contains('cc-actual'), focusAt); });
  zoomImg.addEventListener('click', function (e) {
    var box = zoomImg.getBoundingClientRect();
    setZoom(!zoom.classList.contains('cc-actual'), { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height });
  });
  zoom.querySelector('[data-zoom-close]').addEventListener('click', function () { zoom.close(); });
  zoom.addEventListener('click', function (e) { if (e.target === zoom || e.target === zoomScroll) zoom.close(); }); // outside the picture
  zoom.addEventListener('close', function () {
    document.documentElement.classList.remove('cc-locked');
    if (opener && opener.isConnected) opener.focus({ preventScroll: true });
  });

  // ---- Pieces ----
  function picture(c, src, alt, opts) {
    opts = opts || {};
    var box = h('div', { 'class': 'cc-pic' });
    var img = h('img', { alt: alt || '', width: c.imageWidth, height: c.imageHeight, decoding: 'async',
      loading: opts.lazy ? 'lazy' : undefined, fetchpriority: opts.eager ? 'high' : undefined });
    img.addEventListener('error', function () {
      box.textContent = '';
      box.classList.add('cc-broken');
      box.appendChild(h('p', {}, 'This picture could not load.'));
      if (!opts.thumb) box.appendChild(action('Try again', function () { box.replaceWith(picture(c, src, alt, opts)); }));
    });
    if (opts.onLoad) img.addEventListener('load', function () { opts.onLoad(img); });
    img.src = src;
    if (opts.thumb) box.appendChild(img);
    else {
      var open = h('button', { type: 'button', 'class': 'cc-enlarge', 'aria-label': 'Enlarge image: ' + (alt || '') }, img);
      open.addEventListener('click', function () {
        if (opts.solution) track('challenge_image_zoom', 'solution', c);
        openZoom(src, alt, open, opts.solution ? c.solutionFocus : null);
      });
      box.appendChild(open);
      box.appendChild(h('p', { 'class': 'cc-hint' }, 'Tap to enlarge'));
    }
    return box;
  }

  // Close-up cut from the real solution image with CSS; the artwork is not changed
  function solutionCard(c) {
    var s = c.solution || {}, f = c.solutionFocus, src = many(c.solutionImage)[0];
    var lens = f && src && h('div', { 'class': 'cc-lens' },
      h('img', { src: src, alt: 'Close-up of the answer', decoding: 'async',
        style: 'width:' + (f.zoom || 3) * 100 + '%;transform:translate(' + -f.x * 100 + '%,' + -f.y * 100 + '%)' }));
    if (!lens && !s.title && !s.description) return null;
    return h('div', { 'class': 'cc-solved' }, lens,
      s.title && h('h2', {}, s.title),
      s.description && h('p', {}, s.description),
      many(c.explanation).map(function (t) { return h('p', {}, t); }));
  }

  function poll(c) {
    var p = c.poll;
    if (!p || p.enabled === false || !(p.options || []).length) return null;
    var key = 'ziloof-poll-' + c.id;
    if (!votes[c.id]) { try { votes[c.id] = JSON.parse(localStorage.getItem(key)) || undefined; } catch (e) {} }
    var feedback = h('p', { 'class': 'cc-feedback', role: 'status' });
    var buttons = p.options.map(function (o) {
      var b = action(o.label, function () {
        var last = votes[c.id];
        var sent = !!(last && last.option === o.id && last.sent);
        if (!sent) sent = track('challenge_poll_response', 'poll', c, { poll_response: o.id });
        votes[c.id] = { option: o.id, sent: sent };
        try { localStorage.setItem(key, JSON.stringify(votes[c.id])); } catch (e) {}
        mark(o);
      }, 'cc-option');
      b.setAttribute('data-option', o.id);
      return b;
    });
    function mark(o) {
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-option') === o.id)); });
      feedback.textContent = o.feedback || '';
    }
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    p.options.forEach(function (o) { if (votes[c.id] && votes[c.id].option === o.id) mark(o); });
    return h('section', { 'class': 'cc-poll', 'aria-labelledby': 'cc-poll' },
      h('h2', { id: 'cc-poll' }, p.question), h('div', { 'class': 'cc-options' }, buttons), feedback);
  }

  function shareBlock(c, text, cls) {
    var s = c.sharing || {};
    if (s.enabled === false) return null;
    var note = h('p', { 'class': 'cc-note', role: 'status' });
    var section = function () { return shown.mode === 'puzzle' ? 'puzzle' : 'solution'; };
    var done = function (method) { track('challenge_share', section(), c, { share_method: method, share_target: 'original_challenge' }); };
    var btn = action(text || 'Challenge your friends', function () {
      var url = shareUrl(c);
      track('challenge_share_click', section(), c, { share_target: 'original_challenge' });
      var manual = function () {
        note.textContent = 'Copy this link: ';
        var field = h('input', { readonly: true, value: url, 'aria-label': 'Challenge link' });
        note.appendChild(field); field.select();
      };
      var copy = function () {
        if (!navigator.clipboard) return manual();
        navigator.clipboard.writeText(url).then(function () {
          note.textContent = 'Link copied. It opens the puzzle without the answer.';
          done('copy_link');
        }, manual);
      };
      if (!navigator.share) return copy();
      navigator.share({ title: c.title, text: s.text || 'Can you solve this? ' + c.title, url: url }).then(
        function () { done((c.analytics || {}).shareMethodNative || 'native'); },
        function (err) { if (!err || err.name !== 'AbortError') copy(); });
    }, cls || (shown.mode === 'puzzle' ? 'cc-btn2 cc-full' : 'cc-btn cc-full'));
    return h('div', { 'class': 'cc-share' }, btn, note);
  }

  function productCard(c) {
    var p = (data.products || {})[c.featuredProduct];
    if (!p) return null;
    var shop = function (text, href) {
      return href && h('a', { 'class': 'cc-shop', href: href, target: '_blank', rel: 'noopener noreferrer', 'data-unverified-listing': true }, text);
    };
    return h('section', { 'class': 'cc-wrap cc-product', 'data-cta-location': 'challenge_product_card', 'aria-labelledby': 'cc-product' },
      h('img', { src: p.image, alt: p.name + ' bottle', width: '600', height: '900', loading: 'lazy', decoding: 'async' }),
      h('div', { 'class': 'cc-product-text' },
        h('h2', { id: 'cc-product' }, p.headline),
        many(p.description).map(function (t) { return h('p', {}, t); }),
        p.statement && h('p', { 'class': 'cc-statement' }, p.statement)),
      h('div', { 'class': 'cc-ctas' },
        h('a', { 'class': 'cc-btn', href: '/', 'data-explore': 'product_card' }, 'Discover Ziloof'),
        h('div', { 'class': 'cc-shops' }, shop('Shop on Amazon', p.amazon), shop('Find on Blinkit', p.blinkit))));
  }

  // Directory and related cards show the puzzle only, never the solution
  function card(c) {
    var choose = function (mode) {
      return function (e) { nextClick(c); if (modified(e)) return; e.preventDefault(); go(c.id, mode); };
    };
    var view = h('a', { 'class': 'cc-btn', href: urlFor(c.id, 'puzzle') }, 'View Challenge');
    var reveal = h('a', { 'class': 'cc-btn2', href: urlFor(c.id, 'solution') }, 'Reveal Solution');
    view.addEventListener('click', choose('puzzle'));
    reveal.addEventListener('click', choose('solution'));
    var thumb = c.thumbnail || many(c.challengeImage)[0];
    return h('li', { 'class': 'cc-card' },
      thumb && picture(c, thumb, c.challengeAlt, { thumb: true, lazy: true }),
      h('div', { 'class': 'cc-card-body' },
        h('p', { 'class': 'cc-eyebrow' }, label(c) + (c.difficulty ? ' · ' + cap(c.difficulty) : '')),
        h('h3', {}, c.title),
        c.titleHi && h('p', { lang: 'hi', 'class': 'cc-hi' }, c.titleHi),
        c.description && h('p', {}, c.description),
        h('div', { 'class': 'cc-row' }, view, c.format !== 'choice' && reveal)));
  }

  function directory(level) {
    var section = h('section', { 'class': 'cc-wrap cc-wide cc-directory' },
      h(level, { 'class': 'cc-title', tabindex: '-1' }, 'More ways to challenge your tevar.'));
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
      found.forEach(function (c) { grid.appendChild(card(c)); });
      if (!found.length) grid.appendChild(h('li', { 'class': 'cc-status' }, 'No challenges match these filters yet.'));
    };
    ['category', 'difficulty'].forEach(function (key) {
      var values = list.map(function (c) { return c[key]; }).filter(function (v, i, all) { return v && all.indexOf(v) === i; });
      if (values.length < 2) { filters[key] = ''; return; }
      var row = h('div', { 'class': 'cc-row', role: 'group', 'aria-label': 'Filter by ' + key });
      [''].concat(values).forEach(function (v) {
        var name = !v ? (key === 'category' ? 'All categories' : 'Any level') :
          key === 'category' ? label(list.filter(function (c) { return c.category === v; })[0]) : cap(v);
        var chip = action(name, function () {
          filters[key] = v;
          row.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === chip)); });
          draw();
        }, 'cc-option cc-chip');
        chip.setAttribute('aria-pressed', String(filters[key] === v));
        row.appendChild(chip);
      });
      section.appendChild(row);
    });
    draw();
    section.appendChild(grid);
    return section;
  }

  function related(c) {
    var others = c.relatedIds ? c.relatedIds.map(function (id) { return byId[id]; }).filter(Boolean)
      : list.filter(function (o) { return o !== c; }).sort(function (a, b) { return (b.category === c.category) - (a.category === c.category); });
    if (!others.length) return null;
    return h('section', { 'class': 'cc-wrap cc-wide cc-related', 'aria-labelledby': 'cc-more' },
      h('h2', { id: 'cc-more' }, 'Try another challenge'),
      h('ul', { 'class': 'cc-grid' }, others.slice(0, 3).map(card)));
  }

  function challenge(c, mode, key) {
    var solved = mode === 'solution';
    var intro = h('div', { 'class': 'cc-intro' },
      h('p', { 'class': 'cc-eyebrow' }, c.eyebrow || label(c)),
      h('h1', { 'class': 'cc-title', tabindex: '-1' }, (solved ? c.headline : c.puzzleHeadline) || c.title),
      h('p', {}, (solved ? c.subtitle : c.puzzleSubtitle) || c.description));
    var images = many(solved ? c.solutionImage : c.challengeImage);
    var media = h('div', { 'class': 'cc-media' },
      !solved && c.question && h('p', { 'class': 'cc-question' }, c.question),
      images.map(function (src, i) {
        return picture(c, src, solved ? c.solutionAlt : c.challengeAlt, { eager: i === 0, solution: solved,
          onLoad: solved ? function (img) { watchSolution(img, key); } : null });
      }));
    var side = h('div', { 'class': 'cc-side' });
    if (solved) {
      var answer = solutionCard(c);
      [answer, poll(c), shareBlock(c)].forEach(function (el) { if (el) side.appendChild(el); });
      if (answer && !images.length) watchSolution(answer, key);
      if (c.challengeImage || c.question) side.appendChild(action('Try the original challenge again', function () {
        track('challenge_retry', 'solution', c);
        go(c.id, 'puzzle');
      }, 'cc-link'));
    } else {
      side.appendChild(action('Reveal Solution', function () { go(c.id, 'solution'); }, 'cc-btn cc-full'));
      var share = shareBlock(c);
      if (share) side.appendChild(share);
    }
    return [h('article', { 'class': 'cc-wrap cc-wide cc-challenge' + (images.length ? '' : ' cc-text') }, intro, media, side),
      solved && productCard(c), related(c)];
  }

  // Opening another challenge from this one
  function nextClick(next) {
    var from = byId[shown.id];
    if (from && from !== next) track('challenge_next_click', shown.mode, from, { next_challenge_id: next.id, destination: 'challenge' });
  }

  // ---- Choice puzzles: odd one out, guess the spice, three ingredients one dish, guess the sound ----
  function bilingual(tag, en, hi, cls) {
    return [en && h(tag, { 'class': cls }, en), hi && h(tag, { 'class': (cls ? cls + ' ' : '') + 'cc-hi', lang: 'hi' }, hi)];
  }
  function still() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function videoBlock(c) {
    var v = c.video;
    if (!v || !v.src) return null;
    var video = h('video', { controls: true, playsinline: true, preload: 'none', poster: v.poster });
    var started = false, completed = false, key = shown.key;
    video.addEventListener('play', function () {
      if (!started && shown.key === key) started = track('challenge_video_start', 'video', c);
    });
    video.addEventListener('ended', function () {
      if (!completed && shown.key === key) completed = track('challenge_video_complete', 'video', c);
    });
    return h('details', { 'class': 'cc-video' }, h('summary', {}, v.label || 'Watch the challenge video'),
      (video.src = v.src, video));
  }

  function choice(c) {
    var startedAt = Date.now(), key = shown.key, picked = null, revealed = false;
    var m = c.messages || {}, s = c.solution || {};
    var answer = c.options.filter(function (o) { return o.id === c.answer; })[0];
    var chosen = function () {
      return { selected_option: picked ? picked.id : 'none', selected_ingredient: picked ? picked.value : 'none',
        is_correct: picked ? String(picked.id === c.answer) : 'not_selected' };
    };
    var cards = c.options.map(function (o) {
      var img = o.image && h('img', { alt: o.alt || o.name, width: '480', height: '480', decoding: 'async' });
      if (img) {
        img.addEventListener('error', function () { img.replaceWith(h('span', { 'class': 'cc-noimg' }, 'Picture unavailable')); });
        img.src = o.image;
      }
      var b = h('button', { type: 'button', 'class': 'cc-choice', 'aria-pressed': 'false', 'data-option': o.id },
        img,
        h('span', { 'class': 'cc-letter' }, o.id),
        o.nameHi && h('span', { 'class': 'cc-name cc-hi', lang: 'hi' }, o.nameHi),
        h('span', { 'class': 'cc-name' }, o.name),
        h('span', { 'class': 'cc-badge' }));
      b.addEventListener('click', function () {
        if (revealed || picked === o) return;
        picked = o;
        cards.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        revealButton.disabled = false;
        skip.hidden = true;
        status.textContent = 'You picked ' + o.id + ': ' + o.name + '. Change it if you like, then reveal.';
        track('challenge_answer_select', 'puzzle', c, chosen());
      });
      return b;
    });
    var status = h('p', { 'class': 'cc-note', role: 'status' });
    var revealButton = action('', function () { reveal('answer_selected'); }, 'cc-btn cc-full cc-reveal');
    revealButton.disabled = true;
    revealButton.appendChild(h('span', {}, 'Reveal the answer · '));
    revealButton.appendChild(h('span', { lang: 'hi', 'class': 'cc-hi' }, 'जवाब देखें'));
    var skip = action('Already answered on social media? Just show the answer', function () { reveal('direct_reveal'); }, 'cc-link cc-skip');
    var controls = h('div', { 'class': 'cc-controls' }, status, revealButton, skip);
    var result = h('div', { 'class': 'cc-result', 'data-cta-location': 'challenge_solution' });

    function reveal(method) {
      if (revealed || shown.key !== key) return;
      revealed = true;
      shown.mode = 'solution';
      var data = Object.assign(chosen(), { reveal_method: method,
        time_to_reveal_seconds: Math.max(0, Math.round((Date.now() - startedAt) / 100) / 10) });
      cards.forEach(function (b) {
        var id = b.getAttribute('data-option');
        b.setAttribute('aria-disabled', 'true');
        if (id === c.answer) {
          b.classList.add('cc-answer');
          b.querySelector('.cc-badge').textContent = 'Answer';
        } else if (picked && id === picked.id) b.querySelector('.cc-badge').textContent = 'Your pick';
      });
      controls.hidden = true;
      draw();
      shown.reveal = data;
      flush();
      var heading = result.querySelector('h2');
      heading.focus({ preventScroll: true });
      result.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' });
    }

    function draw() {
      var right = picked && picked.id === c.answer;
      var others = list.filter(function (o) { return o !== c; });
      var next = others[0];
      var shop = (data.products || {})[c.shopProduct];
      var explore = next && h('a', { 'class': 'cc-btn cc-full', href: urlFor(next.id, 'puzzle') }, 'Explore another challenge');
      if (explore) explore.addEventListener('click', function (e) {
        nextClick(next);
        if (!modified(e)) { e.preventDefault(); go(next.id, 'puzzle'); }
      });
      [
        h('h2', { tabindex: '-1' }, right ? m.correct : m.other),
        right && m.correctHi && h('p', { 'class': 'cc-hi', lang: 'hi' }, m.correctHi),
        h('p', { 'class': 'cc-answerline' }, answer.id + '. ',
          answer.nameHi && h('span', { lang: 'hi', 'class': 'cc-hi' }, answer.nameHi), ' — ' + answer.name),
        bilingual('h3', s.title, null),
        bilingual('p', s.description, null),
        bilingual('h3', null, s.titleHi),
        bilingual('p', null, s.descriptionHi),
        bilingual('p', m.interpretations, m.interpretationsHi, 'cc-small'),
        h('div', { 'class': 'cc-after' },
          bilingual('h2', m.after, m.afterHi),
          explore,
          shareBlock(c, 'Share this challenge', 'cc-btn2 cc-full'),
          h('a', { 'class': 'cc-btn2 cc-full', href: '/', 'data-explore': 'solution' }, 'Discover Ziloof'),
          shop && shop.amazon && h('a', { 'class': 'cc-shop', href: shop.amazon, target: '_blank', rel: 'noopener noreferrer',
            'data-unverified-listing': true }, 'View Ziloof on Amazon'))
      ].forEach(function add(n) {
        if (Array.isArray(n)) n.forEach(add); else if (n) result.appendChild(n);
      });
      result.classList.add('cc-open');
    }

    var intro = h('div', { 'class': 'cc-intro' },
      h('p', { 'class': 'cc-eyebrow' }, 'Challenge #' + (c.challengeNumber || '')),
      h('h1', { 'class': 'cc-title', tabindex: '-1' }, c.title),
      c.titleHi && h('p', { 'class': 'cc-title-hi cc-hi', lang: 'hi' }, c.titleHi),
      bilingual('p', c.subtitle, c.subtitleHi));
    var extra = [c.question && h('p', { 'class': 'cc-question' }, c.question),
      c.challengeImage && picture(c, many(c.challengeImage)[0], c.challengeAlt, { eager: true }),
      c.audio && h('audio', { controls: true, preload: 'none', src: c.audio })];
    return [h('article', { 'class': 'cc-wrap cc-quiz' }, intro, extra,
      h('div', { 'class': 'cc-choices', role: 'group', 'aria-label': 'Answer options' }, cards),
      controls, result, videoBlock(c)), related(c)];
  }

  // ---- Router ----
  function render(moved) {
    var at = read();
    var c = Object.prototype.hasOwnProperty.call(byId, at.id) ? byId[at.id] : null;
    var quiz = !!c && c.format === 'choice';
    if (quiz) at.mode = 'puzzle'; // #id and ?view=challenge#id both open the unsolved puzzle
    var key = at.id ? at.id + '|' + at.mode : 'directory';
    if (key === shown.key) return;
    var same = !!c && shown.id === at.id; // switching between puzzle and solution of one challenge
    shown = { key: key, id: c ? c.id : null, hub: !at.id, mode: at.mode, sentView: same && shown.sentView,
      sentSolution: same && shown.sentSolution };

    if (zoom.open) zoom.close();
    app.textContent = '';
    if (c) (quiz ? choice(c) : challenge(c, at.mode, key)).forEach(function (n) { if (n) app.appendChild(n); });
    else {
      if (at.id) {
        var link = h('a', { 'class': 'cc-btn', href: '/challenges/' }, 'See available challenges');
        link.addEventListener('click', function (e) { if (!modified(e)) { e.preventDefault(); go('', 'solution'); } });
        app.appendChild(h('div', { 'class': 'cc-wrap cc-status', role: 'alert' },
          h('h1', { 'class': 'cc-title', tabindex: '-1' }, 'We couldn’t find that challenge.'),
          h('p', {}, 'The link may be incomplete, or the challenge is no longer available.'), link));
      }
      app.appendChild(directory(at.id ? 'h2' : 'h1'));
    }
    app.setAttribute('aria-busy', 'false');
    document.title = (c ? c.title + (at.mode === 'solution' && !quiz ? ': solution' : '') + ' | ' : '') + 'The Ziloof Challenge Club';
    flush();
    if (moved) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      var title = app.querySelector('.cc-title');
      if (title) title.focus({ preventScroll: true });
    }
  }

  // Homepage and directory links in the header, footer and product card
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (!a) return;
    var where = a.getAttribute('data-explore');
    if (where) track('challenge_explore_click', where === 'product_card' ? 'product' : where, byId[shown.id],
      { destination: 'homepage', cta_location: where });
    else if (a.hasAttribute('data-hub') && data && !modified(e)) { e.preventDefault(); go('', 'solution'); }
  });

  fetch('/data/challenges.json')
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (json) {
      prepare(json);
      connect();
      history.scrollRestoration = 'manual';
      window.addEventListener('popstate', function () { render(true); });
      window.addEventListener('hashchange', function () { render(true); });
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
