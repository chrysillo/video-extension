// Nothing over the video in Instagram's full-size viewer (Reels and opened
// posts): the account name, caption, audio and any buttons laid over the
// picture are hidden. The volume control, our own buttons and what's needed
// to get around (close, back, next) stay. Things beside the video are left
// alone. Only visibility changes, so the layout stays the same.
(() => {
  'use strict';

  if (!NoVideoLoop.isOn('instagram:clean-viewer')) return;

  if (window.top !== window) return;

  const {
    addStyle, onDomChange, onTick, isOnScreen, rectContains, isOpaque, AUDIO_ICON, X_BUTTON_CLASS,
  } = NoVideoLoop;

  const MARK = 'data-nvl-over-video';
  const SHADE_MARK = 'data-nvl-video-shade';

  addStyle(`
    [${MARK}], [${MARK}] * { visibility: hidden !important; }
    [${MARK}] .${X_BUTTON_CLASS} { visibility: visible !important; }
    [${SHADE_MARK}] { background-image: none !important; }
  `);

  // Reels and single posts, with or without the account name in front.
  const VIEWER_PATH = /^\/(?:[^/]+\/)?(?:reels?|p|tv)\//;
  const MIN_VIDEO_WIDTH = 200;
  // A layer covering more of the video than this takes the clicks that play
  // and pause it, or is its cover picture: only what's inside it is hidden.
  const LAYER_SHARE = 0.6;
  // The volume control is at most this share of the video.
  const VOLUME_SHARE = 0.1;

  const NAVIGATION = ['Close', 'Back', 'Go back', 'Previous', 'Next']
    .map((label) => `[aria-label="${label}"]`).join(', ');
  const POPUP = '[role="dialog"], [role="menu"]';
  const TEXT_BOX = 'textarea, [contenteditable="true"], input:not([type="range"])';

  const area = (r) => r.width * r.height;
  const overlaps = (a, b) =>
    a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

  // The whole volume control around its speaker icon: the outermost small
  // box holding no link and no other icon.
  const volumeControl = (icon, videoArea) => {
    let control = icon;
    for (let el = icon.parentElement; el; el = el.parentElement) {
      if (area(el.getBoundingClientRect()) > videoArea * VOLUME_SHARE || el.querySelector('a[href]') ||
          [...el.querySelectorAll('svg')].some((svg) => !svg.matches(AUDIO_ICON))) break;
      control = el;
    }
    return control;
  };

  // Adds what covers `video` to `covers`, and see-through shades on layers
  // that have to stay to `shades`.
  const findCovers = (video, covers, shades) => {
    const box = video.getBoundingClientRect();
    const videoArea = area(box);

    const visit = (el, kept) => {
      if (kept.includes(el) || el.matches(POPUP) || el.matches('video') || el.querySelector('video')) return;
      const r = el.getBoundingClientRect();
      if (area(r) && !overlaps(r, box)) return;
      const inside = rectContains(box, r);
      // A panel in front of the video, such as the comments.
      if (area(r) && isOpaque(el) && (!inside || el.querySelector(TEXT_BOX))) return;
      const isLayer = area(r) > videoArea * LAYER_SHARE;
      if (area(r) && inside && !isLayer && !kept.some((k) => el.contains(k))) {
        covers.add(el);
        return;
      }
      if (isLayer && getComputedStyle(el).backgroundImage.includes('gradient')) shades.add(el);
      for (const child of el.children) visit(child, kept);
    };

    for (let el = video; el.parentElement && el !== document.body && !el.matches('main, [role="dialog"]'); el = el.parentElement) {
      for (const sibling of el.parentElement.children) {
        if (sibling === el) continue;
        const icons = [...sibling.querySelectorAll(AUDIO_ICON)].filter((icon) => !icon.closest('a[href]'));
        const kept = [
          ...icons.map((icon) => volumeControl(icon, videoArea)),
          ...sibling.querySelectorAll(`${NAVIGATION}, input[type="range"]`),
        ];
        if (sibling.matches(`${NAVIGATION}, ${AUDIO_ICON}`)) kept.push(sibling);
        // The control can reach up to the sibling itself or past it.
        if (kept.some((k) => k !== sibling && k.contains(sibling))) continue;
        visit(sibling, kept);
      }
    }
  };

  // mark -> the elements that have it now
  const marked = new Map([[MARK, new Set()], [SHADE_MARK, new Set()]]);

  const setMarked = (mark, wanted) => {
    for (const el of marked.get(mark)) if (!wanted.has(el)) el.removeAttribute(mark);
    for (const el of wanted) if (!el.hasAttribute(mark)) el.setAttribute(mark, '');
    marked.set(mark, wanted);
  };

  const update = () => {
    const covers = new Set();
    // Elements already stripped of their shade no longer show one, so they
    // stay in for as long as they're on the page.
    const shades = new Set();
    // With comments in a side panel, the videos showing are the feed's.
    if (VIEWER_PATH.test(location.pathname) && !NoVideoLoop.sidePanel) {
      for (const el of marked.get(SHADE_MARK)) if (el.isConnected) shades.add(el);
      for (const video of document.querySelectorAll('video')) {
        if (isOnScreen(video) && video.getBoundingClientRect().width >= MIN_VIDEO_WIDTH) {
          findCovers(video, covers, shades);
        }
      }
    }
    setMarked(MARK, covers);
    setMarked(SHADE_MARK, shades);
  };

  // Before new elements are drawn, and every so often for moves and page
  // changes that add none.
  onDomChange(update);
  onTick(update);
})();
