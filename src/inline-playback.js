// On the home feed (and wherever a site's script adds), clicking a video plays or pauses it in place instead of
// opening the post. Small controls on the video (mute, tags, the player's
// control bar) still work.
(() => {
  'use strict';

  const { pointIsOver, togglePlayback, isOwn, AUDIO_ICON } = NoVideoLoop;

  // A clickable element covering less than this share of the video is
  // treated as one of the player's own buttons and left alone.
  const CONTROL_MAX_AREA_RATIO = 0.25;

  // Instagram's feed is "/", Facebook's is "/" or "/home.php".
  const HOME_FEED_PATHS = ['/', '/home.php'];

  // The address changes while a post's comments are open beside the feed.
  const isHomeFeed = () => HOME_FEED_PATHS.includes(location.pathname) || Boolean(NoVideoLoop.sidePanel);

  // Sites layer overlays above the <video>, so the click target is
  // rarely the video itself. Walk up until a video sits under the cursor.
  const findVideoUnder = (target, x, y) => {
    for (let el = target; el && el !== document.body; el = el.parentElement) {
      if (el instanceof HTMLVideoElement) return el;
      for (const video of el.querySelectorAll('video')) {
        if (pointIsOver(video, x, y)) return video;
      }
    }
    return null;
  };

  // The video a press or click is on, if it's one that plays in place.
  const inPlaceVideoAt = (e) => {
    const video = findVideoUnder(e.target, e.clientX, e.clientY);
    return video && (isHomeFeed() || NoVideoLoop.playsInPlace(video)) ? video : null;
  };

  const area = (el) => {
    const r = el.getBoundingClientRect();
    return r.width * r.height;
  };

  // Instagram's mute button is a plain div with no role. Spot it by the
  // speaker icon inside it: a small element holding an audio icon. Volume
  // and progress sliders are found the same way, as the click often lands on
  // a plain div around the slider.
  const ICON_OR_SLIDER = `${AUDIO_ICON}, [role="slider"], input[type="range"]`;

  const isIconOrSlider = (target, video) => {
    for (let el = target; el && !el.contains(video); el = el.parentElement) {
      if (area(el) >= area(video) * CONTROL_MAX_AREA_RATIO) return false;
      if (el.matches(ICON_OR_SLIDER) || el.querySelector(ICON_OR_SLIDER)) return true;
    }
    return false;
  };

  const isPlayerControl = (target, video) => {
    if (isIconOrSlider(target, video)) return true;
    const control = target.closest('button, [role="button"], a[href], input, textarea');
    if (!control || control.contains(video)) return false;
    return area(control) < area(video) * CONTROL_MAX_AREA_RATIO;
  };

  // Letting go of a dragged slider over the picture gives a click on the
  // video, so remember whether the press began on a control.
  let pressedControl = false;
  window.addEventListener('pointerdown', (e) => {
    const video = inPlaceVideoAt(e);
    pressedControl = Boolean(video) && isPlayerControl(e.target, video);
  }, true);

  window.addEventListener('click', (e) => {
    const endsControlDrag = pressedControl;
    pressedControl = false;
    if (e.button !== 0 || NoVideoLoop.passNextClick) return;
    // Our own playback bar now sits inside the player.
    if (e.composedPath().some(isOwn)) return;
    const video = inPlaceVideoAt(e);
    if (!video || isPlayerControl(e.target, video)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!endsControlDrag) togglePlayback(video);
  }, true);
})();
