// Keys that act on the video on screen instead of reaching Instagram.
// Typing in a text box is left alone, as are Ctrl, Cmd and Alt combinations.
(() => {
  'use strict';

  const { visibleRect } = NoVideoLoop;

  const isTyping = (target) =>
    target instanceof Element &&
    !!target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]');

  const visibleArea = (video) => {
    const r = visibleRect(video);
    return r ? r.width * r.height : 0;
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

  // Runs `act(video, event)` once per press of a key `isKey(event)` accepts.
  // With no video on screen the key works as normal.
  const onVideoKey = (isKey, act) => {
    // Instagram may also act on the key's release or press.
    for (const type of ['keydown', 'keyup', 'keypress']) {
      window.addEventListener(type, (e) => {
        if (!isKey(e) || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
        const video = findTargetVideo();
        if (!video) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (type === 'keydown' && !e.repeat) act(video, e);
      }, true);
    }
  };

  Object.assign(NoVideoLoop, { onVideoKey });
})();
