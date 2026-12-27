// What is known and harmless, or known and not yet put right: known.json. An entry says which finding it means, and why it does not count:
//   check    the name of the check
//   station  code or list of codes. Without: every station.
//   what     the whole text of the finding, or a regular expression for it
//   at       [u, y, v], only a finding within 1 m of it in each direction. null: any u, y or v
//   most     only up to this size: what grows beyond it is new
//   why      in words for the one who reads it
export function knownOf(entries) {
  const used = new Set();
  const read = entries.map((e) => {
    if (!e.check || !e.why) throw new Error(`known.json: an entry without check or why: ${JSON.stringify(e)}`);
    return { ...e, codes: e.station && [e.station].flat(), text: new RegExp(`^(?:${e.what ?? '.*'})$`) };
  });
  return {
    why(f) {
      const i = read.findIndex((e) => e.check === f.check && (!e.codes || e.codes.includes(f.code)) && e.text.test(f.what) &&
        (!e.at || e.at.every((v, k) => v === null || Math.abs(v - f.at[k]) <= 1)) && !(f.size > e.most));
      if (i < 0) return null;
      used.add(i);
      return read[i].why;
    },
    unused: (names) => entries.filter((e, i) => names.includes(e.check) && !used.has(i)),
  };
}
