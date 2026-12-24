// Pictures for shop houses: sign boards with writing, and what you see inside the shops.
// All drawn here, the names are made up.

import * as THREE from 'three';
import { rest } from '../core/chores.js';
import { shared } from './shade.js';

const SIGNS = [
  ['RESTORAN SERI MELATI', '#b3261e', '#fff4d6'], ['KOPITIAM HOE LEE  茶室', '#f4e9cf', '#7a1f16'], ['FARMASI SIHAT', '#f7f7f4', '#0b7a4b'], ['PASAR MINI JIMAT', '#e9b91b', '#17306b'],
  ['OPTIK CAHAYA', '#17306b', '#ffffff'], ['NASI KANDAR WARISAN', '#0f5c36', '#ffe08a'], ['KEDAI GUNTING RAMBUT', '#f3f3f0', '#1b1b1d'], ['DOBI EKSPRES 24 JAM', '#1b8fc4', '#ffffff'],
  ['BUTIK ANGGUN', '#2a2a2c', '#e9cfa2'], ['海鲜饭店  SEAFOOD', '#a51c1c', '#ffe9a8'], ['KLINIK KELUARGA', '#ffffff', '#c22222'], ['TELEFON & AKSESORI', '#f07f13', '#ffffff'],
  ['PERABOT MEWAH', '#6a3b22', '#f8e6c8'], ['KEDAI BUKU ILMU', '#1f5fa8', '#ffffff'], ['HARDWARE KIM SENG', '#f2d21d', '#1c1c1c'], ['TEH TARIK HOUSE', '#d8431f', '#ffffff'],
  ['ROTI CANAI CORNER', '#f5efe0', '#1d6a3c'], ['SALON JELITA', '#c12a6e', '#ffffff'], ['KLINIK GIGI SENYUM', '#eaf6f7', '#0d7f93'], ['PUSAT TUISYEN PINTAR', '#1d3f8c', '#ffd84a'],
  ['CETAK & FOTOSTAT', '#fbfbf8', '#d01f2e'], ['KEDAI EMAS SRI INTAN', '#7d0f12', '#ffcf4d'], ['SATAY & IKAN BAKAR', '#1c1c1e', '#ff9a2e'], ['BAK KUT TEH  肉骨茶', '#efe6d2', '#9b1b14'],
  ['NASI LEMAK WANGI', '#2c7a39', '#ffffff'], ['உணவகம்  RESTORAN', '#8a1a1a', '#ffe7b0'], ['MEE TARIK HALAL', '#f3f0e6', '#176b3a'], ['BOBA & TEA', '#f4d7de', '#7c3b4a'],
  ['TAYAR & SERVIS KERETA', '#20262d', '#ffd21c'], ['KEDAI JAM MASA', '#f2f2ee', '#23324a'], ['PET SHOP MANJA', '#58b7a7', '#ffffff'], ['BAKERI PAGI', '#f8e7c4', '#8a4a16'],
  ['GIM KUAT', '#141416', '#f0322b'], ['HOTEL BAJET SELESA', '#24406e', '#ffffff'], ['KEDAI KASUT LANGKAH', '#ffffff', '#1a1a1a'], ['ALAT TULIS RIA', '#f5c518', '#b3202a'],
  ['SPA & URUT', '#5a3d6b', '#f3e6ff'], ['KOMPUTER & GAMES', '#0f1a2e', '#3fd2ff'], ['KEDAI BUNGA ROS', '#fbe9ee', '#b81f4a'], ['PEJABAT GUAMAN', '#2b2f36', '#dcc48c'],
  ['CENDOL & ABC', '#d7f0dc', '#1c6b3c'], ['TEKSTIL MAHA JAYA', '#a3195b', '#ffe08a'], ['DURIAN KAMPUNG', '#e8d44a', '#2c4a17'], ['KARI KEPALA IKAN', '#c8641a', '#fff6de'],
  ['ELEKTRIK TERANG', '#ffffff', '#1f58b5'], ['KEDAI RUNCIT AZIZ', '#2f6fb3', '#ffffff'], ['XIAO LONG BAO  小笼包', '#1b1b1c', '#e7c072'], ['STUDIO GAMBAR', '#f0f0ee', '#444448'],
  ['KEDAI SERBANEKA', '#d5202c', '#ffffff'], ['PIZZA & PASTA', '#246a3b', '#ffffff'], ['BASIKAL & SUKAN', '#f15a24', '#ffffff'], ['PRASEKOLAH CERIA', '#ffd94f', '#d1366b'],
  ['CAFE LORONG', '#33291f', '#f4e4c9'], ['UBAT TRADISIONAL  药行', '#7b1c14', '#ffd77d'], ['KEDAI KEK MANIS', '#f9d3dc', '#8a2745'], ['KUNCI & TAPAK KASUT', '#ffe14a', '#1a1a1a'],
  ['AYAM GORENG RANGUP', '#c71f25', '#fff1c7'], ['LAKSA & MEE KARI', '#f2ead6', '#a8431a'], ['TUKARAN WANG', '#0c6b4f', '#ffffff'], ['KEDAI TANAMAN HIJAU', '#e8efe6', '#1d5a3a'],
  ['TUKANG JAHIT', '#eae4f0', '#4b2f72'], ['KEDAI CERMIN MATA', '#1f7f8f', '#ffffff'], ['PRINTING 印刷', '#fafaf6', '#1f58b5'], ['WARUNG PAK ABU', '#5a2f18', '#ffdf9e'],
];

