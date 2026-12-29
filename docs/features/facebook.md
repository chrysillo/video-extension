# Facebook

Applies on `facebook.com` and all its subdomains. Also gets everything in [All sites](all-sites.md).

## No autoplay

- Except for reels opened in a new tab (see below), videos only play after the user clicks on them, presses Space, Enter or K while on the player, or uses one of the extension's buttons. That counts for 1.5 s after the click or key press.
- Scrolling a video into view doesn't start it.
- The page can't set `autoplay` on a video.
- Once the user pauses a video, it doesn't resume by itself, for example when scrolled away and back.
- A new video loaded into the same player needs a new click.
- A blocked `play()` call fails with a `NotAllowedError`, the same error a browser gives when it blocks autoplay.

## Tab always seems visible

- The page is told the tab is always visible (`document.hidden` is `false`, `visibilityState` is `"visible"`).
- The page never hears that the tab was hidden, shown again, frozen or resumed.
- So the feed doesn't refresh when you come back to the tab, and videos keep playing in background tabs.

## Window always seems focused

- `document.hasFocus()` always says `true`.
- The page never hears that the window lost or gained focus, so switching windows doesn't pause videos.
- Focus moving between elements on the page still works as normal.

## Feed videos play in place

- Only on the home feed (`/` and `/home.php`).
- Left-clicking a video plays or pauses it instead of opening the post.
- Clicking a finished video (within 0.5 s of the end) starts it from the beginning.
- The video's own small controls still work: mute, tags, the control bar, links and text boxes. A button counts as a control if it covers less than a quarter of the video.
- Clicking or dragging the volume or progress slider doesn't play or pause the video, even if the drag ends over the picture.

## Videos in an opened post play in place

- When a post is open in a popup over the page, clicking its video plays or pauses it there instead of opening Facebook's full-size viewer.
- The fullscreen button, volume and the video's other small controls still work, as in the feed.
- Posts opened as a page of their own aren't affected.

## Only the opened reel is shown

- With a reel open (`/reel/`), the reels Facebook stacks above and below it are invisible, and the list they're in can't be moved.
- So the wheel, trackpad, and up, down and page keys don't switch to another reel. Facebook's next and previous buttons are hidden.
- Comments, captions, menus and dialogs still scroll, and keys work as normal in text boxes, menus and sliders.
- The list is recognised by its shape: boxes of about the same height, one above the other, around the biggest video on screen.
- The next and previous buttons are recognised by Facebook's English labels.
- Scrolling is never held up, and nothing applies once the address is no longer a reel's, such as back on the home page.

## Reels open in a new tab

- Clicking a link to a reel opens it in a new tab: reel tiles in the feed and on profiles, and a reel post's Enlarge button or time.
- Clicking the video of a reel post in the feed still plays it in place, unless Facebook has made the video itself a link.
- Buttons inside a reel tile still do their own thing.
- Links to the reel that's already open, such as the times on its comments, work as normal.
- The Reels link in Facebook's own menu opens in the same tab.
- Videos playing on the page are paused, so they aren't heard over the reel. Not with Cmd or Ctrl held, which opens the reel in the background.

## Reels in a new tab play with sound

- A reel opened in a new tab by a link starts playing by itself, unmuted.
- A tab opened in the background stays paused and silent until it's switched to.
- Only the reel the tab was opened on, and only once: pausing it keeps it paused, and reloading the tab doesn't play it.
- Reels opened any other way, such as by typing the address, still wait for a click (see "No autoplay").
- If the browser won't allow sound yet, such as for a link from another site, the reel plays muted and the sound comes on at the first click or key press.
- Facebook's own mute button is used to turn the sound on, so it shows the right state. It's recognised by its English label.

## Tabs stay loaded

- See [Browser (background)](background.md).
