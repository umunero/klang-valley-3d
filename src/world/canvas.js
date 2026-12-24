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

// Brushes that leave the graphics chip alone. Without this wish a browser lets the chip paint, also for a helper in the
// background, in one queue with the pictures of the city. For the ground of a new place they had to wait for up to 0.4 seconds.
export const brushFor = (canvas, more) => canvas.getContext('2d', { willReadFrequently: true, ...more });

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
  return from instanceof Blob ? imageOf(from) : from;
}

async function imageOf(file) {
  const image = new Image();
  image.src = URL.createObjectURL(file);
  await image.decode();
  URL.revokeObjectURL(image.src);
  return image;
}

// For a file whose fourth number says something of its own and must not be mixed into the colours. A browser
// that knows this wish asks for it; the others read the file the old way, while the page waits.
export async function exactBitmapOf(file) {
  let known = false;
  const wish = {
    colorSpaceConversion: 'none',
    get premultiplyAlpha() {
      known = true;
      return 'none';
    },
  };
  const image = globalThis.createImageBitmap ? await createImageBitmap(file, wish).catch(() => null) : null;
  if (known && image) return image;
  image?.close();
  return imageOf(file);
}