function picture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

async function drawSigns() {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 1024;
  const g = c.getContext('2d');
  const FONTS = ['800 34px "Arial Narrow", "Segoe UI", sans-serif', '700 32px "Segoe UI", Arial, sans-serif', '700 33px Georgia, "Times New Roman", serif', '900 32px "Trebuchet MS", "Segoe UI", sans-serif'];
  for (let i = 0; i < SIGNS.length; i++) {
    if (i % 4 === 0) await rest(); // letters of many scripts take long
    const [text, back, ink] = SIGNS[i];
    const x = (i % 4) * 512, y = Math.floor(i / 4) * 64;
    g.save();
    g.beginPath();
    g.rect(x, y, 512, 64);
    g.clip();
    g.fillStyle = back;
    g.fillRect(x, y, 512, 64);
    // Light tubes behind the panel, a darker frame, some dirt.
    const s = g.createLinearGradient(0, y, 0, y + 64);
    s.addColorStop(0, 'rgba(0,0,0,0.16)');
    s.addColorStop(0.3, 'rgba(255,255,255,0.10)');
    s.addColorStop(0.75, 'rgba(255,255,255,0.03)');
    s.addColorStop(1, 'rgba(0,0,0,0.22)');
    g.fillStyle = s;
    g.fillRect(x, y, 512, 64);
    if (i % 3 === 0) {
      g.fillStyle = ink;
      g.globalAlpha = 0.85;
      g.fillRect(x + 8, y + 53, 496, 4);
      g.globalAlpha = 1;
    }
    const logo = i % 5 < 3;
    if (logo) {
      g.fillStyle = ink;
      g.beginPath();
      if (i % 2) g.arc(x + 42, y + 31, 20, 0, 7);
      else g.roundRect(x + 22, y + 12, 40, 38, 7);
      g.fill();
      g.fillStyle = back;
      g.beginPath();
      g.arc(x + 42, y + 31, 9, 0, 7);
      g.fill();
    }
    g.fillStyle = ink;
    g.font = FONTS[i % FONTS.length];
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillText(text, x + (logo ? 286 : 256), y + (i % 3 === 0 ? 27 : 32), logo ? 412 : 470);
    g.strokeStyle = 'rgba(0,0,0,0.5)';
    g.lineWidth = 4;
    g.strokeRect(x, y, 512, 64);
    g.restore();
  }
  return picture(c);
}

