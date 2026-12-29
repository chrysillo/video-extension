// Hides the floating "Messages" button Instagram keeps in the bottom-right
// corner of wide windows. Chats opened some other way, and the Messages link
// in the side menu, are left alone.
(() => {
  'use strict';

  if (!NoVideoLoop.isOn('instagram:no-floating-messages')) return;

  if (window.top !== window) return;

  const { addStyle, onDomChange, onTick } = NoVideoLoop;

  const MARK = 'data-nvl-floating-messages';
  const LABEL = 'Messages';
  // The button's largest size. An open chat list or chat is bigger.
  const MAX_WIDTH = 400;
  const MAX_HEIGHT = 120;
  // How far the button can be from the window's right and bottom edges.
  const MAX_GAP = 120;

  addStyle(`[${MARK}] { display: none !important; }`);

  // Elements holding just the label, wherever they are on the page.
  const labels = new Set();

  const isLabel = (el) => !el.children.length && el.textContent.trim() === LABEL;

  const isCornerButton = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.width <= MAX_WIDTH && r.height <= MAX_HEIGHT &&
      innerWidth - r.right <= MAX_GAP && innerHeight - r.bottom <= MAX_GAP;
  };

  // The button around the label: the outermost button-sized box in the
  // corner, inside (or itself) a box fixed to the window.
  const buttonAround = (label) => {
    let button = null;
    for (let el = label.parentElement; el && el !== document.body; el = el.parentElement) {
      if (isCornerButton(el)) button = el;
      if (getComputedStyle(el).position === 'fixed') return button;
    }
    return null;
  };

  const hideButtons = () => {
    for (const label of labels) {
      if (!label.isConnected) labels.delete(label);
      else if (!label.closest(`[${MARK}]`)) buttonAround(label)?.setAttribute(MARK, '');
    }
  };

  const collect = (root) => {
    if (!root.textContent?.includes(LABEL)) return;
    for (const el of [root, ...root.querySelectorAll('span, div')]) {
      if (isLabel(el)) labels.add(el);
    }
  };

  // Hidden as soon as Instagram adds the button, before it's drawn.
  onDomChange((added) => {
    added.forEach(collect);
    hideButtons();
  });
  // The button can also move into the corner after it's added.
  onTick(hideButtons);
})();
