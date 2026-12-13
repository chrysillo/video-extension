// Hides Instagram's "Suggested for you" sections: the list of accounts in
// the right-hand column and the row of suggested accounts in the feed.
// Single posts marked "Suggested for you" are left alone.
(() => {
  'use strict';

  if (!NoVideoLoop.isOn('instagram:no-suggested')) return;

  if (window.top !== window) return;

  const MARK = 'data-nvl-suggested';
  const HEADING = 'suggested for you';

  const { addStyle, onDomChange } = NoVideoLoop;

  addStyle(`[${MARK}] { display: none !important; }`);

  const textOf = (el) => el.textContent.trim().toLowerCase();

  // The section a heading belongs to: the outermost box around it whose
  // text still starts with the heading. Its parent holds other things too
  // (the feed, the profile switcher, the page footer).
  const sectionAround = (heading) => {
    let section = null;
    for (let el = heading; el && el !== document.body; el = el.parentElement) {
      if (el.localName === 'main' || el.localName === 'article') return null;
      if (!textOf(el).startsWith(HEADING)) break;
      section = el;
    }
    return section;
  };

  const hideIn = (root) => {
    if (!root.textContent?.toLowerCase().includes(HEADING)) return;
    for (const span of [root, ...root.querySelectorAll('span, h2, h3, h4, div[dir="auto"]')]) {
      if (span.firstElementChild || textOf(span) !== HEADING) continue;
      if (span.closest('article')) continue;
      const section = sectionAround(span);
      if (section && !section.hasAttribute(MARK)) section.setAttribute(MARK, '');
    }
  };

  // Hidden as soon as Instagram adds the section, before it's drawn.
  onDomChange((added) => added.forEach(hideIn));
  // Text filled in later arrives as an added text node, whose parent is
  // passed in too, so no page-wide scan is needed: reading the whole page's
  // text on a timer stalled scrolling.
})();
