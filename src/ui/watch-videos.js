// Keeps overlays on videos up to date. Each overlay registers
// `{ before, render, after, forget }`: `before()` runs once at the start of
// a pass, `render(video)` for every <video> near the viewport whenever an
// overlay might need to move, appear or disappear, `after()` once at the end
// of a pass, and `forget(video)` once a video leaves the page. All overlays
// share one pass. `render` should only read the layout and leave its style
// changes to `after`, so a pass lays the page out once rather than once per
// video.
(() => {
  'use strict';

  const { onMediaEvent, onTick, onDomChange, safely } = NoVideoLoop;

  const overlays = [];
  const known = new Set();
  // Videos in or near the viewport, and ones that just left it (rendered
  // once more so their overlays hide). Only these are rendered, so a long
  // feed costs no more per scroll frame than a short one.
  const near = new Set();
  const leaving = new Set();
  let frame = 0;
  // Set when videos may have been added: only then is the page searched.
  // Scrolling alone never adds one.
  let rescan = true;
  let scheduleRender = null;

  const viewport = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) {
        near.add(target);
        leaving.delete(target);
      } else if (near.delete(target)) {
        leaving.add(target);
      }
    }
    scheduleRender();
  }, { rootMargin: '200px' });

  const watch = (video) => {
    if (known.has(video)) return;
    known.add(video);
    viewport.observe(video);
  };

  const renderAll = () => {
    frame = 0;
    for (const video of known) {
      if (video.isConnected) continue;
      known.delete(video);
      near.delete(video);
      leaving.delete(video);
      viewport.unobserve(video);
      for (const { forget } of overlays) safely(forget, video);
    }
    for (const { before } of overlays) if (before) safely(before);
    if (rescan) {
      rescan = false;
      document.querySelectorAll('video').forEach(watch);
    }
    for (const video of [...near, ...leaving]) {
      for (const { render } of overlays) safely(render, video);
    }
    for (const { after } of overlays) if (after) safely(after);
    leaving.clear();
  };

  // Asks for a render on the next frame.
  scheduleRender = () => {
    if (!frame) frame = requestAnimationFrame(renderAll);
  };

  const start = () => {
    window.addEventListener('scroll', scheduleRender, { capture: true, passive: true });
    window.addEventListener('resize', scheduleRender, { passive: true });
    // Sites add and move videos without scrolling (e.g. on first load), so
    // look again every so often too.
    onTick(() => {
      rescan = true;
      scheduleRender();
    });
    onDomChange((added) => {
      for (const node of added) {
        if (node.localName === 'video') watch(node);
        else node.querySelectorAll('video').forEach(watch);
      }
      scheduleRender();
    });
    for (const type of ['play', 'pause', 'loadstart']) onMediaEvent(type, scheduleRender);
  };

  // Returns the function that asks for a render.
  const watchVideos = (overlay) => {
    if (!overlays.length) start();
    overlays.push(overlay);
    return scheduleRender;
  };

  Object.assign(NoVideoLoop, { watchVideos });
})();
