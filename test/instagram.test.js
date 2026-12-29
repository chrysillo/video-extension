const test = require('node:test');
const assert = require('node:assert/strict');
const { createPage, INSTAGRAM_CORE } = require('./page');

const link = (href) => ({ href });

test('profile links give the account name', () => {
  const { usernameOfLink } = createPage().load('src/core.js', 'src/instagram/profiles.js').api;
  assert.equal(usernameOfLink(link('/natgeo/')), 'natgeo');
  assert.equal(usernameOfLink(link('https://www.instagram.com/some.user_1/')), 'some.user_1');
});

test('links that are not profiles give no account name', () => {
  const { usernameOfLink } = createPage().load('src/core.js', 'src/instagram/profiles.js').api;
  for (const href of [
    '/', '/p/abc123/', '/reels/', '/reel/abc/', '/explore/', '/direct/inbox/', '/stories/natgeo/',
    '/natgeo/reels/', 'https://example.com/natgeo/',
  ]) {
    assert.equal(usernameOfLink(link(href)), null, href);
  }
});

test('story links give the story owner, but not highlights', () => {
  const { storyOwnerOfLink } = createPage().load('src/core.js', 'src/instagram/profiles.js').api;
  assert.equal(storyOwnerOfLink(link('/stories/natgeo/')), 'natgeo');
  assert.equal(storyOwnerOfLink(link('/stories/highlights/')), null);
  assert.equal(storyOwnerOfLink(link('/stories/natgeo/123/')), null);
  assert.equal(storyOwnerOfLink(link('/natgeo/')), null);
  assert.equal(storyOwnerOfLink(link('https://example.com/stories/natgeo/')), null);
});

const likes = () => createPage().load('src/core.js', 'src/instagram/action-counts.js', 'src/instagram/no-likes-list.js').api;

test('like-count text is recognised', () => {
  const { LIKES_TEXT } = likes();
  for (const text of ['1 like', '1,234 likes', '12.5K likes', '3M likes', 'Liked by natgeo and others']) {
    assert.match(text, LIKES_TEXT);
  }
});

test('other text is not taken for a like count', () => {
  const { LIKES_TEXT } = likes();
  for (const text of ['12 comments', 'View all 40 comments', 'I like this', 'likes', '1,234 likes and more']) {
    assert.doesNotMatch(text, LIKES_TEXT);
  }
});

test('bare counts are recognised, with any thousands separator', () => {
  const { BARE_COUNT } = likes();
  for (const text of ['7', '1,234', '1.234', '1 234', '1 234', '1 234', '12K', '3.4M']) {
    assert.match(text, BARE_COUNT, JSON.stringify(text));
  }
  for (const text of ['', 'K', '2 days', '#1']) {
    assert.doesNotMatch(text, BARE_COUNT, JSON.stringify(text));
  }
});

// Presses the button at a point where the post's video then opens.
const openPostWith = (icon) => {
  const page = createPage().load(...INSTAGRAM_CORE, 'src/instagram/action-counts.js', 'src/instagram/comments-button.js', 'src/instagram/no-comments-autoplay.js');
  const button = page.child(page.body);
  button.textContent = '';
  button.closest = (selector) => (selector === 'article' ? null : button);
  button.matches = () => false;
  button.querySelector = (selector) => (selector.includes(`"${icon}"`) ? {} : null);
  page.windowEvent('pointerdown', { clientX: 200, clientY: 200 });
  page.windowEvent('click', { target: button });
  return { page, video: page.video({ left: 100, top: 100 }) };
};

test('opening a post with its comments button does not start the video', async () => {
  const { page, video } = openPostWith('Comment');
  await assert.rejects(video.play(), { name: 'NotAllowedError' });
  page.windowEvent('pointerdown', { clientX: 200, clientY: 200 });
  await video.play();
  assert.equal(video.paused, false);
});

test('opening a post with another button still starts the video', async () => {
  const { video } = openPostWith('Expand');
  await video.play();
  assert.equal(video.paused, false);
});

test('starting a video pauses the one playing, even if page pauses are ignored', async () => {
  const page = createPage().load(...INSTAGRAM_CORE, 'src/instagram/one-video-at-a-time.js');
  const [first, second] = [page.video(), page.video()];
  page.api.addPauseGuard(() => true);
  page.api.togglePlayback(first);
  await assert.rejects(second.play());
  assert.equal(first.paused, false);
  page.api.togglePlayback(second);
  assert.equal(first.paused, true);
  assert.equal(second.paused, false);
  page.api.togglePlayback(first);
  assert.equal(second.paused, true);
  assert.equal(first.paused, false);
});

