// Quicker ways to draw. Before every single thing three.js looks through all that may have changed since the last one. On a weak
// phone that takes longer than all the rest of a picture, and mostly nothing has changed:
// - All houses have one material, and so have the roads, the plants and many other things. What follows a thing with the same
//   surface takes the short way: only its shape and its place are new.
// - Another surface was mostly used in the picture before, too. Then only the numbers that are different now are sent. This is
//   for devices that draw no shadows, which are the weak ones.
// - The steps that turn the city into the final picture are one triangle each, see Pass in picture.js.
// Everything that is new or has changed goes the long way through three.js.

const TRIANGLES = 4, SHORT = 5123, INT = 5125, PICTURE = 3553, UNIT = 33984, FLAT = 35678, DEPTH = 35682; // numbers of WebGL
// The lists of lights that three.js keeps for all lit surfaces. It needs other programs when one gets longer or shorter.
const LIGHTS = ['sunLights', 'directionalLights', 'spotLights', 'rectAreaLights', 'pointLights', 'hemisphereLights',
  'sunLightShadows', 'directionalLightShadows', 'spotLightShadows', 'pointLightShadows', 'spotLightMap'];
const isNumber = (type) => type === 5124 || type === 5126 || (type >= 35664 && type <= 35676); // or a list or a table of numbers

// For the shapes of plain meshes whose lists stay the same ones for good. What is in the lists may change.
export function fixed(shape) {
  shape.ways = []; // how to draw it: one entry for every program that has drawn it before
  shape.addEventListener('dispose', forget);
  return shape;
}

function forget({ target: { ways } }) {
  for (const way of ways) way.gone = true;
  ways.length = 0;
}

