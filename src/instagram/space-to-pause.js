// The space bar plays or pauses the video on screen instead of letting
// Instagram scroll to the next post or Reel.
(() => {
  'use strict';

  const { onVideoKey, togglePlayback } = NoVideoLoop;

  onVideoKey((e) => e.key === ' ' || e.code === 'Space', (video) => togglePlayback(video));
})();
