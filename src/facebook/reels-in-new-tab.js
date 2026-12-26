// Clicking a link to a reel (a tile, a post's Enlarge button or its time)
// opens the reel in a new tab. Loaded before the in-place playback, which
// would otherwise take clicks on tiles that preview their video.
(() => {
  'use strict';

  const { reelId, pauseMedia } = NoVideoLoop;

  window.addEventListener('click', (e) => {
    if (e.button !== 0 || !(e.target instanceof Element)) return;
    // The closest control, so buttons inside a tile still work.
    const link = e.target.closest('a[href], button, [role="button"]');
    const id = link?.matches('a[href]') && reelId(link.pathname);
    // Links to the reel already open, such as its comments' times.
    if (!id || id === reelId(location.pathname)) return;
    // The browser follows the link itself, as Facebook never hears the click.
    link.target = '_blank';
    e.stopImmediatePropagation();
    // The reel plays with sound in its tab, unless that opens in the background.
    if (!e.metaKey && !e.ctrlKey) document.querySelectorAll('video').forEach(pauseMedia);
  }, true);
})();
