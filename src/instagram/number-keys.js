// The number keys jump through the video on screen: 0 goes to the start,
// 1 to 10% in, 2 to 20%, up to 9 for 90%.
(() => {
  'use strict';

  const { onVideoKey } = NoVideoLoop;

  onVideoKey((e) => /^[0-9]$/.test(e.key), (video, e) => {
    // Not known until the video has started loading.
    if (!Number.isFinite(video.duration)) return;
    video.currentTime = (video.duration * Number(e.key)) / 10;
  });
})();
