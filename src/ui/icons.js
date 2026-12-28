// Simple drawn icons: 24 units square, round 2 unit lines, the colour of the text around them.

const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;

const SHAPES = {
  walk: `${circle(13, 4, 1.6)}M12.5 8.5l-1.5 6 3 2.5 1 4.5M11 14.5l-2.5 7M12.5 8.5l-4 2v3.5M12.5 8.5l2.5 3.5 3 1`,
  wait: `${circle(12, 12, 9)}M12 7v5l3.5 2`,
  train: 'M8 3h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM5 10h14M8.5 13.5h.01M15.5 13.5h.01M9 17l-2 4M15 17l2 4',
  change: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4',
  flag: 'M5 21V4M5 4h13l-2.5 4.5L18 13H5',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  sound: 'M4 9h3l5-4v14l-5-4H4zM15.5 9a4 4 0 0 1 0 6M18.5 6a8.5 8.5 0 0 1 0 12',
  mute: 'M4 9h3l5-4v14l-5-4H4zM16 9.5l5 5M21 9.5l-5 5',
  settings: `M4 7h8M18 7h2M4 17h2M12 17h8${circle(15, 7, 2.5)}${circle(9, 17, 2.5)}`,
  full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  unfull: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5',
  sun: `${circle(12, 12, 4)}M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19`,
  moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z',
  car: 'M4 17v-5l2.5-6h11L20 12v5H4zM4 12h16M7 17v2.5M17 17v2.5M7.5 14.5h.01M16.5 14.5h.01',
  run: `${circle(15, 4, 1.6)}M13 8l-3 5.5 4.500 3-1.5 5M10 13.5l-2 4.5H3.500M13 8l-4.500 0.500-2 3M13 8l2.500 3.500 4 0.500`,
  jump: 'M12 16V4M7 9l5-5 5 5M5 21h14',
  view: `M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z${circle(12, 12, 2.800)}`,
  use: `${circle(12, 12, 8.500)}${circle(12, 12, 3)}`,
  brake: `${circle(12, 12, 9)}M12 7.500v5M12 16.500h.01`,
  door: 'M6 21V4h12v17M3 21h18M12 4v17',
  close: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  locate: `${circle(12, 12, 6)}${circle(12, 12, 1.5)}M12 2v4M12 18v4M2 12h4M18 12h4`,
  swap: 'M8 4v15M4 15l4 4 4-4M16 20V5M12 9l4-4 4 4',
  back: 'M14 6l-6 6 6 6',
  next: 'M10 6l6 6-6 6',
  play: 'M8 5l11 7-11 7z',
  pause: 'M8.5 5v14M15.5 5v14',
  up: 'M12 20V5M6 11l6-6 6 6',
  more: 'M6 9l6 6 6-6',
  less: 'M6 15l6-6 6 6',
  right: 'M4 12h15M13 6l6 6-6 6',
  left: 'M20 12H5M11 6l-6 6 6 6',
  check: 'M5 12.500l4.500 4.500L19 7.500',
  ticket: 'M3 7h18v3.500a1.500 1.500 0 0 0 0 3V17H3v-3.500a1.500 1.500 0 0 0 0-3zM14 7v10',
  gate: 'M4 21V6h5v15M15 21V6h5v15M9 13h2.500M12.500 13H15',
  out: 'M10 4H4v16h6M9 12h11M16 8l4 4-4 4',
  learn: 'M12 21v-6M12 9V7M12 4V3M5 3.500h11l3 2.700L16 9H5zM19 9.500H8l-3 2.700L8 15h11z',
  camera: `M3 8h4l2-3h6l2 3h4v11H3z${circle(12, 13, 3.500)}`,
  help: `${circle(12, 12, 9)}M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.3-1 .9-1 1.700M12 17h.01`,
};

const NS = 'http://www.w3.org/2000/svg';

export function icon(name, size = 24) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'kv-icon');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', SHAPES[name] ?? SHAPES.use);
  svg.append(path);
  return svg;
}

// Changes the picture of an icon that is already on the page.
export function setIcon(svg, name) {
  if (svg.kvName === name) return;
  svg.kvName = name;
  svg.firstChild.setAttribute('d', SHAPES[name] ?? SHAPES.use);
}
