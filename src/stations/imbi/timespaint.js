// The names and pictures of Berjaya Times Square. Everything is painted by us; no logos, no shop names.
// BOARDS go into the first sheet of the station, PICTURES into the second (see src/stations/README.md). All names begin with `times`.

// The names of the building itself, in plain letters: the mall over its main entrance, and the hotel on the north end of the West Wing.
export const BOARDS = {
  timesName: { text: 'BERJAYA TIMES SQUARE', ink: '#f2e4c6', back: '#3a2820', w: 508, h: 56, weight: 700 },
  timesHotel: { text: 'BERJAYA TIMES SQUARE HOTEL', ink: '#34261d', back: '#d8c3a2', w: 508, h: 40, weight: 700 },
};

const dot = (g, x, y, r, color) => {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};

// The lobby behind the glass of the main entrance: a warm ceiling with round lights, a pale polished floor with their reflections,
// dark columns, two escalators and the edge of a gallery. Nothing on it can be read.
function lobby(g, w, h) {
  const wall = g.createLinearGradient(0, 0, 0, h);
  wall.addColorStop(0, '#f3dcae');
  wall.addColorStop(0.55, '#e6c995');
  wall.addColorStop(1, '#cfae80');
  g.fillStyle = wall;
  g.fillRect(0, 0, w, h);
  // The ceiling and its lights.
  g.fillStyle = '#7a5a40';
  g.fillRect(0, 0, w, h * 0.14);
  for (let i = 0; i < 9; i++) {
    const x = w * (0.06 + i * 0.111);
    dot(g, x, h * 0.075, w * 0.026, 'rgba(255,240,200,0.45)');
    dot(g, x, h * 0.075, w * 0.014, '#fff8e2');
  }
  // The gallery: a band with a rail, half way up.
  g.fillStyle = '#a98562';
  g.fillRect(0, h * 0.37, w, h * 0.045);
  g.fillStyle = 'rgba(60,40,28,0.55)';
  g.fillRect(0, h * 0.33, w, 2);
  for (let i = 0; i < 40; i++) g.fillRect(w * (i / 40), h * 0.33, 1, h * 0.04);
  // Two escalators, leaning in the middle.
  for (const [x0, k] of [[0.22, 1], [0.58, -1]]) {
    g.fillStyle = 'rgba(70,55,45,0.85)';
    g.beginPath();
    g.moveTo(w * x0, h * 0.82);
    g.lineTo(w * (x0 + 0.1), h * 0.82);
    g.lineTo(w * (x0 + 0.1 + k * 0.12), h * 0.42);
    g.lineTo(w * (x0 + k * 0.12), h * 0.42);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(255,248,225,0.6)';
    g.beginPath();
    g.moveTo(w * (x0 + 0.012), h * 0.8);
    g.lineTo(w * (x0 + 0.088), h * 0.8);
    g.lineTo(w * (x0 + 0.088 + k * 0.12), h * 0.45);
    g.lineTo(w * (x0 + 0.012 + k * 0.12), h * 0.45);
    g.closePath();
    g.fill();
  }
  // Columns.
  for (const x of [0.05, 0.4, 0.5, 0.95]) {
    g.fillStyle = '#5b402f';
    g.fillRect(w * (x - 0.018), h * 0.14, w * 0.036, h * 0.7);
    g.fillStyle = 'rgba(255,230,190,0.3)';
    g.fillRect(w * (x - 0.012), h * 0.14, w * 0.008, h * 0.7);
  }
  // The floor, and the lights in it.
  const floor = g.createLinearGradient(0, h * 0.82, 0, h);
  floor.addColorStop(0, '#e2d3b4');
  floor.addColorStop(1, '#b9a583');
  g.fillStyle = floor;
  g.fillRect(0, h * 0.82, w, h * 0.18);
  for (let i = 0; i < 9; i++) {
    const x = w * (0.06 + i * 0.111), s = g.createLinearGradient(0, h * 0.82, 0, h);
    s.addColorStop(0, 'rgba(255,248,220,0.5)');
    s.addColorStop(1, 'rgba(255,248,220,0)');
    g.fillStyle = s;
    g.fillRect(x - w * 0.012, h * 0.82, w * 0.024, h * 0.18);
  }
  // The frame of the glass: dark mullions and a bar at the top.
  g.fillStyle = '#21262b';
  for (let i = 0; i <= 4; i++) g.fillRect(Math.min(w - 4, Math.max(0, w * (i / 4) - 2)), 0, 4, h);
  g.fillRect(0, h * 0.2, w, 3);
  g.fillRect(0, 0, w, 3);
  g.fillRect(0, h - 3, w, 3);
}

// What the big screen shows: soft shapes of colour, no words and no advert.
function show(g, w, h) {
  const back = g.createLinearGradient(0, 0, w, h);
  back.addColorStop(0, '#173a6b');
  back.addColorStop(0.5, '#7a2f7c');
  back.addColorStop(1, '#d8743a');
  g.fillStyle = back;
  g.fillRect(0, 0, w, h);
  for (const [x, y, r, color] of [[0.22, 0.6, 0.3, 'rgba(255,214,90,0.8)'], [0.58, 0.3, 0.2, 'rgba(90,220,230,0.7)'], [0.8, 0.72, 0.36, 'rgba(255,120,150,0.55)']]) dot(g, w * x, h * y, h * r, color);
}

export const PICTURES = {
  timesLobby: { w: 256, h: 208, paint: lobby },
  timesScreen: { w: 256, h: 144, paint: show },
};
