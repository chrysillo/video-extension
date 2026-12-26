// A small stand-in for a browser page, enough to load the extension's
// scripts in Node and drive them. Scripts share one global scope, as they
// do in a manifest entry.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');

// `historyLength` and `navigationType` say how the tab got to the page. Nothing
// is drawn in a `background` tab until show() is called.
const createPage = ({
  href = 'https://www.instagram.com/', historyLength = 2, navigationType = 'navigate', background = false,
} = {}) => {
  const listeners = { window: {}, document: {}, navigation: {} };
  const videos = [];
  const observers = [];
  let waitingFrames = background ? [] : null;
  let now = 1000;
  const listen = (bag) => (type, fn) => {
    (bag[type] ||= []).push(fn);
  };
  const unlisten = (bag) => (type, fn) => {
    bag[type] = (bag[type] || []).filter((other) => other !== fn);
  };
  const fire = (bag, type, event) => {
    for (const fn of bag[type] || []) fn(event);
  };

  class Element {
    constructor() {
      this.attrs = new Map();
      this.children = [];
      this.isConnected = true;
      this.parent = null;
      this.rect = { left: 0, top: 0, width: 0, height: 0 };
    }
    get parentElement() { return this.parent; }
    set parentElement(el) {
      if (this.parent) this.parent.children = this.parent.children.filter((child) => child !== this);
      this.parent = el;
      el?.children.push(this);
    }
    setAttribute(name, value) { this.attrs.set(name, String(value)); }
    hasAttribute(name) { return this.attrs.has(name); }
    removeAttribute(name) { this.attrs.delete(name); }
    contains(other) {
      for (let el = other; el; el = el.parentElement) if (el === this) return true;
      return false;
    }
    closest() { return null; }
    querySelector() { return null; }
    querySelectorAll() { return []; }
    getBoundingClientRect() {
      const { left, top, width, height } = this.rect;
      return { left, top, width, height, right: left + width, bottom: top + height };
    }
  }

  const mediaEvent = (media, type) => {
    fire(listeners.document, type, { type, target: media });
  };

  class HTMLMediaElement extends Element {
    constructor() {
      super();
      this.paused = true;
      this.currentTime = 0;
      this.duration = 10;
    }
    play() {
      if (this.refusesSound && !this.muted) return Promise.reject(new DOMException('No press yet', 'NotAllowedError'));
      this.paused = false;
      mediaEvent(this, 'play');
      return Promise.resolve();
    }
    pause() {
      if (this.paused) return;
      this.paused = true;
      mediaEvent(this, 'pause');
    }
  }
  // Native-style accessors for the attributes the extension blocks.
  for (const name of ['loop', 'autoplay']) {
    Object.defineProperty(HTMLMediaElement.prototype, name, {
      configurable: true,
      enumerable: true,
      get() { return this.attrs.has(name); },
      set(on) {
        if (on) this.attrs.set(name, '');
        else this.attrs.delete(name);
      },
    });
  }
  class HTMLVideoElement extends HTMLMediaElement {}

  const documentElement = new Element();
  const body = new Element();
  body.parentElement = documentElement;
  const url = new URL(href);

  const context = {
    console,
    URL,
    DOMException,
    Promise,
    performance: { now: () => now, getEntriesByType: () => [{ type: navigationType }] },
    history: { length: historyLength },
    Element,
    HTMLElement: Element,
    HTMLMediaElement,
    HTMLVideoElement,
    HTMLImageElement: class extends Element {},
    Node: Element,
    MutationObserver: class {
      constructor(fn) { this.fn = fn; }
      observe() { if (!observers.includes(this.fn)) observers.push(this.fn); }
    },
    requestAnimationFrame: (fn) => {
      if (waitingFrames) waitingFrames.push(fn);
      else fn();
      return 0;
    },
    cancelAnimationFrame: () => {},
    setTimeout: () => 0,
    clearTimeout: () => {},
    navigator: { userActivation: { isActive: false } },
    navigation: { addEventListener: listen(listeners.navigation) },
    location: { href: url.href, origin: url.origin, pathname: url.pathname },
    innerWidth: 1000,
    innerHeight: 800,
    getComputedStyle: (el) => ({
      display: 'block', visibility: 'visible', opacity: '1', overflowX: 'visible', overflowY: 'visible', ...el.style,
    }),
    document: {
      documentElement,
      body,
      head: { appendChild() {} },
      createElement: () => new Element(),
      addEventListener: listen(listeners.document),
      querySelectorAll: (selector) => (selector === 'video' ? videos : []),
    },
  };
  context.window = {
    ...context,
    addEventListener: listen(listeners.window),
    removeEventListener: unlisten(listeners.window),
  };
  context.window.top = context.window;
  vm.createContext(context);

  return {
    load(...files) {
      for (const file of files) {
        const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
        vm.runInContext(code, context, { filename: file });
      }
      return this;
    },
    get api() { return vm.runInContext('NoVideoLoop', context); },
    // A video in the page, at the given place on screen.
    video({ left = 0, top = 0, width = 400, height = 300 } = {}) {
      const video = new HTMLVideoElement();
      video.parentElement = body;
      video.rect = { left, top, width, height };
      videos.push(video);
      return video;
    },
    // An element inside `parent`, such as an overlay in a player.
    child(parent) {
      const el = new Element();
      el.parentElement = parent;
      return el;
    },
    // Move the page's clock on, e.g. past the window for user intent.
    advance(ms) { now += ms; },
    setInteracting(on) { context.navigator.userActivation.isActive = on; },
    // Switch to a tab opened in the background.
    show() {
      const frames = waitingFrames;
      waitingFrames = null;
      for (const fn of frames) fn();
    },
    // Tell the scripts that elements on the page changed.
    domChange() { for (const fn of observers) fn([]); },
    // Change the address without loading a new page.
    goTo(pathname) {
      context.location.pathname = pathname;
      fire(listeners.navigation, 'currententrychange', {});
    },
    windowEvent(type, event) { fire(listeners.window, type, { type, ...event }); },
    // As windowEvent, but passes on `event` itself, so its methods can be read back.
    dispatch(type, event) { fire(listeners.window, type, event); },
    mediaEvent,
    body,
  };
};

// The scripts Instagram's manifest entry loads that don't need a real page.
const INSTAGRAM_CORE = [
  'src/core.js',
  'src/block-loop.js',
  'src/stop-restart.js',
  'src/stop-near-end.js',
  'src/user-loop.js',
  'src/no-autoplay.js',
];

module.exports = { createPage, INSTAGRAM_CORE };
