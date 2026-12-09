// A small stand-in for a browser page, enough to load the extension's
// scripts in Node and drive them. Scripts share one global scope, as they
// do in a manifest entry.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');

const createPage = ({ href = 'https://www.instagram.com/' } = {}) => {
  const listeners = { window: {}, document: {} };
  let now = 1000;
  const listen = (bag) => (type, fn) => {
    (bag[type] ||= []).push(fn);
  };
  const fire = (bag, type, event) => {
    for (const fn of bag[type] || []) fn(event);
  };

  class Element {
    constructor() {
      this.attrs = new Map();
      this.parentElement = null;
      this.rect = { left: 0, top: 0, width: 0, height: 0 };
    }
    setAttribute(name, value) { this.attrs.set(name, String(value)); }
    hasAttribute(name) { return this.attrs.has(name); }
    removeAttribute(name) { this.attrs.delete(name); }
    contains(other) {
      for (let el = other; el; el = el.parentElement) if (el === this) return true;
      return false;
    }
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
    performance: { now: () => now },
    Element,
    HTMLElement: Element,
    HTMLMediaElement,
    HTMLVideoElement,
    HTMLImageElement: class extends Element {},
    Node: Element,
    MutationObserver: class { observe() {} },
    navigator: { userActivation: { isActive: false } },
    location: { href: url.href, origin: url.origin, pathname: url.pathname },
    innerWidth: 1000,
    innerHeight: 800,
    getComputedStyle: () => ({
      display: 'block', visibility: 'visible', opacity: '1', overflowX: 'visible', overflowY: 'visible',
    }),
    document: {
      documentElement,
      body,
      addEventListener: listen(listeners.document),
      querySelectorAll: () => [],
    },
  };
  context.window = { ...context, addEventListener: listen(listeners.window) };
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
    windowEvent(type, event) { fire(listeners.window, type, { type, ...event }); },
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
