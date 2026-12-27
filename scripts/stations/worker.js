// One of the processes of check-stations.mjs: it gets one station after the other and answers with what the checks find there.

import { CHECKS } from './checks.js';
import { loadGame } from './game.js';

const [root, ...names] = process.argv.slice(2);
const game = await loadGame(root);
const cities = new Map(); // the full city, and the simple one if a check asks for it
const cityOf = (plain) => cities.get(plain) ?? cities.set(plain, game.city(plain)).get(plain);

process.on('message', ({ id }) => {
  const found = [], errors = [], times = {};
  let code = '';
  for (const plain of [false, true]) {
    const wanted = names.filter((n) => !!CHECKS[n].plain === plain);
    if (!wanted.length) continue;
    const { world, stations } = cityOf(plain), s = stations.list[id];
    code = Object.values(s.st.codes)[0];
    // With its station also the others of a way on foot, and nothing else: so a station gives the same, alone or among all.
    const built = [s, ...(s.passage?.stations ?? []).map((st) => stations.list[st.id]).filter((o) => o !== s)];
    let from = performance.now();
    try {
      for (const one of built) stations.need(one);
      times.build = (times.build ?? 0) + performance.now() - from;
      for (const name of wanted) {
        from = performance.now();
        try {
          const all = new Map(); // two things in one place are one finding
          for (const f of CHECKS[name].look({ s, world, stations, game })) {
            const one = { check: name, code, name: s.name, what: f.what, size: +f.size.toFixed(2), at: f.at.map((v) => +v.toFixed(1)) };
            all.set(`${one.what} ${one.at}`, one);
          }
          found.push(...all.values());
        } catch (error) {
          errors.push(`${name} at ${code} ${s.name}: ${error.stack}`);
        }
        times[name] = performance.now() - from;
      }
    } catch (error) {
      errors.push(`${code} ${s.name} cannot be built: ${error.stack}`);
    }
    for (const one of built) for (const part of ['outer', 'inner']) if (one[part]) stations.drop(one, part);
  }
  process.send({ id, found, errors, times });
});
process.send({ ready: cityOf(false).stations.list.map((s) => ({ id: s.id, codes: Object.values(s.st.codes) })) });
