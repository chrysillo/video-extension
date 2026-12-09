// A playback bar along the bottom of each video: elapsed time, a seek bar,
// the length, a button that cycles the playback speed, and a button that
// does what a plain click on the video would have (opens Instagram's
// viewer). It shows while the pointer is over the video or the bar, and
// while the video is paused.
(() => {
  'use strict';

  const { watchVideos, visibleShare, isCoveredAt, pointIsOver, onMediaEvent, createIcon } = NoVideoLoop;

  const BAR_HEIGHT = 32;
  const MARGIN = 8;
  // Room left at the right for Instagram's mute button.
  const RIGHT_GAP = 48;
  const MIN_VIDEO_WIDTH = 200;
  const MIN_VISIBLE_SHARE = 0.5;
  const SPEEDS = [1, 1.25, 1.5, 1.75, 2];

  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    .bar {
      box-sizing: border-box;
      height: ${BAR_HEIGHT}px;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 0 10px;
      border-radius: ${BAR_HEIGHT / 2}px;
      background: rgba(0, 0, 0, 0.55);
      color: #fff;
      font: 12px/1 system-ui, sans-serif;
      font-variant-numeric: tabular-nums;
    }
    input {
      flex: 1;
      min-width: 0;
      margin: 0;
      accent-color: #fff;
      cursor: pointer;
    }
    button {
      all: unset;
      min-width: 34px;
      text-align: center;
      cursor: pointer;
      font-weight: 600;
      border-radius: 4px;
    }
    .full {
      min-width: 0;
      display: flex;
      align-items: center;
    }
    .full svg {
      width: 16px;
      height: 16px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2.2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    button:focus-visible { outline: 2px solid #fff; }
  `);

  const FULL_ICON = ['M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'];

  const formatTime = (s) => {
    if (!Number.isFinite(s)) return '0:00';
    const m = Math.floor(s / 60);
    return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  };

  // Hosts of our bars, so their presses never reach the page.
  const hosts = new WeakSet();
  // video -> { host, update }
  const bars = new Map();
  // Post (or video) -> speed the user chose, put back if the site resets it.
  // Keyed by the post so every slide of a carousel keeps the speed.
  const chosenSpeeds = new WeakMap();
  const speedKey = (video) => video.closest('article, [role="dialog"]') ?? video;
  const applyChosenSpeed = (video) => {
    const chosen = chosenSpeeds.get(speedKey(video));
    if (chosen && video.playbackRate !== chosen) video.playbackRate = chosen;
  };

  let pointer = { x: -1, y: -1 };
  window.addEventListener('pointermove', (e) => {
    pointer = { x: e.clientX, y: e.clientY };
  }, { capture: true, passive: true });

  const createBar = (video) => {
    const host = document.createElement('div');
    // Fixed over the whole page: inside the player, Instagram's own layers
    // sat on top of the bar and took its clicks. A dialog or menu the site
    // opens over the video hides the bar instead (see `covered` below).
    host.style.cssText = 'position: fixed; z-index: 2147483647; display: none; left: 0; top: 0;';
    const root = host.attachShadow({ mode: 'closed' });
    root.adoptedStyleSheets = [sheet];

    const bar = document.createElement('div');
    bar.className = 'bar';
    const elapsed = document.createElement('span');
    const seek = document.createElement('input');
    seek.type = 'range';
    seek.min = '0';
    seek.step = 'any';
    seek.setAttribute('aria-label', 'Seek');
    const total = document.createElement('span');
    const speed = document.createElement('button');
    speed.type = 'button';
    speed.title = 'Playback speed';
    const full = document.createElement('button');
    full.type = 'button';
    full.className = 'full';
    full.title = 'Open full video';
    full.setAttribute('aria-label', 'Open full video');
    full.append(createIcon(FULL_ICON));
    bar.append(elapsed, seek, total, speed, full);
    root.append(bar);
    hosts.add(host);
    stopAtHost(host);

    let seeking = false;
    seek.addEventListener('pointerdown', () => { seeking = true; });
    seek.addEventListener('change', () => { seeking = false; });
    seek.addEventListener('input', () => {
      video.currentTime = Number(seek.value);
    });
    speed.addEventListener('click', () => {
      const next = SPEEDS[(SPEEDS.indexOf(video.playbackRate) + 1) % SPEEDS.length] ?? 1;
      chosenSpeeds.set(speedKey(video), next);
      video.playbackRate = next;
      update();
    });

    // Click the middle of the video the way the site sees a normal click,
    // letting it through the in-place playback so the site opens its viewer.
    full.addEventListener('click', () => {
      const r = video.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const target = document.elementFromPoint(x, y);
      if (!target) return;
      const init = { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, button: 0 };
      NoVideoLoop.passNextClick = true;
      try {
        target.dispatchEvent(new PointerEvent('pointerdown', init));
        target.dispatchEvent(new MouseEvent('mousedown', init));
        target.dispatchEvent(new PointerEvent('pointerup', init));
        target.dispatchEvent(new MouseEvent('mouseup', init));
        target.dispatchEvent(new MouseEvent('click', init));
      } finally {
        NoVideoLoop.passNextClick = false;
      }
    });

    const update = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      seek.max = String(duration);
      if (!seeking) seek.value = String(video.currentTime);
      elapsed.textContent = formatTime(video.currentTime);
      total.textContent = formatTime(duration);
      speed.textContent = `${video.playbackRate}×`;
    };

    return { host, update };
  };

  const shouldShow = (video, rect) =>
    rect.width >= MIN_VIDEO_WIDTH &&
    visibleShare(video) >= MIN_VISIBLE_SHARE &&
    (video.paused || pointIsOver(video, pointer.x, pointer.y));

  const render = (video) => {
    const rect = video.getBoundingClientRect();
    let entry = bars.get(video);
    const hovered = entry && entry.host.matches(':hover');
    if (!hovered && !shouldShow(video, rect)) {
      if (entry) entry.host.style.display = 'none';
      return;
    }
    const left = rect.left + MARGIN;
    const width = rect.width - MARGIN - RIGHT_GAP;
    const top = rect.bottom - MARGIN - BAR_HEIGHT;
    const midY = top + BAR_HEIGHT / 2;
    // A dialog the video isn't in (Instagram's post viewer) sits over the
    // feed, so the feed's bars hide while it is open.
    const dialog = [...document.querySelectorAll('[role="dialog"]')]
      .find((d) => d.getBoundingClientRect().width > 0);
    const covered = (dialog && !dialog.contains(video)) ||
      [left + 4, left + width / 2, left + width - 4].some((x) => isCoveredAt(video, x, midY));
    if (covered) {
      if (entry) entry.host.style.display = 'none';
      return;
    }
    if (!entry) {
      entry = createBar(video);
      bars.set(video, entry);
    }
    const { host } = entry;
    if (!host.isConnected) document.documentElement.append(host);
    host.style.width = `${width}px`;
    host.style.left = `${left}px`;
    host.style.top = `${top}px`;
    host.style.display = 'block';
    entry.update();
  };

  const forget = (video) => {
    bars.get(video)?.host.remove();
    bars.delete(video);
  };

  const scheduleRender = watchVideos({ render, forget });
  window.addEventListener('pointermove', scheduleRender, { capture: true, passive: true });
  onMediaEvent('timeupdate', (video) => bars.get(video)?.update());
  for (const type of ['ratechange', 'loadedmetadata', 'play']) onMediaEvent(type, applyChosenSpeed);

  // Keep presses on the bar from the site (a click can open the post or
  // pause a Reel). Stopped at the bar's host on the way back up, after the
  // bar's own controls have had them.
  const PRESS_EVENTS = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'dblclick', 'touchstart', 'touchend'];
  const stopAtHost = (host) => {
    for (const type of PRESS_EVENTS) host.addEventListener(type, (e) => e.stopPropagation());
  };
  NoVideoLoop.isPlaybackBar = (el) => hosts.has(el);
})();
