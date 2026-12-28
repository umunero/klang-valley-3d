// Keeps what somebody says about each car in the garage: right or wrong, with a note.
//
// On claude.ai it lies in the storage of the page (collection "checks", one document for each car), where Claude can read it.
// Everywhere else, and until that storage answers, only in this browser. Nothing that somebody has said gets lost in between.
//
//   const marks = openMarks({ changed, ids });
//   marks.get('saga');   marks.set('saga', { verdict: 'wrong', parts: ['Lamps'], note: 'too small' });   marks.set('saga', null);
//   marks.state   'here': only in this browser   'waiting': the storage has not answered yet   'saving'   'saved'   'failed'
//   marks.again() tries once more after 'failed'
//
// changed(id) is called when a mark or the state is another one. id: which car, or null for the state alone.

const KEY = 'klang-valley-3d-cars', PLACE = 'checks';
export const VERDICTS = ['right', 'wrong'];

// Only what a mark may hold. What comes from a storage could be anything.
export function clean(mark) {
  if (!mark || !VERDICTS.includes(mark.verdict)) return null;
  const text = (v, most) => (typeof v === 'string' ? v.slice(0, most) : '');
  return { verdict: mark.verdict, parts: Array.isArray(mark.parts) ? mark.parts.filter((p) => typeof p === 'string').slice(0, 20) : [], note: text(mark.note, 4000), seen: text(mark.seen, 200), at: text(mark.at, 40) };
}

export function openMarks({ changed, ids, shelf = shelfOf(), claude = globalThis.claude, patience = 10000 }) {
  const all = new Map(), unsent = new Set(), busy = new Set();
  let list = null, answered = false, trouble = false, state = 'here';

  const tell = (id = null) => {
    state = !claude?.use || list === false ? 'here' : trouble ? 'failed' : !answered ? 'waiting' : busy.size || unsent.size ? 'saving' : 'saved';
    changed(id);
  };
  const keep = () => { try { shelf?.setItem(KEY, JSON.stringify({ marks: Object.fromEntries(all), unsent: [...unsent] })); } catch { /* a private window may not allow it */ } };
  try {
    const kept = JSON.parse(shelf?.getItem(KEY) ?? 'null');
    for (const id of ids) { const mark = clean(kept?.marks?.[id]); if (mark) all.set(id, mark); }
    for (const id of kept?.unsent ?? []) if (ids.includes(id)) unsent.add(id);
  } catch { /* nothing kept, or nothing that can be read */ }

  // One write at a time for each car. What was changed meanwhile goes after it.
  async function send(id) {
    if (!answered || busy.has(id) || !unsent.has(id)) return;
    busy.add(id);
    unsent.delete(id);
    tell();
    const mark = all.get(id), paper = list.doc(id), write = () => (mark ? paper.set({ ...mark }) : paper.delete());
    try {
      await write().catch(async (err) => {
        if (err?.code !== 'unavailable') throw err;
        await new Promise((go) => setTimeout(go, 400 + Math.random() * 800));
        await write();
      });
      trouble = false;
    } catch (err) {
      console.warn('marks', err?.code ?? err);
      unsent.add(id);
      trouble = true;
    }
    busy.delete(id);
    keep();
    tell();
    if (!trouble) send(id);
  }

  // What the storage holds. What was said here and is not sent yet counts more.
  function take(snap) {
    const there = new Map(snap.docs.map((d) => [d.id, clean(d.data())])), sure = !snap.metadata.fromCache;
    for (const id of ids) {
      if (unsent.has(id) || busy.has(id)) continue;
      const mark = there.get(id) ?? null, had = all.get(id) ?? null;
      if ((!mark && !sure) || JSON.stringify(mark) === JSON.stringify(had)) continue;
      if (mark) all.set(id, mark); else all.delete(id);
      changed(id);
    }
    if (sure && !answered) {
      answered = true;
      trouble = false;
      for (const id of unsent) send(id);
    }
    if (sure) keep();
    tell();
  }

  async function connect() {
    const db = await claude.use('db').catch(() => null);
    if (!db) { list = false; return tell(); }
    list = db.collection(PLACE);
    const late = setTimeout(() => { trouble = !answered; tell(); }, patience);
    list.onSnapshot((snap) => { if (!snap.metadata.fromCache) clearTimeout(late); take(snap); }, (err) => {
      clearTimeout(late);
      console.warn('marks', err?.code ?? err);
      trouble = true;
      tell();
    });
  }
  if (claude?.use) connect();
  tell();

  return {
    get state() { return state; },
    get: (id) => all.get(id) ?? null,
    set(id, mark) {
      const next = clean(mark && { ...mark, at: new Date().toISOString() });
      if (next) all.set(id, next); else all.delete(id);
      unsent.add(id); // also without a storage: it may be back tomorrow, and what it does not know yet must not count as taken back
      keep();
      tell(id);
      send(id);
    },
    again() {
      trouble = false;
      for (const id of unsent) send(id);
      tell();
    },
    // For a page that starts anew: a new version of it wipes what is on the screen.
    all: () => Object.fromEntries(all),
  };
}
function shelfOf() { try { return globalThis.localStorage; } catch { return null; } }

// The whole list as plain text, to copy it somewhere. cars: [[id, name], …]
export function asText(cars, get) {
  const right = [], wrong = [], open = [];
  for (const [id, name] of cars) {
    const mark = get(id);
    if (!mark) open.push(name);
    else if (mark.verdict === 'right') right.push(name + (mark.note ? ` (${mark.note})` : ''));
    else wrong.push(`- ${name}: ${[mark.parts.join(', '), mark.note].filter(Boolean).join('. ') || 'no note'}`);
  }
  return [
    `Vehicle check: ${right.length} right, ${wrong.length} wrong, ${open.length} not checked`,
    ...(wrong.length ? ['Wrong:', ...wrong] : []),
    ...(right.length ? [`Right: ${right.join(', ')}`] : []),
    ...(open.length ? [`Not checked: ${open.join(', ')}`] : []),
  ].join('\n');
}
