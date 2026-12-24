// Everything in an answer of a background helper that can be handed over to the page without copying.
export function partsOf(v, parts = []) {
  if (!v || typeof v !== 'object') return parts;
  if (typeof ImageBitmap !== 'undefined' && v instanceof ImageBitmap) parts.push(v);
  else if (ArrayBuffer.isView(v)) {
    if (!parts.includes(v.buffer)) parts.push(v.buffer);
  } else for (const k in v) partsOf(v[k], parts);
  return parts;
}
