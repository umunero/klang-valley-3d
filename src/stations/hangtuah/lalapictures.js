// The names and pictures of LaLaport. All made up and painted in code; the names are plain letters, no logos, no shop names.
// BOARDS go into the first sheet of the station, PICTURES into the second one (see src/stations/README.md). Every name begins with lala.

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';

const wash = (g, w, h, ...colors) => {
  const c = g.createLinearGradient(0, 0, 0, h);
  colors.forEach((color, i) => c.addColorStop(i / Math.max(1, colors.length - 1), color));
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
};

const dot = (g, x, y, r, color) => {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};

// A shop seen through high clear glass: a warm ceiling with round lamps, shelves with goods in plain colours, a pale floor
// and dark frames. No names, no signs.
function shop(g, w, h, wall, goods, lamp = '#fff4d4') {
  wash(g, w, h, '#f4e4bf', wall);
  g.fillStyle = '#d6cbb6';
  g.fillRect(0, h * 0.82, w, h * 0.18);
  for (let i = 0; i < 4; i++) {
    const x = w * (0.14 + i * 0.24);
    dot(g, x, h * 0.1, w * 0.07, 'rgba(255,238,190,0.45)');
    dot(g, x, h * 0.1, w * 0.04, lamp);
  }
  for (let r = 0; r < 3; r++) {
    g.fillStyle = 'rgba(70,50,30,0.7)';
    g.fillRect(w * 0.06, h * (0.32 + r * 0.17), w * 0.88, 3);
    for (let k = 0; k < 9; k++) {
      g.fillStyle = goods[(k + r * 2) % goods.length];
      g.fillRect(w * (0.08 + k * 0.1), h * (0.32 + r * 0.17) - h * (0.06 + ((k * 7 + r) % 3) * 0.015), w * 0.06, h * 0.07);
    }
  }
  g.fillStyle = '#2a2c2f';
  g.fillRect(0, 0, 3, h);
  g.fillRect(w - 3, 0, 3, h);
  g.fillRect(0, h - 3, w, 3);
}

// What one sees through the door of the link: a high hall with warm light, a pale floor, a balcony, and a ceiling of lamps.
function hall(g, w, h) {
  wash(g, w, h, '#fff1cf', '#e6cf9f', '#b9a077');
  g.fillStyle = '#e6dfd0';
  g.fillRect(0, h * 0.8, w, h * 0.2);
  g.fillStyle = '#8d7a58';
  g.fillRect(0, h * 0.5, w, 3);
  g.fillRect(0, h * 0.5 + 5, w, 2);
  for (let i = 0; i < 14; i++) {
    const x = w * (0.04 + i * 0.07);
    dot(g, x, h * 0.1, h * 0.05, '#fffdf0');
    g.fillStyle = '#7a6a4a';
    g.fillRect(x - 1, h * 0.5, 2, h * 0.3);
  }
  const colors = ['#4a6fa5', '#b5543d', '#3d8a5d', '#c99a2e'];
  for (let i = 0; i < 9; i++) {
    g.fillStyle = colors[i % colors.length];
    g.fillRect(w * (0.06 + i * 0.105), h * 0.62, w * 0.05, h * 0.14);
  }
}

export const BOARDS = {
  // The name of the mall in blue letters on a white band: on the round front, on the east wall and over the north door.
  lalaName: { text: 'LaLaport', ink: '#1f6fc8', back: '#f4f6f7', w: 512, h: 96 },
  // What the dark bronze box at the west end says in white letters.
  lalaCity: { text: 'BUKIT BINTANG CITY CENTRE', ink: '#f2ebe0', back: '#4b3a2d', w: 1024, h: 72, weight: 600 },
  // Over the door of the link.
  lalaDoor: { text: 'LaLaport', ink: '#ffffff', back: '#5a4535', w: 256, h: 48, weight: 600 },
};

export const PICTURES = {
  lalaShopA: { w: 128, h: 112, paint: (g, w, h) => shop(g, w, h, '#cdb48a', ['#b9473a', '#2f5d8a', '#e2b73c', '#f1efe6', '#7a4f9a', '#2d8a58']) },
  lalaShopB: { w: 128, h: 112, paint: (g, w, h) => shop(g, w, h, '#d8d2c4', ['#e9e5da', '#d96b2c', '#303338', '#9db7c9', '#c9b27c']) },
  lalaShopC: { w: 128, h: 112, paint: (g, w, h) => shop(g, w, h, '#bfc9c4', ['#5c8a6a', '#f2d36b', '#e8e8e4', '#a8503f', '#3b5f8c', '#c5a1c8']) },
  lalaHall: { w: 224, h: 96, paint: hall },
};
