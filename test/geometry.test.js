const test = require('node:test');
const assert = require('node:assert/strict');
const { createPage } = require('./page');

const setup = () => createPage().load('src/core.js');

test('visibleRect is the part of the element inside the window', () => {
  const page = setup();
  const video = page.video({ left: -100, top: 700, width: 400, height: 300 });
  assert.deepEqual({ ...page.api.visibleRect(video) },
    { left: 0, top: 700, right: 300, bottom: 800, width: 300, height: 100 });
});

test('visibleRect is null for an element off screen', () => {
  const page = setup();
  const video = page.video({ top: 900 });
  assert.equal(page.api.visibleRect(video), null);
});

test('pointIsOver checks the visible part only', () => {
  const page = setup();
  const video = page.video({ left: 0, top: 700, width: 400, height: 300 });
  assert.equal(page.api.pointIsOver(video, 50, 750), true);
  assert.equal(page.api.pointIsOver(video, 50, 850), false);
  assert.equal(page.api.pointIsOver(video, 450, 750), false);
});
