# YouTube

Applies on `youtube.com`, `youtube-nocookie.com` and their subdomains, but not YouTube Music (`music.youtube.com`). Also gets everything in [All sites](all-sites.md) except "Treat the last moment as the end".

## Regular videos

- Pages can't switch on looping, and videos pause at the end without replaying by themselves.
- The video still reports that it ended, so end screens and "up next" autoplay keep working.
- YouTube's own Loop option (right-click the video, then Loop) works. Turning it on only counts straight after the user's click or key press. Turning it off always works.

## Shorts

Pages under `/shorts/` only.

- Shorts don't loop. YouTube's Loop option can't turn looping on here.
- Shorts replay by jumping back to the start just before the end, so:
  - a playing Short within 0.5 s of its end counts as finished: it pauses and can't replay by itself;
  - if a Short jumps from its last second back to its first second without the user doing it, it counts as finished and pauses.
- Shorts 1 second long or shorter are left alone.
- A new Short loaded into the same player starts fresh.

## Shorts tiles: one-click Not interested

Shorts tiles in the home feed, shelves and search results.

- The three-dots button on a Shorts tile shows an ✕ instead.
- Clicking it opens YouTube's menu invisibly and clicks its "Not interested" item.
- If no "Not interested" item shows up within 2.5 s, the menu is shown normally.
- If a different menu opens, it's shown normally.
- Other buttons on the tile, such as Undo after a Short is marked, keep their normal look.
- Three-dots menus on regular videos are left alone.
- Relies on YouTube's English labels.

## No Download button

Every YouTube page.

- The Download button in the row under a video is removed.
- The "Download" item in three-dots menus is removed.
- Items are recognised by YouTube's Download icon, so this works in any language. Menus YouTube draws without that data fall back to the English label.

## Menu rules (shared)

Used by the features above; does nothing by itself.

- Hidden items are removed from YouTube's data before a menu is drawn: data built into the page and API responses.
- Menus that are drawn anyway are checked again, and matching items are hidden.
- Auto-picked items: when the user clicks a matching button, the menu it opens stays invisible and the item is clicked for them. If a different menu opens or nothing matches within 2.5 s, the menu is shown normally.
