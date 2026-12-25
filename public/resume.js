// Back from another app, another tab or a dark screen: the game stays exactly where it was and only picks up the newest save.
// (It used to load the whole page again, which took long on slow tablets.) A new version of the game shows up the next time it is opened.
export function onReturn(pull) {
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
  addEventListener('pageshow', e => { if (e.persisted) pull(); });
  // a device left open that nobody touches keeps following the newest play from other devices
  let touched = Date.now(); const idle = () => Date.now() - touched > 90000;
  for (const e of ['pointerdown', 'touchstart', 'keydown']) document.addEventListener(e, () => { const was = idle(); touched = Date.now(); if (was) pull(); }, { capture: true, passive: true });
  let n = 0; setInterval(() => { if (!idle()) n = 0; else if (!document.hidden && (++n < 10 || n % 10 === 0)) pull(); }, 30000); // every 30 seconds for 5 minutes, then every 5 minutes
}
