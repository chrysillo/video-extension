// A play/pause button at the start of each video's playback bar.
(() => {
  'use strict';

  if (!NoVideoLoop.isOn('instagram:playback-bar')) return;

  const { addBarControl, togglePlayback } = NoVideoLoop;

  const PLAY_ICON = ['M7 4l13 8-13 8z'];
  const PAUSE_ICON = ['M8 5v14', 'M16 5v14'];

  addBarControl({
    label: 'Play',
    iconPaths: PLAY_ICON,
    onClick: togglePlayback,
    state: (video) => (video.paused
      ? { label: 'Play', iconPaths: PLAY_ICON }
      : { label: 'Pause', iconPaths: PAUSE_ICON }),
  });
})();
