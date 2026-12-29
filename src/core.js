// Shared helpers for the feature scripts. Scripts listed together in a
// manifest entry share one global scope, so files loaded after this one
// can use `NoVideoLoop`.
const NoVideoLoop = (() => {
  'use strict';

  // Features switched off on the settings page, as "site:feature" keys. The
  // extension's settings bridge copies them into the site's localStorage,
  // where page scripts can read them straight away. Also put on <html> as
  // data-nvl-off, for the stylesheets.
  const OFF_KEY = 'nvl-disabled';
  const switchedOff = (() => {
    try {
      const list = JSON.parse(localStorage.getItem(OFF_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  })();
  if (switchedOff.length) document.documentElement?.setAttribute('data-nvl-off', switchedOff.join(' '));
  const isOn = (key) => !switchedOff.includes(key);

  const proto = HTMLMediaElement.prototype;
  const isMedia = (node) => node instanceof HTMLMediaElement;

  // Run `handler(media, event)` for a media event anywhere on the page.
  // Media events don't bubble, but they do pass through the capture phase.
  const onMediaEvent = (type, handler) => {
    document.addEventListener(type, (e) => {
      if (isMedia(e.target)) handler(e.target, e);
    }, true);
  };

  // ---- play() guards -------------------------------------------------------
  // A guard receives the media element and returns a promise to hand back
  // instead of playing, or nothing to let playback go ahead.
  const playGuards = [];
  const origPlay = proto.play;
  proto.play = function (...args) {
    for (const guard of playGuards) {
      const blocked = guard(this);
      if (blocked) return blocked;
    }
    return origPlay.apply(this, args);
  };
  const addPlayGuard = (guard) => {
    playGuards.push(guard);
  };

  // ---- pause() guards ------------------------------------------------------
  // A guard receives the media element and returns true to ignore the page's
  // pause(). The extension's own pauses use `pauseMedia`, which always works.
  const pauseGuards = [];
  // Playing media whose last pause() was ignored: the page takes these for
  // paused until they next really pause.
  const ignoredPauses = new WeakSet();
  onMediaEvent('pause', (media) => ignoredPauses.delete(media));
  const origPause = proto.pause;
  proto.pause = function (...args) {
    if (!this.paused && pauseGuards.some((guard) => guard(this))) {
      ignoredPauses.add(this);
      return undefined;
    }
    return origPause.apply(this, args);
  };
  const addPauseGuard = (guard) => {
    pauseGuards.push(guard);
  };
  const pauseMedia = (media) => origPause.call(media);
  const pageThinksPaused = (media) => media.paused || ignoredPauses.has(media);

  // ---- Boolean attributes that are forced off ------------------------------
  // Each blocked attribute maps to the elements the user has switched it on
  // for (e.g. with the loop button). Everywhere else it stays off, whatever
  // the page tries.
  const blockedAttributes = new Map();
  const nativeSetters = new Map();

  const isAllowedOn = (media, name) => blockedAttributes.get(name).has(media);

  const origSetAttribute = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name, value) {
    const lower = String(name).toLowerCase();
    if (isMedia(this) && blockedAttributes.has(lower) && !isAllowedOn(this, lower)) {
      if (!isUserToggleable(lower) || !userIsInteracting()) return;
      blockedAttributes.get(lower).add(this);
    }
    return origSetAttribute.call(this, name, value);
  };

  // Put each blocked attribute back to what the user chose for this element.
  const syncAttributes = (media) => {
    for (const name of blockedAttributes.keys()) {
      const wanted = isAllowedOn(media, name);
      if (media.hasAttribute(name) !== wanted) nativeSetters.get(name).call(media, wanted);
    }
  };

  const syncTree = (node) => {
    if (!(node instanceof Element)) return;
    if (isMedia(node)) syncAttributes(node);
    else node.querySelectorAll('video, audio').forEach(syncAttributes);
  };

  // Catches attributes that arrive in parsed HTML or bypass setAttribute.
  const attributeObserver = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'attributes') syncTree(m.target);
      else m.addedNodes.forEach(syncTree);
    }
  });

  // Switch a blocked attribute on or off for one element at the user's request.
  const setAllowed = (media, name, on) => {
    const allowed = blockedAttributes.get(name);
    if (on) allowed.add(media);
    else allowed.delete(media);
    syncAttributes(media);
  };

  // Blocked attributes the page may switch on straight after a click or key
  // press, for players whose own menu lets the user choose (YouTube's loop).
  // The page can always switch these off. `when` limits it to some pages.
  const userToggleable = new Map();
  const allowUserToggle = (name, when = () => true) => {
    userToggleable.set(name, when);
  };
  const isUserToggleable = (name) => userToggleable.has(name) && userToggleable.get(name)();

  // Stop the page setting `name`: the property and attribute stay off
  // unless the user has switched them on for that element.
  const blockMediaAttribute = (name) => {
    const allowed = new WeakSet();
    blockedAttributes.set(name, allowed);
    const desc = Object.getOwnPropertyDescriptor(proto, name);
    nativeSetters.set(name, desc.set);
    Object.defineProperty(proto, name, {
      configurable: true,
      enumerable: desc.enumerable,
      get() {
        return isAllowedOn(this, name);
      },
      set(value) {
        if (!value) {
          if (userToggleable.has(name)) allowed.delete(this);
        } else if (isUserToggleable(name) && userIsInteracting()) {
          allowed.add(this);
        }
        desc.set.call(this, isAllowedOn(this, name));
      },
    });
    attributeObserver.observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: [...blockedAttributes.keys()],
    });
  };

  // ---- User intent ---------------------------------------------------------
  // True while the page has transient user activation (a recent click or key).
  const userIsInteracting = () =>
    navigator.userActivation ? navigator.userActivation.isActive : false;

  const INTENT_WINDOW_MS = 1500;
  let lastPointer = null;
  let lastKey = null;

  window.addEventListener('pointerdown', (e) => {
    lastPointer = { x: e.clientX, y: e.clientY, time: performance.now() };
  }, true);
  window.addEventListener('keydown', (e) => {
    if ([' ', 'Enter', 'k', 'K'].includes(e.key)) {
      lastKey = { target: e.target, time: performance.now() };
    }
  }, true);

  // Stop the last press counting as a click on a video that has since
  // appeared under the pointer.
  const forgetPointer = () => {
    lastPointer = null;
  };

  // The part of `el` the user can actually see, or null if none of it.
  // Carousels stack their slides in the same place and clip the off-screen
  // ones with `overflow`, so the element's own box isn't enough.
  const visibleRect = (el) => {
    const r = el.getBoundingClientRect();
    let { left, top, right, bottom } = r;
    for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
        return null;
      }
      if (node === el) continue;
      const clipX = style.overflowX !== 'visible';
      const clipY = style.overflowY !== 'visible';
      if (!clipX && !clipY) continue;
      const c = node.getBoundingClientRect();
      if (clipX) {
        left = Math.max(left, c.left);
        right = Math.min(right, c.right);
      }
      if (clipY) {
        top = Math.max(top, c.top);
        bottom = Math.min(bottom, c.bottom);
      }
      if (right <= left || bottom <= top) return null;
    }
    left = Math.max(left, 0);
    top = Math.max(top, 0);
    right = Math.min(right, innerWidth);
    bottom = Math.min(bottom, innerHeight);
    if (right <= left || bottom <= top) return null;
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  };

  // True if the point is on a part of `el` the user can see.
  const pointIsOver = (el, x, y) => {
    const r = visibleRect(el);
    return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };

  // Media one of our own buttons has just been asked to play, with the time.
  const requestedPlays = new WeakMap();
  const requestPlay = (media) => {
    requestedPlays.set(media, performance.now());
  };

  const playJustRequested = (media) =>
    performance.now() - (requestedPlays.get(media) ?? -Infinity) < INTENT_WINDOW_MS;

  // True if the user has just clicked on this video, or pressed a play key
  // while focused on it or its player, or used one of our buttons on it.
  const userWantsToPlay = (media) => {
    const now = performance.now();
    if (playJustRequested(media)) return true;
    if (lastPointer && now - lastPointer.time < INTENT_WINDOW_MS &&
        pointIsOver(media, lastPointer.x, lastPointer.y)) {
      return true;
    }
    if (lastKey && now - lastKey.time < INTENT_WINDOW_MS) {
      const t = lastKey.target;
      const isPageLevel = t === document.body || t === document.documentElement || t === document;
      if (!isPageLevel && (t.contains(media) || media.contains(t))) return true;
    }
    return false;
  };

  // Starting playback this close to the end restarts the video.
  const RESTART_MARGIN_SECONDS = 0.5;

  // Pause a playing video, or play a paused one at the user's request.
  const togglePlayback = (media) => {
    if (!media.paused) {
      pauseMedia(media);
      return;
    }
    if (media.duration - media.currentTime < RESTART_MARGIN_SECONDS) media.currentTime = 0;
    requestPlay(media);
    media.play().catch(() => {});
  };

  // ---- Page helpers --------------------------------------------------------

  // Runs fn, reporting rather than throwing an error, so one feature failing
  // doesn't stop the others. The error still shows in the console.
  const safely = (fn, ...args) => {
    try {
      fn(...args);
    } catch (err) {
      reportError(err);
    }
  };

  // Adds a stylesheet to the page and returns its <style> element.
  const addStyle = (css) => {
    const style = document.createElement('style');
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
    return style;
  };

  // True if the element takes up any room on the page.
  const isShown = (el) => {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  };

  // True if any of the element's box is inside the window. A cheap first
  // test before `visibleRect`.
  const isOnScreen = (el) => {
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  };

  // Elements the extension draws itself (playback bars), which lookups of
  // the page's own elements leave out.
  const ownElements = new WeakSet();
  const markOwn = (el) => {
    ownElements.add(el);
  };
  const isOwn = (el) => ownElements.has(el);

  // The speaker icon in a site's own mute or volume button.
  const AUDIO_ICON = 'svg[aria-label*="audio" i], svg[aria-label*="mute" i], svg[aria-label*="sound" i], svg[aria-label*="volume" i]';

  // A clickable element covering less than this share of the video is
  // treated as one of the player's own buttons and left alone.
  const CONTROL_MAX_AREA_RATIO = 0.25;

  const area = (el) => {
    const r = el.getBoundingClientRect();
    return r.width * r.height;
  };

  // Instagram's mute button is a plain div with no role. Spot it by the
  // speaker icon inside it: a small element holding an audio icon. Volume
  // and progress sliders are found the same way, as the click often lands on
  // a plain div around the slider.
  const ICON_OR_SLIDER = `${AUDIO_ICON}, [role="slider"], input[type="range"]`;

  const isIconOrSlider = (target, video) => {
    for (let el = target; el && !el.contains(video); el = el.parentElement) {
      if (area(el) >= area(video) * CONTROL_MAX_AREA_RATIO) return false;
      if (el.matches(ICON_OR_SLIDER) || el.querySelector(ICON_OR_SLIDER)) return true;
    }
    return false;
  };

  const isPlayerControl = (target, video) => {
    if (isIconOrSlider(target, video)) return true;
    const control = target.closest('button, [role="button"], a[href], input, textarea');
    if (!control || control.contains(video)) return false;
    return area(control) < area(video) * CONTROL_MAX_AREA_RATIO;
  };

  // Remembers what `find(el)` gave for each element, so the page isn't
  // searched again on every pass. A miss is tried again, up to `tries` times
  // in all, in case the page wasn't ready yet.
  const cachedLookup = (find, tries = 5) => {
    const results = new WeakMap();
    return (el) => {
      const result = results.get(el);
      if (typeof result === 'object') return result;
      const misses = result ?? 0;
      if (misses >= tries) return null;
      const found = find(el);
      results.set(el, found ?? misses + 1);
      return found;
    };
  };

  // ---- Page changes, at most once a frame ----------------------------------
  // `fn(added)` runs after the page's elements change, with the elements
  // added since its last run. Runs are batched to one per frame, before the
  // frame is drawn, and every feature shares one observer. A timer stands in
  // for the frame where frames are paused (background tabs).
  const domChangeHandlers = [];
  let addedSinceRun = [];
  let domFrame = 0;
  let domTimer = 0;
  const DOM_FALLBACK_MS = 200;

  const runDomChange = () => {
    cancelAnimationFrame(domFrame);
    clearTimeout(domTimer);
    domFrame = 0;
    const added = addedSinceRun.filter((el) => el.isConnected);
    addedSinceRun = [];
    for (const fn of domChangeHandlers) safely(fn, added);
  };

  let domObserver = null;
  const onDomChange = (fn) => {
    domChangeHandlers.push(fn);
    if (domObserver) return;
    domObserver = new MutationObserver((records) => {
      for (const { addedNodes } of records) {
        for (const node of addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) addedSinceRun.push(node);
          else if (node.nodeType === Node.TEXT_NODE && node.parentElement) addedSinceRun.push(node.parentElement);
        }
      }
      if (domFrame) return;
      domFrame = requestAnimationFrame(runDomChange);
      domTimer = setTimeout(runDomChange, DOM_FALLBACK_MS);
    });
    domObserver.observe(document.documentElement, { childList: true, subtree: true });
  };

  // ---- One shared timer ----------------------------------------------------
  // For checks that must also run when no element was added (a site moving
  // things with styles alone). Every feature shares one timer.
  const TICK_MS = 500;
  const tickHandlers = [];
  const onTick = (fn) => {
    if (!tickHandlers.length) {
      setInterval(() => {
        for (const handler of tickHandlers) safely(handler);
      }, TICK_MS);
    }
    tickHandlers.push(fn);
  };

  // ---- Picking from a site's menu ------------------------------------------
  // Clicks an item in a menu for the user, without the menu being seen.
  // `open()` opens the menu (left out when the user's own click opens it).
  // While waiting, `hidingClass` is set on <html>, which the caller's CSS
  // uses to hide the site's menus. `find()` returns the item to click, null
  // to keep waiting, or false to give up and show the menu as normal.
  const PICK_POLL_MS = 100;
  let pendingPick = null;

  const stopPick = () => {
    if (!pendingPick) return;
    const { observer, timer, poll, hidingClass } = pendingPick;
    observer.disconnect();
    clearTimeout(timer);
    clearInterval(poll);
    document.documentElement.classList.remove(hidingClass);
    pendingPick = null;
  };

  const pickFromMenu = ({ open, find, hidingClass, giveUpMs }) => {
    stopPick();
    document.documentElement.classList.add(hidingClass);
    const check = () => {
      if (!pendingPick) return;
      const item = find();
      if (item === null) return;
      stopPick();
      if (item) item.click();
    };
    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true });
    pendingPick = {
      observer,
      hidingClass,
      timer: setTimeout(stopPick, giveUpMs),
      poll: setInterval(check, PICK_POLL_MS),
    };
    open?.();
  };

  // A ✕ button to put next to a site's own menu button. Each site's CSS sets
  // its size and colour; clicks on it reach `onClick` and nothing else.
  const X_BUTTON_CLASS = 'nvl-x-button';
  let xButtonStyled = false;
  const createXButton = ({ kind, title, onClick }) => {
    if (!xButtonStyled) {
      xButtonStyled = true;
      // :where() keeps these at no specificity, under each site's own sizes.
      addStyle(`
        :where(.${X_BUTTON_CLASS}) {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex: none;
          padding: 0;
          border: none;
          border-radius: 50%;
          background: transparent;
          font-weight: 600;
          line-height: 1;
          cursor: pointer;
        }
        :where(.${X_BUTTON_CLASS}):hover { background: rgba(128, 128, 128, 0.2); }
      `);
    }
    const x = document.createElement('button');
    x.type = 'button';
    x.className = `${X_BUTTON_CLASS} ${kind}`;
    x.textContent = '✕';
    x.title = title;
    x.setAttribute('aria-label', title);
    x.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      onClick();
    });
    return x;
  };

  return {
    isOn,
    // Set while one of our controls passes a click on to the page, so the
    // in-place playback lets it through to the site.
    passNextClick: false,
    // The site's dialog that is being shown as a panel beside the page, if
    // any. The page behind it still works as if no dialog were open.
    sidePanel: null,
    // Set by a site's own script: true for videos away from the home feed that
    // a click should also play or pause in place.
    playsInPlace: () => false,
    RESTART_MARGIN_SECONDS,
    togglePlayback,
    safely,
    addStyle,
    isShown,
    isOnScreen,
    markOwn,
    isOwn,
    AUDIO_ICON,
    isPlayerControl,
    cachedLookup,
    onDomChange,
    onTick,
    pickFromMenu,
    X_BUTTON_CLASS,
    createXButton,
    isMedia,
    onMediaEvent,
    addPlayGuard,
    addPauseGuard,
    pauseMedia,
    pageThinksPaused,
    blockMediaAttribute,
    allowUserToggle,
    setAllowed,
    userIsInteracting,
    userWantsToPlay,
    forgetPointer,
    requestPlay,
    playJustRequested,
    visibleRect,
    pointIsOver,
  };
})();
