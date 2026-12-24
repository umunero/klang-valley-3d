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
  malaysia: { w: 600, h: 218, paint(g, w, h) {
    fill(g, w, h, '#063b52', '#0b7f86', '#12b39a');
    flower(g, w * 0.83, h * 0.5, h * 0.44, '#e2283c');
    flower(g, w * 0.65, h * 0.82, h * 0.24, '#ff8a3c');
    words(g, 'Selamat Datang', w * 0.05, h * 0.36, h * 0.26, w * 0.55, '#ffffff');
    words(g, 'KUALA LUMPUR', w * 0.05, h * 0.68, h * 0.2, w * 0.52, '#ffe07a');
  } },
  city: { w: 600, h: 218, paint(g, w, h) {
    fill(g, w, h, '#2a0f4f', '#b0286e', '#ff9d4a');
    disc(g, w * 0.82, h * 0.42, h * 0.2, '#ffe39a');
    skyline(g, w, h, '#170a2c');
    words(g, 'BINTANG', w * 0.04, h * 0.32, h * 0.32, w * 0.36, '#ffffff');
  } },
  sale: { w: 408, h: 128, paint(g, w, h) {
    fill(g, w, h, '#f6f6f4', '#ffffff');
    g.fillStyle = '#d81e2c';
    g.fillRect(0, 0, w, h * 0.09);
    g.fillRect(0, h * 0.91, w, h * 0.09);
    words(g, 'JUALAN MEGA', w / 2, h * 0.53, h * 0.52, w * 0.92, '#d81e2c', 'center');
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
  cube: { w: 232, h: 232, paint(g, w, h) {
    fill(g, w, h, '#ff3f8e', '#7a2be2', '#19b6ff');
    for (let i = 0; i < 4; i++) {
      g.strokeStyle = `rgba(255,255,255,${0.7 - i * 0.15})`;
      g.lineWidth = 7;
      const d = w * (0.08 + i * 0.09);
      g.strokeRect(d, d, w - d * 2, h - d * 2);
    }
    words(g, 'KL', w / 2, h * 0.53, h * 0.24, w * 0.4, '#ffffff', 'center');
  } },
  // It hangs along the beams of the monorail.
  ribbon: { w: 1020, h: 72, paint(g, w, h) {
    fill(g, w, h, '#ffffff', '#f3f4f5');
    g.fillStyle = '#c8202b';
    g.fillRect(0, 0, w * 0.3, h);
    g.beginPath();
    g.arc(w * 0.3, h / 2, h / 2, 0, Math.PI * 2);
    g.fill();
    words(g, 'BUKIT BINTANG', w * 0.02, h * 0.54, h * 0.52, w * 0.28, '#ffffff');
    words(g, 'Jantung kota Kuala Lumpur', w * 0.37, h * 0.54, h * 0.5, w * 0.6, '#c8202b', 'left', 600);
  } },
  zone: { w: 408, h: 92, paint(g, w, h) {
    fill(g, w, h, '#b3202a', '#a81c26');
    words(g, 'ZON MOTOSIKAL', w / 2, h * 0.54, h * 0.62, w * 0.9, '#f2ece6', 'center');
  } },
};
