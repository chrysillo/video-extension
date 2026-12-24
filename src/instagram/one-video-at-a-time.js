// Starting a video pauses the one that was playing. Instagram's own attempt
// is ignored while a post's comments are open beside the feed.
(() => {
  'use strict';

  const { onMediaEvent, pauseMedia } = NoVideoLoop;

  let current = null;

  onMediaEvent('play', (video) => {
    // Already stopped again as autoplay.
    if (video.paused || video === current) return;
    if (current && !current.paused) pauseMedia(current);
    current = video;
  });
})();