const withKeys = () => createPage().load(
  ...INSTAGRAM_CORE, 'src/instagram/video-keys.js', 'src/instagram/space-to-pause.js', 'src/instagram/number-keys.js',
);

// Presses a key and says whether it was kept from the site.
const press = (page, key, init = {}) => {
  let kept = false;
  page.dispatch('keydown', {
    key, target: page.body, preventDefault() {}, stopImmediatePropagation() { kept = true; }, ...init,
  });
  return kept;
};

test('number keys jump to that many tenths of the video', () => {
  const page = withKeys();
  const video = page.video();
  video.duration = 60;
  for (const [key, time] of [['1', 6], ['2', 12], ['5', 30], ['9', 54], ['0', 0]]) {
    assert.equal(press(page, key), true);
    assert.equal(video.currentTime, time, key);
    assert.equal(video.paused, true);
  }
});

test('a playing video keeps playing when a number key moves it', () => {
  const page = withKeys();
  const [other, playing] = [page.video({ width: 900 }), page.video()];
  page.api.togglePlayback(playing);
  press(page, '5');
  assert.equal(playing.currentTime, 5);
  assert.equal(playing.paused, false);
  assert.equal(other.currentTime, 0);
});

test('number keys are left alone in text boxes, with Ctrl, Cmd or Alt, and with no video on screen', () => {
  const page = withKeys();
  assert.equal(press(page, '5'), false);
  const video = page.video();
  const box = page.child(page.body);
  box.closest = () => box;
  for (const init of [{ target: box }, { ctrlKey: true }, { metaKey: true }, { altKey: true }]) {
    assert.equal(press(page, '5', init), false);
  }
  assert.equal(video.currentTime, 0);
});

test('a number key does nothing to a video that has not loaded', () => {
  const page = withKeys();
  const video = page.video();
  video.duration = NaN;
  press(page, '5');
  assert.equal(video.currentTime, 0);
});

test('the space bar plays and pauses, once per press', () => {
  const page = withKeys();
  const video = page.video();
  press(page, ' ');
  assert.equal(video.paused, false);
  press(page, ' ', { repeat: true });
  assert.equal(video.paused, false);
  press(page, ' ');
  assert.equal(video.paused, true);
});

const downloads = () => createPage().load(
  'src/core.js', 'src/instagram/posts.js', 'src/ui/geometry.js', 'src/instagram/download-button.js',
).api;

test('post addresses give the short code and numeric id', () => {
  const { shortcodeOf, mediaIdOf } = downloads();
  for (const path of ['/p/CAb-_1/', '/reel/CAb-_1/', '/reels/CAb-_1/', '/natgeo/p/CAb-_1/?img_index=2']) {
    assert.equal(shortcodeOf(`https://www.instagram.com${path}`), 'CAb-_1', path);
  }
  assert.equal(shortcodeOf('https://www.instagram.com/'), null);
  assert.equal(mediaIdOf('BA'), '64');
  assert.equal(mediaIdOf('B_'), '127');
  assert.equal(mediaIdOf('BAAAAAAAAAAextra'), String(64n ** 10n));
});

test('a download picks the largest file of the video playing', () => {
  const { pickVideoFile } = downloads();
  const media = (name, duration) => ({
    video_duration: duration,
    video_versions: [
      { url: `${name}-small`, width: 480, height: 640 }, { url: `${name}-large`, width: 720, height: 960 },
    ],
  });
  assert.equal(pickVideoFile(media('one', 5), 30), 'one-large');
  const carousel = { carousel_media: [{}, media('first', 10), media('second', 20.2)] };
  assert.equal(pickVideoFile(carousel, 20), 'second-large');
  assert.equal(pickVideoFile(carousel, 40), null);
  assert.equal(pickVideoFile({}, 5), null);
  assert.equal(pickVideoFile(undefined, 5), null);
});

test('zooming keeps the point under the pointer in place and stays inside the picture', () => {
  const { zoomAt } = createPage().load('src/core.js', 'src/ui/geometry.js', 'src/instagram/video-zoom.js').api;
  const whole = { scale: 1, x: 0, y: 0 };
  assert.deepEqual({ ...zoomAt(whole, 2, 0.5, 0.5) }, { scale: 2, x: 0.25, y: 0.25 });
  assert.deepEqual({ ...zoomAt(whole, 2, 1, 0) }, { scale: 2, x: 0.5, y: 0 });
  assert.deepEqual({ ...zoomAt({ scale: 2, x: 0.5, y: 0.5 }, 1, 0, 0) }, whole);
  assert.equal(zoomAt(whole, 50, 0.5, 0.5).scale, 5);
});
