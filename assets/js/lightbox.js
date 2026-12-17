/* Lightbox carousel for every [data-lightbox] link on the page.
   Without JS (or <dialog> support) the links still open the full-size file. */
(() => {
  const triggers = [...document.querySelectorAll('a[data-lightbox]')];
  if (!triggers.length || typeof HTMLDialogElement !== 'function') return;

  const items = triggers.map((a) => {
    const img = a.querySelector('img:not([src$=".svg"])') || a.querySelector('img');
    return {
      type: a.dataset.lightbox === 'video' ? 'video' : 'image',
      src: a.getAttribute('href'),
      poster: a.dataset.poster || '',
      caption: a.dataset.caption || '',
      alt: (img && img.alt) || a.dataset.caption || '',
      thumb: img,
    };
  });

  const dlg = document.createElement('dialog');
  dlg.className = 'lb';
  dlg.setAttribute('aria-label', 'Image and video viewer');
  dlg.innerHTML = `
    <div class="lb__bar">
      <p class="lb__count pixel" aria-live="polite"></p>
      <button class="lb__btn lb__close" type="button" aria-label="Close viewer">X</button>
    </div>
    <button class="lb__btn lb__prev" type="button" aria-label="Previous">&lt;</button>
    <div class="lb__stage"></div>
    <button class="lb__btn lb__next" type="button" aria-label="Next">&gt;</button>
    <p class="lb__caption pixel"></p>
    <nav class="lb__thumbs" aria-label="All images and videos"><ol class="lb__thumb-list"></ol></nav>`;
  document.body.append(dlg);

  const stage = dlg.querySelector('.lb__stage');
  const count = dlg.querySelector('.lb__count');
  const caption = dlg.querySelector('.lb__caption');
  const strip = dlg.querySelector('.lb__thumbs');
  let index = 0;
  if (items.length < 2) dlg.dataset.single = '';

  // Thumbnail strip: one button per item, reusing the small images already on the page.
  // Roving tabindex: only the current thumbnail is in the Tab order; arrow keys move between them.
  const thumbs = items.map((it, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lb__thumb';
    if (it.type === 'video') b.dataset.video = '';
    b.tabIndex = -1;
    b.setAttribute('aria-label', `${i + 1}. ${it.caption || it.alt}${it.type === 'video' ? ' (video)' : ''}`);
    const src = it.type === 'video' && it.poster ? it.poster
      : (it.thumb && (it.thumb.currentSrc || it.thumb.getAttribute('src'))) || it.src;
    const im = document.createElement('img');
    im.src = src;
    im.alt = '';
    im.loading = 'lazy';
    im.decoding = 'async';
    im.draggable = false;
    b.append(im);
    if (it.type === 'video') {
      const play = document.createElement('span');
      play.className = 'lb__thumb-play';
      play.setAttribute('aria-hidden', 'true');
      b.append(play);
    }
    b.addEventListener('click', () => { index = i; render(); b.focus(); });
    li.append(b);
    strip.firstElementChild.append(li);
    return b;
  });

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function syncThumbs(smooth) {
    thumbs.forEach((b, i) => {
      const on = i === index;
      b.tabIndex = on ? 0 : -1;
      if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    // Keep the current thumbnail centred in the strip without scrolling the page.
    const b = thumbs[index];
    const left = b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2;
    strip.scrollTo({ left, behavior: smooth && !reduceMotion.matches ? 'smooth' : 'auto' });
  }

  let opener = null;
  const cache = new Map();

  function preload(i) {
    const it = items[(i + items.length) % items.length];
    if (it.type !== 'image' || cache.has(it.src)) return;
    const im = new Image();
    im.decoding = 'async';
    im.src = it.src;
    cache.set(it.src, im);
  }

  function render() {
    const it = items[index];
    stage.replaceChildren();
    if (it.type === 'video') {
      const v = document.createElement('video');
      v.src = it.src;
      v.poster = it.poster;
      v.controls = true;
      v.playsInline = true;
      v.preload = 'auto';
      v.setAttribute('aria-label', it.alt);
      stage.append(v);
      const p = v.play();
      if (p) p.catch(() => {});
    } else {
      const im = document.createElement('img');
      im.alt = it.alt;
      const full = cache.get(it.src);
      // Show the already-loaded thumbnail at once, then swap in the full-size file.
      if (full && full.complete && full.naturalWidth) {
        im.src = it.src;
      } else {
        im.src = (it.thumb && it.thumb.currentSrc) || it.src;
        preload(index);
        const loader = cache.get(it.src);
        loader.addEventListener('load', () => { if (stage.contains(im)) im.src = it.src; }, { once: true });
      }
      stage.append(im);
    }
    count.textContent = `${index + 1} / ${items.length}`;
    caption.textContent = it.caption;
    if (dlg.open) syncThumbs(true);
    preload(index + 1);
    preload(index - 1);
  }

  function go(step) {
    if (items.length < 2) return;
    index = (index + step + items.length) % items.length;
    render();
  }

  function open(i, from) {
    index = i;
    opener = from;
    document.documentElement.classList.add('lb-open');
    render();
    dlg.showModal();
    syncThumbs(false); // needs layout, so after the dialog is shown
    dlg.querySelector('.lb__close').focus();
  }

  dlg.addEventListener('close', () => {
    stage.replaceChildren(); // stops any playing video
    document.documentElement.classList.remove('lb-open');
    if (opener) opener.focus();
  });

  triggers.forEach((a, i) => {
    a.setAttribute('aria-haspopup', 'dialog');
    a.addEventListener('click', (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      open(i, a);
    });
  });

  dlg.querySelector('.lb__close').addEventListener('click', () => dlg.close());
  dlg.querySelector('.lb__prev').addEventListener('click', () => go(-1));
  dlg.querySelector('.lb__next').addEventListener('click', () => go(1));

  dlg.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLVideoElement && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return; // let video seek
    const inStrip = strip.contains(e.target);
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    else if (e.key === 'Home') { e.preventDefault(); index = 0; render(); }
    else if (e.key === 'End') { e.preventDefault(); index = items.length - 1; render(); }
    else return;
    if (inStrip) thumbs[index].focus({ preventScroll: true }); // focus follows the current thumbnail
  });

  // Click on the empty area around the media closes the viewer.
  let swiped = false;
  dlg.addEventListener('click', (e) => {
    if (swiped) { swiped = false; return; }
    if (e.target === dlg || e.target === stage) dlg.close();
  });

  // Swipe left/right on touch screens (not on the video, whose controls need drags).
  let sx = 0, sy = 0, tracking = false;
  stage.addEventListener('pointerdown', (e) => {
    tracking = e.pointerType !== 'mouse' && !(e.target instanceof HTMLVideoElement);
    sx = e.clientX; sy = e.clientY;
  });
  stage.addEventListener('pointerup', (e) => {
    if (!tracking) return;
    tracking = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      swiped = true;
      setTimeout(() => { swiped = false; }, 400);
      go(dx < 0 ? 1 : -1);
    }
  });
  stage.addEventListener('pointercancel', () => { tracking = false; });
})();
