// Nav scroll behaviour — translucent blur header
window.addEventListener('scroll', function() {
  const nav = document.getElementById('nav');
  if (window.scrollY > 60) {
    nav.classList.add('scrolled');
  } else {
    nav.classList.remove('scrolled');
  }
});

// Active section highlight — thin gold underline on nav link
(function() {
  var sections = document.querySelectorAll('section[id], div[id]');
  var navLinks = document.querySelectorAll('nav ul li a[href^="#"]');
  if (!navLinks.length || !sections.length) return;

  function setActive(id) {
    navLinks.forEach(function(a) {
      if (a.getAttribute('href') === '#' + id) {
        a.classList.add('nav-active');
      } else {
        a.classList.remove('nav-active');
      }
    });
  }

  var observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        setActive(entry.target.id);
      }
    });
  }, { rootMargin: '-20% 0px -70% 0px', threshold: 0 });

  sections.forEach(function(s) { observer.observe(s); });
})();

// Contact form — Formspree submission
(function() {
  var form = document.getElementById('contact-form');
  if (!form) return;

  form.addEventListener('submit', function(e) {
    e.preventDefault();

    var btn      = document.getElementById('submit-btn');
    var success  = document.getElementById('form-success');
    var errorMsg = document.getElementById('form-error');
    var nameVal  = document.getElementById('cf-name').value.trim();
    var emailVal = document.getElementById('cf-email').value.trim();

    // Sync reply-to hidden field with email input
    document.getElementById('hidden-replyto').value = emailVal;

    // Prepend sender details to the message body
    var msgArea = document.getElementById('cf-message');
    var original = msgArea.value;
    msgArea.value = 'From: ' + nameVal + ' <' + emailVal + '>\n\n' + original;

    btn.disabled = true;
    btn.textContent = 'Sending…';
    success.style.display  = 'none';
    errorMsg.style.display = 'none';

    var data = new FormData(form);

    fetch(form.action, {
      method: 'POST',
      body: data,
      headers: { 'Accept': 'application/json' }
    })
    .then(function(res) {
      if (res.ok) {
        success.style.display = 'block';
        document.dispatchEvent(new CustomEvent('ziloof:lead', { detail: { form_name: 'contact' } }));
        form.reset();
        msgArea.value = ''; // reset modified field
      } else {
        return res.json().then(function(d) { throw d; });
      }
    })
    .catch(function() {
      // restore message on error so user doesn't lose it
      msgArea.value = original;
      errorMsg.style.display = 'block';
    })
    .finally(function() {
      btn.disabled = false;
      btn.textContent = 'Send Message →';
    });
  });
})();

// Hamburger menu toggle
(function() {
  var btn = document.getElementById('hamburger-btn');
  var links = document.getElementById('nav-links');
  if (!btn || !links) return;

  function closeMenu() {
    btn.classList.remove('open');
    links.classList.remove('mobile-open');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Open navigation menu');
  }

  btn.addEventListener('click', function() {
    var isOpen = links.classList.contains('mobile-open');
    if (isOpen) {
      closeMenu();
    } else {
      btn.classList.add('open');
      links.classList.add('mobile-open');
      btn.setAttribute('aria-expanded', 'true');
      btn.setAttribute('aria-label', 'Close navigation menu');
    }
  });

  // Close button inside drawer
  var closeBtn = document.getElementById('nav-close-btn');
  if (closeBtn) closeBtn.addEventListener('click', closeMenu);

  // Close when a nav link is tapped
  links.querySelectorAll('a').forEach(function(a) {
    a.addEventListener('click', closeMenu);
  });

  // Close on resize to desktop
  window.addEventListener('resize', function() {
    if (window.innerWidth > 1024) closeMenu();
  });
})();


// Footer copyright year
(function() {
  var y = document.getElementById('copyright-year');
  if (y) y.textContent = new Date().getFullYear();
})();

// Testimonials: shown only when data/testimonials.json is enabled and has approved entries
(function() {
  var section = document.getElementById('testimonials');
  if (!section) return;
  fetch('/data/testimonials.json')
    .then(function(r) { return r.json(); })
    .then(function(data) {
      var items = data.enabled === true && data.items.filter(function(t) { return t.approved === true && t.quote && t.name; });
      if (!items || !items.length) return;
      var grid = section.querySelector('.testimonial-grid');
      items.forEach(function(t) {
        var card = document.createElement('figure'), quote = document.createElement('blockquote'), who = document.createElement('figcaption');
        quote.textContent = t.quote;
        who.textContent = t.location ? t.name + ', ' + t.location : t.name;
        card.appendChild(quote);
        card.appendChild(who);
        grid.appendChild(card);
      });
      section.hidden = false;
    })
    .catch(function() {});
})();
