const test = require('node:test');
const assert = require('node:assert/strict');
const { createPage } = require('./page');

const settle = () => new Promise((resolve) => { setImmediate(resolve); });

const event = (extra) => ({
  button: 0,
  cancelable: true,
  prevented: false,
  stopped: false,
  preventDefault() { this.prevented = true; },
  stopImmediatePropagation() { this.stopped = true; },
  composedPath: () => [],
  ...extra,
});

const openAt = (path, options) => createPage({ href: `https://www.facebook.com${path}`, ...options });

// ---- Only the opened reel --------------------------------------------------

const OPEN = 'data-nvl-open-reel';
const LIST = 'data-nvl-reel-list';
const LOCKED = 'data-nvl-reel-lock';

// A scrolling list of reels, each filling the window, with the first on screen.
const reelPage = ({ path = '/reel/123/', count = 3 } = {}) => {
  const page = openAt(path).load('src/core.js', 'src/facebook/reels.js', 'src/facebook/single-reel.js');
  const list = Object.assign(page.child(page.body), { style: { overflowY: 'scroll' } });
  const items = [];
  const addItem = () => {
    const top = items.length * 800;
    const item = page.child(list);
    item.rect = { left: 200, top, width: 600, height: 800 };
    page.video({ left: 300, top: top + 50, width: 400, height: 700 }).parentElement = item;
    items.push(item);
  };
  for (let i = 0; i < count; i++) addItem();
  page.domChange();
  const heard = (type, extra) => {
    const e = event({ target: items[0], ...extra });
    items[0].closest ??= () => null;
    page.dispatch(type, e);
    return { byPage: !e.stopped, prevented: e.prevented };
  };
  return { page, list, items, addItem, heard };
};

const openItems = (items) => items.map((item) => item.hasAttribute(OPEN));

test('only the reel on screen is kept, and its list is locked', () => {
  const { list, items } = reelPage();
  assert.deepEqual(openItems(items), [true, false, false]);
  assert.equal(list.hasAttribute(LIST), true);
  assert.equal(list.hasAttribute(LOCKED), true);
});

test('reels added to the list later are dealt with as they arrive', () => {
  const { page, list, items, addItem } = reelPage({ count: 1 });
  assert.equal(list.hasAttribute(LIST), false);
  addItem();
  page.domChange();
  assert.deepEqual(openItems(items), [true, false]);
});

test('leaving the reel puts everything back', () => {
  const { page, list, items, heard } = reelPage();
  page.goTo('/');
  page.domChange();
  assert.deepEqual(openItems(items), [false, false, false]);
  assert.equal(list.hasAttribute(LIST) || list.hasAttribute(LOCKED), false);
  assert.equal(heard('wheel').byPage, true);
  assert.equal(heard('keydown', { key: 'ArrowDown' }).byPage, true);
});

test('nothing is touched on the home page', () => {
  const { page, list, heard } = reelPage({ path: '/' });
  assert.equal(list.hasAttribute(LIST) || list.hasAttribute(LOCKED), false);
  assert.equal(heard('wheel').byPage, true);
  page.goTo('/reel/123/');
  page.domChange();
  assert.equal(list.hasAttribute(LIST), true);
});

test('Facebook does not hear the wheel or list keys on a reel, but the browser does', () => {
  const { heard, items } = reelPage();
  assert.deepEqual(heard('wheel'), { byPage: false, prevented: false });
  assert.deepEqual(heard('keydown', { key: 'ArrowDown' }), { byPage: false, prevented: false });
  assert.equal(heard('keydown', { key: 'a' }).byPage, true);
  items[0].closest = () => items[0];
  assert.equal(heard('keydown', { key: 'ArrowDown' }).byPage, true);
});

// ---- Reels in a new tab ----------------------------------------------------

// Clicks something whose closest control is a link to `path`, or a button.
const clickOn = (path, { at = '/', control = 'link', ...extra } = {}) => {
  const page = openAt(at).load('src/core.js', 'src/facebook/reels.js', 'src/facebook/reels-in-new-tab.js', 'src/inline-playback.js');
  const link = Object.assign(page.child(page.body), {
    pathname: path, target: '', matches: () => control === 'link',
  });
  const target = page.child(link);
  target.closest = () => link;
  const playing = page.video();
  playing.paused = false;
  const e = event({ target, clientX: 0, clientY: 0, ...extra });
  page.dispatch('click', e);
  return { newTab: link.target === '_blank' && e.stopped, prevented: e.prevented, paused: playing.paused };
};

test('clicking a reel link opens a new tab', () => {
  assert.deepEqual(clickOn('/reel/123/'), { newTab: true, prevented: false, paused: true });
  assert.equal(clickOn('/reel/456/', { at: '/reel/123/' }).newTab, true);
});

test('other links, buttons in a tile and the open reel are left alone', () => {
  for (const path of ['/reel/', '/natgeo', '/natgeo/reels/', '/watch/']) {
    assert.equal(clickOn(path).newTab, false, path);
  }
  assert.equal(clickOn('/reel/123/', { control: 'button' }).newTab, false);
  assert.equal(clickOn('/reel/123/', { at: '/reel/123/' }).newTab, false);
  assert.equal(clickOn('/reel/123/', { button: 2 }).newTab, false);
});

