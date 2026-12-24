// Keeps the first few error messages of this visit, so that "Check this device" can show them.

export const troubles = [];

function add(what) {
  const text = String(what?.stack ?? what?.message ?? what).replace(/\s+/g, ' ').slice(0, 220);
  if (text && troubles.length < 6 && !troubles.includes(text)) troubles.push(text);
}

globalThis.addEventListener?.('error', (e) => add(e.error ?? e.message));
globalThis.addEventListener?.('unhandledrejection', (e) => add(e.reason));

// The 3D library reports what a graphics chip does not understand only to the console.
const { error } = console;
console.error = (...list) => {
  add(list.map((x) => x?.stack ?? x?.message ?? x).join(' '));
  error.apply(console, list);
};
