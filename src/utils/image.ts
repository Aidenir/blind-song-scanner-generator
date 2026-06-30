import QRCode from 'qrcode';

// Arcade-style treatment knobs for the album-art tile background. Tweak these
// to make the effect louder or more subtle.
const OUTPUT_SIZE = 600; // render the tile art at a fixed, crisp resolution
const SATURATE = 1.8; // >1 punches up the colours
const CONTRAST = 1.35; // >1 deepens the shadows/highlights
const POSTERIZE_LEVELS = 4; // colour bands per channel; lower = more graphic
const VIGNETTE_OPACITY = 0.8; // darkness at the very edge of the tile
const SCANLINE_COUNT = 48; // number of CRT scanlines across the tile
const SCANLINE_OPACITY = 0.3; // darkness of each scanline
const JPEG_QUALITY = 0.82; // album-art tile encoding quality (0-1)
const BLURRED_JPEG_QUALITY = 0.6; // blurred backdrop quality — blur hides artifacts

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

// Collapse each colour channel into a handful of flat bands so the photo reads
// as a graphic poster rather than a photograph.
function posterize(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  const image = ctx.getImageData(0, 0, width, height);
  const data = image.data;
  const step = 255 / (POSTERIZE_LEVELS - 1);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.round(Math.round(data[i] / step) * step);
    data[i + 1] = Math.round(Math.round(data[i + 1] / step) * step);
    data[i + 2] = Math.round(Math.round(data[i + 2] / step) * step);
  }
  ctx.putImageData(image, 0, 0);
}

export interface RasterImage {
  dataUrl: string;
  width: number;
  height: number;
}

// Rasterises an image URL (e.g. an SVG asset) to a crisp PNG data URL so it can
// be embedded in the PDF, preserving its aspect ratio.
export async function rasterizeToPng(
  url: string,
  scale = 4,
): Promise<RasterImage> {
  const img = await loadImage(url);
  const width = (img.naturalWidth || 300) * scale;
  const height = (img.naturalHeight || 300) * scale;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not get 2D context for rasterizing');
  }
  ctx.drawImage(img, 0, 0, width, height);

  return { dataUrl: canvas.toDataURL('image/png'), width, height };
}

/**
 * Fetches an image and returns a PNG data URL of it, center-cropped to the given
 * aspect ratio (width / height, default square) and given an arcade-style
 * treatment (posterised, punchy colours, a vignette and CRT scanlines) so it
 * reads as a game tile rather than a plain photo.
 */
export async function createAlbumArtDataUrl(
  url: string,
  aspect = 1,
): Promise<string> {
  const img = await loadImage(url);

  const outW = OUTPUT_SIZE;
  const outH = Math.round(OUTPUT_SIZE / aspect);

  // Center-crop the source to the target aspect ratio.
  const srcAspect = img.width / img.height;
  let cropW: number;
  let cropH: number;
  if (srcAspect > aspect) {
    cropH = img.height;
    cropW = img.height * aspect;
  } else {
    cropW = img.width;
    cropH = img.width / aspect;
  }
  const sx = (img.width - cropW) / 2;
  const sy = (img.height - cropH) / 2;

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d');
  if (!ctx) {
    throw new Error('Could not get 2D context for album art');
  }

  // Punch up the colours as the art is drawn into the output canvas.
  ctx.filter = `saturate(${SATURATE}) contrast(${CONTRAST})`;
  ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, outW, outH);
  ctx.filter = 'none';

  // Flatten into colour bands for the poster/arcade look.
  posterize(ctx, outW, outH);

  // Vignette: darken towards the edges for depth.
  const radius = Math.max(outW, outH);
  const vignette = ctx.createRadialGradient(
    outW / 2,
    outH / 2,
    radius * 0.2,
    outW / 2,
    outH / 2,
    radius * 0.72,
  );
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, `rgba(0, 0, 0, ${VIGNETTE_OPACITY})`);
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, outW, outH);

  // CRT scanlines: dark bars covering the bottom half of each period, sized so
  // they stay visible even when the tile is scaled down.
  const period = OUTPUT_SIZE / SCANLINE_COUNT;
  const lineHeight = Math.max(1, Math.round(period / 2));
  ctx.fillStyle = `rgba(0, 0, 0, ${SCANLINE_OPACITY})`;
  for (let lineY = 0; lineY < outH; lineY += period) {
    ctx.fillRect(0, Math.round(lineY), outW, lineHeight);
  }

  // JPEG rather than PNG: this is a photo (gradients, scanlines), so JPEG is
  // far smaller and keeps the printed PDF a sensible size.
  return out.toDataURL('image/jpeg', JPEG_QUALITY);
}

