// Asks the browser to keep the light part of the game for times without internet, see sw.js. That waits until the
// game has nothing else to load. __OFFLINE__ is only true in the finished site, see vite.config.js.

const PAUSE = 4000; // ms

export function keepLight(game) {
  if (!__OFFLINE__ || !navigator.serviceWorker) return;
  const timer = setInterval(() => {
    if (game.completeAt === 0) return; // details of the city are still being made
    clearInterval(timer);
    navigator.serviceWorker.register(new URL('sw.js', document.baseURI).href)
      .catch((err) => console.warn('offline', err.message)); // then it goes on as before, with internet
  }, PAUSE);
}
