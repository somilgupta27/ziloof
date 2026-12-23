// Single Press events. Sends to GA4 or GTM only if one is already on the page; otherwise does nothing.
(function () {
  function track(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
    else if (window.dataLayer) window.dataLayer.push(Object.assign({ event: name }, params || {}));
  }

  document.querySelectorAll('[data-sp-event]').forEach(function (el) {
    el.addEventListener('click', function () {
      var label = el.getAttribute('data-sp-label');
      track(el.getAttribute('data-sp-event'), label ? { item_label: label } : {});
    });
  });

  // once per question per page view
  document.querySelectorAll('.sp-faq').forEach(function (d) {
    var sent = false;
    d.addEventListener('toggle', function () {
      if (d.open && !sent) { sent = true; track('single_press_faq_open', { question: d.querySelector('summary').textContent.trim() }); }
    });
  });

  // once per page view
  var intro = document.querySelector('#single-press-difference .sp-copy');
  if (intro && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); track('single_press_section_view'); }
    }, { threshold: 0.5 });
    io.observe(intro);
  }
})();
