# Instagram

Applies on `instagram.com` and all its subdomains. Also gets everything in [All sites](all-sites.md).

## Same as Facebook

These work the same way as on [Facebook](facebook.md):

- No autoplay
- Tab always seems visible: videos keep playing in background tabs
- Window always seems focused
- Feed videos play in place (home feed `/` only)
- Tabs stay loaded (see [Browser (background)](background.md))

## One video at a time

- Starting a video pauses the one that was playing, also while a post's comments are open beside the feed.
- A video that Instagram tries to start by itself doesn't pause anything.

## Comments button doesn't start the video

- Opening a post with its comments button, comment count or "View all comments" link leaves the video paused, even when the post opens with the video under the pointer.
- Clicking the video, the space bar or the play button then plays it as usual.
- Opening a post any other way, such as the full-video button or a thumbnail, isn't affected.
- Relies on Instagram's English label.

## Comments open beside the feed

- On the home feed, a post's comments button, comment count or "View all comments" link opens just its comments, in a panel at the right of the window. The post's photo or video isn't shown a second time.
- The feed stays visible and its layout doesn't move. A video that was playing keeps playing, even if Instagram tries to pause it. So does one started while the panel is open or just after it closes.
- Clicking the video, the space bar, the playback bar and the copy link button work as usual while the panel is open.
- It's Instagram's own comments column, so replying and liking work as before.
- The extension's own ✕ beside the panel, or Esc, closes it. If Instagram doesn't close the viewer, it's shown in full instead.
- Closing the panel leaves the feed where the user last scrolled to, instead of at the top or back at the post the comments belong to. Instagram can't scroll the page by itself while the comments close or for 2.5 s after.
- The full-video button closes the panel's layout and shows the full viewer.
- The panel is 320 to 420 px wide. Without room for it beside the post, Instagram's viewer opens as normal, as it does if the comments aren't found within 8 s.
- Relies on Instagram's English labels.
- Has a switch on the settings page.

## Clicking the feed closes the comments

- With comments open beside the feed, clicking a photo, a caption or an empty part of the feed closes them.
- Clicking a video still plays or pauses it, and buttons and links still work. The comments stay open.
- Clicking another post's comments button switches to that post's comments.
- Clicks in the comments, and in menus opened from them, don't close them. Nor does selecting text that ends over the feed.

## Nothing in front of a paused video

- Instagram's round play button over the middle of a paused video is made invisible, so nothing covers the picture.
- It still takes clicks: clicking the middle of the video plays it as before.
- It's found as the largest element (24 px wide or more, at most 40% of the video's width) centred on the video, within 8 px.
- Looks again 50, 150 and 300 ms after a pause, since Instagram draws the button a moment later, and every 0.5 s.
- Once the video plays, the element gets its normal look back.
- It's also hidden on a video that kept playing when its comments were opened, where Instagram draws the button because it takes the video for paused.

## Nothing over full-size videos

Reels and opened posts (`/reel/`, `/reels/`, `/p/`, `/tv/`), including the viewer the full-video button opens. The feed isn't affected.

- Everything Instagram lays over the video is hidden: account name, Follow, caption, audio, tags, the shade behind them, and the like, comment and ⋯ buttons when they're on top of the video.
- The volume control stays, as do the extension's own bar and buttons, and Instagram's close, back and next buttons.
- Things beside the video, such as the buttons and comments in a wide window, are left alone. So are menus, dialogs and solid panels opened over it.
- Clicking where something was hidden plays or pauses the video.
- Only visibility changes, so the layout stays the same.
- Close, back, next and volume are recognised by Instagram's English labels.
- Has a switch on the settings page.

## Play/pause button

- The first button in the playback bar (see "Playback bar") plays or pauses the video.
- It shows a play icon while the video is paused and a pause icon while it plays.
- A video at or near its end (within 0.5 s) starts again from the beginning.

## Loop button

