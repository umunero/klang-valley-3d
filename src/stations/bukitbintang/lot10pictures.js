// The pictures of the front of Lot 10 across from Pintu D, for lot10door.js. All of them are made up after two films and a photo: names in plain letters,
// no logos, no mascots and no real advertisements. Their names begin with lot10, see PICTURES in lot10.js.

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const box = (g, color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
const fade = (g, x, y, w, h, ...colors) => { const c = g.createLinearGradient(0, y, 0, y + h); colors.forEach((color, i) => c.addColorStop(i / (colors.length - 1), color)); box(g, c, x, y, w, h); };
const disc = (g, color, x, y, r, tall = r) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, r, tall, 0, 0, Math.PI * 2); g.fill(); };
const trace = (g, points) => { g.beginPath(); for (const [x, y] of points) g.lineTo(x, y); };
const shape = (g, color, ...points) => { g.fillStyle = color; trace(g, points); g.fill(); };
const line = (g, color, wide, ...points) => { g.strokeStyle = color; g.lineWidth = wide; trace(g, points); g.stroke(); };
const words = (g, text, x, y, size, color, { max = 2000, align = 'center', weight = 800 } = {}) => {
  do g.font = `${weight} ${size}px ${FONT}`;
  while (g.measureText(text).width > max && (size -= 1) > 6);
  g.fillStyle = color;
  g.textAlign = align;
  g.fillText(text, x, y);
};
// Goods on a shelf, from x to x, standing on y. Every one has its own colour and height.
const goods = (g, x0, x1, y, high, wide, colors) => { for (let x = x0, i = 0; x < x1 - wide * 0.8; x += wide, i++) { const h = high * (0.72 + ((i * 7) % 5) * 0.07); box(g, colors[(i * 5 + (i >> 2)) % colors.length], x, y - h, wide * 0.8, h); } };
const FOOD = ['#f2c230', '#d9362b', '#f7efdd', '#e07b26', '#7d3c1c', '#5f9a3a', '#f3d777'];

// Glass with a zigzag of bright bands behind it, over both shops. The bands lie in one pane and stand in the next.
const zigzag = (back, inks) => ({ w: 256, h: 128, paint(g, w, h) {
  box(g, back, 0, 0, w, h);
  for (let p = 0; p < 4; p++) {
    const x = (w * p) / 4;
    g.save();
    g.beginPath();
    g.rect(x, 0, w / 4, h);
    g.clip();
    for (let r = -1; r < 15; r++) line(g, inks[(r + p + 4) % inks.length], 3.6, ...Array.from({ length: 28 }, (_, i) => { const a = i * 5.6 - 6, b = r * 9.4 + (i % 2 ? 4.6 : 0); return p % 2 ? [x + b, a] : [x + a, b]; }));
    g.restore();
    fade(g, x + w / 32, 0, w / 14, h, 'rgba(255,255,255,0.15)', 'rgba(255,255,255,0)');
    box(g, 'rgba(0,0,0,0.55)', x - 0.7, 0, 1.4, h);
  }
} });

