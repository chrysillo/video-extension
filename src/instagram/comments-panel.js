// The comments button on a home feed post opens just the comments, in a
// panel at the right of the window, and the feed's video carries on. It's
// Instagram's own post viewer with everything but its comments column
// hidden, so replying and liking work as usual. Without room for the panel
// beside the post, the viewer opens as normal.
(() => {
  'use strict';

  if (!NoVideoLoop.isOn('instagram:comments-panel')) return;

  if (window.top !== window) return;

  const {
    addStyle, onCommentsClick, onDomChange, onTick, addPauseGuard, pauseMedia, onMediaEvent,
    playJustRequested, visibleShare, isOnScreen, isShown, isOpaque, markOwn,
    blockPageScroll, scrollPageTo,
  } = NoVideoLoop;

  const ROOT = 'data-nvl-comments-root';
  const PATH = 'data-nvl-comments-path';
  const PANEL = 'data-nvl-comments-panel';
  const MARKS = [ROOT, PATH, PANEL];

  const MIN_WIDTH = 320;
  const MAX_WIDTH = 420;
  // Room between the post and the panel, where the close button goes.
  const GAP = 56;
  // The viewer is shown as normal if its comments aren't found by then.
  const GIVE_UP_MS = 8000;
  // Images at least this wide are the post's, not profile pictures.
  const MIN_MEDIA_WIDTH = 200;
  const MIN_VISIBLE_SHARE = 0.5;
  // The comments column is about as tall as the post's photo or video.
  const MIN_HEIGHT_SHARE = 0.5;
  // How long Instagram gets to close the viewer before the next way is tried.
  const CLOSE_WAIT_MS = 400;
  // The viewer going away this soon after the user asked is them closing it.
  const CLOSING_MS = 1500;
  // How long after closing a jump is undone, how many times, and how far
  // counts as one.
  const HOLD_MS = 1000;
  const MAX_RESTORES = 3;
  const JUMP = 100;
  // Instagram can't scroll the feed until this long after closing.
  const BLOCK_MS = 2500;

  const TEXT_BOX = 'textarea, [contenteditable="true"]';
  const MORE_ICON = 'svg[aria-label="More options"]';
  const CLOSE_ICON = 'svg[aria-label="Close"]';

  // Hidden elements take no clicks, so the feed behind can be used. A
  // transform on the way up would stop "fixed" meaning the window.
  addStyle(`
    [${ROOT}] { visibility: hidden !important; }
    [${PATH}] {
      transform: none !important;
      translate: none !important;
      scale: none !important;
      filter: none !important;
      backdrop-filter: none !important;
      perspective: none !important;
      contain: none !important;
      container-type: normal !important;
      will-change: auto !important;
      animation: none !important;
      opacity: 1 !important;
    }
    [${PANEL}] {
      visibility: visible !important;
      position: fixed !important;
      inset: 0 0 0 auto !important;
      box-sizing: border-box !important;
      width: var(--nvl-comments-width) !important;
      min-width: 0 !important;
      max-width: none !important;
      height: 100dvh !important;
      max-height: none !important;
      margin: 0 !important;
      background: var(--nvl-comments-background) !important;
      box-shadow: 0 0 16px rgba(0, 0, 0, 0.35);
    }
    [${PANEL}] > :only-child {
      width: 100% !important;
      max-width: none !important;
      height: 100% !important;
      max-height: none !important;
    }
  `);

  // The viewer being waited for: { source, before, deadline }, with the feed
  // post it's for and the dialogs that were already open, and `root` when
  // the viewer itself is already known.
  let opening = null;
  // The viewer now shown as a panel: { source, dialog, root, panel }, with
  // `before` and `deadline` carried over from `opening`.
  // Until the deadline, Instagram may still swap it for the one asked for.
  let docked = null;
  // Feed videos that were playing when the comments were opened -> whether
  // Instagram has tried to pause them since.
  let keptPlaying = new Map();

  // ---- Keeping the feed's place --------------------------------------------
  // Instagram sends the feed to the top, or back to where it was when the
  // viewer opened, when the viewer closes. `place` is
  // where the post was on screen and how far down the page was scrolled.
  let place = null;
  let closingAt = -Infinity;
  let holdUntil = 0;
  let restoresLeft = 0;

  // Instagram's own scrolling of the page is ignored while the viewer closes
  // and for a while after, unless the user has gone to another page. The
  // address goes back to the feed's a moment after the viewer is gone.
  let viewerPath = null;
  let blockUntil = 0;
  const isOnFeed = () => location.pathname === '/' || location.pathname === viewerPath;
  blockPageScroll(() => !opening && (isClosing() || performance.now() < blockUntil) && isOnFeed());

  // The browser also puts the page back where it was when the viewer's
  // history entry was added, unless the feed's own entry says not to.
  let oldRestoration = null;
  const stopRestoration = () => {
    if (location.pathname !== '/') return;
    oldRestoration ??= history.scrollRestoration;
    history.scrollRestoration = 'manual';
  };
  const allowRestoration = () => {
    if (opening || docked || oldRestoration === null || location.pathname !== '/') return;
    history.scrollRestoration = oldRestoration;
    oldRestoration = null;
  };

  const isClosing = () => performance.now() - closingAt < CLOSING_MS;
  const markClosing = () => {
    if (docked) closingAt = performance.now();
  };

  const rememberPlace = (source) => {
    // Already in Instagram's scrolling box when going from post to post.
    if (!feedBox?.contains(source)) feedBox = null;
    place = { source, top: source.getBoundingClientRect().top, y: feedBox?.scrollTop ?? window.scrollY };
  };

  // Follows the user's scrolling while the panel is open. Instagram moves
  // the feed into a scrolling box of its own while a post is open, with the
  // page itself at 0, and back out on closing. Both count from the same top.
  let feedBox = null;
  window.addEventListener('scroll', (e) => {
    if (!docked || isClosing() || !place) return;
    const box = e.target;
    if (box instanceof Element) {
      if (NoVideoLoop.sidePanel?.contains(box) || !box.querySelector('article')) return;
      feedBox = box;
    } else if (feedBox?.isConnected) {
      return;
    }
    // A scroll that doesn't move the post is Instagram moving the feed in or
    // out. The post itself may be gone once scrolled far away.
    if (place.source.isConnected) {
      const { top } = place.source.getBoundingClientRect();
      if (Math.abs(top - place.top) <= 1) return;
      place.top = top;
    }
    place.y = box instanceof Element ? box.scrollTop : window.scrollY;
  }, { capture: true, passive: true });

  // Only undoes a real jump, and only a few times: lining the
  // post up on every frame would fight Instagram as it redraws the feed.
  const holdPlace = () => {
    if (performance.now() > holdUntil || restoresLeft <= 0) return;
    const { source, top, y } = place;
    const inPlace = source.isConnected && Math.abs(source.getBoundingClientRect().top - top) <= 1;
    if (isOnFeed() && Math.abs(window.scrollY - y) > JUMP && !inPlace) {
      restoresLeft--;
      scrollPageTo(y);
    }
    requestAnimationFrame(holdPlace);
  };

  // The user scrolling or pressing anything ends the hold.
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
    window.addEventListener(type, () => { holdUntil = 0; }, { capture: true, passive: true });
  }

  // Esc and the browser's back button close the viewer too.
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') markClosing();
  }, true);
  window.addEventListener('popstate', markClosing, true);

  // Any other feed post stands in once Instagram has taken the post away.
  const panelWidth = (source) => {
    const post = source.isConnected ? source
      : [...document.querySelectorAll('article')].find((el) => !NoVideoLoop.sidePanel?.contains(el));
    return Math.min(MAX_WIDTH, innerWidth - (post?.getBoundingClientRect().right ?? 0) - GAP);
  };
  const hasRoom = (source) => panelWidth(source) >= MIN_WIDTH;

  // Our own close button: Instagram may add or redraw its own at any time,
  // which would leave it hidden with the rest of the viewer.
  const closeButton = document.createElement('div');
  closeButton.style.cssText = 'position: fixed; z-index: 2147483647; top: 12px;';
  const closeRoot = closeButton.attachShadow({ mode: 'closed' });
  const closeSheet = new CSSStyleSheet();
  closeSheet.replaceSync(`
    button {
      all: unset;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: rgba(0, 0, 0, 0.55);
      color: #fff;
      font: 16px/32px system-ui, sans-serif;
      text-align: center;
      cursor: pointer;
    }
    button:focus-visible { outline: 2px solid #fff; }
  `);
  closeRoot.adoptedStyleSheets = [closeSheet];
  const closeInner = document.createElement('button');
  closeInner.type = 'button';
  closeInner.title = 'Close comments';
  closeInner.setAttribute('aria-label', 'Close comments');
  closeInner.textContent = '\u2715';
  closeRoot.append(closeInner);
  markOwn(closeButton);
  for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'dblclick', 'touchstart', 'touchend']) {
    closeButton.addEventListener(type, (e) => e.stopPropagation());
  }

  const setWidth = (root, source) => {
    const width = panelWidth(source);
    root.style.setProperty('--nvl-comments-width', `${width}px`);
    closeButton.style.right = `${width + 12}px`;
  };

  const clearMarks = () => {
    closeButton.remove();
    for (const mark of MARKS) {
      for (const el of document.querySelectorAll(`[${mark}]`)) el.removeAttribute(mark);
    }
    NoVideoLoop.sidePanel = null;
  };

  // Back to normal. `pause` stops the feed's videos too, for when the full
  // viewer is left showing over them.
  const release = ({ pause }) => {
    clearMarks();
    if (docked) setTimeout(allowRestoration, BLOCK_MS);
    const videos = keptPlaying;
    opening = null;
    docked = null;
    keptPlaying = new Map();
    for (const [video, wasPaused] of videos) if (pause || wasPaused) pauseMedia(video);
  };

  const closed = () => {
    keptPlaying.clear();
    release({ pause: false });
    // Not when a link in the comments took the user elsewhere.
    if (!isClosing()) return;
    closingAt = -Infinity;
    blockUntil = performance.now() + BLOCK_MS;
    holdUntil = performance.now() + HOLD_MS;
    restoresLeft = MAX_RESTORES;
    holdPlace();
  };

  // The whole of the viewer, backdrop included: everything around the dialog
  // that doesn't also hold the feed post.
  const viewerAround = (dialog, source) => {
    let root = dialog;
    while (root.parentElement && !root.parentElement.contains(source)) root = root.parentElement;
    return root;
  };

  // The comments column: the largest box around the comment field that
  // doesn't hold the photo or video.
  const findPanel = (dialog) => {
    const anchor = dialog.querySelector(TEXT_BOX) ?? dialog.querySelector(MORE_ICON);
    const media = [...dialog.querySelectorAll('video, img')]
      .find((el) => el.getBoundingClientRect().width >= MIN_MEDIA_WIDTH);
    if (!anchor || !media || anchor.contains(media)) return null;
    let panel = anchor;
    while (!panel.parentElement.contains(media)) panel = panel.parentElement;
    const height = panel.getBoundingClientRect().height;
    return height >= media.getBoundingClientRect().height * MIN_HEIGHT_SHARE ? panel : null;
  };

  const backgroundOf = (panel, dialog) => {
    for (let el = panel; el && el !== dialog.parentElement; el = el.parentElement) {
      if (isOpaque(el)) return getComputedStyle(el).backgroundColor;
    }
    return isOpaque(document.body) ? getComputedStyle(document.body).backgroundColor : 'Canvas';
  };

  const markPath = (el, root) => {
    for (let node = el.parentElement; node && root.contains(node); node = node.parentElement) {
      node.setAttribute(PATH, '');
    }
  };

  const dock = (source, dialog, root, panel) => {
    setWidth(root, source);
    root.style.setProperty('--nvl-comments-background', backgroundOf(panel, dialog));
    panel.setAttribute(PANEL, '');
    markPath(panel, root);
    document.documentElement.append(closeButton);
    viewerPath = location.pathname;
    docked = { source, dialog, root, panel, before: opening.before, deadline: opening.deadline };
    opening = null;
  };

  // Closes the viewer the way Instagram does: its own close button, then
  // Esc. If neither works, the full viewer is shown as normal rather than
  // leaving a panel that can't be closed.
  const closeComments = () => {
    if (!docked) return;
    markClosing();
    const { dialog, panel } = docked;
    const stillOpen = () => docked?.dialog === dialog && dialog.isConnected;
    const pressEscape = () => {
      if (!stillOpen()) return;
      const init = { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, cancelable: true };
      for (const type of ['keydown', 'keyup']) panel.dispatchEvent(new KeyboardEvent(type, init));
      setTimeout(() => {
        if (stillOpen()) release({ pause: true });
      }, CLOSE_WAIT_MS);
    };
    const icon = [...NoVideoLoop.sidePanel.querySelectorAll(CLOSE_ICON)].find((el) => !panel.contains(el));
    const button = icon?.closest('button, [role="button"]');
    if (!button) {
      pressEscape();
      return;
    }
    button.click();
    setTimeout(pressEscape, CLOSE_WAIT_MS);
  };
  closeInner.addEventListener('click', closeComments);

  const update = () => {
    if (docked) {
      const { source, dialog, root, panel } = docked;
      if (dialog.isConnected && panel.isConnected) return;
      const isSwapped = !isClosing() && source.isConnected && performance.now() < docked.deadline;
      if (!dialog.isConnected && !isSwapped) {
        closed();
        return;
      }
      // Instagram has drawn the comments afresh, or in a new viewer.
      clearMarks();
      opening = {
        source,
        root: dialog.isConnected ? root : null,
        before: dialog.isConnected
          ? new Set([...document.querySelectorAll('[role="dialog"]')].filter((d) => d !== dialog && !d.contains(dialog)))
          : docked.before,
        deadline: performance.now() + GIVE_UP_MS,
      };
      docked = null;
    }
    if (!opening) return;

    const { source, before, deadline, root: knownRoot } = opening;
    const dialog = [...document.querySelectorAll('[role="dialog"]')].find((d) => !before.has(d) && isShown(d));
    if (!(source.isConnected || knownRoot?.isConnected) || performance.now() > deadline) {
      release({ pause: false });
      return;
    }
    if (!dialog || dialog.contains(source)) return;
    // Hidden while it loads, so the full viewer doesn't flash up first.
    const root = knownRoot?.contains(dialog) ? knownRoot : viewerAround(dialog, source);
    root.setAttribute(ROOT, '');
    NoVideoLoop.sidePanel = root;
    const panel = findPanel(dialog);
    if (panel) dock(source, dialog, root, panel);
  };

  onCommentsClick((button) => {
    const source = button.closest('article');
    if (!source || NoVideoLoop.sidePanel?.contains(button)) return;
    // The address is still the last post's just after closing it.
    const justClosed = performance.now() < blockUntil && isOnFeed();
    if (location.pathname !== '/' && !docked && !justClosed) return;
    if (!hasRoom(source)) {
      if (docked) release({ pause: true });
      return;
    }
    // The comments already showing are this post's.
    if (docked?.source === source) return;
    const before = new Set([...document.querySelectorAll('[role="dialog"]')]);
    // Instagram may put the next post in the same viewer.
    if (docked) {
      clearMarks();
      before.delete(docked.dialog);
      docked = null;
    }
    rememberPlace(source);
    stopRestoration();
    opening = { source, before, deadline: performance.now() + GIVE_UP_MS };
    for (const video of document.querySelectorAll('video')) {
      if (!video.paused) keptPlaying.set(video, false);
    }
  });

  // A feed video started while the panel is open is kept playing too.
  onMediaEvent('play', (media) => {
    if ((docked || opening) && !NoVideoLoop.sidePanel?.contains(media)) keptPlaying.set(media, false);
  });

  // Instagram pauses the feed when a post opens; only the user's own pauses
  // count while the panel is open. It can go on doing so after the panel
  // closes, so a feed video the user has just started is kept playing as well.
  addPauseGuard((media) => {
    if (keptPlaying.has(media) && isOnScreen(media)) {
      keptPlaying.set(media, true);
      return true;
    }
    return location.pathname === '/' && playJustRequested(media) && visibleShare(media) >= MIN_VISIBLE_SHARE;
  });

  // The full-video button asks for the whole viewer.
  window.addEventListener('click', () => {
    if (NoVideoLoop.passNextClick && (docked || opening)) release({ pause: true });
  }, true);

  window.addEventListener('resize', () => {
    if (!docked) return;
    if (hasRoom(docked.source)) {
      setWidth(NoVideoLoop.sidePanel, docked.source);
    } else {
      release({ pause: true });
    }
  }, { passive: true });

  onDomChange(update);
  onTick(update);

  Object.assign(NoVideoLoop, { closeComments });
})();
