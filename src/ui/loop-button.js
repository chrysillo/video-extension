// A loop button at the right-hand end of each video's playback bar. Clicking it plays the video on loop; clicking it again stops the
// looping and lets the video play to its end.
(() => {
  'use strict';

  if (!NoVideoLoop.isOn('instagram:playback-bar')) return;

  const { addBarControl, isUserLooping, startUserLoop, stopUserLoop } = NoVideoLoop;

  const LOOP_ICON = [
    'M17 1l4 4-4 4',
    'M3 11V9a4 4 0 0 1 4-4h14',
    'M7 23l-4-4 4-4',
    'M21 13v2a4 4 0 0 1-4 4H3',
  ];

  addBarControl({
    end: true,
    label: 'Play on loop',
    iconPaths: LOOP_ICON,
    onClick: (video) => {
      if (isUserLooping(video)) stopUserLoop(video);
      else startUserLoop(video);
    },
    state: (video) => (isUserLooping(video)
      ? { label: 'Stop looping', pressed: true }
      : { label: 'Play on loop', pressed: false }),
  });
})();
