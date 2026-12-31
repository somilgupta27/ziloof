// Ziloof seasonal celebrations. Schedules live in celebration-calendar.json; see README.md.
// Adding a festival or theme never requires editing this file.
(function () {
  'use strict';
  if (window.ziloofCelebration) return;

  var script = document.currentScript;
  var BASE = script ? script.src.replace(/[^/]*(\?.*)?$/, '') : '/assets/celebrations/';
  var DEFAULT_ZONE = 'Asia/Kolkata';
  var FREQUENCIES = ['once_per_campaign', 'once_per_day', 'once_per_session', 'every_visit'];
  var DECORATIONS = ['seeds', 'sparkles', 'flourishes'];
  // Intensity = how much and how long. Themes = what it looks like. "intensityPresets" in the calendar overrides these.
  var PRESETS = {
    subtle: { particles: { desktop: 70, tablet: 50, mobile: 35 }, burst: 0.15, emissionMs: 2500, durationMs: 5000,
      greetingDurationMs: 5000, speed: [90, 210], shimmer: false, decorations: ['sparkles'] },
    festive: { particles: { desktop: 170, tablet: 115, mobile: 75 }, burst: 0.25, emissionMs: 3500, durationMs: 6500,
      greetingDurationMs: 5500, speed: [110, 260], shimmer: true, decorations: ['sparkles', 'flourishes'] },
    grand: { particles: { desktop: 280, tablet: 180, mobile: 120 }, burst: 0.35, emissionMs: 4500, durationMs: 7800,
      greetingDurationMs: 5500, speed: [130, 310], shimmer: true, decorations: ['seeds', 'sparkles', 'flourishes'] }
  };
  var START_DELAY = 600; // after the page is visible
  var themes = {}, loading = {}, current = null, shownThisVisit = false;

  // ---- Time ----
  function validZone(zone) {
    try { new Intl.DateTimeFormat('en-US', { timeZone: zone }); return true; } catch (e) { return false; }
  }
  function zoneOffset(ts, zone) {
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit',
      day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(new Date(ts)).forEach(function (x) { p[x.type] = Number(x.value); });
    return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(ts / 1000) * 1000;
  }
  // ISO date and time. With an offset it is exact; without one it is local time in `zone`.
  function parseTime(text, zone) {
    var m = typeof text === 'string' &&
      /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)(?::(\d\d))?(Z|[+-]\d\d:\d\d)?$/.exec(text);
    if (!m) return null;
    var n = m.slice(1, 7).map(function (v) { return Number(v || 0); });
    var wall = Date.UTC(n[0], n[1] - 1, n[2], n[3], n[4], n[5]);
    var d = new Date(wall);
    if (d.getUTCMonth() !== n[1] - 1 || d.getUTCDate() !== n[2] || n[3] > 23 || n[4] > 59 || n[5] > 59) return null;
    var offset;
    if (m[7] === 'Z') offset = 0;
    else if (m[7]) offset = (m[7][0] === '-' ? -1 : 1) * (Number(m[7].slice(1, 3)) * 60 + Number(m[7].slice(4))) * 60000;
    else offset = zoneOffset(wall - zoneOffset(wall, zone), zone);
    return { ts: wall - offset, offset: m[7] ? offset : null };
  }

  // ---- Validation ----
  function text(v) { return typeof v === 'string' && v.trim() !== ''; }
  function pagesShared(a, b) {
    return a.indexOf('*') !== -1 || b.indexOf('*') !== -1 ||
      a.some(function (p) { return b.map(normalisePath).indexOf(normalisePath(p)) !== -1; });
  }
  function num(v, lo, hi) { return typeof v === 'number' && v >= lo && v <= hi; }
  function range(v, lo, hi) { return Array.isArray(v) && v.length === 2 && num(v[0], lo, hi) && num(v[1], v[0], hi); }
  function isObject(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  var RULES = {
    particles: [function (v) { return isObject(v) && Object.keys(v).every(function (k) {
      return ['desktop', 'tablet', 'mobile'].indexOf(k) !== -1 && num(v[k], 0, 600); }); }, 'desktop, tablet and mobile numbers up to 600'],
    composition: [function (v) { return isObject(v) && Object.keys(v).every(function (k) { return num(v[k], 0, 1000); }) &&
      Object.keys(v).some(function (k) { return v[k] > 0; }); }, 'shape names with shares, for example {"seed": 45}'],
    burst: [function (v) { return num(v, 0, 0.6); }, '0 to 0.6'],
    emissionMs: [function (v) { return num(v, 0, 20000); }, '0 to 20000'],
    durationMs: [function (v) { return num(v, 1000, 30000); }, '1000 to 30000'],
    greetingDurationMs: [function (v) { return num(v, 1000, 30000); }, '1000 to 30000'],
    size: [function (v) { return range(v, 2, 60); }, '[min, max] pixels, 2 to 60'],
    speed: [function (v) { return range(v, 10, 900); }, '[min, max] pixels a second, 10 to 900'],
    shimmer: [function (v) { return typeof v === 'boolean'; }, 'true or false'],
    decorations: [function (v) { return Array.isArray(v) && v.every(function (x) { return DECORATIONS.indexOf(x) !== -1; }); },
      'a list from seeds, sparkles, flourishes']
  };
  function checkSettings(source, name, warn) {
    Object.keys(RULES).forEach(function (k) {
      if (source[k] !== undefined && !RULES[k][0](source[k])) warn(name + k + ' ignored; use ' + RULES[k][1]);
    });
  }
  function merge(into, source) {
    Object.keys(RULES).forEach(function (k) {
      var v = source && source[k];
      if (v === undefined || !RULES[k][0](v)) return;
      if (k === 'particles') {
        var p = {};
        ['desktop', 'tablet', 'mobile'].forEach(function (t) { p[t] = v[t] !== undefined ? v[t] : (into.particles || {})[t]; });
        into.particles = p;
      } else into[k] = v;
    });
    return into;
  }
  function presetNames(config) {
    var names = Object.keys(PRESETS);
    Object.keys((config && config.intensityPresets) || {}).forEach(function (n) { if (names.indexOf(n) === -1) names.push(n); });
    return names;
  }
  // Built-in preset, then the calendar's preset, then this campaign's own display settings.
  function settings(config, c) {
    var d = c.display || {};
    var all = (config && config.intensityPresets) || {};
    var name = presetNames(config).indexOf(d.intensity) !== -1 ? d.intensity : 'subtle';
    var out = merge(merge(merge({}, PRESETS[name] || PRESETS.subtle), all[name]), d);
    out.intensity = name;
    return out;
  }

  function validate(config) {
    var report = { campaigns: [], errors: [], warnings: [] };
    if (!config || !Array.isArray(config.celebrations)) {
      report.errors.push('calendar: "celebrations" must be a list');
      return report;
    }
    var seen = {}, known = config.themes || {};
    var defaultZone = config.defaultTimezone || DEFAULT_ZONE;
    var presets = config.intensityPresets || {};
    Object.keys(presets).forEach(function (n) {
      checkSettings(presets[n] || {}, '', function (msg) { report.warnings.push('preset ' + n + ': ' + msg.trim()); });
    });
    config.celebrations.forEach(function (c, i) {
      c = c || {};
      var item = { raw: c, id: c.id, errors: [], start: null, end: null, zone: c.timezone || defaultZone };
      var name = text(c.id) ? c.id : 'entry ' + (i + 1);
      var bad = function (msg) { item.errors.push(msg); report.errors.push(name + ': ' + msg); };
      var warn = function (msg) { report.warnings.push(name + ': ' + msg); };
      var g = c.greeting || {}, d = c.display || {};

      if (typeof c.id !== 'string' || !/^[a-z0-9_-]{1,60}$/.test(c.id) || c.id === 'manual') bad('id must use a-z, 0-9, _ or -');
      else if (seen.hasOwnProperty(c.id)) bad('duplicate campaign id (only the first is used)');
      else seen[c.id] = true;
      if (typeof c.enabled !== 'boolean') bad('enabled must be true or false');
      if (!text(c.name)) bad('missing name');
      if (!text(g.title)) bad('missing greeting.title');
      if (!known.hasOwnProperty(c.theme)) bad('unknown theme "' + c.theme + '"');
      if (d.frequency !== undefined && FREQUENCIES.indexOf(d.frequency) === -1) bad('unsupported frequency "' + d.frequency + '"');
      if (!Array.isArray(d.pages) || !d.pages.length || !d.pages.every(text)) bad('display.pages must list at least one page');
      if (d.intensity !== undefined && presetNames(config).indexOf(d.intensity) === -1) warn('unknown intensity, "subtle" is used');
      checkSettings(d, '', warn);
      if (c.palette !== undefined && !(Array.isArray(c.palette) && c.palette.length &&
          c.palette.every(function (x) { return /^#[0-9a-fA-F]{6}$/.test(x); }))) bad('palette must be a list of #rrggbb colours');
      if (c.priority !== undefined && typeof c.priority !== 'number') bad('priority must be a number');

      if (!validZone(item.zone)) bad('invalid timezone "' + item.zone + '"');
      else {
        ['startAt', 'endAt'].forEach(function (k) {
          if (c[k] === null || c[k] === undefined) {
            if (c.enabled) bad('missing ' + k);
            return;
          }
          var t = parseTime(c[k], item.zone);
          if (!t) { bad('invalid date in ' + k); return; }
          item[k === 'startAt' ? 'start' : 'end'] = t.ts;
          if (t.offset !== null && t.offset !== zoneOffset(t.ts, item.zone)) warn(k + ' offset does not match ' + item.zone);
        });
        if (item.start !== null && item.end !== null && item.end <= item.start) bad('endAt must be after startAt');
      }
      report.campaigns.push(item);
    });

    var live = report.campaigns.filter(function (x) { return x.raw.enabled === true && !x.errors.length; });
    live.forEach(function (a, i) {
      live.slice(i + 1).forEach(function (b) {
        if (a.start < b.end && b.start < a.end && pagesShared(a.raw.display.pages, b.raw.display.pages)) {
          report.warnings.push(a.id + ' and ' + b.id + ' overlap; only ' + [a, b].sort(rank)[0].id + ' shows while both run');
        }
      });
    });
    return report;
  }

  function status(item, now) {
    if (item.raw.enabled !== true) return 'disabled';
    if (item.errors.length) return 'invalid';
    if (now < item.start) return 'scheduled';
    return now < item.end ? 'active' : 'expired';
  }

  // ---- Choosing ----
  function normalisePath(p) {
    p = String(p).split(/[?#]/)[0].replace(/index\.html$/, '').replace(/\.html$/, '');
    return p.replace(/\/+$/, '') || '/';
  }
  // Highest priority, then the later start, then the id in alphabetical order.
  function rank(a, b) {
    return (b.raw.priority || 0) - (a.raw.priority || 0) || b.start - a.start || (a.id < b.id ? -1 : 1);
  }
  function resolve(config, now, path) {
    if (!config || config.enabled !== true) return null;
    var here = normalisePath(path);
    return validate(config).campaigns.filter(function (x) {
      return status(x, now) === 'active' &&
        x.raw.display.pages.some(function (p) { return p === '*' || normalisePath(p) === here; });
    }).sort(rank)[0] || null;
  }

  // ---- Display frequency, stored separately for each campaign id ----
  function period(frequency, zone, now) {
    return frequency === 'once_per_day'
      ? new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(new Date(now)) : 'seen';
  }
  function store(frequency) { return frequency === 'once_per_session' ? window.sessionStorage : window.localStorage; }
  function alreadySeen(item, now) {
    var f = item.raw.display.frequency || 'once_per_campaign';
    if (f === 'every_visit') return false;
    try { return store(f).getItem('ziloof-celebration:' + item.id) === period(f, item.zone, now); } catch (e) { return false; }
  }
  function markSeen(item, now) {
    var f = item.raw.display.frequency || 'once_per_campaign';
    if (f === 'every_visit') return;
    try { store(f).setItem('ziloof-celebration:' + item.id, period(f, item.zone, now)); } catch (e) {}
  }

  // ---- Assets, fetched only when something is going to show ----
  function addOnce(key, make) {
    if (!loading[key]) {
      loading[key] = new Promise(function (ok, fail) {
        var el = make();
        el.onload = ok;
        el.onerror = function () { delete loading[key]; el.remove(); fail(new Error(key)); };
        document.head.appendChild(el);
      });
    }
    return loading[key];
  }
  function loadCss() {
    return addOnce('css', function () {
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = BASE + 'celebration.css';
      return l;
    });
  }
  function loadTheme(id) {
    if (themes[id]) return Promise.resolve();
    return addOnce('theme:' + id, function () {
      var s = document.createElement('script');
      s.src = BASE + 'themes/' + id.replace(/_/g, '-') + '.js';
      return s;
    });
  }

  // ---- Animation ----
  var TAU = Math.PI * 2;
  var EDGE = 'rgba(112,72,8,.6)'; // keeps pale pieces visible on the cream page
  var SHAPES = { // built in; any theme or campaign can mix them through "composition"
    seed: { size: [7, 13], spin: 1.6, solid: true, draw: function (ctx, s, color) {
      ctx.beginPath(); // slightly lopsided, like a real seed
      ctx.moveTo(0, -s * 0.5);
      ctx.bezierCurveTo(s * 0.34, -s * 0.52, s * 0.52, -s * 0.16, s * 0.46, s * 0.12);
      ctx.bezierCurveTo(s * 0.4, s * 0.45, s * 0.08, s * 0.53, -s * 0.16, s * 0.46);
      ctx.bezierCurveTo(-s * 0.48, s * 0.36, -s * 0.52, -s * 0.02, -s * 0.4, -s * 0.24);
      ctx.bezierCurveTo(-s * 0.3, -s * 0.43, -s * 0.16, -s * 0.5, 0, -s * 0.5);
      ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = EDGE; ctx.lineWidth = Math.max(0.8, s * 0.09); ctx.stroke();
      var shade = ctx.createRadialGradient(-s * 0.18, -s * 0.2, 0, 0, 0, s * 0.6);
      shade.addColorStop(0, 'rgba(255,250,225,.75)'); shade.addColorStop(0.45, 'rgba(255,250,225,0)'); shade.addColorStop(1, 'rgba(110,66,0,.45)');
      ctx.fillStyle = shade; ctx.fill();
    } },
    ribbon: { size: [11, 20], spin: 3, flip: true, draw: function (ctx, s, color) {
      function path() {
        ctx.beginPath(); ctx.moveTo(-s / 2, -s * 0.08);
        ctx.bezierCurveTo(-s / 6, -s * 0.34, s / 6, s * 0.12, s / 2, -s * 0.14);
        ctx.lineTo(s / 2, s * 0.1); ctx.bezierCurveTo(s / 6, s * 0.36, -s / 6, -s * 0.1, -s / 2, s * 0.16); ctx.closePath();
      }
      var shine = ctx.createLinearGradient(-s / 2, 0, s / 2, 0);
      shine.addColorStop(0, color); shine.addColorStop(0.45, '#FFF4DB'); shine.addColorStop(0.6, color); shine.addColorStop(1, '#9A701C');
      path(); ctx.fillStyle = shine; ctx.fill(); ctx.strokeStyle = EDGE; ctx.lineWidth = 0.8; ctx.stroke();
    } },
    dot: { size: [4, 9], spin: 1, flip: true, draw: function (ctx, s) {
      ctx.beginPath(); ctx.arc(0, 0, s * 0.48, 0, TAU);
      ctx.fillStyle = '#FFE9A8'; ctx.fill(); ctx.strokeStyle = '#B8892B'; ctx.lineWidth = 1; ctx.stroke();
    } },
    sparkle: { size: [9, 17], spin: 0.5, twinkle: true, draw: function (ctx, s, color) {
      ctx.beginPath(); ctx.moveTo(0, -s / 2);
      ctx.quadraticCurveTo(s * 0.07, -s * 0.07, s / 2, 0); ctx.quadraticCurveTo(s * 0.07, s * 0.07, 0, s / 2);
      ctx.quadraticCurveTo(-s * 0.07, s * 0.07, -s / 2, 0); ctx.quadraticCurveTo(-s * 0.07, -s * 0.07, 0, -s / 2);
      ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = EDGE; ctx.lineWidth = 0.9; ctx.stroke();
    } }
  };

  function pale(c) { return (parseInt(c.slice(1, 3), 16) * 3 + parseInt(c.slice(3, 5), 16) * 6 + parseInt(c.slice(5, 7), 16)) / 10 > 220; }
  function between(a, b) { return a + Math.random() * (b - a); }

  // Each shape and colour is drawn once, then stamped, which keeps a few hundred pieces cheap.
  function sprite(shape, color, size) {
    var k = 2, side = Math.ceil(size * 1.4), c = document.createElement('canvas');
    c.width = c.height = side * k;
    var g = c.getContext('2d');
    g.scale(k, k); g.translate(side / 2, side / 2);
    shape.draw(g, size, color);
    return { image: c, side: side, size: size };
  }

  function animate(canvas, theme, palette, cfg, done) {
    var ctx = canvas.getContext('2d');
    if (!ctx) { done(); return function () {}; }
    var w, h, frame = null, last = null, t = 0, stopping = null, slow = 0;
    function size() {
      var ratio = Math.min(window.devicePixelRatio || 1, w && w < 600 ? 1.5 : 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * ratio; canvas.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    w = canvas.clientWidth; size();
    var tier = w < 600 ? 'mobile' : w < 1100 ? 'tablet' : 'desktop';
    var weak = navigator.deviceMemory && navigator.deviceMemory <= 2; // slow frames are handled below
    var total = Math.round(cfg.particles[tier] * (theme.density || 1) * (weak ? 0.7 : 1));
    var rise = theme.motion === 'rise', dir = rise ? -1 : 1, pace = (theme.speed || 70) / 85;
    var duration = cfg.durationMs / 1000;
    var emission = Math.min(cfg.emissionMs / 1000, duration - 1);
    var mix = cfg.composition || theme.composition || { theme: 100 };

    var kinds = Object.keys(mix).filter(function (k) { return mix[k] > 0 && (k === 'theme' ? theme.draw : SHAPES[k]); });
    if (!kinds.length) kinds = ['theme'];
    var sum = kinds.reduce(function (a, k) { return a + (mix[k] || 1); }, 0);
    var bag = []; // exact shares, shuffled
    kinds.forEach(function (k) { for (var i = Math.round(total * (mix[k] || 1) / sum); i > 0; i--) bag.push(k); });
    while (bag.length < total) bag.push(kinds[0]);
    bag.length = total;
    for (var i = bag.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = bag[i]; bag[i] = bag[j]; bag[j] = x; }

    var sprites = {};
    var solid = palette.filter(function (c) { return !pale(c); }); // seeds stay golden, not ivory
    if (!solid.length) solid = palette;
    function stamp(kind, color) {
      var key = kind + color;
      if (!sprites[key]) {
        var range = cfg.size || SHAPES[kind].size;
        sprites[key] = sprite(SHAPES[kind], color, range[1]);
      }
      return sprites[key];
    }

    var first = Math.round(total * cfg.burst), corner = rise ? 0 : Math.round(first * 0.3);
    var parts = [], spawned = 0, stats = { planned: total, spawned: 0, shapes: {} };
    api.lastStats = stats;
    function spawn(from) {
      var kind = bag[spawned++];
      var shape = SHAPES[kind];
      var range = cfg.size || (shape ? shape.size : theme.size || [6, 12]);
      var depth = Math.random(); // near pieces are larger, faster and more solid
      var v = (cfg.speed[0] + (cfg.speed[1] - cfg.speed[0]) * depth) * pace * Math.max(0.75, h / 800);
      var p = { kind: kind, x: between(0, w), y: rise ? h + between(0, 40) : between(-50, -8), vx: between(-18, 18), vy: v * dir, v: v * dir,
        s: range[0] + (range[1] - range[0]) * (depth * 0.7 + Math.random() * 0.3), alpha: 0.7 + depth * 0.3,
        a: between(0, TAU), spin: between(-1, 1) * (shape ? shape.spin : 1.2), phase: between(0, TAU), sway: between(6, 30),
        n: spawned };
      var colors = shape && shape.solid ? solid : palette;
      p.color = colors[Math.floor(Math.random() * colors.length)];
      if (from === 'burst') { p.y = rise ? h + between(0, 60) : between(-20, h * 0.14); p.vy = v * dir * between(1, 1.6); }
      if (from === 'left' || from === 'right') {
        var side = from === 'left' ? 1 : -1;
        p.x = from === 'left' ? between(-10, 20) : w - between(-10, 20);
        p.y = between(0, h * 0.12);
        p.vx = side * between(w * 0.2, w * 0.9);
        p.vy = between(-60, v);
      }
      stats.spawned = spawned;
      stats.shapes[kind] = (stats.shapes[kind] || 0) + 1;
      parts.push(p);
    }
    for (var n = 0; n < first && spawned < total; n++) spawn(n < corner ? (n % 2 ? 'right' : 'left') : 'burst');

    // Steady rain, thinning out over the last quarter of the emission time.
    var rain = total - spawned, hold = 0.75, sent = 0;
    function due(time) {
      var u = emission > 0 ? Math.min(1, time / emission) : 1;
      var area = u <= hold ? u : hold + (u - hold) - (u - hold) * (u - hold) / (2 * (1 - hold));
      return Math.round(rain * area / (hold + (1 - hold) / 2));
    }

    function finish() {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', size);
      parts = [];
      done();
    }
    function draw(now) {
      var dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
      slow = dt > 0.033 ? slow + 1 : Math.max(0, slow - 1);
      last = now;
      t += dt;
      var target = due(t);
      while (sent < target && spawned < total) {
        sent++;
        if (slow > 20 && sent % 3 === 0) continue; // struggling device: emit fewer
        spawn('rain');
      }
      var fade = Math.min(1, (duration - t) / 1.3);
      if (stopping !== null) fade = Math.min(fade, 1 - (t - stopping) / 0.45);
      ctx.clearRect(0, 0, w, h);
      if (fade <= 0) { finish(); return; }
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i], shape = SHAPES[p.kind];
        p.vx *= Math.pow(0.22, dt);
        p.vy += (p.v - p.vy) * Math.min(1, dt * 2);
        p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.spin * dt;
        if (rise ? p.y < -60 : p.y > h + 40) { parts.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = fade * p.alpha * (shape && shape.twinkle ? 0.55 + 0.45 * Math.abs(Math.sin(t * 5 + p.phase)) : 1);
        ctx.translate(p.x + Math.sin(t * 1.7 + p.phase) * p.sway, p.y);
        ctx.rotate(!shape && theme.upright ? Math.sin(t + p.phase) * 0.18 : p.a);
        if (shape) {
          if (shape.flip) ctx.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(t * 3.2 + p.phase)));
          var img = stamp(p.kind, p.color), d = img.side * p.s / img.size;
          ctx.drawImage(img.image, -d / 2, -d / 2, d, d);
        } else {
          ctx.fillStyle = ctx.strokeStyle = p.color;
          theme.draw(ctx, p.s, p, t);
        }
        ctx.restore();
      }
      frame = requestAnimationFrame(draw);
    }
    window.addEventListener('resize', size);
    frame = requestAnimationFrame(draw);
    return function (now) {
      if (now) { cancelAnimationFrame(frame); window.removeEventListener('resize', size); parts = []; }
      else if (stopping === null) stopping = t;
    };
  }

  // ---- Greeting banner ----
  function el(tag, cls, content) {
    var e = document.createElement(tag);
    e.className = cls;
    if (content) e.textContent = content;
    return e;
  }

  function decoration(list) { // fixed artwork, mirrored on the right by CSS
    var seed = function (x, y, r, a) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + (r * 0.82) + '" transform="rotate(' + a + ' ' + x + ' ' + y + ')"/>'; };
    var star = function (x, y, r) {
      return '<path d="M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) +
        'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z"/>';
    };
    var svg = '';
    if (list.indexOf('flourishes') !== -1) {
      svg += '<g fill="none" stroke="#D4AD52" stroke-width="1.1" stroke-linecap="round">' +
        '<path d="M6 104C34 98 46 78 40 62C36 51 22 54 25 63C27 69 35 67 34 62"/><path d="M8 90C22 76 22 52 12 36C8 29 16 22 22 28"/>' +
        '<path d="M22 101C34 108 48 104 54 96" opacity=".7"/></g>';
    }
    if (list.indexOf('seeds') !== -1) {
      svg += '<g fill="#F2CB59">' + seed(14, 66, 4.2, 20) + seed(29, 84, 3.2, -30) + seed(46, 89, 2.4, 10) + seed(16, 18, 2.8, 40) + seed(43, 45, 2.2, -15) + '</g>';
    }
    if (list.indexOf('sparkles') !== -1) svg += '<g fill="#FFE9A8">' + star(36, 26, 9) + star(12, 48, 5) + star(51, 72, 4) + '</g>';
    return svg && '<svg viewBox="0 0 60 120" aria-hidden="true" focusable="false">' + svg + '</svg>';
  }

  function visible() {
    return new Promise(function (ok) {
      if (!document.hidden) return ok();
      document.addEventListener('visibilitychange', function seen() {
        if (document.hidden) return;
        document.removeEventListener('visibilitychange', seen);
        ok();
      });
    });
  }

  // show(campaign, {preview, config, onReveal}). A preview never records history or analytics.
  function show(c, options) {
    options = options || {};
    var preview = !!options.preview;
    if (current) current.close();
    var g = c.greeting || {}, cfg = settings(options.config, c);
    var ticket = current = { close: function () { if (current === ticket) current = null; } };
    return Promise.all([loadCss(), loadTheme(c.theme).catch(function () {}), visible()]).then(function () {
      return new Promise(function (ok) { setTimeout(ok, START_DELAY); });
    }).then(function () {
      if (current !== ticket) return;
      var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var theme = themes[c.theme];
      var palette = c.palette || (theme && theme.palette) || ['#F2CB59', '#D4AD52'];
      var root = el('div', 'zc-root');
      var canvas = el('canvas', 'zc-canvas');
      canvas.setAttribute('aria-hidden', 'true');
      var card = el('section', 'zc-card' + (g.headline ? '' : ' zc-plain') + (cfg.shimmer && !still ? ' zc-shimmer' : ''));
      card.setAttribute('aria-label', (c.name || 'Seasonal') + ' greeting');
      card.setAttribute('aria-live', 'polite');
      var art = decoration(cfg.decorations);
      if (art) ['zc-left', 'zc-right'].forEach(function (side) {
        var holder = el('div', 'zc-art ' + side);
        holder.innerHTML = art;
        card.appendChild(holder);
      });
      var copy = el('div', 'zc-copy');
      [['title', g.title], ['headline', g.headline], ['message', g.message], ['signature', g.signature]]
        .forEach(function (x) { if (x[1]) copy.appendChild(el('p', 'zc-' + x[0], x[1])); });
      card.appendChild(copy);
      var close = el('button', 'zc-close', '\u00d7');
      close.type = 'button';
      close.setAttribute('aria-label', 'Close greeting');
      card.appendChild(close);
      var header = document.querySelector('header');
      card.style.top = Math.max(10, header ? header.getBoundingClientRect().bottom + 10 : 10) + 'px';
      root.appendChild(canvas);
      root.appendChild(card);
      document.body.appendChild(root);

      var timer = null, stop = null, viewSent = false, cardGone = false, animationGone = true;
      function send(name, extra) {
        if (preview || c.analyticsEnabled !== true || !window.ziloofAnalytics) return false;
        var params = { celebration_id: c.id, celebration_theme: c.theme };
        for (var k in extra) params[k] = extra[k];
        return window.ziloofAnalytics.track(name, params);
      }
      function view() { if (!viewSent && !cardGone) viewSent = send('seasonal_celebration_view'); }

      function release() {
        if (!cardGone || !animationGone) return;
        root.remove();
        if (current === ticket) current = null;
      }
      function removeCard(immediate) {
        if (cardGone) return;
        cardGone = true;
        clearTimeout(timer);
        document.removeEventListener('keydown', onKey);
        document.removeEventListener('ziloof:consent', view);
        var drop = function () { card.remove(); release(); };
        if (immediate || still) { card.remove(); release(); return; }
        card.classList.add('zc-out');
        setTimeout(drop, 400);
      }
      function dismiss(method) {
        if (cardGone) return;
        if (viewSent) send('seasonal_celebration_dismiss', { dismiss_method: method });
        if (stop) stop();
        removeCard();
        release();
      }
      function onKey(e) { if (e.key === 'Escape') dismiss('escape_key'); }
      function wait() {
        clearTimeout(timer);
        if (!cardGone) timer = setTimeout(function () { removeCard(); }, cfg.greetingDurationMs);
      }
      ticket.close = function () { // replaced by another preview: remove everything at once
        if (stop) stop(true);
        animationGone = true;
        removeCard(true);
        root.remove();
        if (current === ticket) current = null;
      };

      if (theme && !still) {
        animationGone = false;
        try {
          stop = animate(canvas, theme, palette, cfg, function () { animationGone = true; canvas.remove(); release(); });
        } catch (e) { animationGone = true; canvas.remove(); }
      } else canvas.remove();
      close.addEventListener('click', function () { dismiss('close_button'); });
      close.addEventListener('focus', function () { clearTimeout(timer); }); // keyboard users keep it until they move on
      close.addEventListener('blur', wait);
      document.addEventListener('keydown', onKey);
      wait();
      if (options.onReveal) options.onReveal();
      view();
      document.addEventListener('ziloof:consent', view); // accepted while the greeting is still on screen
    });
  }

  // ---- Page start ----
  function calendar() {
    return fetch(BASE + 'celebration-calendar.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('calendar ' + r.status);
      return r.json();
    });
  }
  function ready() {
    return new Promise(function (ok) {
      if (document.readyState === 'complete') ok();
      else document.addEventListener('DOMContentLoaded', ok, { once: true });
    });
  }

  function start(previewId) {
    if (previewId && window.parent !== window) { // inside the gallery: keep the frame on this page
      document.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('a[href]')) e.preventDefault();
      }, true);
    }
    if (previewId === 'manual') return; // the gallery calls show() itself
    Promise.all([calendar(), ready()]).then(function (r) {
      var config = r[0];
      if (previewId) {
        var c = config.previewEnabled === true && (config.celebrations || []).filter(function (x) { return x.id === previewId; })[0];
        return c ? show(c, { preview: true, config: config }) : null;
      }
      var now = Date.now();
      var item = resolve(config, now, location.pathname);
      // Only the winner is considered, so a lower-priority campaign never stands in for it.
      if (!item || shownThisVisit || alreadySeen(item, now)) return null;
      shownThisVisit = true;
      return show(item.raw, { config: config, onReveal: function () { markSeen(item, now); } });
    }).catch(function () {}); // visitors always get the normal page
  }

  var api = window.ziloofCelebration = {
    settings: settings, presets: presetNames,
    registerTheme: function (id, theme) { themes[id] = theme; },
    validate: validate, status: status, resolve: resolve, parseTime: parseTime, show: show,
    close: function () { if (current) current.close(); }
  };

  if (!script || !script.hasAttribute('data-manual')) {
    var match = /[?&]celebration_preview=([a-z0-9_-]+)/.exec(location.search);
    start(match && match[1]);
  }
})();