/**
 * Fetches an image and returns a heavily blurred PNG data URL of it,
 * center-cropped to the given aspect ratio. Used as a soft backdrop behind the
 * QR codes so a deck reads as belonging to one playlist.
 */
export async function createBlurredArtDataUrl(
  url: string,
  aspect = 1,
  blurPx = 5,
): Promise<string> {
  const img = await loadImage(url);

  const outW = OUTPUT_SIZE;
  const outH = Math.round(OUTPUT_SIZE / aspect);

  const srcAspect = img.width / img.height;
  let cropW: number;
  let cropH: number;
  if (srcAspect > aspect) {
    cropH = img.height;
    cropW = img.height * aspect;
  } else {
    cropW = img.width;
    cropH = img.width / aspect;
  }
  const sx = (img.width - cropW) / 2;
  const sy = (img.height - cropH) / 2;

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d');
  if (!ctx) {
    throw new Error('Could not get 2D context for blurred art');
  }

  // Overscan so the blur isn't faded along the canvas edges.
  const o = blurPx * 2;
  ctx.filter = `blur(${blurPx}px) saturate(1.1)`;
  ctx.drawImage(img, sx, sy, cropW, cropH, -o, -o, outW + 2 * o, outH + 2 * o);
  ctx.filter = 'none';

  // A heavily blurred image is extremely compressible, so a lower JPEG quality
  // is visually indistinguishable here and keeps the file tiny.
  return out.toDataURL('image/jpeg', BLURRED_JPEG_QUALITY);
}

// Disco gradient applied to the QR modules: dark, saturated jewel tones so the
// code stays high-contrast against white and reliably scannable.
const QR_GRADIENT: [number, string][] = [
  [0, '#4311a8'], // deep violet
  [0.5, '#9d18a6'], // purple-magenta
  [1, '#c01477'], // hot pink
];

// Traces a rounded-rectangle path with arcTo so we don't depend on
// ctx.roundRect, which is missing on older mobile browsers (pre-Safari 15.4).
function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * Renders a QR code in a rounded "dots" style — data modules as circles and the
 * three finder patterns as rounded squares — filled with a diagonal disco
 * gradient on a transparent background (the quiet zone shows what's behind it).
 * The gradient colours stay dark enough, and the finder patterns solid enough,
 * to keep the code scannable.
 */
export async function createFunkyQrDataUrl(
  text: string,
  size = 512,
  stops: [number, string][] = QR_GRADIENT,
): Promise<string> {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const count = qr.modules.size;
  const margin = 4; // quiet zone, in modules
  const total = count + margin * 2;
  const cell = Math.max(1, Math.floor(size / total));
  const dim = cell * total;
  const off = margin * cell;

  const canvas = document.createElement('canvas');
  canvas.width = dim;
  canvas.height = dim;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not get 2D context for QR');
  }

  // The three finder patterns (top-left, top-right, bottom-left) get drawn as
  // crisp rounded squares; everything else becomes a dot.
  const finders: [number, number][] = [
    [0, 0],
    [0, count - 7],
    [count - 7, 0],
  ];
  const inFinder = (r: number, c: number) =>
    finders.some(([fr, fc]) => r >= fr && r < fr + 7 && c >= fc && c < fc + 7);

  ctx.fillStyle = '#000000';

  // Data modules as dots.
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (!qr.modules.get(r, c) || inFinder(r, c)) continue;
      const x = off + c * cell + cell / 2;
      const y = off + r * cell + cell / 2;
      ctx.beginPath();
      ctx.arc(x, y, cell * 0.46, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Finder patterns: rounded outer ring + rounded inner square.
  finders.forEach(([fr, fc]) => {
    const x = off + fc * cell;
    const y = off + fr * cell;
    roundedRectPath(ctx, x, y, 7 * cell, 7 * cell, cell * 1.7);
    ctx.fill();
    // Punch the ring hole.
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    roundedRectPath(ctx, x + cell, y + cell, 5 * cell, 5 * cell, cell * 1.2);
    ctx.fill();
    ctx.restore();
    // Solid centre.
    roundedRectPath(ctx, x + 2 * cell, y + 2 * cell, 3 * cell, 3 * cell, cell);
    ctx.fill();
  });

  // Recolour every drawn shape with the gradient.
  ctx.globalCompositeOperation = 'source-in';
  const grad = ctx.createLinearGradient(0, 0, dim, dim);
  stops.forEach(([offset, color]) => grad.addColorStop(offset, color));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, dim, dim);
  ctx.globalCompositeOperation = 'source-over';

  return canvas.toDataURL('image/png');
}
