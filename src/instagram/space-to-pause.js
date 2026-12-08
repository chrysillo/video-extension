// The space bar plays or pauses the video on screen instead of letting
// Instagram scroll to the next post or Reel. Typing in a text box is left
// alone.
(() => {
  'use strict';

  const { visibleRect, requestPlay } = NoVideoLoop;

  const isTyping = (target) =>
    target instanceof Element &&
    !!target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]');

  const visibleArea = (video) => {
    const r = visibleRect(video);
    if (!r) return 0;
    const width = Math.min(r.right, innerWidth) - Math.max(r.left, 0);
    const height = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    return width > 0 && height > 0 ? width * height : 0;
  };

  // The playing video if one is on screen, otherwise the most visible one.
  const findTargetVideo = () => {
    let best = null;
    let bestScore = 0;
    for (const video of document.querySelectorAll('video')) {
      const area = visibleArea(video);
      if (!area) continue;
      const score = area + (video.paused ? 0 : Number.MAX_SAFE_INTEGER / 2);
      if (score > bestScore) {
        best = video;
        bestScore = score;
      }
    }
    return best;
  };

  const togglePlayback = (video) => {
    if (!video.paused) {
      video.pause();
      return;
    }
    if (video.duration - video.currentTime < 0.5) video.currentTime = 0;
    requestPlay(video);
    video.play().catch(() => {});
  };

  const isSpace = (e) => e.key === ' ' || e.code === 'Space';

  const shouldHandle = (e) =>
    isSpace(e) && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(e.target);

  window.addEventListener('keydown', (e) => {
    if (!shouldHandle(e)) return;
    const video = findTargetVideo();
    if (!video) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) togglePlayback(video);
  }, true);

  // Instagram may also act on the key's release or press.
  for (const type of ['keyup', 'keypress']) {
    window.addEventListener(type, (e) => {
      if (!shouldHandle(e) || !findTargetVideo()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
  }
})();
