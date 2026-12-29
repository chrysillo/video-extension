// Zooms into a video: a button in the playback bar, or a trackpad pinch (or
// Ctrl and the wheel) over the video. Dragging a zoomed video moves around
// it. Only the part of the picture shown changes, not the video's box, so
// the page's layout and the bars stay put.
(() => {
  'use strict';

  if (!NoVideoLoop.isOn('instagram:video-zoom')) return;

  if (window.top !== window) return;

  const { onMediaEvent, pointIsOver, isCoveredAt, isPlayerControl, isOwn } = NoVideoLoop;

  const MAX_SCALE = 5;
  const BUTTON_SCALE = 2;
  const WHEEL_SPEED = 0.01;
  // Most one wheel event can count for: a mouse wheel's notch is far bigger
  // than a pinch's steps.
  const MAX_WHEEL_STEP = 25;
  const DRAG_THRESHOLD = 4;

  const ZOOM_ICON = ['M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13z', 'M15.5 15.5L21 21', 'M10.5 7.5v6M7.5 10.5h6'];

  // video -> { scale, x, y }, where x and y are the left and top of the part
  // shown, as shares of the whole picture.
  const views = new WeakMap();
  const WHOLE = { scale: 1, x: 0, y: 0 };
  const viewOf = (video) => views.get(video) ?? WHOLE;

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const within = ({ scale, x, y }) => {
    const room = 1 - 1 / scale;
    return { scale, x: clamp(x, 0, room), y: clamp(y, 0, room) };
  };

  // The view after zooming to `scale`, keeping what's at (px, py) in place.
  // px and py are shares of the picture as drawn.
  const zoomAt = (view, scale, px, py) => {
    const next = clamp(scale, 1, MAX_SCALE);
    return within({
      scale: next,
      x: view.x + px / view.scale - px / next,
      y: view.y + py / view.scale - py / next,
    });
  };

  const show = (video, view) => {
    if (view.scale <= 1) {
      views.delete(video);
      video.style.removeProperty('object-view-box');
      return;
    }
    views.set(video, view);
    const size = 1 / view.scale;
    const sides = [view.y, 1 - view.x - size, 1 - view.y - size, view.x];
    video.style.setProperty('object-view-box', `inset(${sides.map((s) => `${Math.max(s, 0) * 100}%`).join(' ')})`);
  };

  // Where the picture is drawn: fitted whole inside the video's box.
  const pictureRect = (video) => {
    const r = video.getBoundingClientRect();
    if (!video.videoWidth || !video.videoHeight) return r;
    const fit = Math.min(r.width / video.videoWidth, r.height / video.videoHeight);
    const width = video.videoWidth * fit;
    const height = video.videoHeight * fit;
    return { left: r.left + (r.width - width) / 2, top: r.top + (r.height - height) / 2, width, height };
  };

  const videoAt = (e) => {
    if (e.composedPath().some(isOwn)) return null;
    return [...document.querySelectorAll('video')].find((video) =>
      pointIsOver(video, e.clientX, e.clientY) && !isCoveredAt(video, e.clientX, e.clientY)) ?? null;
  };

  NoVideoLoop.addBarControl?.({
    end: true,
    label: 'Zoom in',
    iconPaths: ZOOM_ICON,
    onClick: (video) => show(video, views.has(video) ? WHOLE : zoomAt(WHOLE, BUTTON_SCALE, 0.5, 0.5)),
    state: (video) => (views.has(video)
      ? { label: 'Show the whole picture', pressed: true }
      : { label: 'Zoom in', pressed: false }),
  });

  // Browsers report a trackpad pinch as the wheel with Ctrl held.
  window.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;
    const video = videoAt(e);
    if (!video) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const r = pictureRect(video);
    const view = viewOf(video);
    const step = clamp(e.deltaY, -MAX_WHEEL_STEP, MAX_WHEEL_STEP);
    show(video, zoomAt(
      view,
      view.scale * Math.exp(-step * WHEEL_SPEED),
      clamp((e.clientX - r.left) / r.width, 0, 1),
      clamp((e.clientY - r.top) / r.height, 0, 1),
    ));
  }, { capture: true, passive: false });

  let drag = null;
  // The click that ends a drag would play or pause the video.
  let skipClick = false;

  window.addEventListener('pointerdown', (e) => {
    drag = null;
    skipClick = false;
    if (e.button !== 0 || e.pointerType === 'touch') return;
    const video = videoAt(e);
    if (!video || !views.has(video) || isPlayerControl(e.target, video)) return;
    drag = { video, view: viewOf(video), x: e.clientX, y: e.clientY, moved: false };
  }, true);

  // Keeps the browser from selecting text or dragging a link instead.
  window.addEventListener('mousedown', (e) => {
    if (drag) e.preventDefault();
  }, true);

  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    drag.moved = true;
    const { video, view } = drag;
    const r = pictureRect(video);
    show(video, within({
      scale: view.scale,
      x: view.x - dx / r.width / view.scale,
      y: view.y - dy / r.height / view.scale,
    }));
  }, true);

  window.addEventListener('pointerup', () => {
    skipClick = Boolean(drag?.moved);
    drag = null;
  }, true);
  window.addEventListener('pointercancel', () => { drag = null; }, true);

  window.addEventListener('click', (e) => {
    if (!skipClick) return;
    skipClick = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);

  // The player reuses its element for the next video.
  onMediaEvent('emptied', (video) => {
    if (views.has(video)) show(video, WHOLE);
  });

  Object.assign(NoVideoLoop, { zoomAt });
})();