// Eight views into shops, each as wide as the shop: 6 m by 3 m.
function drawShops() {
  const W = 512, H = 256;
  const c = document.createElement('canvas');
  c.width = W * 4;
  c.height = H * 2;
  const g = c.getContext('2d');
  let seed = 11;
  const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff);
  const pick = (l) => l[Math.floor(rnd() * l.length)];
  const GOODS = ['#c8372d', '#e7b32a', '#2f6db3', '#2f8a4c', '#e9e4d8', '#d9702a', '#7a3f86', '#58b2c4', '#efe06a', '#b32a55', '#8a5a34', '#f3f3ef'];
  const shelves = (x0, x1, y0, y1, rows, colors, wood = '#8b8478') => {
    g.fillStyle = '#4a453d';
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    const h = (y1 - y0) / rows;
    for (let r = 0; r < rows; r++) {
      const y = y0 + r * h;
      let x = x0 + 3;
      while (x < x1 - 6) {
        const w = 5 + rnd() * 9, q = h * (0.42 + rnd() * 0.36), n = 1 + Math.floor(rnd() * 5), color = pick(colors);
        for (let k = 0; k < n && x < x1 - w; k++) {
          g.fillStyle = color;
          g.fillRect(x, y + h - 4 - q, w - 1, q);
          g.fillStyle = 'rgba(255,255,255,0.35)';
          g.fillRect(x + 1, y + h - 4 - q * 0.7, w - 3, q * 0.22);
          x += w;
        }
        x += rnd() * 4;
      }
      g.fillStyle = wood;
      g.fillRect(x0, y + h - 4, x1 - x0, 4);
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(x0, y, x1 - x0, h * 0.2);
    }
  };
  const person = (x, y, s, shirt, skin = pick(['#8a5a3c', '#c69468', '#6d452d', '#d8a97e'])) => {
    g.fillStyle = shirt;
    g.beginPath();
    g.roundRect(x - 13 * s, y - 70 * s, 26 * s, 44 * s, 8 * s);
    g.fill();
    g.fillStyle = '#23252b';
    g.fillRect(x - 11 * s, y - 30 * s, 22 * s, 30 * s);
    g.fillStyle = skin;
    g.beginPath();
    g.arc(x, y - 82 * s, 10 * s, 0, 7);
    g.fill();
    g.fillStyle = pick(['#191512', '#2b1d14', '#e9d9c0', '#27324a']);
    g.beginPath();
    g.arc(x, y - 85 * s, 10.5 * s, Math.PI, 0);
    g.fill();
  };
  const table = (x, y) => {
    g.fillStyle = pick(['#d8d3c6', '#b5472e', '#3b7f8f']);
    g.fillRect(x - 28, y - 32, 56, 5);
    g.fillStyle = '#3a3a3a';
    g.fillRect(x - 3, y - 28, 6, 28);
    for (const k of [-1, 1]) {
      g.fillStyle = pick(['#c62f2b', '#2c62a8', '#e8e4da']);
      g.fillRect(x + k * 38 - 8, y - 20, 16, 4);
      g.fillRect(x + k * 38 - 8, y - 20, 3, 20);
      g.fillRect(x + k * 38 + 5, y - 20, 3, 20);
    }
  };
  const room = (i, wall, floor, draw) => {
    g.save();
    g.translate((i % 4) * W, Math.floor(i / 4) * H);
    g.beginPath();
    g.rect(0, 0, W, H);
    g.clip();
    g.fillStyle = wall;
    g.fillRect(0, 0, W, H);
    g.fillStyle = floor;
    g.fillRect(0, H - 14, W, 14);
    draw();
    g.restore();
  };
  room(0, '#d9d5ca', '#a9a49a', () => { // grocery
    shelves(10, 250, 36, 238, 6, GOODS);
    shelves(268, 502, 36, 238, 6, GOODS);
    person(262, 250, 1.1, '#c4322c');
  });
  room(1, '#eef3f1', '#c9cdca', () => { // pharmacy
    shelves(14, 498, 48, 180, 5, ['#f4f6f5', '#bfe3dc', '#7fc4d8', '#f0f2ee', '#e7a9a4', '#4b9c7d', '#f6f6f6'], '#dfe6e3');
    g.fillStyle = '#0f8a5b';
    g.fillRect(0, 8, W, 30);
    g.fillStyle = '#ffffff';
    g.fillRect(240, 11, 32, 24);
    g.fillStyle = '#0f8a5b';
    g.fillRect(252, 14, 8, 18);
    g.fillRect(247, 19, 18, 8);
    g.fillStyle = '#e6ebe8';
    g.fillRect(120, 186, 280, 60);
    person(210, 214, 1.05, '#f2f5f7');
    person(330, 214, 1.0, '#f2f5f7');
  });
  room(2, '#b9ad93', '#7d6f60', () => { // eating place with a counter
    g.fillStyle = '#6e3a24';
    g.fillRect(40, 120, 230, 124);
    g.fillStyle = '#d7dde0';
    g.fillRect(48, 92, 214, 30);
    for (let k = 0; k < 9; k++) {
      g.fillStyle = pick(['#b4471b', '#d9962c', '#6f8f2f', '#8c2f16', '#e2c06a']);
      g.fillRect(54 + k * 23, 104, 19, 14);
    }
    g.fillStyle = '#1d1d1f';
    g.fillRect(40, 18, 440, 52);
    for (let k = 0; k < 6; k++) {
      g.fillStyle = pick(['#d98a2a', '#b13a22', '#7f9c38', '#d7b45a']);
      g.fillRect(48 + k * 73, 24, 30, 40);
      g.fillStyle = '#f1ead6';
      for (let r = 0; r < 4; r++) g.fillRect(82 + k * 73, 27 + r * 9, 30, 3);
    }
    person(110, 156, 1.1, '#e8e3d4');
    person(190, 156, 1.1, '#2f2f34');
    table(340, 250);
    table(450, 246);
    person(372, 246, 0.8, '#3f6fa8');
    person(425, 244, 0.8, '#b9352c');
  });
  room(3, '#e8dfd6', '#9f8f80', () => { // clothes
    for (const y of [44, 144]) {
      g.fillStyle = '#7c7c80';
      g.fillRect(14, y, W - 28, 4);
      for (let x = 18; x < W - 30; x += 11 + rnd() * 8) {
        g.fillStyle = pick(['#a92c4b', '#2c4a7c', '#e4d8c3', '#2f6b55', '#d79a36', '#3a3338', '#c96a4e', '#7a5a96', '#f0ece4']);
        g.beginPath();
        g.moveTo(x + 5, y + 4);
        g.lineTo(x + 20, y + 14);
        g.lineTo(x + 17, y + 66 + rnd() * 18);
        g.lineTo(x, y + 66 + rnd() * 18);
        g.lineTo(x - 5, y + 14);
        g.fill();
      }
    }
    person(300, 250, 1.12, '#8a2f5c');
  });
  room(4, '#f2f4f6', '#c3c6ca', () => { // phones
    for (let k = 0; k < 4; k++) {
      const s = g.createLinearGradient(0, 30, 0, 150);
      const a = pick(['#1c5bd0', '#e0561f', '#6a2bb8', '#0d8f7a', '#d11f4f']);
      s.addColorStop(0, a);
      s.addColorStop(1, '#101318');
      g.fillStyle = s;
      g.fillRect(16 + k * 124, 26, 112, 118);
      g.fillStyle = '#f5f7fa';
      g.fillRect(56 + k * 124, 48, 32, 66);
      g.fillStyle = '#0d1016';
      g.fillRect(59 + k * 124, 52, 26, 56);
    }
    g.fillStyle = '#dfe4e9';
    g.fillRect(20, 176, W - 40, 66);
    for (let x = 32; x < W - 40; x += 20) {
      g.fillStyle = pick(['#15181d', '#f7f7f7', '#2c57a6', '#c9ab6d']);
      g.fillRect(x, 168, 11, 12);
    }
    person(150, 214, 1, '#20252d');
    person(380, 214, 1, '#d64527');
  });
  room(5, '#8f8878', '#6b665c', () => { // hardware
    shelves(8, 504, 20, 236, 8, ['#5f6266', '#c9a227', '#8a3a24', '#3d5a80', '#9a9a94', '#2f3134', '#b5532c', '#d8d3c4'], '#5e584d');
    person(200, 250, 1.1, '#5b6f3c');
  });
  room(6, '#dfe3e6', '#b7bcc0', () => { // reception
    g.fillStyle = '#c9b79a';
    g.fillRect(100, 26, 312, 128);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(256, 76, 26, 0, 7);
    g.fill();
    g.fillStyle = '#2a6f97';
    g.beginPath();
    g.arc(256, 76, 15, 0, 7);
    g.fill();
    g.fillRect(196, 118, 120, 9);
    g.fillStyle = '#f2f1ec';
    g.fillRect(130, 176, 252, 68);
    g.fillStyle = '#a89878';
    g.fillRect(130, 170, 252, 8);
    person(220, 204, 1, '#2c3b52');
    person(296, 204, 1, '#a33a4c');
    for (let k = 0; k < 4; k++) {
      g.fillStyle = '#3c6c8a';
      g.fillRect(20 + (k % 2) * 34 + (k > 1 ? 390 : 0), 206, 28, 8);
      g.fillRect(20 + (k % 2) * 34 + (k > 1 ? 390 : 0), 180, 28, 24);
    }
  });
  room(7, '#5a4636', '#4a3a2e', () => { // cafe
    g.fillStyle = '#2b211a';
    g.fillRect(30, 20, 230, 74);
    g.fillStyle = '#efe6d2';
    for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) g.fillRect(42 + k * 74, 30 + r * 12, 40 + rnd() * 20, 3);
    g.fillStyle = '#d9c7a6';
    g.fillRect(30, 146, 250, 98);
    g.fillStyle = '#c4cacc';
    g.fillRect(56, 112, 54, 36);
    for (const x of [330, 400, 470]) {
      g.strokeStyle = '#1c1613';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, 44);
      g.stroke();
      g.fillStyle = '#ffd68a';
      g.beginPath();
      g.arc(x, 52, 10, 0, 7);
      g.fill();
    }
    person(170, 178, 1.05, '#26332c');
    table(360, 250);
    table(460, 246);
    person(395, 246, 0.82, '#d9cfc0');
    person(490, 246, 0.82, '#5a7db0');
  });
  return picture(c);
}

export async function makeShopArt() {
  shared.uSigns.value = await drawSigns();
  await rest();
  shared.uShops.value = drawShops();
}
