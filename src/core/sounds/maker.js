// Works out the sounds of made.js in the background. Gets the sample rate, answers with one message
// per sound: each buffer as { parts: [numbers of each channel] }.

import '../old.js';
import { MADE, change } from './made.js';

self.onmessage = ({ data: sampleRate }) => {
  const ctx = {
    sampleRate,
    createBuffer(channels, length) {
      const parts = Array.from({ length: channels }, () => new Float32Array(length));
      return { parts, getChannelData: (c) => parts[c] };
    },
  };
  for (const [name, make] of Object.entries(MADE)) {
    const give = [];
    const sound = change(make(ctx), (v) => {
      if (!v.parts) return undefined;
      give.push(...v.parts.map((p) => p.buffer));
      return { parts: v.parts };
    });
    self.postMessage({ name, sound }, give);
  }
  self.postMessage({ done: true });
};
