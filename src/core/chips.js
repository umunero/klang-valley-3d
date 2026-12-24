// How fast graphics chips are, by the name the browser gives. 1 means as fast as a middling laptop
// (Intel Iris Xe). Rough numbers are enough: pace.js finds the right settings while playing.

const CHIPS = [
  [/swiftshader|llvmpipe|softpipe|basic render|software/, 0.03],
  // computers
  [/iris.{0,5} xe|\bxe graphics/, 1], [/iris/, 0.5], [/arc.{0,6} a[357]\d\d|arc.{0,6} b\d\d\d/, 5], [/\barc\b/, 2], [/uhd graphics 7[37]0/, 0.45], [/uhd graphics/, 0.4],
  [/hd graphics (2|3|4|5\d\d\d|p?4)\d*/, 0.2], [/hd graphics/, 0.3], [/intel.{0,6} graphics/, 1.3],
  [/rtx|titan|quadro (p|r|t)[2-9]\d\d\d/, 8], [/gtx 1[06]|gtx 9[678]0(?!m)/, 4], [/gtx/, 2], [/\bmx\d\d\d/, 1.4], [/geforce (gt )?[6-9]\d\dm?x?\b|geforce gt/, 0.7], [/nvidia|geforce|quadro/, 2],
  [/radeon.{0,6} (rx|pro w?[5-7])/, 6], [/radeon.{0,6} (6[68]0m|7[468]0m|8\d0[ms]|890m)/, 2.2], [/radeon.{0,8} (hd|r[2-7]\b)/, 0.4], [/radeon r9/, 3], [/radeon|amd/, 0.9],
  [/apple m\d/, 3],
  // phones and tablets
  [/adreno.{0,6} 8\d\d/, 2], [/adreno.{0,6} x\d/, 1.8], [/adreno.{0,6} 7([45]\d)/, 1.7], [/adreno.{0,6} 73\d/, 1.2], [/adreno.{0,6} 72\d/, 0.7], [/adreno.{0,6} 71\d/, 0.4], [/adreno.{0,6} 70\d/, 0.12],
  [/adreno.{0,6} 6[89]\d/, 0.9], [/adreno.{0,6} 66\d/, 0.8], [/adreno.{0,6} 65\d/, 0.6], [/adreno.{0,6} 64\d/, 0.4], [/adreno.{0,6} 63\d/, 0.35], [/adreno.{0,6} 62\d/, 0.27], [/adreno.{0,6} 61[5-9]/, 0.19], [/adreno.{0,6} 61\d/, 0.12],
  [/adreno.{0,6} 5[34]\d/, 0.22], [/adreno/, 0.09],
  [/immortalis/, 1.4], [/mali-g(7[12]\d|9\d\d)/, 1], [/mali-g7[78]/, 0.6], [/mali-g76/, 0.45], [/mali-g7\d/, 0.3], [/mali-g6[01]\d/, 0.4], [/mali-g68/, 0.24], [/mali-g57/, 0.16], [/mali-g5\d/, 0.1], [/mali/, 0.07],
  [/xclipse 9/, 1.4], [/xclipse/, 0.35], [/powervr.{0,20} [bcd]x|powervr d/, 0.6], [/powervr/, 0.07], [/videocore|vivante|tegra/, 0.1],
];

// null when the name says nothing.
export function chipByName(name) {
  const low = name.toLowerCase().replace(/\((r|tm|c)\)/g, '').replace(/\s+/g, ' ');
  return CHIPS.find(([known]) => known.test(low))?.[1] ?? null;
}