- The last button in the playback bar, at its right-hand end.
- Clicking it plays that one video on loop. A video that was at or near its end (within 0.5 s) starts from the beginning.
- While the video is looping the button is fully bright ("Stop looping"); otherwise it's dimmed ("Play on loop").
- Clicking it again while looping stops the looping; the video keeps playing to its end.
- Looping also stops when:
  - the player loads a different video into the same element (more than 3 s after the button was clicked);
  - the video doesn't start, or the site pauses it before it gets going.

## Zoom

- The magnifier button in the playback bar zooms to 2× in the middle of the video. Clicking it again shows the whole picture.
- Pinching on a trackpad over a video, or Ctrl and the mouse wheel, zooms from 1× to 5× around the pointer instead of zooming the page.
- Dragging a zoomed video moves around it, without playing or pausing it.
- The video's box stays the same size, so the page's layout and the bar don't move.
- The zoom goes when the player loads a different video.
- Has a switch on the settings page. Pinching works with the playback bar switched off.

## Download button

- The down-arrow button in the playback bar saves the video, with sound, as `<account>_<post code>.mp4`, in the largest size Instagram offers as one file.
- The file's address comes from Instagram's web API, using the signed-in session.
- In a post with several videos, the one playing is told apart by its length. Two of the same length can't be, and the first is saved.
- If it fails, an alert says why.
- Stories aren't covered.
- Has a switch on the settings page. Needs the playback bar.

## Copy link button

- A round link button sits at the bottom-left of each video at least 200 px wide, just above the playback bar and in line with its left edge. It shows only while the pointer is over the video.
- Clicking it copies the post's link (the feed post's own `/p/` or `/reel/` link, or the page's address outside the feed) to the clipboard. The icon turns into a tick for 1.5 s.
- It floats over the video, so posts keep their original height. It hides on videos less than half visible, and on feed videos while Instagram's post viewer is open.

## Whole video shown

- Videos fit inside the post's frame instead of being cropped to fill it.
- Empty space around the video is filled with orange (`#f86d03`).

## Space bar plays and pauses

- The space bar plays or pauses the video on screen instead of moving to the next post or Reel.
- The target is the playing video if one is visible, otherwise the most visible video.
- If no video is visible, the space bar works as normal.
- Typing in a text box (comments, search, messages) is left alone, as are Ctrl, Cmd and Alt combinations.
- A focused button or link (Like, Follow) doesn't get the space bar: pausing the video comes first.
- Holding the space bar toggles only once.

## Number keys jump through the video

- 0 goes to the start of the video, 1 to 10% in, 2 to 20%, and so on up to 9 for 90%.
- A playing video keeps playing from there, and a paused one stays paused.
- The number pad works too.
- The target video is picked the same way as for the space bar.
- Typing numbers in a text box is left alone, as are Ctrl, Cmd and Alt combinations.
- If no video is visible, the keys work as normal.

## Double-click doesn't like

- Double-clicking a post's photo or video doesn't like the post.
- Clicking a video twice to play and pause it doesn't like it either.
- Small images, such as profile pictures and icons (narrower than 120 px), are left alone.

## Like count can't be clicked

- Clicking a post's like count doesn't open the list of people who liked it.
- This covers:
  - links to the likes list (`/liked_by/`);
  - text like "1,234 likes", "1 like", "12.5K likes" or "Liked by … and others";
  - a bare number right after the heart icon, such as "1,234", "12.5K", "3M" or "1 234".
- Mouse, pointer and touch presses on the count are blocked, as well as the click.
- Hovering over the count shows the normal arrow, not the pointing hand.
- Other numbers, such as the comment and share counts, still work.

## No profile card on account names

- On every Instagram page: feed, posts, Reels, Explore, profiles and comments.
- Hovering over an account name doesn't pop up the profile preview card, and doesn't show a tooltip.
- Clicking the name still opens the profile.
- Links that aren't to an account, such as posts, Reels, Explore and messages, are left alone.

## Playback bar

