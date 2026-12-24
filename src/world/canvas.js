// Canvases to paint on, both on the page and in the background.

// Can this browser paint in the background? iPhones can since iOS 16.4.
let able;
export const paintsBehind = () => (able ??= (() => {
  try {
    return !!new OffscreenCanvas(1, 1).getContext('2d');
  } catch {
    return false;
  }
})());

export function newCanvas(w, h = w) {
  if (paintsBehind()) return new OffscreenCanvas(w, h);
  return Object.assign(document.createElement('canvas'), { width: w, height: h });
}

// The finished picture, as cheap as possible to hand over.
export const pictureOf = (canvas) => (canvas.transferToImageBitmap ? canvas.transferToImageBitmap() : canvas);

// A picture that draws fast, from a canvas or a file. Safari before 15 has no createImageBitmap.
// wide: make it that many dots wide while the file is read, where the browser can do that.
export async function bitmapOf(from, wide = 0) {
  if (globalThis.createImageBitmap) {
    if (wide) {
      try {
        return await createImageBitmap(from, { resizeWidth: wide, resizeQuality: 'medium' });
      } catch {
        // then in its own size
      }
    }
    return createImageBitmap(from);
  }
  if (!(from instanceof Blob)) return from;
  const image = new Image();
  image.src = URL.createObjectURL(from);
  await image.decode();
  URL.revokeObjectURL(image.src);
  return image;
}
