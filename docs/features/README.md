# What the extension does

Each file lists everything the extension is supposed to do on one site.

- [All sites](all-sites.md): what every supported site gets
- [Facebook](facebook.md)
- [Instagram](instagram.md)
- [YouTube](youtube.md)
- [X (Twitter)](x.md)
- [Browser (background, toolbar popup and settings page)](background.md)

## Which site gets what

| Feature | Facebook | Instagram | YouTube | X |
| --- | :-: | :-: | :-: | :-: |
| Pages can't switch on looping | ✓ | ✓ | ✓ (except YouTube's own Loop option) | ✓ |
| Videos pause when they end, no automatic replay | ✓ | ✓ | ✓ | ✓ |
| A video counts as ended just before its last moment | ✓ | ✓ | Shorts only | ✓ |
| No autoplay | ✓ | ✓ | | |
| Tab always seems visible | ✓ | ✓ | | |
| Window always seems focused | ✓ | ✓ | | |
| Feed videos play in place when clicked | ✓ | ✓ | | |
| Videos in an opened post play in place when clicked | ✓ | | | |
| Only the opened reel is shown | ✓ | | | |
| Reels open in a new tab | ✓ | | | |
| Reels in a new tab play with sound | ✓ | | | |
| Tabs never unloaded in the background | ✓ | ✓ | | |
| Play/pause and loop buttons in the playback bar | | ✓ | | |
| Zoom into a video | | ✓ | | |
| Download button on videos | | ✓ | | |
| One video plays at a time | | ✓ | | |
| Number keys jump through the video | | ✓ | | |
| Comments button doesn't start the video | | ✓ | | |
| Comments open beside the feed | | ✓ | | |
| Clicking the feed closes the comments | | ✓ | | |
| Nothing in front of a paused video | | ✓ | | |
| Nothing over full-size videos but the volume | | ✓ | | |
| Whole video shown, not cropped | | ✓ | | |
| Double-click doesn't like a post | | ✓ | | |
| Like count can't be clicked | | ✓ | | |
| No profile card on hovering account names | | ✓ | | |
| Block an account from a feed post's ⋯ menu | | ✓ | | |
| No "Suggested for you" sections | | ✓ | | |
| No footer links | | ✓ | | |
| No floating Messages button | | ✓ | | |

## Tests

Run `node --test` from the repo root (Node 22 or newer, nothing to install). The tests load the scripts into a small stand-in page (`test/page.js`) and check the core rules (no autoplay, no looping, stop at the end, the loop button's loop), the visibility maths, Instagram profile-link parsing, like-count matching, Instagram's space bar and number keys, its zoom and which file a download picks, and Facebook's single reel, reel links, reels that play in a new tab and videos that play in place. They also read `src/features.js` and check, with every feature on, every feature off and each feature off on its own, that every name a script takes from `NoVideoLoop` comes from a script loaded before it, and that no script adds a global of its own.

## Shared helpers

Features don't each watch the page. `src/core.js` provides one of each, and scripts register with it:

- `onDomChange(fn)`: one observer for the page's elements, run at most once a frame, before it's drawn.
- `onTick(fn)`: one 500 ms timer, for the few checks that can't wait for an element to be added.
- `watchVideos` (`src/ui/watch-videos.js`): one pass over the page's videos per frame, shared by every overlay.
- `onVideoKey` (`src/instagram/video-keys.js`): keys that act on the video on screen, for the space bar and number keys on Instagram.
- `pickFromMenu` and `createXButton`: the one-click ✕ buttons on Instagram and YouTube.
