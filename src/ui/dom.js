// Small helpers to make and change page elements.

// el('button.kv-btn.kv-btn--main', { type: 'button' }, 'Start')
export function el(spec, props, ...kids) {
  const [tag, ...classes] = spec.split('.');
  const node = document.createElement(tag || 'div');
  if (classes.length) node.className = classes.join(' ');
  if (props != null && (typeof props !== 'object' || props instanceof Node)) {
    kids.unshift(props);
    props = null;
  }
  for (const [key, value] of Object.entries(props ?? {})) {
    if (key === 'style') node.style.cssText = value;
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...kids.filter((k) => k != null && k !== false));
  return node;
}

// These only touch the page when something really changed.
export function setText(node, text) {
  if (node.kvText === text) return;
  node.kvText = text;
  node.textContent = text;
}

export function show(node, on) {
  if (node.hidden === on) node.hidden = !on;
}

export function setClass(node, name, on) {
  if (node.classList.contains(name) !== on) node.classList.toggle(name, on);
}

// A tap or click. Unlike 'click' it also works for a second finger while the first one is
// still on the joystick. A click without a pointer (keyboard) has detail 0, and Safari 12 knows
// only clicks.
export function tap(node, run) {
  let id = null, x = 0, y = 0;
  node.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    id = e.pointerId;
    x = e.clientX;
    y = e.clientY;
  });
  node.addEventListener('pointercancel', () => (id = null));
  node.addEventListener('pointerup', (e) => {
    if (e.pointerId !== id) return;
    id = null;
    if (Math.hypot(e.clientX - x, e.clientY - y) < 14) run(e);
  });
  node.addEventListener('click', (e) => {
    if (e.detail === 0 || !globalThis.PointerEvent) run(e);
  });
  // Mouse clicks leave no focus on the button, so that Space and Enter stay with the game. The page itself
  // has to get it, because inside another page the game would hear no keys.
  const hold = (e) => {
    e.preventDefault();
    if (!document.hasFocus()) window.focus();
  };
  node.addEventListener('mousedown', hold);
  // After a finger the browser sends a mousedown and a click of its own, to whatever lies there by then. Where run()
  // has opened another screen, they would take the cursor out of its field, or press what nobody has touched.
  node.addEventListener('touchend', (e) => {
    const { clientX, clientY } = e.changedTouches[0];
    if (globalThis.PointerEvent && e.cancelable && !node.contains(document.elementFromPoint(clientX, clientY))) hold(e);
  });
  return node;
}

const DARK = '#0b151d';

// White or dark text, whichever is easier to read on this colour ('#rrggbb').
export function textOn(color) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(color.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (light + 0.05) >= (light + 0.05) / 0.057 ? '#ffffff' : DARK;
}

// The colour block with the line code, such as KJ.
export function badge(line, node = el('span.kv-badge')) {
  if (node.kvLine === line.id) return node;
  node.kvLine = line.id;
  node.textContent = line.id;
  node.title = line.name;
  node.style.background = line.color;
  node.style.color = textOn(line.color);
  return node;
}

// A key cap with its text.
export const key = (label) => el('kbd.kv-key', label);
