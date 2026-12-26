// A reel opened in a new tab plays straight away, with sound. A tab opened in
// the background waits until it's looked at.
(() => {
  'use strict';

  const { onMediaEvent, requestPlay, isReelPage, findReel } = NoVideoLoop;

  // Opened by a link, rather than reloaded or reached from another page.
  const isNewTab = () =>
    window === window.top && history.length === 1 &&
    performance.getEntriesByType('navigation')[0]?.type === 'navigate';

  if (!isReelPage() || !isNewTab()) return;

  const UNMUTE = '[role="button"][aria-label="Unmute"]';

  // Uses Facebook's own button if there is one, so that it shows the sound
  // is on.
  const unmute = (reel) => {
    let el = reel.parentElement;
    while (el && !el.querySelector(UNMUTE)) el = el.parentElement;
    el?.querySelector(UNMUTE).click();
    reel.muted = false;
  };

  const play = (reel) => {
    requestPlay(reel);
    return reel.play();
  };

  // For when the browser won't allow sound before the tab has been clicked:
  // plays without it, and turns it on at the first click or key press.
  const playMuted = (reel) => {
    reel.muted = true;
    play(reel).catch(() => {});
    const onPress = () => {
      for (const type of ['pointerup', 'keydown']) window.removeEventListener(type, onPress, true);
      reel.muted = false;
    };
    for (const type of ['pointerup', 'keydown']) window.addEventListener(type, onPress, true);
  };

  let isShown = false;
  let isStarted = false;
  const start = () => {
    if (isStarted || !isShown || !isReelPage()) return;
    const reel = findReel();
    if (!reel?.readyState) return;
    isStarted = true;
    unmute(reel);
    play(reel).catch((err) => {
      if (err.name === 'NotAllowedError') playMuted(reel);
    });
  };

  onMediaEvent('canplay', start);
  // Frames are only drawn once the tab is really on screen, whatever the page
  // is told about being visible.
  requestAnimationFrame(() => {
    isShown = true;
    start();
  });
})();
