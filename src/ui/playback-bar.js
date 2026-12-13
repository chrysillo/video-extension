// A playback bar just under each video, never over it: the play/pause
// button, elapsed time, a seek bar, the length, a button that cycles the
// playback speed, a button that does what a plain click on the video would
// have (opens Instagram's viewer) and the loop button. Feed posts get room
// for it under the video. Elsewhere it goes under the video if that spot is
// free, or above it, and is left out where neither is. Other scripts add
// their own buttons to either end of the bar with `addBarControl`.
(() => {
  'use strict';

  if (!NoVideoLoop.isOn('instagram:playback-bar')) return;

  const {
    watchVideos, visibleShare, isCoveredAt, isOnScreen, onMediaEvent, onDomChange, markOwn,
  } = NoVideoLoop;

  const BAR_HEIGHT = 32;
  const MARGIN = 8;
  // Room made under a feed post's video for the bar.
  const ROOM = BAR_HEIGHT + 2 * MARGIN;
  // How far a box may differ in size from its video and still be its frame.
  const SIZE_SLACK = 2;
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
    .icon {
      min-width: 0;
      display: flex;
      align-items: center;
    }
    .icon[aria-pressed="false"] { opacity: 0.6; }
    .icon svg {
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

  // Buttons other scripts put at the start or end of the bar, in the order
  // added. Each is { end, label, iconPaths, onClick(video), state(video) },
  // where `end` puts it at the right-hand end instead of the start, and
  // `state` returns { iconPaths?, label?, pressed? } to show the video's
  // current state.
  const barControls = [];
  const addBarControl = (control) => {
    barControls.push(control);
  };

  const FULL_ICON = ['M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'];

  // A 24x24 line icon from SVG path data. Built with DOM calls rather than
  // innerHTML, which a site's Trusted Types policy may reject.
  const createIcon = (paths) => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    for (const d of paths) {
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', d);
      svg.append(path);
    }
    return svg;
  };

  const formatTime = (s) => {
    if (!Number.isFinite(s)) return '0:00';
    const m = Math.floor(s / 60);
    return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  };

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
    full.className = 'icon';
    full.title = 'Open full video';
    full.setAttribute('aria-label', 'Open full video');
    full.append(createIcon(FULL_ICON));
    const controls = barControls.map((control) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'icon';
      button.addEventListener('click', () => {
        control.onClick(video);
        update();
      });
      let shownIcon = null;
      const refresh = () => {
        const state = control.state?.(video) ?? {};
        const label = state.label ?? control.label;
        const iconPaths = state.iconPaths ?? control.iconPaths;
        button.title = label;
        button.setAttribute('aria-label', label);
        if (state.pressed === undefined) button.removeAttribute('aria-pressed');
        else button.setAttribute('aria-pressed', String(state.pressed));
        if (iconPaths !== shownIcon) {
          button.replaceChildren(createIcon(iconPaths));
          shownIcon = iconPaths;
        }
      };
      return { button, refresh, end: Boolean(control.end) };
    });
    bar.append(
      ...controls.filter((c) => !c.end).map((c) => c.button),
      elapsed, seek, total, speed, full,
      ...controls.filter((c) => c.end).map((c) => c.button),
    );
    root.append(bar);
    markOwn(host);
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
      for (const control of controls) control.refresh();
    };

    return { host, update };
  };

  // The frame of a feed post's video: the outermost box around it that is
  // still the video's size. Null outside feed posts, where a gap under the
  // video could squash the post viewer's layout.
  const frameOf = (video) => {
    const article = video.closest('article');
    if (!article || video.closest('[role="dialog"]')) return null;
    const r = video.getBoundingClientRect();
    let frame = null;
    for (let el = video.parentElement; el && el !== article; el = el.parentElement) {
      const b = el.getBoundingClientRect();
      if (Math.abs(b.width - r.width) > SIZE_SLACK || Math.abs(b.height - r.height) > SIZE_SLACK) break;
      frame = el;
    }
    return frame;
  };

  // video -> its frame, once room has been made under it
  const frames = new WeakMap();

  // Pushes what follows a feed video down to make room for the bar under
  // it. Returns the frame, or null outside feed posts.
  const makeRoom = (video) => {
    let frame = frames.get(video);
    if (!frame?.isConnected || !frame.contains(video)) {
      frame = frameOf(video);
      if (!frame) return null;
      frames.set(video, frame);
    }
    const room = `${ROOM}px`;
    if (frame.style.marginBottom !== room) frame.style.setProperty('margin-bottom', room, 'important');
    return frame;
  };

  const hide = (entry) => {
    if (entry) entry.host.style.display = 'none';
  };

  // The dialog open over the page, if any, found once per pass.
  let openDialog = null;
  const before = () => {
    openDialog = [...document.querySelectorAll('[role="dialog"]')]
      .find((d) => d.getBoundingClientRect().width > 0) ?? null;
  };

  const render = (video) => {
    const rect = video.getBoundingClientRect();
    let entry = bars.get(video);
    if (rect.width < MIN_VIDEO_WIDTH) {
      hide(entry);
      return;
    }
    // Made for every feed video, seen or not.
    const frame = makeRoom(video);
    if (!isOnScreen(video) || visibleShare(video) < MIN_VISIBLE_SHARE) {
      hide(entry);
      return;
    }
    // A dialog the video isn't in (Instagram's post viewer) sits over the
    // feed, so the feed's bars hide while it is open.
    if (openDialog && !openDialog.contains(video)) {
      hide(entry);
      return;
    }

    const box = frame ? frame.getBoundingClientRect() : rect;
    const left = box.left;
    const width = box.width;
    const isClear = (top) => {
      const midY = top + BAR_HEIGHT / 2;
      return top >= 0 && top + BAR_HEIGHT <= window.innerHeight &&
        [left + 4, left + width / 2, left + width - 4].every((x) => !isCoveredAt(video, x, midY));
    };
    // Under the video; above it where the spot under it is taken. Never
    // over it.
    const below = box.bottom + MARGIN;
    const above = box.top - MARGIN - BAR_HEIGHT;
    let top = null;
    if (frame || isClear(below)) top = below;
    else if (isClear(above)) top = above;
    if (top === null) {
      hide(entry);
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

  // Make room under feed videos as soon as Instagram adds them, before
  // they're drawn, rather than on the next render.
  onDomChange((added) => {
    for (const node of added) {
      const videos = node.localName === 'video' ? [node] : node.querySelectorAll('video');
      for (const video of videos) {
        if (video.getBoundingClientRect().width >= MIN_VIDEO_WIDTH) makeRoom(video);
      }
    }
  });

  const forget = (video) => {
    bars.get(video)?.host.remove();
    bars.delete(video);
  };

  watchVideos({ before, render, forget });
  for (const type of ['timeupdate', 'play', 'pause']) onMediaEvent(type, (video) => bars.get(video)?.update());
  for (const type of ['ratechange', 'loadedmetadata', 'play']) onMediaEvent(type, applyChosenSpeed);

  // Keep presses on the bar from the site (a click can open the post or
  // pause a Reel). Stopped at the bar's host on the way back up, after the
  // bar's own controls have had them.
  const PRESS_EVENTS = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'dblclick', 'touchstart', 'touchend'];
  const stopAtHost = (host) => {
    for (const type of PRESS_EVENTS) host.addEventListener(type, (e) => e.stopPropagation());
  };
  Object.assign(NoVideoLoop, { addBarControl });
})();
