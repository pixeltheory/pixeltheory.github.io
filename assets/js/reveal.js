/* Fade content blocks up as they scroll into view. Anything already on screen at load
   is left alone, so nothing is hidden after it has been painted. (Home page tiles that are
   on screen at load get a CSS entrance animation instead, see styles.css.) */
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var LOAD_ANIMATED = '.work #work-title, .work .featured'; // handled by CSS on load
  var blocks = document.querySelectorAll(
    'main > section:not(:first-child) > .wrap > *:not(.tiles), .tiles > li'
  );

  function finish(el) {
    // Hand hover effects and transforms back to the element's own styles
    setTimeout(function () {
      el.classList.remove('reveal', 'is-visible');
      el.style.transitionDelay = '';
    }, 700 + (parseInt(el.style.transitionDelay, 10) || 0));
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      entry.target.classList.add('is-visible');
      finish(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

  var lastParent = null, step = 0;
  Array.prototype.forEach.call(blocks, function (el) {
    if (el.matches(LOAD_ANIMATED)) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return; // already on screen
    if (el.parentNode !== lastParent) { lastParent = el.parentNode; step = 0; }
    el.style.transitionDelay = Math.min(step++, 3) * 90 + 'ms';
    el.style.animation = 'none'; // skip the load animation; it reveals on scroll instead
    el.classList.add('reveal');
    observer.observe(el);
  });
})();
