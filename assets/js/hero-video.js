/* Case study hero: show the YouTube thumbnail with a pixel play button, and load the
   player only when it's pressed, so the page stays fast. */
(function () {
  var box = document.querySelector('.hf-video[data-youtube]');
  if (!box) return;
  var id = box.getAttribute('data-youtube');
  var poster = box.querySelector('.hf-video__poster');
  var play = box.querySelector('.hf-video__play');

  // Not every video has a full-size thumbnail; YouTube serves a tiny placeholder instead
  function checkPoster() {
    if (poster.naturalWidth && poster.naturalWidth <= 120) {
      poster.src = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';
    }
  }
  if (poster.complete) checkPoster(); else poster.addEventListener('load', checkPoster);

  play.addEventListener('click', function () {
    var frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1';
    frame.title = 'Arkheron video';
    frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    box.replaceChildren(frame);
    frame.focus();
  });
})();