test('opening a reel in the background leaves the playing video alone', () => {
  assert.deepEqual(clickOn('/reel/123/', { metaKey: true }), { newTab: true, prevented: false, paused: false });
});

// ---- Playing in a new tab --------------------------------------------------

// A tab just opened on a reel, with its video muted and loaded.
const newTab = async (options, { path = '/reel/123/', refusesSound = false } = {}) => {
  const page = openAt(path, { historyLength: 1, ...options }).load(
    'src/core.js', 'src/block-loop.js', 'src/stop-restart.js', 'src/stop-near-end.js', 'src/no-autoplay.js',
    'src/facebook/reels.js', 'src/facebook/play-in-new-tab.js',
  );
  const video = Object.assign(page.video(), { muted: true, readyState: 4, refusesSound });
  page.mediaEvent(video, 'canplay');
  await settle();
  return { page, video };
};

test('a reel opened in a new tab plays with sound', async () => {
  const { video } = await newTab();
  assert.deepEqual([video.paused, video.muted], [false, false]);
});

test('a reel in a background tab waits until the tab is shown', async () => {
  const { page, video } = await newTab({ background: true });
  assert.deepEqual([video.paused, video.muted], [true, true]);
  page.show();
  await settle();
  assert.deepEqual([video.paused, video.muted], [false, false]);
});

test('a reel reached any other way stays paused', async () => {
  for (const options of [{ historyLength: 2 }, { navigationType: 'reload' }, { navigationType: 'back_forward' }]) {
    const { video } = await newTab(options);
    assert.deepEqual([video.paused, video.muted], [true, true], JSON.stringify(options));
  }
  const { video } = await newTab({}, { path: '/watch/' });
  assert.equal(video.paused, true);
});

test('a reel the user pauses is not started again', async () => {
  const { page, video } = await newTab();
  video.pause();
  page.advance(2000);
  page.mediaEvent(video, 'canplay');
  await settle();
  assert.equal(video.paused, true);
});

test('without permission for sound, a reel plays muted until the first press', async () => {
  const { page, video } = await newTab({}, { refusesSound: true });
  assert.deepEqual([video.paused, video.muted], [false, true]);
  page.windowEvent('pointerup', {});
  assert.equal(video.muted, false);
});

// ---- Playing in place ------------------------------------------------------

// A playing feed video with an overlay over it and a volume slider on that.
const feedVideo = ({ path = '/', inPopup = false } = {}) => {
  const page = openAt(path).load('src/core.js', 'src/facebook/popup-playback.js', 'src/inline-playback.js');
  const player = page.child(page.body);
  const video = page.video();
  video.parentElement = player;
  video.paused = false;
  video.closest = () => (inPopup ? player : null);
  player.querySelectorAll = () => [video];
  const add = (parent, rect, isSlider) => Object.assign(page.child(parent), {
    rect, matches: (selector) => isSlider && selector.includes('[role="slider"]'),
  });
  const overlay = add(player, { left: 0, top: 0, width: 400, height: 300 }, false);
  const slider = add(overlay, { left: 350, top: 180, width: 20, height: 80 }, true);
  const send = (type, target) => {
    const { left, top } = target.rect;
    const e = event({ target, clientX: left + 5, clientY: top + 5 });
    page.dispatch(type, e);
    return e;
  };
  return { video, overlay, slider, send };
};

test('clicking a feed video pauses it', () => {
  const { video, overlay, send } = feedVideo();
  send('pointerdown', overlay);
  send('click', overlay);
  assert.equal(video.paused, true);
});

test('clicking a video in an opened post pauses it, without Facebook hearing', () => {
  const { video, overlay, send } = feedVideo({ path: '/natgeo/posts/123', inPopup: true });
  send('pointerdown', overlay);
  assert.equal(send('click', overlay).stopped, true);
  assert.equal(video.paused, true);
});

test('a small button on a video in an opened post still works', () => {
  const { video, slider: button, send } = feedVideo({ path: '/natgeo/posts/123', inPopup: true });
  button.matches = () => false;
  button.closest = () => button;
  send('pointerdown', button);
  assert.equal(send('click', button).stopped, false);
  assert.equal(video.paused, false);
});

test('videos on other pages are left to Facebook', () => {
  const { video, overlay, send } = feedVideo({ path: '/watch/' });
  send('pointerdown', overlay);
  assert.equal(send('click', overlay).stopped, false);
  assert.equal(video.paused, false);
});

test('clicking the volume slider is left to the site', () => {
  const { video, slider, send } = feedVideo();
  send('pointerdown', slider);
  assert.equal(send('click', slider).stopped, false);
  assert.equal(video.paused, false);
});

test('dragging the volume slider and letting go over the picture does not pause', () => {
  const { video, overlay, slider, send } = feedVideo();
  send('pointerdown', slider);
  assert.equal(send('click', overlay).stopped, true);
  assert.equal(video.paused, false);
  send('pointerdown', overlay);
  send('click', overlay);
  assert.equal(video.paused, true);
});