export const PICTURES = {
  // The wall towards Pavilion: Kuala Lumpur and Japan side by side, in a yellow and a black frame. The real painting has a mascot, ours has none.
  lot10Painting: { w: 600, h: 280, paint(g, w, h) {
    box(g, '#16161a', 0, 0, w, h);
    box(g, '#dca32c', 9, 9, w - 18, h - 18);
    box(g, '#16161a', 17, 17, w - 34, h - 34);
    g.save();
    g.beginPath();
    g.rect(20, 20, w - 40, h - 40);
    g.clip();
    fade(g, 0, 20, w, h - 40, '#e6ab32', '#f3cf78', '#fbf0d8', '#fbf0d8');
    // The mountain with its snow, and the red sun.
    shape(g, '#86aed0', [252, 158], [346, 44], [366, 44], [462, 158]);
    shape(g, '#ffffff', [318, 78], [346, 44], [366, 44], [396, 79], [382, 74], [370, 90], [356, 74], [342, 90], [332, 73]);
    disc(g, '#ffffff', 350, 176, 62);
    disc(g, '#cf1f2e', 350, 176, 42);
    // Onion domes, and the twin towers behind them.
    for (const x of [186, 214]) for (const [wide, y] of [[16, 96], [12, 78], [7, 62], [2, 44]]) box(g, '#8d9db6', x - wide / 2, y, wide, 120);
    box(g, '#8d9db6', 186, 118, 28, 4);
    for (const [x, y, r, color] of [[128, 132, 22, '#a583bd'], [164, 148, 14, '#c3a2d3'], [98, 150, 14, '#c3a2d3'], [240, 146, 17, '#a583bd']]) {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(x - r * 0.8, y);
      g.bezierCurveTo(x - r * 1.6, y - r, x - r * 0.3, y - r * 1.3, x, y - r * 2.1);
      g.bezierCurveTo(x + r * 0.3, y - r * 1.3, x + r * 1.6, y - r, x + r * 0.8, y);
      g.fill();
      box(g, color, x - r * 0.8, y, r * 1.6, 60);
      box(g, '#fbe7b4', x - r * 0.28, y + r * 0.7, r * 0.56, 40);
    }
    // Palms at the left.
    for (const [x, y, r] of [[46, 88, 26], [74, 120, 18]]) {
      line(g, '#7a5a34', 5, [x - 6, 230], [x, y]);
      for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI; shape(g, i % 2 ? '#2f7d43' : '#48a05a', [x, y], [x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.75 - 5], [x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 0.5 + 8]); }
    }
    // The red gate, and waves at its foot.
    for (const x of [474, 534]) box(g, '#c3272f', x, 76, 9, 116);
    box(g, '#c3272f', 462, 92, 93, 7);
    shape(g, '#9c1d26', [450, 58], [472, 67], [544, 67], [566, 58], [562, 73], [544, 79], [472, 79], [454, 73]);
    for (let r = 0; r < 4; r++) for (let i = -1; i < 7; i++) {
      const x = 428 + i * 28 + (r % 2) * 14, y = 178 + r * 15;
      for (const [k, color] of [[15, '#ffffff'], [12, '#2f6fa8'], [8, '#ffffff'], [6, '#7fb7d8']]) disc(g, color, x, y, k);
    }
    // A crane flies over the sun.
    disc(g, '#ffffff', 420, 132, 17, 6);
    shape(g, '#ffffff', [408, 132], [396, 92], [414, 104], [428, 130]);
    shape(g, '#ffffff', [414, 132], [446, 88], [450, 108], [434, 134]);
    line(g, '#ffffff', 4, [406, 131], [392, 124], [382, 129]);
    shape(g, '#22242a', [432, 129], [454, 136], [432, 137]);
    disc(g, '#cf1f2e', 382, 128, 3);
    // A moon kite at the left, as people fly them on the east coast.
    disc(g, '#c8322e', 116, 206, 50, 19);
    disc(g, '#f0b429', 116, 206, 30, 9);
    disc(g, '#1f5fa0', 116, 244, 28, 17);
    disc(g, '#fbf0d8', 116, 238, 21, 12);
    line(g, '#1f2a3a', 2, [116, 176], [116, 262]);
    // Blossoms.
    for (const [x, y, r, color] of [[430, 236, 18, '#f3a0ba'], [470, 250, 15, '#ee7fa3'], [262, 246, 15, '#f3a0ba'], [556, 232, 20, '#ee7fa3'], [566, 118, 11, '#f3a0ba'], [518, 246, 12, '#f8c4d3'], [224, 226, 10, '#ee7fa3']]) {
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - 1.57; disc(g, color, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.52); }
      disc(g, '#c8395f', x, y, r * 0.24);
    }
    g.restore();
  } },
  // The shop of brick: a counter with hot sweet potatoes, food boards over it, a way in, and a fridge beside the door of the mall. Its upper quarter is behind the awnings.
  lot10Potato: { w: 600, h: 250, paint(g, w, h) {
    fade(g, 0, 0, w, h, '#2c211b', '#7c5a34', '#f1d08a', '#e0b063', '#9c6d38');
    for (let i = 0; i < 9; i++) disc(g, '#fff6d8', 34 + i * 66, 66, 5, 3);
    for (const [y, x0, x1] of [[118, 20, 336], [146, 20, 336], [122, 356, 432], [150, 356, 432], [180, 356, 432]]) {
      goods(g, x0 + 3, x1, y, 19, 9, FOOD);
      box(g, '#6b4523', x0, y, x1 - x0, 3);
    }
    [['UBI MANIS', '#f2c230', '#8d1f16'], ['PANAS', '#c8291f', '#ffe9a8'], ['KELEDEK', '#f7efdd', '#5c1f27'], ['SEDAP', '#e07b26', '#ffffff'], ['SEJUK', '#2f7fb5', '#ffffff']].forEach(([text, back, ink], i) => {
      box(g, back, 24 + i * 63, 74, 57, 23);
      words(g, text, 52 + i * 63, 86, 12, ink, { max: 50 });
    });
    // The hot glass box on the counter, and the counter itself.
    box(g, '#3a2a1f', 44, 150, 268, 23);
    box(g, '#ffd88f', 47, 153, 262, 17);
    for (let i = 0; i < 20; i++) disc(g, ['#8a3d4c', '#a5503f', '#7a3346', '#d98436'][(i * 3) % 4], 55 + i * 12.9, 165, 6.4, 4.4);
    fade(g, 14, 173, 326, 45, '#8c5a30', '#6a4121');
    for (let i = 1; i < 10; i++) box(g, 'rgba(40,22,10,0.45)', 14 + i * 32.6, 175, 1.5, 43);
    box(g, '#e9dfca', 14, 171, 326, 5);
    // Posters on the way in, and the fridge.
    for (const [i, back] of [[0, '#d8413a'], [1, '#f0c02f']]) {
      box(g, '#f7f1e3', 440, 82 + i * 68, 50, 62);
      box(g, back, 443, 85 + i * 68, 44, 56);
      disc(g, '#7a3346', 465, 108 + i * 68, 15, 9);
      disc(g, '#f3a63c', 469, 108 + i * 68, 10, 6);
      box(g, '#fff8e6', 450, 126 + i * 68, 30, 8);
    }
    box(g, '#e8c22c', 502, 74, 78, 148);
    words(g, 'MINUMAN', 541, 83, 12, '#2a2422', { max: 70 });
    fade(g, 507, 92, 68, 116, '#f4fbff', '#cfe6f2');
    for (let r = 0; r < 4; r++) { goods(g, 510, 575, 117 + r * 28, 22, 8.2, ['#d9362b', '#3f8f4a', '#f2c230', '#2f7fb5', '#ffffff', '#e07b26']); box(g, '#8fa9b8', 507, 117 + r * 28, 68, 2); }
    box(g, '#23201e', 0, 219, w, 31);
  } },
  // Bricks over it with the name, once for each side from which people come.
  lot10Brick: { w: 600, h: 94, paint(g, w, h) {
    box(g, '#4f3a34', 0, 0, w, h);
    for (let r = 0; r < 12; r++) for (let i = -1; i < 38; i++) box(g, ['#7d574a', '#8a6254', '#735043', '#94705f'][(r * 7 + i * 3 + 12) % 4], i * 16 + (r % 2) * 8 + 1, r * 8 + 1, 14.4, 6.5);
    for (const x of [150, 450]) for (const [text, y] of [['Sweet potato', 30], ['factory', 63]]) {
      words(g, text, x + 2, y + 2, 34, '#33231f');
      words(g, text, x, y, 34, '#fffdf6');
    }
  } },
  // Its awnings: 14 stripes, and below them the edge that hangs down.
  lot10Awning: { w: 256, h: 64, paint(g, w, h) {
    for (let i = 0; i < 14; i++) box(g, i % 2 ? '#d9cfbd' : '#6a222b', (w * i) / 14, 0, w / 14 + 1, h);
    fade(g, 0, 0, w, 46, 'rgba(18,9,8,0.55)', 'rgba(18,9,8,0.08)');
    box(g, 'rgba(18,9,8,0.45)', 0, 46, w, 2);
  } },
  lot10Zig: zigzag('#241615', ['#b53c2c', '#96301f', '#c4573a']),
  lot10ZigGrey: zigzag('#1d1b1b', ['#8d8780', '#6f6a65', '#a39d95']),
  // The tea shop of glass, as far as one sees it: warm light, a counter, a screen, and the name in white light with a cup that we drew ourselves.
  lot10Tea: { w: 340, h: 340, paint(g, w, h) {
    fade(g, 0, 0, w, h, '#8f7a52', '#d8c08c', '#f3dfae', '#e6c78c', '#a77b46');
    for (let i = 0; i < 6; i++) disc(g, '#fffbe6', 28 + i * 58, 30 + (i % 2) * 12, 7, 4);
    for (const y of [150, 184]) { box(g, '#8a6538', 262, y, 72, 3); goods(g, 266, 332, y, 20, 9, ['#f7f1e3', '#d9a15a', '#ffffff', '#b98650']); }
    fade(g, 52, 160, 56, 88, '#e7f0fa', '#9fc3ea');
    for (const [x, y] of [[67, 184], [93, 184], [67, 222], [93, 222]]) { box(g, '#d8894a', x - 6, y - 12, 12, 22); box(g, '#ffffff', x - 7, y - 16, 14, 4); }
    fade(g, 0, 252, w, 52, '#f1ead9', '#cdb78d');
    for (let i = 0; i < 24; i++) box(g, 'rgba(120,92,52,0.35)', i * 14.4, 256, 2, 48);
    box(g, '#a8783c', 0, 248, w, 6);
    // Panes: pale edges, and slanted light on the glass.
    for (const x of [0, 84, 168, 253]) shape(g, 'rgba(255,255,255,0.12)', [x + 14, 304], [x + 44, 0], [x + 62, 0], [x + 32, 304]);
    for (let i = 0; i < 5; i++) box(g, '#7c6a49', i * 84.5, 0, 2.5, h);
    // The cup with its straw, and the name.
    g.lineCap = g.lineJoin = 'round';
    line(g, '#ffffff', 5, [162, 92], [170, 146], [202, 146], [210, 92], [162, 92]);
    line(g, '#ffffff', 5, [156, 82], [216, 82]);
    line(g, '#ffffff', 5, [188, 80], [202, 48]);
    for (const [x, y] of [[177, 133], [187, 126], [196, 134]]) disc(g, '#ffffff', x, y, 3.6);
    words(g, 'machi', 186, 172, 31, '#ffffff', { weight: 700 });
    words(g, 'machi', 186, 201, 31, '#ffffff', { weight: 700 });
    box(g, '#3d3025', 0, 304, w, h - 304);
  } },
  // The end towards the monorail: posters, and the door of the lifts to the restaurants.
  lot10Lifts: { w: 150, h: 340, paint(g, w, h) {
    fade(g, 0, 0, w, h, '#6d625a', '#8b7e74', '#6d625a');
    for (const [x, y, ink] of [[4, 22, '#c93c30'], [40, 22, '#d9a15a'], [4, 158, '#4f8a4a'], [40, 158, '#c93c30']]) {
      box(g, '#f0e6d2', x, y, 33, 130);
      for (const k of [0, 1]) { box(g, ink, x + 11, y + 26 + k * 48, 11, 18); box(g, '#ffffff', x + 10, y + 21 + k * 48, 13, 5); }
      box(g, '#8d8270', x + 8, y + 112, 17, 3);
    }
    box(g, '#17181a', 80, 104, 64, 58);
    ['Japan', 'Rail', 'Dining'].forEach((text, i) => words(g, text, 85, 113 + i * 12, 11, '#ffffff', { align: 'left', weight: 600 }));
    words(g, 'LEVEL 4', 85, 154, 10, '#ffffff', { align: 'left', weight: 600 });
    line(g, '#ffffff', 2, [136, 159], [136, 149]);
    line(g, '#ffffff', 2, [132, 153], [136, 149], [140, 153]);
    box(g, '#2b2724', 80, 168, 64, 154);
    fade(g, 84, 172, 27, 150, '#f3dcab', '#b88f58');
    fade(g, 113, 172, 27, 150, '#f3dcab', '#b88f58');
    box(g, '#b43230', 96, 66, 32, 24);
    box(g, '#3a322d', 0, 322, w, 18);
  } },
  // The window band of the round kiosk: wood, a window in the middle, and the cup once more.
  lot10Kiosk: { w: 300, h: 92, paint(g, w, h) {
    fade(g, 0, 0, w, h, '#e3b878', '#c08a45', '#a8733a');
    for (const [x0, x1] of [[84, 150], [154, 222]]) {
      fade(g, x0, 8, x1 - x0, h - 20, '#fff3cf', '#f0cf8e', '#b98a4e');
      box(g, '#8a6538', x0, 38, x1 - x0, 2);
      goods(g, x0 + 4, x1 - 2, 38, 18, 8, ['#ffffff', '#d9a15a', '#f7f1e3', '#7d3c1c']);
      box(g, '#6f4d29', x0, h - 26, x1 - x0, 14);
    }
    for (const x of [82, 151, 222]) box(g, '#7d5220', x, 4, 4, h - 14);
    box(g, '#7d5220', 82, 4, 144, 4);
    for (const x of [40, 262]) {
      line(g, '#6b4523', 2.4, [x - 9, 30], [x - 6, 54], [x + 6, 54], [x + 9, 30], [x - 9, 30]);
      line(g, '#6b4523', 2.4, [x + 1, 28], [x + 6, 16]);
      words(g, 'machi machi', x, 68, 11, '#6b4523', { weight: 700 });
    }
    box(g, '#f0eee8', 0, h - 10, w, 10);
  } },
  // The round tower of glass: dark panes, thin pale posts, and rings of steel, three thick ones and thin ones between them.
  lot10Tower: { w: 120, h: 440, paint(g, w, h) {
    const row = h / 7.2;
    for (let r = 0; r < 8; r++) for (let i = 0; i < 6; i++) fade(g, i * 20, r * row, 20, row + 1, ...((r + i * 2) % 3 ? ['#2f6470', '#173f4b'] : ['#417c86', '#1d4a55']));
    for (const x of [8, 66]) shape(g, 'rgba(210,235,240,0.13)', [x, h], [x + 22, 0], [x + 40, 0], [x + 18, h]);
    for (let i = 0; i <= 6; i++) box(g, '#8fa3a3', i * 20 - 1, 0, 2, h);
    for (let r = 0; r < 8; r++) { const thick = r % 2 ? 3 : 11; box(g, '#aab1b0', 0, r * row, w, thick); box(g, '#5f6a6a', 0, r * row + thick, w, 1.5); }
  } },
  // The black board of the Japanese shop, high on the panels.
  lot10Donki: { w: 170, h: 356, paint(g, w, h) {
    box(g, '#121214', 0, 0, w, h);
    g.strokeStyle = '#f0c31c';
    g.lineWidth = 5;
    g.strokeRect(8, 8, w - 16, h - 16);
    ['DON', 'DON', 'DONKI'].forEach((text, i) => words(g, text, w / 2, 86 + i * 74, 74, '#f6cf23', { max: w - 34, weight: 900 }));
    box(g, '#f0c31c', 26, 280, w - 52, 3);
    words(g, 'JAPAN', w / 2, 308, 30, '#ffffff', { weight: 700 });
  } },
  // The big screen at the end towards Pavilion: noodles of the food court below.
  lot10Big: { w: 170, h: 356, paint(g, w, h) {
    fade(g, 0, 0, w, h, '#7d0f16', '#c8291f', '#ef7a2c', '#ffd35a');
    words(g, 'LOT 10', w / 2, 44, 42, '#ffffff', { max: w - 24 });
    words(g, 'HUTONG', w / 2, 84, 36, '#ffe07a', { max: w - 24 });
    for (const x of [58, 86, 114]) line(g, 'rgba(255,255,255,0.65)', 5, ...Array.from({ length: 12 }, (_, i) => [x + Math.sin(i * 0.9) * 6, 116 + i * 6.5]));
    disc(g, '#fff6e2', w / 2, 220, 62, 18);
    disc(g, '#b5551c', w / 2, 220, 55, 14);
    for (let i = 0; i < 9; i++) line(g, i % 2 ? '#ffe9a8' : '#f4cf72', 3.5, ...Array.from({ length: 9 }, (_, k) => [w / 2 - 44 + k * 11, 214 + i * 1.6 + Math.sin(k * 1.3 + i) * 4]));
    disc(g, '#ffffff', 108, 214, 13, 8);
    disc(g, '#f5a623', 108, 214, 6, 4.5);
    shape(g, '#fdfaf2', [23, 222], [147, 222], [122, 280], [48, 280]);
    shape(g, '#c8291f', [30, 240], [140, 240], [136, 250], [34, 250]);
    line(g, '#3a1d12', 5, [96, 210], [158, 150]);
    line(g, '#3a1d12', 5, [104, 212], [165, 162]);
    words(g, 'Food Court', w / 2, 318, 26, '#5c0d12', { max: w - 24 });
  } },
  // The red gate of the food court, with the escalators that lead down behind it. The name hangs over it (the shops of the station).
  lot10Hutong: { w: 150, h: 320, paint(g, w, h) {
    fade(g, 0, 0, w, h, '#7d1216', '#a51b1f', '#6a0f13');
    for (let y = 6; y < 44; y += 12) for (let x = 6; x < w - 8; x += 12) box(g, (x + y) % 24 ? '#f3c56a' : '#e08a3a', x, y, 9, 9);
    box(g, '#17110f', 0, 46, w, 40);
    fade(g, 16, 88, w - 32, 206, '#4a2a16', '#d99a4a', '#7a4a22');
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { const x = 21 + i * 28, y = 96 + r * 21; box(g, FOOD[(r * 3 + i * 5) % 7], x, y, 24, 17); disc(g, FOOD[(r + i * 2 + 3) % 7], x + 12, y + 9, 7, 4.5); }
    // Two escalators, seen from their upper end.
    for (const x of [22, 80]) {
      shape(g, '#2a2a2d', [x, 296], [x + 12, 186], [x + 36, 186], [x + 48, 296]);
      shape(g, '#8f9599', [x + 9, 296], [x + 16, 190], [x + 32, 190], [x + 39, 296]);
      for (let i = 0; i < 11; i++) { const y = 194 + i * i * 0.85 + i * 1.2, k = (y - 190) / 106; box(g, '#55595d', x + 16 - 7 * k, y, 16 + 14 * k, 1.6); }
    }
    for (const x of [0, w - 16]) { fade(g, x, 46, 16, 250, '#b3262a', '#7d1216'); box(g, '#e5b04e', x + 7, 60, 2, 220); }
    box(g, '#2a1512', 0, 296, w, 24);
  } },
  // The light box with bulbs at the gate: golden letters on black.
  lot10Box: { w: 170, h: 206, paint(g, w, h) {
    box(g, '#d9a637', 0, 0, w, h);
    box(g, '#16130f', 20, 20, w - 40, h - 40);
    for (let i = 0; i < 11; i++) for (const y of [10, h - 10]) disc(g, '#fff7d0', 10 + i * 15, y, 5);
    for (let i = 1; i < 13; i++) for (const x of [10, w - 10]) disc(g, '#fff7d0', x, 10 + i * 14.3, 5);
    words(g, 'LOT 10', w / 2, 42, 27, '#f3cd6c', { max: 118 });
    words(g, 'HUTONG', w / 2, 70, 24, '#f3cd6c', { max: 118 });
    line(g, '#ffffff', 5, [w / 2, 88], [w / 2, 116]);
    line(g, '#ffffff', 5, [w / 2 - 11, 105], [w / 2, 116], [w / 2 + 11, 105]);
    words(g, 'THE MARKET', w / 2, 138, 17, '#ffffff', { max: 118 });
    words(g, 'ISETAN', w / 2, 166, 27, '#f3cd6c', { max: 118, weight: 600 });
  } },
  // What one sees behind the door: the way goes on between shops, to small blue screens far inside.
  lot10Inside: { w: 340, h: 250, paint(g, w, h) {
    fade(g, 0, 0, w, h, '#e9e2d2', '#cdbfa4', '#b7a27f');
    shape(g, '#f3eee2', [0, 0], [w, 0], [220, 78], [120, 78]);
    for (const x of [-0.6, 0.6]) shape(g, '#fffdf2', [170 + x * 178, 0], [170 + x * 202, 0], [170 + x * 60, 76], [170 + x * 54, 76]);
    shape(g, '#cdb794', [0, 230], [120, 150], [220, 150], [w, 230], [w, h], [0, h]);
    shape(g, 'rgba(255,250,230,0.35)', [110, h], [156, 150], [184, 150], [230, h]);
    // Shops at both sides: each is a slanted piece, smaller towards the end.
    const sides = [[0, 34, '#1d1d20'], [34, 62, '#e7d6b2'], [62, 84, '#8a2430'], [84, 103, '#dfe7ea'], [103, 120, '#3b5a4a']], top = (x) => 24 + (x / 120) * 60, foot = (x) => 232 - (x / 120) * 82;
    for (const m of [0, 1]) for (const [i, [a, c, color]] of sides.entries()) {
      const at = (x) => (m ? w - x : x), high = (x, s) => top(x) + (foot(x) - top(x)) * s, piece = (ink, x0, x1, s0, s1) => shape(g, ink, [at(x0), high(x0, s0)], [at(x1), high(x1, s0)], [at(x1), high(x1, s1)], [at(x0), high(x0, s1)]);
      piece(color, a, c, 0, 1);
      piece(i % 2 ? '#c8a15a' : '#fbe9bd', a + 2, c - 2, 0.3, 0.92);
      piece(['#f0c31c', '#d9362b', '#ffffff', '#2f7fb5', '#f3dcab'][(i + m * 2) % 5], a + 4, c - 4, 0.1, 0.2);
    }
    box(g, '#6f5a3c', 120, 84, 100, 66);
    box(g, '#f4e4bd', 124, 104, 92, 44);
    for (let i = 0; i < 5; i++) fade(g, 125 + i * 18.6, 90, 16, 11, '#5fa8e8', '#2b62c0');
    goods(g, 128, 214, 147, 24, 8, ['#6b4a3a', '#a5503f', '#3b5a4a', '#8f9599', '#d9a15a']);
  } },
  // The two walls of the way in, from the door to the end. Left the shop with yellow stripes, right a shop of glass under a string of bulbs.
  lot10Left: { w: 340, h: 170, paint(g, w, h) {
    box(g, '#141416', 0, 0, w, h);
    for (let i = 0; i < 3; i++) box(g, '#f0c31c', 0, 8 + i * 9, w, 4);
    words(g, 'DON DON DONKI', 88, 45, 22, '#f6cf23', { weight: 900, max: 140 });
    words(g, 'DON DON DONKI', 252, 45, 22, '#f6cf23', { weight: 900, max: 140 });
    fade(g, 8, 60, w - 16, 92, '#fff3cc', '#e4c27a');
    for (let r = 0; r < 4; r++) { goods(g, 12, w - 12, 82 + r * 23, 18, 8.4, [...FOOD, '#2f7fb5', '#c94f8a', '#ffffff']); box(g, '#7d5b2e', 8, 82 + r * 23, w - 16, 2.4); }
    for (let i = 0; i < 5; i++) box(g, '#26262a', i * 81.5 + 4, 56, 5, 98);
  } },
  lot10Right: { w: 340, h: 170, paint(g, w, h) {
    box(g, '#6f4f31', 0, 0, w, h);
    fade(g, 6, 34, w - 12, 118, '#fff1cc', '#ecd09a', '#bf955a');
    for (let i = 0; i < 20; i++) disc(g, '#fff9dc', 9 + i * 17, 24 + (i % 2) * 3, 4.4);
    for (const [x, text, back] of [[16, 'KOPI', '#7d3c1c'], [126, 'ROTI', '#c9772a'], [236, 'TEH', '#3f7a4a']]) {
      box(g, back, x, 42, 88, 22);
      words(g, text, x + 44, 53, 17, '#fff6df');
      goods(g, x + 2, x + 88, 104, 24, 9, ['#e9c98d', '#b5703a', '#fff6df', '#8a5a34', '#d98436']);
      box(g, '#7d5b2e', x, 104, 88, 3);
      fade(g, x, 122, 88, 32, '#f3ead6', '#b58a55');
    }
    for (let i = 0; i < 4; i++) box(g, '#4a3420', i * 110 + 1, 34, 6, 120);
  } },
  // The banner across the way in.
  lot10Banner: { w: 340, h: 70, paint(g, w, h) {
    fade(g, 0, 0, w, h, '#0c6f7c', '#17a0a6');
    for (let i = 0; i < 5; i++) disc(g, 'rgba(255,255,255,0.10)', 262 + i * 22, 52 - i * 7, 34, 22);
    words(g, 'Pusat beli-belah', 16, 27, 28, '#ffffff', { align: 'left' });
    words(g, 'Shopping centre', 16, 53, 18, '#e8fbff', { align: 'left', weight: 600 });
  } },
  // The round sign at the corner of the brick shop: half a sweet potato.
  lot10Round: { w: 96, h: 96, paint(g, w, h) {
    box(g, '#26201f', 0, 0, w, h); // as its rim
    disc(g, '#f4f1ea', w / 2, h / 2, 47);
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(-0.5);
    disc(g, '#7a3346', 0, 0, 37, 24);
    disc(g, '#f3a63c', 4, 0, 30, 18);
    disc(g, '#ffc765', 8, -2, 18, 10);
    g.restore();
  } },
};
