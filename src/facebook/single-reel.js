// Shows only the reel that was opened. Facebook stacks more reels above and
// below it in a list: those are made invisible, and the list stays put. The
// list keeps its size, so Facebook doesn't try to fill it with more. Applies
// only while the address is a reel's.
(() => {
  'use strict';

  const { addStyle, isOnScreen, onDomChange, isReelPage, findReel } = NoVideoLoop;

  const PAGE = 'data-nvl-reel-page';
  const LIST = 'data-nvl-reel-list';
  const OPEN = 'data-nvl-open-reel';
  const LOCKED = 'data-nvl-reel-lock';

  addStyle(`
    [${LIST}] > :not([${OPEN}]) { visibility: hidden !important; opacity: 0 !important; }
    [${LOCKED}] { overflow-y: hidden !important; }
    [${PAGE}] :is([aria-label="Next card" i], [aria-label="Previous card" i]) { display: none !important; }
  `);

  // True for boxes of about the same height, one above the other.
  const isStacked = (a, b) =>
    Math.abs(a.left - b.left) < a.width * 0.1 &&
    Math.abs(a.height - b.height) < a.height * 0.2 &&
    Math.abs(a.top - b.top) > a.height * 0.8;

  // The reel's place in Facebook's list: the closest box around it that has
  // others like it above or below. Null if it isn't in a list.
  const findListItem = (reel) => {
    for (let el = reel; el.parentElement && el !== document.body; el = el.parentElement) {
      const box = el.getBoundingClientRect();
      if (box.height < innerHeight / 2) continue;
      for (const other of el.parentElement.children) {
        if (other !== el && isStacked(box, other.getBoundingClientRect())) return el;
      }
    }
    return null;
  };

  // What scrolls the list, but never the page itself.
  const findScroller = (list) => {
    for (let el = list; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(el).overflowY)) return el;
    }
    return null;
  };

  let openItem = null;
  let marks = [];

  const mark = (el, name) => {
    el.setAttribute(name, '');
    marks.push([el, name]);
  };

  const clearMarks = () => {
    for (const [el, name] of marks) el.removeAttribute(name);
    marks = [];
    openItem = null;
  };

  const update = () => {
    if (!isReelPage() || (openItem?.isConnected && isOnScreen(openItem))) return;
    clearMarks();
    const reel = findReel();
    openItem = reel && findListItem(reel);
    if (!openItem) return;
    const list = openItem.parentElement;
    mark(openItem, OPEN);
    mark(list, LIST);
    const scroller = findScroller(list);
    if (scroller) mark(scroller, LOCKED);
  };

  // The page is only watched once a reel has been opened in this tab.
  let watching = false;
  const onAddressChange = () => {
    if (!isReelPage()) {
      document.documentElement.removeAttribute(PAGE);
      clearMarks();
      return;
    }
    document.documentElement.setAttribute(PAGE, '');
    if (watching) return;
    watching = true;
    onDomChange(update);
  };
  onAddressChange();
  navigation.addEventListener('currententrychange', onAddressChange);

  // Facebook also moves the list itself on the wheel and these keys, so it
  // doesn't hear about them. The browser still does, so comments scroll.
  window.addEventListener('wheel', (e) => {
    if (isReelPage()) e.stopImmediatePropagation();
  }, { capture: true, passive: true });

  const LIST_KEYS = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'];
  const USES_KEYS = 'input, textarea, [contenteditable="true"], [role="menu"], [role="listbox"], [role="slider"]';

  window.addEventListener('keydown', (e) => {
    if (!isReelPage() || !LIST_KEYS.includes(e.key)) return;
    if (e.target instanceof Element && e.target.closest(USES_KEYS)) return;
    e.stopImmediatePropagation();
  }, true);
})();
