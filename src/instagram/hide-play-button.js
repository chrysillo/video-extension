// Nothing in front of a paused video: Instagram's play button over its
// centre is made invisible. It still takes clicks, so clicking the middle
// of the video plays it as before.
(() => {
  'use strict';

  if (!NoVideoLoop.isOn('instagram:hide-play-button')) return;

  const { watchVideos, playButtonOf, onMediaEvent, isOnScreen, pageThinksPaused } = NoVideoLoop;

  // Instagram draws its play button a moment after the pause, so look again
  // shortly after.
  const RECHECK_DELAYS_MS = [50, 150, 300];

  // video -> the play button hidden on it
  const hidden = new Map();

  const restore = (video) => {
    hidden.get(video)?.style.removeProperty('opacity');
    hidden.delete(video);
  };

  const render = (video) => {
    // Instagram also shows it on a video it has failed to pause.
    if (!pageThinksPaused(video)) {
      restore(video);
      return;
    }
    // Looked for only on screen: it's searched for by what's under a point.
    if (!isOnScreen(video)) return;
    // Already hidden: no need to search again on every scroll frame.
    if (hidden.get(video)?.isConnected) return;
    const button = playButtonOf(video);
    if (!button || button === hidden.get(video)) return;
    restore(video);
    button.style.setProperty('opacity', '0', 'important');
    hidden.set(video, button);
  };

  const scheduleRender = watchVideos({ render, forget: restore });
  onMediaEvent('pause', () => {
    for (const delay of RECHECK_DELAYS_MS) setTimeout(scheduleRender, delay);
  });
})();