// Teaches a renderer the quicker ways. common: values that many materials share, see shade.js. Their pictures stay in one place
// on the chip. Materials with the same `kin` are alike but for their picture (map).
// Returns the long ways, for comparing.
export function shortWay(renderer, common = {}) {
  const gl = renderer.getContext(), { info, properties, state } = renderer, { renderBufferDirect: long, render } = renderer;
  const shared = new Set(Object.values(common)), units = new Map(), sent = [], spot = { x: 0, y: 0, z: 0 };

  // What is set up on the graphics chip just now. It holds for the same camera in the same picture.
  let frame = -1, eye = null, onScreen = false, quick = false, lights = -1;
  let surface = null, shown = null, version = 0, side = 0, shaded = false, program = null, at = null;
  // What three.js believes, from the last thing that went the long way: its material, its shape and how that is set up.
  let mine = null, shape0 = null, way0 = null, list0 = null;
  let away = false, other = false; // is another shape, or are the values of another material set up instead?

  const know = (shape, program) => {
    const { ways } = shape;
    for (let i = 0; i < ways.length; i++) if (ways[i].program === program) return ways[i].version === shape.index.version ? ways[i] : null;
    return null;
  };

  // The place on the chip where a picture stays that many surfaces share. three.js takes the first places.
  const unitOf = (holder) => {
    if (!shared.has(holder)) return -1;
    if (!units.has(holder)) units.set(holder, units.size < 7 ? 15 - units.size : -1);
    return units.get(holder);
  };

  // What has to be looked at when this material comes next. Without `values` only three.js can do it.
  const planFor = (material, props, scene) => {
    const plan = { program: props.currentProgram, uniforms: props.uniforms, version: material.version, scene, fog: scene.fog, onScreen, at: null, values: null, from: [], pictures: [], sources: [], places: [], lights: null, long: null };
    const values = [];
    if (material.fog && scene.fog && !scene.fog.isFogExp2) return plan;
    if (props.needsLights) {
      plan.lights = LIGHTS.map((name) => props.uniforms[name].value);
      plan.long = plan.lights.map((list) => list.length);
    }
    for (const u of props.uniformsList ?? []) {
      const holder = props.uniforms[u.id];
      if (u.type === FLAT || u.type === DEPTH) {
        if (u.size !== undefined) return plan; // a list of pictures
        plan.pictures.push(u);
        plan.sources.push(holder);
        plan.places.push(unitOf(holder));
      } else if (u.id !== 'fogColor' && (u.seq ? u.seq.every((v) => isNumber(v.type) || v.seq?.every((w) => isNumber(w.type))) : isNumber(u.type))) {
        values.push(u);
        plan.from.push(holder);
      } else return plan;
    }
    plan.at = plan.program.getUniforms().map;
    plan.values = values;
    return plan;
  };

  const holds = (plan, props, scene, material) => plan.program === props.currentProgram && plan.uniforms === props.uniforms && plan.version === material.version
    && plan.scene === scene && plan.fog === scene.fog && plan.onScreen === onScreen;

  // Are there as many lights as when three.js has set up this material? One look for each picture is enough.
  const lit = (plan, props) => {
    if (!props.needsLights || props.lightsStateVersion === lights) return true;
    for (let i = 0; i < plan.long.length; i++) if (plan.lights[i].length !== plan.long[i]) return false;
    lights = props.lightsStateVersion;
    return true;
  };

  // Sets up a material that three.js has set up before. Returns false if that needs three.js.
  const turnTo = (plan, camera, material, thing) => {
    const { pictures, sources, places, values, from, uniforms } = plan;
    for (let i = 0; i < sources.length; i++) {
      const t = sources[i].value;
      if (!t) {
        if (pictures[i].type === DEPTH) return false;
        sent[i] = undefined; // `state` puts an empty picture there
        continue;
      }
      const { __version, __webglTexture } = properties.get(t);
      if (!__webglTexture || (!t.isRenderTargetTexture && t.version > 0 && t.version !== __version)) return false; // it has to be sent first
      sent[i] = __webglTexture;
    }
    state.useProgram(plan.program.program);
    program = plan.program;
    at = plan.at;
    for (let i = 0; i < pictures.length; i++) {
      const u = pictures[i], unit = places[i] < 0 ? u.cache[0] : places[i];
      if (u.cache[0] !== unit) gl.uniform1i(u.addr, (u.cache[0] = unit));
      state.bindTexture(PICTURE, sent[i], UNIT + unit);
    }
    at.projectionMatrix?.setValue(gl, camera.projectionMatrix);
    at.viewMatrix?.setValue(gl, camera.matrixWorldInverse);
    at.cameraPosition?.setValue(gl, spot);
    at.isOrthographic?.setValue(gl, camera.isOrthographicCamera === true);
    at.receiveShadow?.setValue(gl, thing.receiveShadow);
    if (material.fog && plan.fog && uniforms.fogDensity) uniforms.fogDensity.value = plan.fog.density;
    for (let i = 0; i < values.length; i++) values[i].setValue(gl, from[i].value);
    state.setMaterial(material, false);
    note(material, thing);
    other = true;
    return true;
  };

  const note = (material, thing) => {
    surface = shown = material;
    version = material.version;
    side = material.side;
    shaded = thing.receiveShadow;
  };

  // The next thing has a surface like the last one.
  const alike = (material, thing) => {
    if (!surface || thing.receiveShadow !== shaded || material.version !== version || material.side !== side) return false;
    if (material === surface) return true;
    if (!surface.kin || material.kin !== surface.kin || !at.map || !material.map) return false;
    return properties.get(material.map).__version === material.map.version;
  };

  // Another list than the one three.js knows of.
  const listOf = (way) => {
    if (!away) {
      away = true;
      list0 ??= gl.getParameter(gl.VERTEX_ARRAY_BINDING);
    }
    gl.bindVertexArray(way.list);
  };

  const short = (way, shape, thing, material, from, count) => {
    if (material !== shown) {
      state.bindTexture(PICTURE, properties.get(material.map).__webglTexture, UNIT + at.map.cache[0]);
      shown = material;
      other = true;
    }
    listOf(way);
    at.modelViewMatrix?.setValue(gl, thing.modelViewMatrix);
    at.normalMatrix?.setValue(gl, thing.normalMatrix);
    at.modelMatrix?.setValue(gl, thing.matrixWorld);
    if (shape.isInstancedBufferGeometry) {
      const n = Math.min(shape.instanceCount, shape._maxInstanceCount ?? Infinity);
      if (!n) return;
      gl.drawElementsInstanced(TRIANGLES, count, way.type, from * way.bytes, n);
      info.update(count, TRIANGLES, n);
    } else {
      gl.drawElements(TRIANGLES, count, way.type, from * way.bytes);
      info.update(count, TRIANGLES, 1);
    }
  };

  const whole = (camera, scene, shape, material, thing, group) => {
    // three.js believes that the last thing it has drawn itself is still set up, and so leaves out what would be the same.
    if (away && shape === shape0 && !(way0 && (way0.gone || !way0.program.usedTimes))) gl.bindVertexArray(list0);
    if (other && material === mine) state.useProgram(null);
    away = other = false;
    long(camera, scene, shape, material, thing, group);
    mine = material;
    shape0 = shape;
    way0 = list0 = surface = null;
    const { ways, index } = shape;
    if (!ways || group || material.wireframe || thing.matrixWorld.determinantAffine() < 0) return;
    const props = properties.get(material);
    if (props.needsLights) lights = props.lightsStateVersion;
    program = props.currentProgram;
    at = program.getUniforms().map;
    way0 = ways.find((w) => w.program === program);
    if (!way0) {
      const wide = index.array.BYTES_PER_ELEMENT === 4;
      way0 = { program, list: gl.getParameter(gl.VERTEX_ARRAY_BINDING), type: wide ? INT : SHORT, bytes: wide ? 4 : 2, version: 0, gone: false };
      ways.push(way0);
    }
    way0.version = index.version;
    list0 = way0.list;
    note(material, thing);
    if ((quick || scene === thing) && !(material.plan && holds(material.plan, props, scene, material))) material.plan = planFor(material, props, scene);
  };

  const begin = (camera) => {
    frame = info.render.frame;
    eye = camera;
    surface = null;
    lights = -1;
    onScreen = !renderer.getRenderTarget();
    const e = camera.matrixWorld.elements;
    [spot.x, spot.y, spot.z] = [e[12], e[13], e[14]];
  };

  renderer.renderBufferDirect = (camera, scene, shape, material, thing, group) => {
    if (frame !== info.render.frame || eye !== camera) {
      begin(camera);
      quick = !onScreen && !renderer.shadowMap.enabled && !!scene?.isScene && camera.reversedDepth === state.buffers.depth.getReversed();
    }
    const { ways } = shape;
    if (ways && !group) {
      const { start, count } = shape.drawRange, from = Math.max(0, start), n = Math.min(start + count, shape.index.count) - from;
      if (n < 0 || (!n && ways.length)) return; // no part of it can be seen
      if (!material.uniformsNeedUpdate && thing.matrixWorld.determinantAffine() > 0) {
        if (alike(material, thing)) {
          const way = know(shape, program);
          if (way) return short(way, shape, thing, material, from, n);
        }
        const { plan } = material;
        if (quick && plan?.values) {
          const props = properties.get(material);
          if (holds(plan, props, scene, material) && lit(plan, props) && (!material.map || props.uniforms.map?.value === material.map)) {
            const way = know(shape, plan.program);
            if (way && turnTo(plan, camera, material, thing)) return short(way, shape, thing, material, from, n);
          }
        }
      }
    }
    whole(camera, scene, shape, material, thing, group);
  };

  // One step of the picture, with nothing else in the scene.
  const step = (thing, camera) => {
    const { material, geometry: shape } = thing, { plan } = material;
    if (!plan?.values || material.uniformsNeedUpdate) return false;
    const props = properties.get(material), into = renderer.getRenderTarget();
    if (into && (into.samples || into.texture.generateMipmaps)) return false;
    begin(camera);
    const way = holds(plan, props, thing, material) && know(shape, plan.program);
    if (!way || !turnTo(plan, camera, material, thing)) return false;
    if (renderer.autoClear) {
      state.buffers.depth.setMask(true);
      renderer.clear(renderer.autoClearColor, renderer.autoClearDepth, renderer.autoClearStencil);
      state.buffers.depth.setMask(material.depthWrite);
    }
    listOf(way);
    if (info.autoReset) info.reset();
    info.render.frame++;
    gl.drawElements(TRIANGLES, shape.index.count, way.type, 0);
    info.update(shape.index.count, TRIANGLES, 1);
    return true;
  };

  renderer.render = (scene, camera) => {
    if (!scene.isMesh || !step(scene, camera)) render.call(renderer, scene, camera);
  };
  return { renderBufferDirect: long, render };
}