- Videos at least 200 px wide get a bar: the play/pause button, elapsed time, a seek bar, the length, a speed button, a full-video button, and the zoom, download and loop buttons.
- The bar sits over the bottom of the video (or of its visible part), 8 px in from the left and bottom edges, stopping 52 px short of the right edge so Instagram's volume button stays clear. It shows only while the pointer is over the video.
- No space is added around the video, so posts keep their original height.
- It hides on videos less than half visible, and on feed videos while Instagram's post viewer is open.
- Dragging the seek bar jumps the video to that point.
- The speed button cycles 1×, 1.25×, 1.5×, 1.75×, 2×. If Instagram resets the speed, the chosen one is put back, until the player loads a different video.
- The full-video button does what clicking the video did before in-place playback: Instagram opens the video in its own viewer.
- Presses on the bar never reach Instagram.

## Nothing over photos

- The empty layer Instagram puts over post photos is removed, so the image itself can be right-clicked, saved or dragged.

## Mobile layout: no top bar, tab bar or messages button

- When the window is 767 px wide or narrower, the top bar (logo, notifications, messages), the bottom tab bar and the messages button are hidden.
- They come back when the window is widened.

## Block from the feed

- The ⋯ menu on a feed post gets a "Block" item, below "Not interested" (or below "Report" when that item is missing).
- Choosing it asks for confirmation, then blocks the account through Instagram's own web API (the same as blocking from the profile page) and covers that account's posts on the page with a dark "Blocked <name>" overlay. Posts stay in place so the feed's layout isn't disturbed.
- If the block fails, an alert says so and nothing is covered.

## One-click Not interested

Suggested feed posts only (labelled "Suggested for you", or with a Follow button or link in the header). Instagram offers "Not interested" only on posts from accounts you don't follow, so other posts get no ✕.

- An ✕ button is added just right of the ⋯ button on a post, on the same row, so it's the furthest right.
- Clicking it marks the post "Not interested" in one click (see "X buttons").
- The ⋯ button keeps working as before.

## X buttons (shared)

Used by the one-click features above; does nothing by itself.

- The ✕ is added just right of the ⋯ button it belongs to, and shows the item's name as a tooltip.
- The box holding the ⋯ is kept to a single row, so the ✕ never wraps under it.
- Clicking it opens the ⋯ menu invisibly and clicks the item.
- If the item doesn't show up within 3 s, the menu is shown normally.
- Its colour follows Instagram's light and dark themes.
- Relies on Instagram's English labels.

## Side navigation doesn't expand on hover

- The side navigation stays a narrow column of icons; moving the pointer over it doesn't widen it or show the item labels.
- Its width is held at Instagram's collapsed width (72 px until the real one has been seen).
- Its links still work when clicked.

## No "Suggested for you"

- Sections titled "Suggested for you" are hidden: the list of accounts in the right-hand column, the row of suggested accounts in the feed, and the same on profiles.
- A section is the outermost box around the title whose text still starts with "Suggested for you", so the profile switcher and page footer next to it stay.
- Posts marked "Suggested for you" stay in the feed.
- Hidden as soon as Instagram adds the section, before it's drawn.
- Relies on Instagram's English label.

## No footer links

- Instagram's footer of links (About, Help, Press, API, Jobs, Privacy, Terms, Locations, Language, "© Instagram from Meta") is hidden, both at the bottom of the right-hand column and at the bottom of pages.
- The footer is the outermost box around the copyright line whose text runs from its first link ("About" or "Meta") to the copyright, so the account switcher above it stays.
- Hidden as soon as Instagram adds it, before it's drawn.
- Relies on Instagram's English labels.

## No floating Messages button

- The "Messages" button that floats in the bottom-right corner of wide windows is hidden.
- The Messages link in the side menu still works, and chats opened from a profile still show.
- Relies on Instagram's English label.
- Has a switch on the settings page.

## Post header hidden until hover

Feed posts whose header (avatar, name, time, audio, ⋯) Instagram lays over the photo or video.

- The header is hidden until the pointer is over the post. It also shows while one of its buttons has keyboard focus.
- The ✕ (Not interested) button stays visible all the time.
- Only its visibility changes, so the page's layout and scrolling aren't affected.
- Headers that sit above the media rather than over it are left alone.
- Has a switch on the settings page.
