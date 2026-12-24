const test = require('node:test');
const assert = require('node:assert/strict');
const { createPage, INSTAGRAM_CORE } = require('./page');

const setup = () => createPage().load(...INSTAGRAM_CORE);

test('a page calling play() on its own is refused', async () => {
  const page = setup();
  const video = page.video();
  await assert.rejects(video.play(), { name: 'NotAllowedError' });
  assert.equal(video.paused, true);
});

test('clicking on a video lets it play', async () => {
  const page = setup();
  const video = page.video({ left: 100, top: 100 });
  page.windowEvent('pointerdown', { clientX: 200, clientY: 200 });
  await video.play();
  assert.equal(video.paused, false);
});

test('clicking somewhere else does not let a video play', async () => {
  const page = setup();
  const video = page.video({ left: 100, top: 100 });
  page.windowEvent('pointerdown', { clientX: 900, clientY: 700 });
  await assert.rejects(video.play());
});

test('a play key on the page as a whole does not let a video play', async () => {
  const page = setup();
  const video = page.video();
  page.windowEvent('keydown', { key: ' ', target: page.body });
  await assert.rejects(video.play());
});

test('a play key while focused inside the player lets the video play', async () => {
  const page = setup();
  const player = page.child(page.body);
  const video = page.video();
  video.parentElement = player;
  page.windowEvent('keydown', { key: 'k', target: player });
  await video.play();
  assert.equal(video.paused, false);
});

test('scrolling back to a paused video does not resume it', async () => {
  const page = setup();
  const video = page.video();
  page.api.togglePlayback(video);
  page.api.togglePlayback(video);
  page.advance(5000);
  await assert.rejects(video.play());
});

test('togglePlayback plays a paused video and pauses a playing one', () => {
  const page = setup();
  const video = page.video();
  page.api.togglePlayback(video);
  assert.equal(video.paused, false);
  page.api.togglePlayback(video);
  assert.equal(video.paused, true);
});

test('togglePlayback restarts a video at or near its end', () => {
  const page = setup();
  const video = page.video();
  video.currentTime = video.duration - page.api.RESTART_MARGIN_SECONDS / 2;
  page.api.togglePlayback(video);
  assert.equal(video.currentTime, 0);
  assert.equal(video.paused, false);
});

test('togglePlayback carries on from the middle', () => {
  const page = setup();
  const video = page.video();
  video.currentTime = 4;
  page.api.togglePlayback(video);
  assert.equal(video.currentTime, 4);
});

test('the page cannot switch looping on', () => {
  const page = setup();
  const video = page.video();
  video.loop = true;
  video.setAttribute('loop', '');
  assert.equal(video.loop, false);
  assert.equal(video.hasAttribute('loop'), false);
});

test('the page cannot switch autoplay on', () => {
  const page = setup();
  const video = page.video();
  video.autoplay = true;
  assert.equal(video.autoplay, false);
});

test('looping switched on for one video stays on just for it', () => {
  const page = setup();
  const looped = page.video();
  const other = page.video();
  page.api.setAllowed(looped, 'loop', true);
  other.loop = true;
  assert.equal(looped.loop, true);
  assert.equal(other.loop, false);
});

test('a finished video is paused and a script cannot restart it', async () => {
  const page = setup();
  const video = page.video();
  page.api.togglePlayback(video);
  page.mediaEvent(video, 'ended');
  assert.equal(video.paused, true);
  page.api.requestPlay(video);
  await video.play();
  assert.equal(video.paused, true);
});

test('the user can play a finished video again', async () => {
  const page = setup();
  const video = page.video();
  page.api.togglePlayback(video);
  page.mediaEvent(video, 'ended');
  page.setInteracting(true);
  page.api.togglePlayback(video);
  assert.equal(video.paused, false);
});

test('a video counts as finished just before its last moment', () => {
  const page = setup();
  const video = page.video();
  page.api.togglePlayback(video);
  video.currentTime = video.duration - 0.1;
  page.mediaEvent(video, 'timeupdate');
  assert.equal(video.paused, true);
});

test('a looping video is not stopped at its end', () => {
  const page = setup();
  const video = page.video();
  page.api.startUserLoop(video);
  page.mediaEvent(video, 'ended');
  assert.equal(video.loop, true);
  assert.equal(video.paused, false);
});

test('starting a loop on an ended video restarts it', () => {
  const page = setup();
  const video = page.video();
  video.currentTime = video.duration;
  page.api.startUserLoop(video);
  assert.equal(video.currentTime, 0);
  assert.equal(page.api.isUserLooping(video), true);
});

test('pausing a loop before it got going switches looping off', () => {
  const page = setup();
  const video = page.video();
  page.api.startUserLoop(video);
  video.pause();
  assert.equal(page.api.isUserLooping(video), false);
});

test('pausing a loop that has played keeps it looping', () => {
  const page = setup();
  const video = page.video();
  page.api.startUserLoop(video);
  page.mediaEvent(video, 'playing');
  video.pause();
  assert.equal(page.api.isUserLooping(video), true);
});

test('a loop survives the player loading the same video again', () => {
  const page = setup();
  const video = page.video();
  video.src = 'a.mp4';
  page.api.startUserLoop(video);
  page.advance(5000);
  page.mediaEvent(video, 'loadstart');
  assert.equal(page.api.isUserLooping(video), true);
});

test('a loop ends when the player moves on to a different video', () => {
  const page = setup();
  const video = page.video();
  video.src = 'a.mp4';
  page.api.startUserLoop(video);
  page.advance(5000);
  video.src = 'b.mp4';
  page.mediaEvent(video, 'loadstart');
  assert.equal(page.api.isUserLooping(video), false);
});

test('cachedLookup remembers a hit and gives up on misses after the set tries', () => {
  const { cachedLookup } = setup().api;
  let calls = 0;
  const el = {};
  const hit = {};
  const lookup = cachedLookup(() => {
    calls += 1;
    return calls === 2 ? hit : null;
  }, 3);
  assert.equal(lookup(el), null);
  assert.equal(lookup(el), hit);
  assert.equal(lookup(el), hit);
  assert.equal(calls, 2);

  let misses = 0;
  const never = cachedLookup(() => { misses += 1; return null; }, 3);
  for (let i = 0; i < 5; i++) assert.equal(never(el), null);
  assert.equal(misses, 3);
});

test("a pause guard stops the page's pause but not the user's", () => {
  const page = setup();
  const video = page.video();
  page.api.togglePlayback(video);
  page.api.addPauseGuard((media) => media === video);
  video.pause();
  assert.equal(video.paused, false);
  assert.equal(page.api.pageThinksPaused(video), true);
  page.api.togglePlayback(video);
  assert.equal(video.paused, true);
  page.api.togglePlayback(video);
  assert.equal(page.api.pageThinksPaused(video), false);
});
