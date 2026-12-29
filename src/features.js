// Every feature the extension has, per site, and the files each one needs.
// manifest.json loads all of it (test/manifest checks it matches). Features
// with a switch check NoVideoLoop.isOn() and do nothing when off.
//
// Only features marked inSettings get a switch; the rest are always on.
//
// A site's `files` are loaded in this order. A file with a feature id loads
// only while that feature is on; a file with null is a shared helper and
// always loads.

const NVL_SITES = [
  {
    id: 'facebook',
    name: 'Facebook',
    matches: ['*://*.facebook.com/*'],
    features: [
      { id: 'no-loop', label: 'No looping or replay' },
      { id: 'no-autoplay', label: 'No autoplay' },
      { id: 'inline-playback', label: 'Feed videos play in place' },
      { id: 'single-reel', label: 'Only the opened reel is shown' },
      { id: 'reels-in-new-tab', label: 'Reels open in a new tab' },
      { id: 'play-in-new-tab', label: 'Reels in a new tab play with sound' },
      { id: 'popup-playback', label: 'Videos in an opened post play in place' },
      { id: 'always-visible', label: 'Keep playing in background tabs' },
      { id: 'always-focused', label: 'Window always seems focused' },
      { id: 'keep-loaded', label: "Tabs aren't unloaded in the background" },
    ],
    files: [
      ['src/core.js', null],
      ['src/block-loop.js', 'no-loop'],
      ['src/stop-restart.js', 'no-loop'],
      ['src/stop-near-end.js', 'no-loop'],
      ['src/always-visible.js', 'always-visible'],
      ['src/always-focused.js', 'always-focused'],
      ['src/no-autoplay.js', 'no-autoplay'],
      ['src/facebook/reels.js', null],
      ['src/facebook/single-reel.js', 'single-reel'],
      ['src/facebook/reels-in-new-tab.js', 'reels-in-new-tab'],
      ['src/facebook/play-in-new-tab.js', 'play-in-new-tab'],
      ['src/facebook/popup-playback.js', 'popup-playback'],
      ['src/inline-playback.js', 'inline-playback'],
    ],
  },
  {
    id: 'instagram',
    name: 'Instagram',
    matches: ['*://*.instagram.com/*'],
    features: [
      { id: 'no-loop', label: 'No looping or replay' },
      { id: 'no-autoplay', label: 'No autoplay' },
      { id: 'one-video-at-a-time', label: 'One video plays at a time' },
      { id: 'no-comments-autoplay', label: "Comments button doesn't start the video" },
      { id: 'inline-playback', label: 'Feed videos play in place' },
      { id: 'always-visible', label: 'Keep playing in background tabs' },
      { id: 'always-focused', label: 'Window always seems focused' },
      { id: 'keep-loaded', label: "Tabs aren't unloaded in the background" },
      { id: 'comments-panel', label: 'Comments open beside the feed', inSettings: true },
      { id: 'close-comments-outside', label: 'Clicking the feed closes the comments' },
      { id: 'playback-bar', label: 'Playback bar with play and loop buttons', inSettings: true },
      { id: 'video-zoom', label: 'Zoom into videos', inSettings: true },
      { id: 'download-button', label: 'Download button on videos', inSettings: true },
      { id: 'copy-link-button', label: 'Copy link button on videos', inSettings: true },
      { id: 'hide-play-button', label: 'Nothing in front of a paused video', inSettings: true },
      { id: 'clean-viewer', label: 'Nothing over full-size videos but volume', inSettings: true },
      { id: 'space-to-pause', label: 'Space bar plays and pauses' },
      { id: 'number-keys', label: 'Number keys jump through the video' },
      { id: 'whole-video', label: 'Whole video shown, not cropped' },
      { id: 'no-image-cover', label: 'Nothing over photos', inSettings: true },
      { id: 'no-double-click-like', label: "Double-click doesn't like" },
      { id: 'no-likes-list', label: "Like count can't be clicked" },
      { id: 'no-profile-hover-card', label: 'No profile card on account names' },
      { id: 'header-on-hover', label: 'Post header hidden until hover', inSettings: true },
      { id: 'not-interested-button', label: '✕ button for Not interested', inSettings: true },
      { id: 'block-from-feed', label: 'Block from a post’s ⋯ menu' },
      { id: 'no-suggested', label: 'No "Suggested for you"', inSettings: true },
      { id: 'no-footer', label: 'No footer links', inSettings: true },
      { id: 'no-floating-messages', label: 'No floating Messages button', inSettings: true },
      { id: 'no-sidebar-expand', label: "Side menu doesn't expand on hover", inSettings: true },
      { id: 'mobile-chrome', label: 'Narrow window: no top bar, tab bar or messages', inSettings: true },
    ],
    files: [
      ['src/instagram/show-whole-video.css', 'whole-video'],
      ['src/instagram/no-image-cover.css', 'no-image-cover'],
      ['src/instagram/mobile-chrome.css', 'mobile-chrome'],
      ['src/core.js', null],
      ['src/block-loop.js', 'no-loop'],
      ['src/stop-restart.js', 'no-loop'],
      ['src/stop-near-end.js', 'no-loop'],
      ['src/always-visible.js', 'always-visible'],
      ['src/always-focused.js', 'always-focused'],
      ['src/user-loop.js', null],
      ['src/no-autoplay.js', 'no-autoplay'],
      ['src/instagram/one-video-at-a-time.js', 'one-video-at-a-time'],
      ['src/instagram/action-counts.js', null],
      ['src/instagram/comments-button.js', null],
      ['src/instagram/no-comments-autoplay.js', 'no-comments-autoplay'],
      ['src/ui/geometry.js', null],
      ['src/instagram/posts.js', null],
      ['src/ui/watch-videos.js', null],
      ['src/instagram/scroll-guard.js', null],
      ['src/instagram/comments-panel.js', 'comments-panel'],
      ['src/instagram/close-comments-outside.js', 'close-comments-outside'],
      ['src/instagram/play-button.js', null],
      ['src/instagram/hide-play-button.js', 'hide-play-button'],
      ['src/instagram/clean-viewer.js', 'clean-viewer'],
      ['src/ui/playback-bar.js', 'playback-bar'],
      ['src/ui/play-pause-button.js', 'playback-bar'],
      ['src/instagram/video-zoom.js', 'video-zoom'],
      ['src/instagram/download-button.js', 'download-button'],
      ['src/ui/loop-button.js', 'playback-bar'],
      ['src/instagram/copy-link-button.js', 'copy-link-button'],
      ['src/inline-playback.js', 'inline-playback'],
      ['src/instagram/no-likes-list.js', 'no-likes-list'],
      ['src/instagram/profiles.js', null],
      ['src/instagram/no-double-click-like.js', 'no-double-click-like'],
      ['src/instagram/no-profile-hover-card.js', 'no-profile-hover-card'],
      ['src/instagram/mobile-chrome.js', 'mobile-chrome'],
      ['src/instagram/block-from-feed.js', 'block-from-feed'],
      ['src/instagram/x-button.js', null],
      ['src/instagram/not-interested-button.js', 'not-interested-button'],
      ['src/instagram/no-sidebar-expand.js', 'no-sidebar-expand'],
      ['src/instagram/no-suggested.js', 'no-suggested'],
      ['src/instagram/no-footer.js', 'no-footer'],
      ['src/instagram/no-floating-messages.js', 'no-floating-messages'],
      ['src/instagram/header-on-hover.js', 'header-on-hover'],
      ['src/instagram/video-keys.js', null],
      ['src/instagram/space-to-pause.js', 'space-to-pause'],
      ['src/instagram/number-keys.js', 'number-keys'],
    ],
  },
  {
    id: 'youtube',
    name: 'YouTube',
    matches: ['*://*.youtube.com/*', '*://*.youtube-nocookie.com/*'],
    excludeMatches: ['*://music.youtube.com/*'],
    features: [
      { id: 'no-loop', label: 'No looping or replay (YouTube’s Loop still works)' },
      { id: 'shorts-not-interested', label: '✕ button for Not interested on Shorts' },
      { id: 'subscriptions-hide', label: '✕ button for Hide on Subscriptions' },
      { id: 'related-not-interested', label: '✕ button for Not interested on related videos' },
      { id: 'home-not-interested', label: '✕ button for Not interested on the home page' },
      { id: 'no-download', label: 'No Download button' },
    ],
    files: [
      ['src/core.js', null],
      ['src/block-loop.js', 'no-loop'],
      ['src/youtube/allow-user-loop.js', 'no-loop'],
      ['src/stop-restart.js', 'no-loop'],
      ['src/youtube/shorts-no-loop.js', 'no-loop'],
      ['src/youtube/menu.js', null],
      ['src/youtube/x-button.js', null],
      ['src/youtube/shorts-not-interested.js', 'shorts-not-interested'],
      ['src/youtube/subscriptions-hide.js', 'subscriptions-hide'],
      ['src/youtube/related-not-interested.js', 'related-not-interested'],
      ['src/youtube/home-not-interested.js', 'home-not-interested'],
      ['src/youtube/no-download.js', 'no-download'],
    ],
  },
  {
    id: 'x',
    name: 'X (Twitter)',
    matches: ['*://*.twitter.com/*', '*://*.x.com/*'],
    features: [
      { id: 'no-loop', label: 'No looping or replay' },
    ],
    files: [
      ['src/core.js', null],
      ['src/block-loop.js', 'no-loop'],
      ['src/stop-restart.js', 'no-loop'],
      ['src/stop-near-end.js', 'no-loop'],
    ],
  },
];

// Switched-off features are stored as "site:feature" keys; everything else
// is on.
const NVL_DISABLED_KEY = 'disabled';

const nvlFeatureKey = (site, feature) => `${site}:${feature}`;

// The page scripts for one site with the given features switched off.
const nvlScriptsFor = (site, disabled = []) => {
  const on = ([, feature]) => !feature || !disabled.includes(nvlFeatureKey(site.id, feature));
  const files = site.files.filter(on).map(([file]) => file);
  return {
    js: files.filter((file) => file.endsWith('.js')),
    css: files.filter((file) => file.endsWith('.css')),
  };
};

if (typeof module !== 'undefined') {
  module.exports = {
    NVL_SITES, NVL_DISABLED_KEY, nvlFeatureKey, nvlScriptsFor,
  };
}
