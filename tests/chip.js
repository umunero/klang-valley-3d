// A pretended graphics chip, for shortway.test.js: the real three.js runs on it. It draws nothing, but it remembers what is set
// up whenever something is drawn: the program with all its values and pictures, the lists of the shape with what is in them, and
// every switch. Whoever uses something that has been deleted gets a line in `faults`. `gone`: how many of what have been deleted.

const NUMBERS = {
  LINES: 1, TRIANGLES: 4, UNSIGNED_SHORT: 5123, UNSIGNED_INT: 5125, FLOAT: 5126, TEXTURE_2D: 3553, TEXTURE0: 33984, // shortway.js and three.js know these by heart
  SAMPLER_2D: 35678, SAMPLER_2D_SHADOW: 35682, COLOR_BUFFER_BIT: 16384, DEPTH_BUFFER_BIT: 256, STENCIL_BUFFER_BIT: 1024, NO_ERROR: 0, NONE: 0,
};
const TYPES = {
  float: 5126, vec2: 35664, vec3: 35665, vec4: 35666, int: 5124, uint: 5125, bool: 35670, ivec2: 35667, ivec3: 35668, ivec4: 35669, mat2: 35674, mat3: 35675, mat4: 35676,
  sampler2D: 35678, samplerCube: 35680, sampler2DShadow: 35682, sampler3D: 35679, sampler2DArray: 36289,
};

// The lines of a program that count, after its #if and #define.
function active(text) {
  const known = new Map(), out = [], open = []; // open: for every #if [does it count, has one of its parts counted]
  const counts = () => open.every(([on]) => on);
  const test = (code) => {
    let s = code.replace(/\/\/.*$/, '').replace(/defined\s*\(\s*(\w+)\s*\)|defined\s+(\w+)/g, (_, a, b) => (known.has(a ?? b) ? 1 : 0));
    for (let i = 0; i < 4; i++) s = s.replace(/\b[A-Za-z_]\w*\b/g, (n) => known.get(n) || 0);
    return !!Function(`return (${s})`)();
  };
  for (const line of text.replace(/\/\*[\s\S]*?\*\//g, '').split('\n')) {
    const [, word, rest = ''] = /^\s*#\s*(\w+)\s*(.*)$/.exec(line) ?? [];
    if (word === 'if' || word === 'ifdef' || word === 'ifndef') {
      const on = counts() && (word === 'if' ? test(rest) : known.has(rest.trim()) === (word === 'ifdef'));
      open.push([on, on]);
    } else if (word === 'elif' || word === 'else') {
      const last = open.pop(), on = counts() && !last[1] && (word === 'else' || test(rest));
      open.push([on, on || last[1]]);
    } else if (word === 'endif') open.pop();
    else if (counts() && word === 'define') {
      const [, name, value] = /^(\w+)\s*(.*)$/.exec(rest);
      known.set(name, value.trim());
    } else if (counts() && word === 'undef') known.delete(rest.trim());
    else if (counts() && !word) out.push(line.replace(/\/\/.*$/, ''));
  }
  return { code: out.join('\n'), known };
}

// What the outside can hand to a program: { name, type, size }.
function wanted({ shaders }) {
  const out = new Map();
  for (const { text } of shaders) {
    const { code, known } = active(text), parts = new Map();
    for (const [, name, inner] of code.matchAll(/struct\s+(\w+)\s*{([^}]*)}/g)) parts.set(name, [...inner.matchAll(/(\w+)\s+(\w+)\s*;/g)].map((m) => [m[1], m[2]]));
    const put = (type, name, size) => {
      if (parts.has(type)) for (let i = 0; i < Math.max(1, size); i++) for (const [t, n] of parts.get(type)) put(t, `${name}${size ? `[${i}]` : ''}.${n}`, 0);
      else if (TYPES[type]) out.set(name, { name: size ? `${name}[0]` : name, type: TYPES[type], size: size || 1 });
    };
    for (const [, type, names] of code.matchAll(/uniform\s+(?:(?:lowp|mediump|highp)\s+)?(\w+)\s+([^;]+);/g)) {
      for (const one of names.split(',')) {
        const [, name, size] = /^\s*(\w+)\s*(?:\[\s*(\w+)\s*\])?/.exec(one);
        put(type, name, size ? +(known.get(size) ?? size) : 0);
      }
    }
  }
  return [...out.values()];
}

// A short name for what is in a list.
function sum(data) {
  let h = 0x811c9dc5;
  for (const v of new Uint8Array(data.buffer, data.byteOffset, data.byteLength)) h = Math.imul(h ^ v, 0x01000193);
  return (h >>> 0).toString(36);
}

