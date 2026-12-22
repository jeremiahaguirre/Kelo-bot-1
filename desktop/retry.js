// Kelo-1 World — tries a failed update check or download again later, with a growing pause (main process).

const RETRY_PAUSES_MS = [5, 20, 60, 240].map(min => min * 60 * 1000);   // then every 4 hours

// settle(state) after every status change: a failure plans one more try, a good end starts the pauses over
function makeRetry(run, pauses = RETRY_PAUSES_MS) {
  let timer = null, tries = 0;
  return {
    settle(state) {
      if (state === 'error' || state === 'offline') {
        if (timer) return;
        const pause = pauses[Math.min(tries, pauses.length - 1)];
        tries++;
        timer = setTimeout(() => { timer = null; run(); }, pause);
      } else if (state === 'ready' || state === 'up-to-date') {
        clearTimeout(timer);
        timer = null; tries = 0;
      }
    }
  };
}

module.exports = { makeRetry, RETRY_PAUSES_MS };
