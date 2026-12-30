// What the graphics chip gets to read for a material, and which surfaces of KIND in src/world/build.js are in it: for the tests of the programs.

import { ShaderLib } from 'three';
import { KIND } from '../src/world/build.js';

const { vertexShader, fragmentShader } = ShaderLib.lambert;
const NAMES = Object.fromEntries(Object.entries(KIND).map(([name, kind]) => [kind, name]));

// Plain things need no code of their own, and those from 20 to 99 are painted by the things that have them. All others stand in materials.js.
export const SHARED = Object.keys(KIND).filter((name) => KIND[name] > KIND.plain && (KIND[name] < KIND.jet || KIND[name] > 99));

// The code for every dot, before three.js puts its own pieces in.
export function codeOf(material) {
  const program = { uniforms: {}, vertexShader, fragmentShader };
  material.onBeforeCompile(program);
  return program.fragmentShader;
}

// The surfaces that the program of a material holds.
export const holds = (material) => [...codeOf(material).matchAll(/^#define HAS_(\w+)$/gm)].map(([, name]) => name.toLowerCase()).filter((name) => SHARED.includes(name)).sort();

// Those that things have, from their `info`: four numbers for each corner, the first says the surface.
export function used(...infos) {
  const all = new Set();
  for (const info of infos) for (let i = 0; i < info.length; i += 4) all.add(NAMES[info[i] % 128]);
  return SHARED.filter((name) => all.has(name)).sort();
}
