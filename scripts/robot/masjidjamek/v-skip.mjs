// Walk from the Kelana Jaya platform to the Ampang side, tap the "Skip the walk" button in the hall there, see where it leads.
import fs from 'node:fs';
import { open, enter, wait } from '../chrome.mjs';
const page = await open({ w: 320, h: 568, dpr: 2, touch: true, url: process.env.GAME ?? 'http://localhost:5180/?3d' });
fs.rmSync('shots/v-skip', { recursive: true, force: true });
fs.mkdirSync('shots/v-skip', { recursive: true });
try {
  await enter(page);
  await page.run(fs.readFileSync('walker.js', 'utf8'));
  await page.run('W.extra = 3; W.every = 1e9; W.last = 9;');
  // Stop the robot in the very picture in which the button is first offered.
  await page.run("const hint = game.hint.bind(game); game.hint = (key, text, fn) => { if (text.startsWith('Skip the walk') && !window.seen) { window.seen = { text, where: W.where() }; W.on = false; game.input.held.delete('up'); } return hint(key, text, fn); };");
  console.log('start', JSON.stringify(await page.run("return W.begin('KJ13', 1, 'AG9')")));
  const until = Date.now() + 90000;
  let found = null;
  while (Date.now() < until && !found) {
    const s = await page.run("const b = window.seen && [document.querySelector('.kv-use'), ...document.querySelectorAll('.kv-pad-extra button')].find((b) => b?.textContent.includes(seen.text)); const r = b?.getBoundingClientRect(); return { hold: W.hold, hint: window.seen?.text ?? null, at: r && r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null }");
    if (s.hold) await page.run('W.hold = null');
    if (s.at) found = s;
    await wait(100);
  }
  if (!found) console.log('no skip button', JSON.stringify(await page.run('return { where: W.where(), seen: window.seen ?? null }')));
  else {
    await wait(500);
    console.log('before', JSON.stringify(await page.run('return { where: W.where(), y: +game.player.y.toFixed(1), text: game.guide.text }')), JSON.stringify(found.hint));
    await page.shot('shots/v-skip/1 before.jpg');
    await page.finger('touchStart', [[...found.at, 2]]);
    await page.finger('touchEnd', []);
    await wait(2500);
    await page.shot('shots/v-skip/2 tapped.jpg');
    await wait(3000);
    await page.shot('shots/v-skip/3 later.jpg');
    console.log('after', JSON.stringify(await page.run('return { where: W.where(), station: game.travel.station?.name, y: +game.player.y.toFixed(1), busy: game.busy, text: game.guide.text }')));
  }
  console.log('console:', page.log.length ? page.log.slice(0, 5) : 'clean');
} finally {
  await page.close();
}
