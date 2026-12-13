// Instagram lays a post's header (avatar, name, time, audio, ⋯) over the
// top of its photo or video. Keep it see-through until the pointer is over
// the post, so it doesn't cover the video while it plays. Only its opacity
// changes, never the layout, so scrolling isn't affected.
(() => {
  'use strict';

  if (!NoVideoLoop.isOn('instagram:header-on-hover')) return;

  if (window.top !== window) return;

  const { addStyle, cachedLookup, onDomChange } = NoVideoLoop;

  const MARK = 'data-nvl-header-hover';
  const MORE = 'article svg[aria-label="More options"]';

  // visibility rather than opacity, so the ✕ button can stay shown while
  // the rest of the header is hidden.
  addStyle(`
    [${MARK}] { visibility: hidden; }
    article:hover [${MARK}], [${MARK}]:focus-within,
    [${MARK}] .${NoVideoLoop.X_BUTTON_CLASS} { visibility: visible; }
  `);

  // The header: the nearest absolutely placed ancestor of the ⋯ icon that
  // also holds the time of posting. Headers that aren't over the media
  // (older layouts) aren't absolutely placed, so they're left alone.
  const headerAround = cachedLookup((icon) => {
    for (let node = icon.parentElement; node && node.localName !== 'article'; node = node.parentElement) {
      if (getComputedStyle(node).position === 'absolute') {
        return node.querySelector('time') ? node : null;
      }
    }
    return null;
  });

  // Only posts just added are looked at; each is marked once.
  onDomChange((added) => {
    for (const root of added) {
      const icons = root.matches?.(MORE) ? [root] : root.querySelectorAll?.(MORE) ?? [];
      for (const icon of icons) {
        const header = headerAround(icon);
        if (header && !header.hasAttribute(MARK)) header.setAttribute(MARK, '');
      }
    }
  });
})();