export function chip() {
  const numbers = new Map(Object.entries(NUMBERS)), names = new Map(), counts = {}, gone = {}, drawn = [], faults = [];
  let next = 1e6;
  const number = (name) => {
    if (!numbers.has(name)) numbers.set(name, ++next);
    names.set(numbers.get(name), name);
    return numbers.get(name);
  };
  const make = (kind) => ({ kind, id: (counts[kind] = (counts[kind] ?? 0) + 1) }), nameOf = (o) => (o ? `${o.kind} ${o.id}` : 'none');
  const full = (o) => (o ? `${nameOf(o)} with ${o.holds ?? 'nothing'}` : 'none'); // and what is in it
  const alive = (o) => { if (o?.gone) faults.push(`${nameOf(o)} is used, but it has been deleted`); return o; };
  const remove = (o) => {
    if (!o || o.gone) return;
    o.gone = true;
    gone[o.kind] = (gone[o.kind] ?? 0) + 1;
  };
  const base = { ...make('list'), points: new Map(), index: null };
  const now = { program: null, list: base, array: null, unit: 0, pictures: new Map(), on: new Set(), rest: new Map() };

  // Everything that has to do with what is drawn next, in words.
  const setup = () => {
    const { program, list } = now, values = {};
    for (const { name, type } of program.wants) {
      const v = program.values.get(name);
      if (type === TYPES.sampler2D || type === TYPES.sampler2DShadow) values[name] = full(now.pictures.get((v ?? 0) + number('TEXTURE0')));
      else values[name] = v;
    }
    const points = [...list.points].filter(([, p]) => p.on).sort(([a], [b]) => a - b).map(([i, p]) => `${i}: ${p.from?.holds} ${p.at} by ${p.each ?? 0}`);
    return { program: nameOf(program), values, points, index: list.index?.holds, on: [...now.on].sort(), rest: Object.fromEntries([...now.rest].sort()) };
  };
  const draw = (what) => (...args) => {
    if (!now.program) faults.push('nothing to draw with');
    else drawn.push({ what, args, ...setup() });
  };
  const buffer = (target) => ({ ELEMENT_ARRAY_BUFFER: now.list.index, ARRAY_BUFFER: now.array })[names.get(target)], picture = () => now.pictures.get(now.unit);
  const point = (i) => { if (!now.list.points.has(i)) now.list.points.set(i, {}); return now.list.points.get(i); };

  const gl = {
    canvas: null, drawingBufferWidth: 800, drawingBufferHeight: 600, drawingBufferColorSpace: 'srgb', unpackColorSpace: 'srgb',
    getContextAttributes: () => ({ alpha: false, depth: false, stencil: false, antialias: false, premultipliedAlpha: true }),
    getExtension: (name) => (name === 'EXT_clip_control' ? { LOWER_LEFT_EXT: 'low', ZERO_TO_ONE_EXT: 'from 0', NEGATIVE_ONE_TO_ONE_EXT: 'from -1', clipControlEXT: (...how) => void now.rest.set('clip', how.join(' ')) } : null),
    getShaderPrecisionFormat: () => ({ rangeMin: 127, rangeMax: 127, precision: 23 }),
    getParameter(p) {
      const name = names.get(p);
      if (name === 'VERTEX_ARRAY_BINDING') return now.list === base ? null : now.list;
      if (name === 'VERSION') return 'WebGL 2.0';
      if (name === 'SCISSOR_BOX' || name === 'VIEWPORT') return new Int32Array(4);
      return name?.startsWith('MAX_') ? (/SIZE/.test(name) ? 4096 : name === 'MAX_SAMPLES' ? 4 : 16) : 0;
    },
    checkFramebufferStatus: () => number('FRAMEBUFFER_COMPLETE'),
    getError: () => 0,
    isContextLost: () => false,
    createShader: (type) => ({ ...make('shader'), type }),
    shaderSource: (s, text) => void (s.text = text),
    getShaderSource: (s) => s.text,
    getShaderParameter: () => true,
    getShaderInfoLog: () => '',
    getProgramInfoLog: () => '',
    createProgram: () => ({ ...make('program'), shaders: [], values: new Map(), wants: [], places: new Map() }),
    attachShader: (p, s) => void p.shaders.push(s),
    linkProgram: (p) => void (p.wants = wanted(p)),
    getProgramParameter: (p, what) => ({ ACTIVE_UNIFORMS: p.wants.length, ACTIVE_ATTRIBUTES: attributesOf(p).length })[names.get(what)] ?? true,
    getActiveUniform: (p, i) => p.wants[i],
    getUniformLocation(p, name) {
      if (!p.places.has(name)) p.places.set(name, { p, name });
      return p.places.get(name);
    },
    getUniformBlockIndex: () => 0xffffffff,
    getActiveAttrib: (p, i) => ({ name: attributesOf(p)[i], type: TYPES.vec4, size: 1 }),
    getAttribLocation: (p, name) => attributesOf(p).indexOf(name),
    useProgram: (p) => void (now.program = alive(p)),
    createVertexArray: () => ({ ...make('list'), points: new Map(), index: null }),
    bindVertexArray: (v) => void (now.list = alive(v) ?? base),
    bindBuffer(target, b) {
      if (names.get(target) === 'ELEMENT_ARRAY_BUFFER') now.list.index = alive(b);
      else if (names.get(target) === 'ARRAY_BUFFER') now.array = alive(b);
    },
    bufferData(target, data) {
      const b = buffer(target);
      if (b) b.holds = sum((b.data = data.slice()));
    },
    bufferSubData(target, at, data, from = 0, n = data.length - from) {
      const b = buffer(target);
      b.data.set(data.subarray(from, from + n), at / data.BYTES_PER_ELEMENT);
      b.holds = sum(b.data);
    },
    enableVertexAttribArray: (i) => void (point(i).on = true),
    disableVertexAttribArray: (i) => void (point(i).on = false),
    vertexAttribPointer: (i, ...how) => void (Object.assign(point(i), { from: now.array, at: how.map((h) => names.get(h) ?? h).join(' ') })),
    vertexAttribDivisor: (i, each) => void (point(i).each = each),
    activeTexture: (unit) => void (now.unit = unit),
    bindTexture: (target, t) => void now.pictures.set(now.unit, alive(t)),
    texSubImage2D: (...args) => void (picture().holds = sum(args.at(-1))),
    generateMipmap: () => void drawn.push({ what: 'smaller pictures', of: nameOf(picture()) }),
    blitFramebuffer: () => void drawn.push({ what: 'copy', into: now.rest.get('into') }),
    deleteVertexArray(v) {
      remove(v);
      if (now.list === v) now.list = base;
    },
    deleteTexture(t) {
      remove(t);
      for (const [unit, other] of now.pictures) if (other === t) now.pictures.set(unit, null);
    },
    enable: (what) => void now.on.add(names.get(what)),
    disable: (what) => void now.on.delete(names.get(what)),
    drawElements: draw('shape'),
    drawElementsInstanced: draw('shapes'),
    drawArrays: draw('points'),
    drawArraysInstanced: draw('many points'),
    clear: (mask) => void drawn.push({ what: 'clear', mask, rest: ['into', 'colorMask', 'depthMask', 'clearColor', 'clearDepth', 'scissor'].map((name) => now.rest.get(name)) }),
  };
  gl.vertexAttribIPointer = gl.vertexAttribPointer;
  const attributesOf = (p) => (p.takes ??= [...new Set(p.shaders.flatMap(({ text, type }) => (type === number('VERTEX_SHADER') ? [...active(text).code.matchAll(/\b(?:in|attribute)\s+(?:(?:lowp|mediump|highp)\s+)?\w+\s+(\w+)\s*;/g)].map((m) => m[1]) : [])))]);
  // Switches with values of their own.
  for (const name of ['blendFunc', 'blendFuncSeparate', 'blendEquation', 'blendEquationSeparate', 'blendColor', 'depthFunc', 'depthMask', 'colorMask', 'cullFace', 'frontFace', 'polygonOffset', 'viewport',
    'scissor', 'clearColor', 'clearDepth']) gl[name] = (...args) => void now.rest.set(name, args.map((a) => names.get(a) ?? a).join(' '));
  gl.bindFramebuffer = (target, f) => void now.rest.set('into', nameOf(f));

  const proxy = new Proxy(gl, {
    get(o, name) {
      if (name in o || typeof name !== 'string') return o[name];
      if (/^[A-Z][A-Z0-9_]*$/.test(name)) return number(name);
      if (/^uniform\d|^uniformMatrix/.test(name)) return (o[name] = (place, ...args) => {
        if (!place) return;
        if (place.p !== now.program) faults.push(`${place.name} is a value of ${nameOf(place.p)}, but ${nameOf(now.program)} is set up`);
        const v = args.at(-1);
        place.p.values.set(place.name, typeof v === 'object' ? [...v].join(' ') : args.length > 1 ? args.join(' ') : v);
      });
      if (/^create/.test(name)) return (o[name] = () => make(name.slice(6).toLowerCase()));
      if (/^delete/.test(name)) return (o[name] = remove);
      return (o[name] = () => {}); // the rest changes nothing that a drawing would show
    },
  });
  gl.canvas = { width: 800, height: 600, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => proxy };
  return { gl: proxy, canvas: gl.canvas, drawn, faults, gone };
}
