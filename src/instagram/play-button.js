// Finds Instagram's play button, which sits over the centre of a paused
// video.
(() => {
  'use strict';

  const { centreOf, pageElementsAt } = NoVideoLoop;

  // How far off-centre the play button's own centre may be.
  const CENTRE_TOLERANCE = 8;
  const MIN_WIDTH = 24;
  // Anything wider than this share of the video is an overlay, not a button.
  const MAX_SHARE_OF_VIDEO = 0.4;

  // The largest small element centred on `box`.
  const centredButton = (box, video) => {
    const rect = box.getBoundingClientRect();
    const centre = centreOf(rect);
    let widest = null;
    let widestWidth = 0;
    for (const el of pageElementsAt(centre.x, centre.y)) {
      if (el === video || el === box) continue;
      const r = el.getBoundingClientRect();
      const c = centreOf(r);
      const centred = Math.abs(c.x - centre.x) < CENTRE_TOLERANCE &&
        Math.abs(c.y - centre.y) < CENTRE_TOLERANCE;
      if (centred && r.width >= MIN_WIDTH && r.width <= rect.width * MAX_SHARE_OF_VIDEO &&
          r.width > widestWidth) {
        widest = el;
        widestWidth = r.width;
      }
    }
    return widest;
  };

  // Instagram's play button over `video`, or null if none is showing.
  const playButtonOf = (video) => centredButton(video, video);

  Object.assign(NoVideoLoop, { playButtonOf });
})();
