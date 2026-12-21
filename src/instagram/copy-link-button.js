// A button at the bottom-left of each video, above the playback bar, shown
// while the pointer is over the video, that copies the post's link to the clipboard.
// It floats over the page, so no space is added around the video.
(() => {
  'use strict';

  if (!NoVideoLoop.isOn('instagram:copy-link-button')) return;

  if (window.top !== window) return;

  const { watchVideos, visibleShare, isOnScreen, markOwn } = NoVideoLoop;

  const SIZE = 28;
  // The playback bar sits 8 px in from the video's bottom-left corner and is
  // 32 px high; the button lines up with its left edge, 8 px above it.
  const LEFT = 8;
  const BOTTOM = 8 + 32 + 8;
  const MIN_VIDEO_WIDTH = 200;
  const MIN_VISIBLE_SHARE = 0.5;
  const COPIED_FOR = 1500;

  const LINK_ICON = [
    'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7',
    'M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  ];
  const DONE_ICON = ['M5 12l5 5 9-10'];

  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    button {
      all: unset;
      box-sizing: border-box;
      width: ${SIZE}px;
      height: ${SIZE}px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      background: rgba(0, 0, 0, 0.55);
      color: #fff;
      cursor: pointer;
    }
    svg {
      width: 14px;
      height: 14px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2.4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    button:focus-visible { outline: 2px solid #fff; }
  `);

  // Built with DOM calls rather than innerHTML, which a site's Trusted Types
  // policy may reject.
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

  // The post's own link (its date links to it in the feed), or the page's
  // when the video isn't in a feed post (a post or Reel page, the viewer).
  const postUrl = (video) => {
    const post = video.closest('article');
    const link = post?.querySelector('a[href*="/p/"], a[href*="/reel/"]');
    return link ? new URL(link.getAttribute('href'), location.href).href : location.href;
  };

  const PRESS_EVENTS = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'dblclick', 'touchstart', 'touchend'];

  const createButton = (video) => {
    const host = document.createElement('div');
    host.style.cssText = 'position: fixed; z-index: 2147483647; display: none; left: 0; top: 0;';
    const root = host.attachShadow({ mode: 'closed' });
    root.adoptedStyleSheets = [sheet];
    const button = document.createElement('button');
    button.type = 'button';
    button.title = 'Copy link';
    button.setAttribute('aria-label', 'Copy link');
    button.append(createIcon(LINK_ICON));
    root.append(button);
    markOwn(host);

    let reset = 0;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(postUrl(video));
      } catch {
        return;
      }
      button.title = 'Copied';
      button.replaceChildren(createIcon(DONE_ICON));
      clearTimeout(reset);
      reset = setTimeout(() => {
        button.title = 'Copy link';
        button.replaceChildren(createIcon(LINK_ICON));
      }, COPIED_FOR);
    });
    // Keep presses from the site, which would open the post or pause it.
    for (const type of PRESS_EVENTS) host.addEventListener(type, (e) => e.stopPropagation());
    return host;
  };

  const hosts = new Map();
  const writes = [];

  let pointerX = -1;
  let pointerY = -1;
  const isPointerIn = (r) =>
    pointerX >= r.left && pointerX <= r.right && pointerY >= r.top && pointerY <= r.bottom;

  let openDialog = null;
  const before = () => {
    openDialog = [...document.querySelectorAll('[role="dialog"]')]
      .find((d) => d.getBoundingClientRect().width > 0) ?? null;
  };

  const after = () => {
    for (const write of writes) write();
    writes.length = 0;
  };

  const hide = (host) => {
    if (host && host.style.display !== 'none') writes.push(() => { host.style.display = 'none'; });
  };

  const render = (video) => {
    const rect = video.getBoundingClientRect();
    const known = hosts.get(video);
    if (rect.width < MIN_VIDEO_WIDTH || !isPointerIn(rect) || !isOnScreen(video) ||
        visibleShare(video) < MIN_VISIBLE_SHARE || (openDialog && !openDialog.contains(video))) {
      hide(known);
      return;
    }
    const bottom = Math.min(rect.bottom, window.innerHeight);
    const left = rect.left + LEFT;
    const top = bottom - BOTTOM - SIZE;
    const host = known ?? createButton(video);
    if (!known) hosts.set(video, host);
    writes.push(() => {
      if (!host.isConnected) document.documentElement.append(host);
      host.style.left = `${left}px`;
      host.style.top = `${top}px`;
      host.style.display = 'block';
    });
  };

  const forget = (video) => {
    hosts.get(video)?.remove();
    hosts.delete(video);
  };

  const scheduleRender = watchVideos({ before, render, after, forget });
  window.addEventListener('pointermove', (e) => {
    pointerX = e.clientX;
    pointerY = e.clientY;
    scheduleRender();
  }, { capture: true, passive: true });
  document.addEventListener('pointerleave', () => {
    pointerX = -1;
    pointerY = -1;
    scheduleRender();
  });
})();
