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

Shorts tiles in the home feed, shelves and search results; not on the Subscriptions page (see below).

- Shorts tiles get an ✕ button next to the three dots (see "X buttons").
- Clicking it marks the Short "Not interested".
- Three-dots menus on regular videos are left alone.

## Subscriptions: one-click Hide

Pages under `/feed/subscriptions` only.

- Video and Shorts tiles get an ✕ button next to the three dots (see "X buttons").
- Clicking it picks the menu's "Hide" item.

## Related videos: one-click Not interested

Video pages (`/watch`) only.

- Video tiles in the related list beside or under the video get an ✕ button just after the three dots (see "X buttons").
- Clicking it marks the video "Not interested".
- Shorts in the related list are covered by "Shorts tiles" above.

## Home page: one-click Not interested

The home page (`/`) only.

- Video tiles get an ✕ button next to the three dots (see "X buttons").
- Clicking it marks the video "Not interested".
- Shorts on the home page are covered by "Shorts tiles" above.

## No Download button

Every YouTube page.

- The Download button in the row under a video is removed.
- The "Download" item in three-dots menus is removed.
- Items are recognised by YouTube's Download icon, so this works in any language. Menus YouTube draws without that data fall back to the English label.

## Menu rules (shared)

Used by the features above; does nothing by itself.

- Hidden items are removed from YouTube's data before a menu is drawn: data built into the page and API responses.
- Menus that are drawn anyway are checked again, and matching items are hidden.
- Auto-picked items: when the user clicks a matching button, or a feature opens a menu for the user, the menu it opens stays invisible and the item is clicked for them. If a different menu opens or nothing matches within 2.5 s, the menu is shown normally.

## X buttons (shared)

Used by the one-click features above; does nothing by itself.

- An ✕ button is added just before the tile's three-dots button, or just after it on related videos. The three dots stay and work as before.
- The three-dots button is the tile's button without text that isn't over the thumbnail.
- The ✕ shows the item's name as a tooltip.
- The ✕ is dark in YouTube's light theme and light in its dark theme.
- Clicking it opens the tile's menu invisibly and picks the item (see "Menu rules"). If the item isn't in the menu, the menu is shown normally.
- Leaving a page the feature applies to removes its ✕ buttons.
- Relies on YouTube's English labels.
