/* Case study header: smooth scroll to the previous / next section */
(function () {
  var header = document.querySelector('.cs-nav');
  var prevBtn = document.querySelector('[data-section-nav="prev"]');
  var nextBtn = document.querySelector('[data-section-nav="next"]');
  // The overview belongs with the hero, so it isn't a stop of its own
  var sections = Array.prototype.slice.call(document.querySelectorAll('main > section:not(.cs-overview)'));
  if (!header || !prevBtn || !nextBtn || !sections.length) return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var EDGE = 8; // px of tolerance around the header line

  function label(section) {
    var h = section.querySelector('h1, h2');
    return h ? h.textContent.trim() : '';
  }

  function targets() {
    var line = header.getBoundingClientRect().bottom;
    var prev = null, next = null;
    for (var i = 0; i < sections.length; i++) {
      var top = sections[i].getBoundingClientRect().top;
      if (top < line - EDGE) prev = sections[i];
      else if (top > line + EDGE && !next) next = sections[i];
    }
    var atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if (atBottom) next = null;
    return { prev: prev, next: next };
  }

  function setState(btn, section, word) {
    btn.setAttribute('aria-disabled', section ? 'false' : 'true');
    btn.setAttribute('aria-label', section ? word + ' section: ' + label(section) : 'No ' + word.toLowerCase() + ' section');
  }

  function update() {
    var t = targets();
    setState(prevBtn, t.prev, 'Previous');
    setState(nextBtn, t.next, 'Next');
  }

  function go(dir) {
    var section = targets()[dir];
    if (!section) return;
    section.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
  }

  prevBtn.addEventListener('click', function () { go('prev'); });
  nextBtn.addEventListener('click', function () { go('next'); });

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; update(); });
  }, { passive: true });
  window.addEventListener('resize', update);
  window.addEventListener('load', update);
  update();
})();
