const test = require('node:test');
const assert = require('node:assert/strict');
const { createPage } = require('./page');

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

const likes = () => createPage().load('src/core.js', 'src/instagram/no-likes-list.js').api;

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
