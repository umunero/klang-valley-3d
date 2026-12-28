// Asks the helper for the buses that stand at a platform, see worker.js. Without a background helper the page makes them itself.

import Helper from './worker.js?worker';

// Gives make(job), which resolves with what standingShape(job) in shapes.js gives.
export function maker() {
  const waits = new Map(); // the number of a question -> { job, done, fail }
  let last = 0, helper = null, ask;
  const answer = (number, made) => {
    const wait = waits.get(number);
    waits.delete(number);
    wait?.done(made);
  };
  const stay = () => {
    const here = import('./shapes.js');
    ask = (number, job) => void here.then(({ standingShape }) => answer(number, standingShape(job))).catch((err) => {
      waits.get(number)?.fail(err);
      waits.delete(number);
    });
    for (const [number, { job }] of waits) ask(number, job);
  };
  try {
    helper = new Helper();
  } catch (err) {
    console.warn('buses', err);
  }
  if (helper) {
    ask = (number, job) => helper.postMessage({ number, job });
    helper.onmessage = ({ data }) => answer(data.number, data.made);
    helper.onerror = (e) => {
      console.error('buses', e.message);
      helper.onerror = null;
      helper.terminate();
      stay();
    };
  } else stay();
  return (job) => new Promise((done, fail) => {
    waits.set(++last, { job, done, fail });
    ask(last, job);
  });
}
