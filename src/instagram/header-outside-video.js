// Instagram now lays a post's header (avatar, name, time, audio, ⋯) over the
// top of its photo or video. Move it above the media instead: the header
// is placed just above the media box, and the box is pushed down by the
// header's height to make room.
(() => {
  'use strict';

  if (window.top !== window) return;

  const MARK = 'data-nvl-header-out';
  const MORE = 'article svg[aria-label="More options"]';
  const REFRESH_MS = 500;

  const style = document.createElement('style');
  style.textContent = `
    [${MARK}] {
      top: auto !important;
      bottom: 100% !important;
      background: none !important;
      color: rgb(var(--ig-primary-text)) !important;
    }
    /* The media box mustn't clip the header now sitting above it. */
    :has(> [${MARK}]) { overflow: visible !important; }
    [${MARK}] :is(span, a, time, svg, div) { color: rgb(var(--ig-primary-text)) !important; }
  `;
  (document.head || document.documentElement).appendChild(style);

  // The header: the nearest absolutely placed ancestor of the ⋯ icon that
  // also holds the time of posting.
  const headerAround = (icon) => {
    for (let node = icon.parentElement; node && node.localName !== 'article'; node = node.parentElement) {
      if (getComputedStyle(node).position === 'absolute') {
        return node.querySelector('time') ? node : null;
      }
    }
    return null;
  };

  // icon -> its header, so each post's ancestors are only looked through once
  const headers = new WeakMap();

  const update = () => {
    for (const icon of document.querySelectorAll(MORE)) {
      let header = headers.get(icon);
      if (header === undefined) {
        header = headerAround(icon);
        if (header) headers.set(icon, header);
      }
      const box = header?.parentElement;
      if (!box) continue;
      if (!header.hasAttribute(MARK)) header.setAttribute(MARK, '');
      const height = Math.ceil(header.getBoundingClientRect().height);
      const room = `${height}px`;
      if (height > 0 && box.style.marginTop !== room) box.style.setProperty('margin-top', room, 'important');
    }
  };

  // Moved as soon as Instagram adds a post, before it's drawn, so the page
  // doesn't jump while scrolling. The interval catches headers that change
  // height later.
  new MutationObserver((records) => {
    if (records.some((r) => r.addedNodes.length)) update();
  }).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(update, REFRESH_MS);
})();
