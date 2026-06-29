// Resolution of the downscale step. The source album art is squashed down to
// this many blocks per side, which is what gives the pixelated look. Medium-res
// so individual songs stay recognisable while still reading as "pixel art".
const PIXEL_BLOCKS = 48;

// Size of the crisp upscaled output (in pixels). Drawing the tiny downscaled
// image back up with smoothing disabled bakes the chunky pixels into the PNG so
// the PDF renderer doesn't blur them away when it scales the tile.
const OUTPUT_SIZE = 600;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    // Spotify's image CDN serves CORS headers; this lets us read the pixels
    // back out of the canvas without tainting it.
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
    img.src = url;
  });
}

/**
 * Fetches an image and returns a medium-res pixelated PNG data URL of it,
 * cropped to a centered square so it tiles nicely as a tile background.
 */
export async function createPixelatedDataUrl(url: string): Promise<string> {
  const img = await loadImage(url);

  // Center-crop the source to a square so non-square art isn't distorted.
  const side = Math.min(img.width, img.height);
  const sx = (img.width - side) / 2;
  const sy = (img.height - side) / 2;

  // Downscale into a small canvas to create the blocky pixels.
  const small = document.createElement('canvas');
  small.width = PIXEL_BLOCKS;
  small.height = PIXEL_BLOCKS;
  const smallCtx = small.getContext('2d');
  if (!smallCtx) {
    throw new Error('Could not get 2D context for pixelation');
  }
  smallCtx.drawImage(img, sx, sy, side, side, 0, 0, PIXEL_BLOCKS, PIXEL_BLOCKS);

  // Upscale with smoothing off so the blocks stay crisp in the final image.
  const out = document.createElement('canvas');
  out.width = OUTPUT_SIZE;
  out.height = OUTPUT_SIZE;
  const outCtx = out.getContext('2d');
  if (!outCtx) {
    throw new Error('Could not get 2D context for upscaling');
  }
  outCtx.imageSmoothingEnabled = false;
  outCtx.drawImage(small, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

  return out.toDataURL('image/png');
}
