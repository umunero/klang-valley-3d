// Names of graphics chips as browsers really give them, and the level each of them gets.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chipByName } from '../src/core/chips.js';

const NAMES = [
  ['ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)', 1],
  ['ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00003EA0) Direct3D11 vs_5_0 ps_5_0, D3D11)', 0.4],
  ['ANGLE (Intel, Intel(R) UHD Graphics (0x000046A8) Direct3D11 vs_5_0 ps_5_0, D3D11)', 0.4],
  ['ANGLE (Intel, Intel(R) HD Graphics 520 (0x00001916) Direct3D11 vs_5_0 ps_5_0, D3D11)', 0.3],
  ['ANGLE (Intel, Intel(R) HD Graphics 4000 (0x00000166) Direct3D11 vs_5_0 ps_5_0, D3D11)', 0.2],
  ['Intel(R) HD Graphics 400, or similar', 0.2],
  ['Mesa Intel(R) Xe Graphics (TGL GT2)', 1],
  ['ANGLE (Intel, Intel(R) Arc(TM) A750 Graphics (0x000056A1) Direct3D11 vs_5_0 ps_5_0, D3D11)', 5],
  ['ANGLE (Intel, Intel(R) Arc(TM) Graphics (0x00007D55) Direct3D11 vs_5_0 ps_5_0, D3D11)', 2],
  ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Laptop GPU (0x00002520) Direct3D11 vs_5_0 ps_5_0, D3D11)', 8],
  ['ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 (0x00001F82) Direct3D11 vs_5_0 ps_5_0, D3D11)', 4],
  ['NVIDIA GeForce GTX 980, or similar', 4],
  ['ANGLE (NVIDIA, NVIDIA GeForce MX450 (0x00001F97) Direct3D11 vs_5_0 ps_5_0, D3D11)', 1.4],
  ['ANGLE (NVIDIA, NVIDIA GeForce 940MX (0x0000134D) Direct3D11 vs_5_0 ps_5_0, D3D11)', 0.7],
  ['ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)', 0.9],
  ['ANGLE (AMD, AMD Radeon RX 6600 XT (0x000073FF) Direct3D11 vs_5_0 ps_5_0, D3D11)', 6],
  ['ANGLE (AMD, AMD Radeon 780M Graphics (0x000015BF) Direct3D11 vs_5_0 ps_5_0, D3D11)', 2.2],
  ['Radeon R9 200 Series, or similar', 3],
  ['ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)', 3],
  ['Apple GPU', null],
  ['Adreno (TM) 830', 2], ['Adreno (TM) 740', 1.7], ['Adreno (TM) 730', 1.2], ['Adreno (TM) 710', 0.4], ['Adreno (TM) 660', 0.8], ['Adreno (TM) 650', 0.6], ['Adreno (TM) 619', 0.19], ['Adreno (TM) 610', 0.12], ['Adreno (TM) 506', 0.09],
  ['ANGLE (Qualcomm, Adreno (TM) 740, OpenGL ES 3.2)', 1.7],
  ['Mali-G715-Immortalis MC11', 1.4], ['Mali-G710', 1], ['Mali-G78', 0.6], ['Mali-G77 MC9', 0.6], ['Mali-G57 MC2', 0.16], ['Mali-G52 MC2', 0.1], ['Mali-G610 MC6', 0.4], ['Mali-T830', 0.07],
  ['ANGLE (Samsung Xclipse 940) on Vulkan 1.3.279', 1.4], ['Xclipse 530', 0.35], ['PowerVR Rogue GE8320', 0.07],
  ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', 0.03],
  ['Microsoft Basic Render Driver', 0.03],
];

test('names of graphics chips', () => {
  for (const [name, speed] of NAMES) assert.equal(chipByName(name), speed, name);
});
