// Hides Instagram's "Suggested for you" sections: the list of accounts in
// the right-hand column and the row of suggested accounts in the feed.
// Single posts marked "Suggested for you" are left alone.
(() => {
  'use strict';

  if (window.top !== window) return;

  const MARK = 'data-nvl-suggested';
  const HEADING = 'suggested for you';

  const style = document.createElement('style');
  style.textContent = `[${MARK}] { display: none !important; }`;
  (document.head || document.documentElement).appendChild(style);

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
    for (const span of root.querySelectorAll('span, h2, h3, h4, div[dir="auto"]')) {
      if (span.firstElementChild || textOf(span) !== HEADING) continue;
      if (span.closest('article')) continue;
      const section = sectionAround(span);
      if (section && !section.hasAttribute(MARK)) section.setAttribute(MARK, '');
    }
  };

  // Hidden as soon as Instagram adds the section, before it's drawn.
  new MutationObserver((records) => {
    for (const { addedNodes } of records) {
      for (const node of addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) hideIn(node);
        else if (node.nodeType === Node.TEXT_NODE && node.parentElement) hideIn(node.parentElement);
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
