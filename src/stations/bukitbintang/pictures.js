// The big pictures on the screens and boards around the crossing. All of them are made up: no real advertisement, no logo.
// Each one gets a canvas and the size of its board, w and h.

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const fill = (g, w, h, ...colors) => {
  const c = g.createLinearGradient(0, 0, w, h);
  colors.forEach((color, i) => c.addColorStop(i / Math.max(1, colors.length - 1), color));
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
};
const words = (g, text, x, y, size, max, color, align = 'left', weight = 800) => {
  g.fillStyle = color;
  g.textAlign = align;
  do g.font = `${weight} ${size}px ${FONT}`;
  while (g.measureText(text).width > max && (size -= 2) > 10);
  g.fillText(text, x, y);
};
const disc = (g, x, y, r, color) => {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};
// A hibiscus, the flower of Malaysia.
const flower = (g, x, y, r, color, heart = '#7d0f1c') => {
  for (let i = 0; i < 5; i++) {
    g.save();
    g.translate(x, y);
    g.rotate((i / 5) * Math.PI * 2);
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(0, -r * 0.55, r * 0.42, r * 0.56, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  disc(g, x, y, r * 0.2, heart);
  g.strokeStyle = '#ffd23e';
  g.lineWidth = r * 0.08;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + r * 0.55, y - r * 0.55);
  g.stroke();
};
// Kuala Lumpur as a dark shape: houses, the twin towers and the KL Tower.
const skyline = (g, w, h, color) => {
  g.fillStyle = color;
  for (let i = 0; i < 26; i++) {
    const high = h * (0.12 + (((i * 37) % 17) / 17) * 0.24);
    g.fillRect((w * i) / 26, h - high, w / 26 + 1, high);
  }
  for (const x of [0.6, 0.68]) {
    g.fillRect(w * x, h * 0.36, w * 0.05, h * 0.64);
    g.fillRect(w * (x + 0.01), h * 0.24, w * 0.03, h * 0.2);
    g.fillRect(w * (x + 0.023), h * 0.1, w * 0.005, h * 0.2);
  }
  g.fillRect(w * 0.6, h * 0.62, w * 0.12, h * 0.03);
  g.fillRect(w * 0.42, h * 0.3, w * 0.012, h * 0.7);
  g.beginPath();
  g.ellipse(w * 0.426, h * 0.36, w * 0.025, h * 0.06, 0, 0, Math.PI * 2);
  g.fill();
};

export const PICTURES = {
  malaysia: { w: 600, h: 204, paint(g, w, h) {
    fill(g, w, h, '#063b52', '#0b7f86', '#12b39a');
    flower(g, w * 0.83, h * 0.5, h * 0.44, '#e2283c');
    flower(g, w * 0.65, h * 0.82, h * 0.24, '#ff8a3c');
    words(g, 'Selamat Datang', w * 0.05, h * 0.36, h * 0.26, w * 0.55, '#ffffff');
    words(g, 'KUALA LUMPUR', w * 0.05, h * 0.68, h * 0.2, w * 0.52, '#ffe07a');
  } },
  // The one giant screen round the corner of McDonald's: the skyline of the city above a white strip with a sale.
  giant: { w: 600, h: 204, paint(g, w, h) {
    fill(g, w, h, '#2a0f4f', '#b0286e', '#ff9d4a');
    disc(g, w * 0.8, h * 0.4, h * 0.19, '#ffe39a');
    skyline(g, w, h * 0.76, '#170a2c');
    words(g, 'BINTANG', w * 0.04, h * 0.28, h * 0.3, w * 0.34, '#ffffff');
    g.fillStyle = '#f6f6f4';
    g.fillRect(0, h * 0.76, w, h * 0.24);
    g.fillStyle = '#d81e2c';
    g.fillRect(0, h * 0.76, w, h * 0.025);
    g.fillRect(0, h * 0.975, w, h * 0.025);
    words(g, 'JUALAN MEGA', w / 2, h * 0.875, h * 0.17, w * 0.7, '#d81e2c', 'center');
  } },
  // The very big screen of Redland, dark.
  redlandBlack: { w: 64, h: 128, paint(g, w, h) {
    fill(g, w, h, '#0a0b0e', '#171a20', '#08090b');
    g.fillStyle = 'rgba(120,140,170,0.08)';
    g.fillRect(0, 0, w * 0.22, h);
  } },
  drink: { w: 408, h: 190, paint(g, w, h) {
    fill(g, w, h, '#ffcf3f', '#f79a1e');
    g.fillStyle = '#fff6dd';
    g.fillRect(w * 0.7, h * 0.14, w * 0.17, h * 0.72);
    g.fillStyle = '#b9662b';
    g.fillRect(w * 0.715, h * 0.32, w * 0.14, h * 0.52);
    g.fillStyle = '#f2d3a4';
    g.fillRect(w * 0.715, h * 0.24, w * 0.14, h * 0.1);
    words(g, 'TEH', w * 0.06, h * 0.34, h * 0.36, w * 0.55, '#8d1f16');
    words(g, 'TARIK', w * 0.06, h * 0.7, h * 0.36, w * 0.58, '#8d1f16');
  } },
  durian: { w: 408, h: 190, paint(g, w, h) {
    fill(g, w, h, '#0f3d22', '#2c7a33');
    for (const [x, y, r] of [[0.76, 0.52, 0.36], [0.56, 0.76, 0.24]]) {
      g.fillStyle = '#a9b832';
      g.beginPath();
      for (let i = 0; i < 44; i++) {
        const a = (i / 44) * Math.PI * 2, q = h * r * (i % 2 ? 1 : 0.86);
        g.lineTo(w * x + Math.cos(a) * q * 1.12, h * y + Math.sin(a) * q);
      }
      g.fill();
      disc(g, w * x, h * y, h * r * 0.4, '#ffe169');
    }
    words(g, 'DURIAN', w * 0.05, h * 0.36, h * 0.32, w * 0.46, '#ffe169');
  } },
  train: { w: 408, h: 190, paint(g, w, h) {
    fill(g, w, h, '#0c2f6b', '#1c66c4');
    g.fillStyle = '#eef2f6';
    g.beginPath();
    g.roundRect(w * 0.34, h * 0.5, w * 0.9, h * 0.32, h * 0.12);
    g.fill();
    g.fillStyle = '#16202c';
    for (let i = 0; i < 5; i++) g.fillRect(w * (0.42 + i * 0.13), h * 0.56, w * 0.1, h * 0.13);
    g.fillStyle = '#d81e2c';
    g.fillRect(w * 0.34, h * 0.73, w * 0.9, h * 0.04);
    words(g, 'Naik MRT, LRT, Monorel', w * 0.05, h * 0.27, h * 0.2, w * 0.9, '#ffffff');
  } },
  fashion: { w: 408, h: 190, paint(g, w, h) {
    fill(g, w, h, '#e7ddd0', '#cfe3ea');
    [['#2b3a55', 0.62], ['#b3472f', 0.78], ['#e0b13a', 0.92]].forEach(([color, x]) => {
      disc(g, w * x, h * 0.24, h * 0.1, '#8a5a3c');
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(w * x - h * 0.13, h * 0.36);
      g.lineTo(w * x + h * 0.13, h * 0.36);
      g.lineTo(w * x + h * 0.24, h);
      g.lineTo(w * x - h * 0.24, h);
      g.fill();
    });
    words(g, 'batik baru', w * 0.05, h * 0.5, h * 0.27, w * 0.46, '#2b2f36', 'left', 500);
  } },
  bloom: { w: 176, h: 236, paint(g, w, h) {
    fill(g, w, h, '#2a0805', '#7c1a0a');
    for (let i = 0; i < 18; i++) {
      g.save();
      g.translate(w / 2, h / 2);
      g.rotate((i / 18) * Math.PI * 2);
      g.fillStyle = i % 2 ? '#ff7a1c' : '#d8380f';
      g.beginPath();
      g.ellipse(0, -h * 0.27, w * 0.075, h * 0.24, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    disc(g, w / 2, h / 2, w * 0.13, '#ffd070');
  } },
  cube: { w: 204, h: 204, paint(g, w, h) {
    fill(g, w, h, '#ff3f8e', '#7a2be2', '#19b6ff');
    for (let i = 0; i < 4; i++) {
      g.strokeStyle = `rgba(255,255,255,${0.7 - i * 0.15})`;
      g.lineWidth = 7;
      const d = w * (0.08 + i * 0.09);
      g.strokeRect(d, d, w - d * 2, h - d * 2);
    }
    words(g, 'KL', w / 2, h * 0.53, h * 0.24, w * 0.4, '#ffffff', 'center');
  } },
  // A high shop window with clothes behind it.
  window: { w: 300, h: 184, paint(g, w, h) {
    const warm = g.createLinearGradient(0, 0, 0, h);
    ['#f6ead0', '#e3cd9f', '#a58a62'].forEach((color, i) => warm.addColorStop(i / 2, color));
    g.fillStyle = warm;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fffbee';
    for (let i = 0; i < 7; i++) g.fillRect(w * (0.06 + i * 0.135), h * 0.07, w * 0.07, h * 0.025);
    g.fillStyle = '#c9ae7c';
    g.fillRect(w * 0.36, h * 0.3, w * 0.28, h * 0.66);
    for (let i = 0; i < 12; i++) { // clothes on a rail, on the left
      g.fillStyle = ['#8a5a4a', '#5f6f7d', '#e6dfd0', '#6b7466', '#c3a068'][(i * 3) % 5];
      g.fillRect(w * (0.07 + i * 0.02), h * 0.5, w * 0.017, h * (0.22 + (i % 3) * 0.02));
    }
    g.fillStyle = '#efe4cc';
    for (const y of [0.42, 0.6, 0.78]) g.fillRect(w * 0.7, h * y, w * 0.24, h * 0.02); // shelves on the right
    for (let i = 0; i < 9; i++) {
      g.fillStyle = ['#7d5a43', '#d8c7a5', '#4c5560'][i % 3];
      g.fillRect(w * (0.715 + (i % 3) * 0.075), h * (0.35 + Math.floor(i / 3) * 0.18), w * 0.05, h * 0.07);
    }
    for (const [x, color] of [[0.45, '#4a4f55'], [0.55, '#b0463f']]) {
      disc(g, w * x, h * 0.44, h * 0.035, '#f1e5cf');
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(w * x - h * 0.05, h * 0.5);
      g.lineTo(w * x + h * 0.05, h * 0.5);
      g.lineTo(w * x + h * 0.07, h * 0.94);
      g.lineTo(w * x - h * 0.07, h * 0.94);
      g.fill();
    }
    g.fillStyle = '#2a2c2e';
    for (const x of [0.327, 0.66]) g.fillRect(w * x, 0, w * 0.012, h);
    g.fillRect(0, h * 0.2, w, h * 0.022);
    g.fillRect(0, h * 0.96, w, h * 0.04);
    g.fillStyle = '#dfe1e0';
    g.fillRect(0, 0, w * 0.045, h);
    g.fillRect(w * 0.955, 0, w * 0.045, h);
  } },
  // Another shop window: bags and shoes on shelves of wood, and a door.
  window2: { w: 204, h: 184, paint(g, w, h) {
    const cool = g.createLinearGradient(0, 0, 0, h);
    ['#eef0ec', '#cfd1c8', '#85857c'].forEach((color, i) => cool.addColorStop(i / 2, color));
    g.fillStyle = cool;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) g.fillRect(w * (0.1 + i * 0.22), h * 0.08, w * 0.12, h * 0.025);
    for (const [row, y] of [0.44, 0.62, 0.8].entries()) {
      g.fillStyle = '#8a6a48';
      g.fillRect(w * 0.08, h * y, w * 0.5, h * 0.022);
      for (let i = 0; i < 5; i++) {
        g.fillStyle = ['#3b4046', '#a3492f', '#d6b26a', '#5d7080', '#e9e2d2'][(i + row * 2) % 5];
        const high = h * (row === 2 ? 0.05 : 0.09);
        g.fillRect(w * (0.1 + i * 0.096), h * y - high, w * 0.066, high);
      }
    }
    g.fillStyle = '#4b5356';
    g.fillRect(w * 0.66, h * 0.24, w * 0.27, h * 0.72);
    g.fillStyle = '#b9c0ba';
    for (const x of [0.675, 0.805]) g.fillRect(w * x, h * 0.26, w * 0.11, h * 0.68);
    g.fillStyle = '#2a2c2e';
    g.fillRect(w * 0.62, 0, w * 0.015, h);
    g.fillRect(0, h * 0.2, w, h * 0.022);
    g.fillRect(0, h * 0.96, w, h * 0.04);
    g.fillStyle = '#dfe1e0';
    g.fillRect(0, 0, w * 0.045, h);
    g.fillRect(w * 0.955, 0, w * 0.045, h);
  } },
  // Red and gold, as on the high screens of WOLO.
  festive: { w: 176, h: 236, paint(g, w, h) {
    fill(g, w, h, '#c4141c', '#e8372a', '#a80f18');
    for (let i = 0; i < 90; i++) disc(g, (((i * 71) % 100) / 100) * w, h - ((((i * i * 13) % 100) / 100) ** 1.7) * h * 0.55, 1 + (i % 3), i % 2 ? '#ffd35a' : '#ff9a3c');
    disc(g, w / 2, h * 0.42, w * 0.25, '#f6c667');
    words(g, 'KL', w / 2, h * 0.43, w * 0.24, w * 0.4, '#b0141c', 'center');
  } },
  woloRed: { w: 176, h: 30, paint(g, w, h) {
    fill(g, w, h, '#a50e16', '#c21a20');
    words(g, 'WOLO', w / 2, h * 0.55, h * 0.72, w * 0.7, '#ffd9a0', 'center', 600);
  } },
  rent: { w: 600, h: 92, paint(g, w, h) {
    fill(g, w, h, '#fbfbf9', '#f0f0ee');
    g.fillStyle = '#c9202b';
    g.fillRect(0, 0, w, h * 0.5);
    words(g, 'RUANG IKLAN UNTUK DISEWA', w / 2, h * 0.27, h * 0.36, w * 0.92, '#ffffff', 'center');
    words(g, 'ADVERTISE HERE', w / 2, h * 0.76, h * 0.36, w * 0.92, '#1d2226', 'center');
  } },
  // It hangs between the beams of the monorail, below the walkway.
  ribbon: { w: 1020, h: 80, paint(g, w, h) {
    fill(g, w, h, '#a22633', '#9e2430', '#922029');
    words(g, 'Selamat datang ke Bukit Bintang', w * 0.04, h * 0.54, h * 0.62, w * 0.62, '#ffffff', 'left', 600);
    words(g, 'Welcome to KL', w * 0.96, h * 0.54, h * 0.5, w * 0.28, '#ffe3a8', 'right', 600);
  } },
  zone: { w: 408, h: 92, paint(g, w, h) {
    fill(g, w, h, '#b3202a', '#a81c26');
    words(g, 'ZON MOTOSIKAL', w / 2, h * 0.54, h * 0.62, w * 0.9, '#f2ece6', 'center');
  } },
};
