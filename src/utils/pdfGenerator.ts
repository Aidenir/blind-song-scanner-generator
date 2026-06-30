import jsPDF, { GState } from 'jspdf';
import QRCode from 'qrcode';
import type { Song } from '../types';
import {
  createAlbumArtDataUrl,
  createBlurredArtDataUrl,
  createFunkyQrDataUrl,
} from './image';

// Full URL encoded in the cover QR, and the (protocol-less) text shown below it.
const PLAY_URL = 'https://song-game.viha.se/play';
const APP_URL = 'song-game.viha.se/play';
// Card-generator home, printed in the page footer.
const GENERATOR_URL = 'song-game.viha.se';

const MARGIN_CM = 1.5;
const SPACING_CM = 0;
export type PaperSize = 'a4' | 'letter';

// How much decoration the cards get:
// - plain: white cards, just text + QR (least ink)
// - flair: white cards with colourful disco corner-brackets on both sides
// - art:   full posterised album-art fronts and a blurred album backdrop
export type CardStyle = 'plain' | 'flair' | 'art';

// Disco corner-bracket colours (pink, orange, gold, cyan).
const BRACKET_COLORS: [number, number, number][] = [
  [255, 46, 151],
  [255, 122, 0],
  [255, 210, 63],
  [25, 227, 255],
];

// Page dimensions in cm and the matching jsPDF format string.
const PAPER: Record<
  PaperSize,
  { width: number; height: number; format: string }
> = {
  a4: { width: 21, height: 29.7, format: 'a4' },
  letter: { width: 21.59, height: 27.94, format: 'letter' },
};

interface CardLayout {
  cardW: number;
  cardH: number;
  cols: number;
  rows: number;
  marginX: number;
  marginY: number;
  perPage: number;
}

// Square (6x6) or portrait playing-card cards, laid out to fit the chosen page.
// On A4 this is 12 (square) / 9 (portrait) per page; Letter is shorter so
// portrait cards shrink slightly to keep 3 rows.
function getCardLayout(
  portrait: boolean,
  pageWidth: number,
  pageHeight: number,
): CardLayout {
  const cardW = 6;
  const cols = 3;
  const marginY = MARGIN_CM;
  // Leave room below the last row for the footer link.
  const usableH = pageHeight - marginY - 1;

  let cardH: number;
  let rows: number;
  if (portrait) {
    rows = 3;
    cardH = Math.min(9, usableH / rows);
  } else {
    cardH = 6;
    rows = Math.floor(usableH / cardH);
  }

  return {
    cardW,
    cardH,
    cols,
    rows,
    marginX: (pageWidth - cols * cardW) / 2,
    marginY,
    perPage: cols * rows,
  };
}

export interface GeneratePDFOptions {
  // Visual treatment of the song-info fronts (see CardStyle).
  frontStyle?: CardStyle;
  // Visual treatment of the QR backs (see CardStyle).
  backStyle?: CardStyle;
  // Playlist name shown on the rules cover page.
  playlistName?: string;
  // When true, cards are portrait rectangles instead of squares.
  portrait?: boolean;
  // Page size of the generated PDF.
  paperSize?: PaperSize;
  // Album-art URL to use as the blurred QR-side backdrop (art style only).
  // Defaults to the first track's cover.
  backdropArtUrl?: string;
  // Blur radius (px) applied to the QR-side backdrop (art style only).
  backdropBlur?: number;
  // Whether to render the fold-down instruction leaflet on the first sheet.
  // Large playlists are split across several PDFs; only the first carries it.
  includeLeaflet?: boolean;
}

// Rules adapted from the official Hitster v3 how-to-play, rebranded to this
// game. Printed on the back of the cover sheet.
const RULES_SECTIONS: { heading: string; items: string[] }[] = [
  {
    heading: 'Goal',
    items: [
      'Be the first player to correctly place 10 cards on your timeline.',
    ],
  },
  {
    heading: 'Setup',
    items: [
      'Play individually or in teams.',
      'Each player takes one card face up (artist, title and year) as the start of their timeline.',
      'The player with the oldest song goes first; play then continues clockwise.',
      'Optional: give each player 2 tokens for extra strategy.',
    ],
  },
  {
    heading: 'On your turn',
    items: [
      'Scan: another player scans the QR code on a card and the song plays.',
      'Place: without looking at the front, place the card on your timeline where you think it fits - before, after or between your cards (older to the left, newer to the right).',
      'Flip: turn the card over to check the year. In the right spot? Keep it. Wrong? Discard it. If the year ties one of your cards, place it just before or after and it still counts.',
    ],
  },
  {
    heading: 'Tokens (optional)',
    items: [
      'On your turn: spend 1 token to skip the current song and draw a new card.',
      'On another player\'s turn: shout "BLIND SONG SCANNER!" and spend a token to claim a card you think they placed incorrectly.',
      'Anytime: trade 3 tokens to place a card from the deck straight onto your timeline, then skip your next turn.',
      'Earn a token by naming the song and artist correctly (even if you misplace the card). Max 5 tokens each.',
    ],
  },
  {
    heading: 'Harder modes',
    items: [
      'Pro: name the artist and title; start with 5 tokens.',
      'Expert: name the artist, title and exact release year; start with 3 tokens.',
      'Cooperative: share one timeline; start with 5 tokens and lose tokens for wrong placements.',
    ],
  },
];

// Current line height in cm (jsPDF reports it in points).
function lineHeightCm(pdf: jsPDF): number {
  return (pdf.getLineHeight() * 2.54) / 72;
}

// Builds a small set of square album-art data URLs using the given renderer.
// Skips images that fail to load.
async function buildArtSet(
  songs: Song[],
  limit: number,
  render: (url: string) => Promise<string>,
): Promise<string[]> {
  const urls = [
    ...new Set(songs.map((s) => s.albumArtUrl).filter((u): u is string => !!u)),
  ].slice(0, limit);

  const art = await Promise.all(
    urls.map(async (url) => {
      try {
        return await render(url);
      } catch (error) {
        console.error('Error processing album art:', error);
        return null;
      }
    }),
  );

  return art.filter((a): a is string => a !== null);
}

// ---- Fold-down instruction leaflet ----
// A card-width strip three card-heights tall: panel 1 is the cover (+ app QR),
// panels 2-3 hold the rules. Two dashed fold lines let it fold (accordion) down
// to a single card-sized packet that drops into the card box.

type RuleSection = { heading: string; items: string[] };

// Draws a heading + bullet items, returning the y just below them.
function drawRuleSection(
  pdf: jsPDF,
  section: RuleSection,
  x: number,
  y: number,
  width: number,
): number {
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(29, 185, 84);
  pdf.setFontSize(8.5);
  pdf.text(section.heading, x, y, { baseline: 'top' });
  y += 0.42;

  pdf.setFontSize(7);
  section.items.forEach((item) => {
    const lines = pdf.splitTextToSize(item, width - 0.3);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(29, 185, 84);
    pdf.text('-', x, y, { baseline: 'top' });
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(0);
    pdf.text(lines, x + 0.3, y, { baseline: 'top' });
    y += lines.length * lineHeightCm(pdf) + 0.08;
  });
  return y + 0.16;
}

function drawRulesPanel(
  pdf: jsPDF,
  x: number,
  y: number,
  w: number,
  title: string,
  sections: RuleSection[],
) {
  const pad = 0.4;
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(29, 185, 84);
  pdf.setFontSize(11);
  pdf.text(title, x + pad, y + pad, { baseline: 'top' });

  let cy = y + pad + 0.8;
  sections.forEach((s) => {
    cy = drawRuleSection(pdf, s, x + pad, cy, w - pad * 2);
  });
}

function drawCoverPanel(
  pdf: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  playlistName: string,
  coverArt: string[],
  appQr: string | null,
) {
  let cy = y;

  // Album-art collage row across the top.
  const cells = 3;
  const cw = w / cells;
  if (coverArt.length > 0) {
    for (let c = 0; c < cells; c++) {
      const art = coverArt[c % coverArt.length];
      pdf.addImage(art, 'JPEG', x + c * cw, cy, cw + 0.02, cw + 0.02);
    }
  } else {
    pdf.setFillColor(18, 18, 18);
    pdf.rect(x, cy, w, cw, 'F');
  }
  cy += cw;

  // Green title band.
  const bandH = 1.5;
  pdf.setFillColor(29, 185, 84);
  pdf.rect(x, cy, w, bandH, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(6.5);
  pdf.text('BLIND SONG SCANNER', x + w / 2, cy + 0.25, {
    align: 'center',
    baseline: 'top',
  });
  pdf.setFontSize(12);
  const title = (playlistName.trim() || 'Song Tiles').toUpperCase();
  pdf.text(pdf.splitTextToSize(title, w - 0.5), x + w / 2, cy + 0.65, {
    align: 'center',
    baseline: 'top',
  });
  cy += bandH + 0.35;

  // Tagline.
  pdf.setFont('helvetica', 'italic');
  pdf.setFontSize(7.5);
  pdf.setTextColor(70);
  pdf.text(
    pdf.splitTextToSize(
      'Listen, guess the year, build your timeline.',
      w - 0.6,
    ),
    x + w / 2,
    cy,
    { align: 'center', baseline: 'top' },
  );
  cy += 0.95;

  // App QR + link, filling the remaining space in the panel.
  if (appQr) {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8);
    pdf.setTextColor(0);
    pdf.text('SCAN TO PLAY', x + w / 2, cy, {
      align: 'center',
      baseline: 'top',
    });
    cy += 0.5;

    const qr = Math.max(1.5, Math.min(w - 1.4, y + h - cy - 0.8));
    pdf.addImage(appQr, 'PNG', x + (w - qr) / 2, cy, qr, qr);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(29, 185, 84);
    pdf.setFontSize(7);
    pdf.text(APP_URL, x + w / 2, cy + qr + 0.18, {
      align: 'center',
      baseline: 'top',
    });
    pdf.setTextColor(0);
  }
}

// Renders the fold-down instruction leaflet on the current page.
function renderLeaflet(
  pdf: jsPDF,
  playlistName: string,
  paper: { width: number; height: number },
  layout: CardLayout,
  coverArt: string[],
  appQr: string | null,
) {
  const panelW = layout.cardW;
  // Panel height is independent of the card height: the rules and cover need
  // ~9cm to fit, so square (6cm) cards would otherwise overflow. The strip
  // still folds down to the card width; for short cards it folds a touch taller
  // than the card and tucks into the box.
  const panelH = Math.max(layout.cardH, 9);
  const stripH = panelH * 3;
  const x = (paper.width - panelW) / 2;
  const top = Math.max(MARGIN_CM, (paper.height - stripH) / 2);

  drawCoverPanel(pdf, x, top, panelW, panelH, playlistName, coverArt, appQr);
  drawRulesPanel(
    pdf,
    x,
    top + panelH,
    panelW,
    'HOW TO PLAY',
    RULES_SECTIONS.slice(0, 3),
  );
  drawRulesPanel(
    pdf,
    x,
    top + panelH * 2,
    panelW,
    'HOW TO PLAY (cont.)',
    RULES_SECTIONS.slice(3),
  );

  // Dashed fold lines between panels.
  pdf.setDrawColor(150);
  pdf.setLineWidth(0.02);
  pdf.setLineDashPattern([0.15, 0.1], 0);
  pdf.line(x, top + panelH, x + panelW, top + panelH);
  pdf.line(x, top + panelH * 2, x + panelW, top + panelH * 2);
  pdf.setLineDashPattern([], 0);

  // Solid cut border around the whole strip.
  pdf.setDrawColor(0);
  pdf.setLineWidth(0.02);
  pdf.rect(x, top, panelW, stripH);
}

// A soft, translucent colour blob — fakes a disco-light glow on the dark backs.
function drawDiscoGlow(
  pdf: jsPDF,
  cx: number,
  cy: number,
  r: number,
  color: [number, number, number],
  opacity: number,
) {
  pdf.setGState(new GState({ opacity }));
  pdf.setFillColor(color[0], color[1], color[2]);
  pdf.circle(cx, cy, r, 'F');
  pdf.setGState(new GState({ opacity: 1 }));
}

// A little vinyl record: black disc, grooves, coloured label and centre hole.
function drawVinylRecord(pdf: jsPDF, cx: number, cy: number, r: number) {
  pdf.setFillColor(12, 12, 16);
  pdf.circle(cx, cy, r, 'F');
  pdf.setDrawColor(70, 70, 78);
  pdf.setLineWidth(0.015);
  for (let rr = r * 0.42; rr < r * 0.95; rr += r * 0.13) {
    pdf.circle(cx, cy, rr, 'S');
  }
  pdf.setFillColor(255, 46, 151);
  pdf.circle(cx, cy, r * 0.3, 'F');
  pdf.setFillColor(12, 12, 16);
  pdf.circle(cx, cy, r * 0.045, 'F');
}

// One decorative panel on the back of the leaflet: a dimmed album-art collage,
// disco glows, a vinyl record and disco corner brackets.
function drawLeafletBackPanel(
  pdf: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  coverArt: string[],
) {
  pdf.setFillColor(18, 18, 24);
  pdf.rect(x, y, w, h, 'F');

  if (coverArt.length > 0) {
    const cols = 2;
    const cellW = w / cols;
    const rows = Math.max(2, Math.round(h / cellW));
    const cellH = h / rows;
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const artIndex = idx % coverArt.length;
        idx++;
        // Alias by index so the handful of covers embed once, not per tile.
        pdf.addImage(
          coverArt[artIndex],
          'JPEG',
          x + c * cellW,
          y + r * cellH,
          cellW,
          cellH,
          `lb-art-${artIndex}`,
          'FAST',
        );
      }
    }
    // Dark scrim so the bright graphics on top stay legible.
    pdf.setGState(new GState({ opacity: 0.62 }));
    pdf.setFillColor(10, 10, 16);
    pdf.rect(x, y, w, h, 'F');
    pdf.setGState(new GState({ opacity: 1 }));
  }

  const [pink, orange, gold, cyan] = BRACKET_COLORS;
  drawDiscoGlow(pdf, x + w * 0.22, y + h * 0.16, w * 0.45, pink, 0.28);
  drawDiscoGlow(pdf, x + w * 0.85, y + h * 0.34, w * 0.4, cyan, 0.24);
  drawDiscoGlow(pdf, x + w * 0.3, y + h * 0.82, w * 0.5, gold, 0.2);
  drawDiscoGlow(pdf, x + w * 0.8, y + h * 0.7, w * 0.3, orange, 0.22);

  drawVinylRecord(pdf, x + w * 0.5, y + h * 0.4, w * 0.26);

  drawCornerBrackets(pdf, x, y, w, h);

  // Wordmark across the lower third.
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(12);
  pdf.text('BLIND SONG\nSCANNER', x + w / 2, y + h * 0.66, {
    align: 'center',
    baseline: 'top',
    lineHeightFactor: 1.1,
  });
  pdf.setFont('helvetica', 'italic');
  pdf.setFontSize(7.5);
  pdf.setTextColor(255, 210, 63);
  pdf.text('let the music play', x + w / 2, y + h * 0.83, {
    align: 'center',
    baseline: 'top',
  });
  pdf.setTextColor(0);
}

// Renders the reverse of the leaflet sheet: three fun, disco-themed panels that
// line up with the front folds, so the cut-out leaflet is decorated on both
// sides. The page would otherwise be blank (it exists to keep double-sided tile
// alignment).
function renderLeafletBack(
  pdf: jsPDF,
  paper: { width: number; height: number },
  layout: CardLayout,
  coverArt: string[],
) {
  const panelW = layout.cardW;
  const panelH = Math.max(layout.cardH, 9);
  const stripH = panelH * 3;
  const x = (paper.width - panelW) / 2;
  const top = Math.max(MARGIN_CM, (paper.height - stripH) / 2);

  for (let i = 0; i < 3; i++) {
    drawLeafletBackPanel(pdf, x, top + panelH * i, panelW, panelH, coverArt);
  }

  // Dashed fold lines and a solid cut border, mirroring the front.
  pdf.setDrawColor(220);
  pdf.setLineWidth(0.02);
  pdf.setLineDashPattern([0.15, 0.1], 0);
  pdf.line(x, top + panelH, x + panelW, top + panelH);
  pdf.line(x, top + panelH * 2, x + panelW, top + panelH * 2);
  pdf.setLineDashPattern([], 0);

  pdf.setDrawColor(0);
  pdf.setLineWidth(0.02);
  pdf.rect(x, top, panelW, stripH);
}

// Builds album-art data URLs keyed by source URL. Failures (e.g. a missing
// image or a CORS error) are skipped so the tile just falls back to a plain
// background.
async function buildAlbumArtCache(
  songs: Song[],
  aspect: number,
): Promise<Map<string, string>> {
  const cache = new Map<string, string>();
  const urls = [
    ...new Set(songs.map((s) => s.albumArtUrl).filter((u): u is string => !!u)),
  ];

  await Promise.all(
    urls.map(async (url) => {
      try {
        cache.set(url, await createAlbumArtDataUrl(url, aspect));
      } catch (error) {
        console.error('Error processing album art:', error);
      }
    }),
  );

  return cache;
}

function drawFooter(pdf: jsPDF, pageWidth: number, pageHeight: number) {
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  pdf.setTextColor(100);
  pdf.text(GENERATOR_URL, pageWidth / 2, pageHeight - 0.5, {
    align: 'center',
  });
  pdf.setTextColor(0);
}

// Short L-shaped colour brackets in each corner — cheap-ink "flair".
function drawCornerBrackets(
  pdf: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const inset = 0.4;
  const len = Math.min(1, w * 0.18);
  pdf.setLineWidth(0.12);
  const [pink, orange, gold, cyan] = BRACKET_COLORS;

  pdf.setDrawColor(pink[0], pink[1], pink[2]); // top-left
  pdf.line(x + inset, y + inset, x + inset + len, y + inset);
  pdf.line(x + inset, y + inset, x + inset, y + inset + len);

  pdf.setDrawColor(orange[0], orange[1], orange[2]); // top-right
  pdf.line(x + w - inset - len, y + inset, x + w - inset, y + inset);
  pdf.line(x + w - inset, y + inset, x + w - inset, y + inset + len);

  pdf.setDrawColor(cyan[0], cyan[1], cyan[2]); // bottom-left
  pdf.line(x + inset, y + h - inset - len, x + inset, y + h - inset);
  pdf.line(x + inset, y + h - inset, x + inset + len, y + h - inset);

  pdf.setDrawColor(gold[0], gold[1], gold[2]); // bottom-right
  pdf.line(x + w - inset, y + h - inset - len, x + w - inset, y + h - inset);
  pdf.line(x + w - inset - len, y + h - inset, x + w - inset, y + h - inset);
}

// Draws a single song card (front side) at the given position.
function drawFrontTile(
  pdf: jsPDF,
  song: Song,
  x: number,
  y: number,
  layout: CardLayout,
  style: CardStyle,
  artDataUrl: string | undefined,
) {
  const { cardW, cardH } = layout;
  const centerX = x + cardW / 2;
  const hasArt = style === 'art' && !!artDataUrl;

  // Album art background behind a light translucent white scrim so the art
  // shows through while the outlined white text stays readable.
  if (hasArt) {
    // Alias by source URL so songs sharing an album embed the art only once.
    pdf.addImage(
      artDataUrl!,
      'JPEG',
      x,
      y,
      cardW,
      cardH,
      song.albumArtUrl,
      'FAST',
    );
    pdf.setGState(new GState({ opacity: 0.15 }));
    pdf.setFillColor(255, 255, 255);
    pdf.rect(x, y, cardW, cardH, 'F');
    pdf.setGState(new GState({ opacity: 1 }));
  }

  if (style === 'flair') {
    drawCornerBrackets(pdf, x, y, cardW, cardH);
  }

  // Cut border.
  pdf.setLineWidth(0.01);
  pdf.setDrawColor(0);
  pdf.rect(x, y, cardW, cardH);

  // Over album art, white text with a black outline; otherwise plain black.
  const textOptions = {
    maxWidth: cardW - 0.5,
    align: 'center' as const,
    ...(hasArt ? { renderingMode: 'fillThenStroke' as const } : {}),
  };
  const setBodyColor = () => {
    if (hasArt) {
      pdf.setTextColor(255, 255, 255);
      pdf.setDrawColor(0, 0, 0);
      pdf.setLineWidth(0.02);
    } else {
      pdf.setTextColor(0, 0, 0);
    }
  };

  // Layout: artist across the top, the release year large and centred as the
  // focal point, and the title anchored along the bottom. Positions are
  // fractions of the card height so they scale between square and portrait.
  pdf.setFont('helvetica', 'bold');
  setBodyColor();
  pdf.setFontSize(13);
  pdf.text(song.artist, centerX, y + cardH * (1 / 6), textOptions);

  // Title near the bottom; wrapped lines grow upward so a long multi-line title
  // never collides with the year in the middle.
  pdf.setFontSize(14);
  const titleLines = pdf.splitTextToSize(song.title, cardW - 0.5);
  const titleBaselineY =
    y + cardH * (5.4 / 6) - (titleLines.length - 1) * lineHeightCm(pdf);
  pdf.text(titleLines, centerX, titleBaselineY, textOptions);

  // The big centrepiece: the release year, centred vertically on the card.
  if (style === 'flair') {
    pdf.setTextColor(255, 46, 151);
  } else {
    setBodyColor();
  }
  if (hasArt) {
    pdf.setLineWidth(0.05); // thicker outline so the large year reads over art
  }
  pdf.setFontSize(54);
  pdf.text(String(song.year || ''), centerX, y + cardH * 0.5, {
    align: 'center',
    baseline: 'middle',
    ...(hasArt ? { renderingMode: 'fillThenStroke' as const } : {}),
  });
}

// Draws a page of QR-code backs for songs starting at startIndex. Columns are
// mirrored so each QR ends up behind its own card when printed double-sided.
async function drawQrBackPage(
  pdf: jsPDF,
  songs: Song[],
  startIndex: number,
  layout: CardLayout,
  style: CardStyle,
  backdrop: string | null,
) {
  const { cardW, cardH, cols, marginX, marginY, perPage } = layout;
  const qrSize = cardW - 1.6;

  for (let j = 0; j < perPage; j++) {
    const songIndex = startIndex + j;
    if (songIndex >= songs.length) break;

    const backRow = Math.floor(j / cols);
    const backCol = cols - 1 - (j % cols);
    const backX = marginX + backCol * (cardW + SPACING_CM);
    const backY = marginY + backRow * (cardH + SPACING_CM);

    let qrX: number;
    let qrY: number;

    if (style === 'art' && backdrop) {
      // Full-bleed blurred album backdrop, muted with a dark scrim.
      pdf.setFillColor(20, 20, 26);
      pdf.rect(backX, backY, cardW, cardH, 'F');
      // One alias for the single backdrop so it is embedded once, not per tile.
      pdf.addImage(
        backdrop,
        'JPEG',
        backX,
        backY,
        cardW,
        cardH,
        'qr-backdrop',
        'FAST',
      );
      pdf.setGState(new GState({ opacity: 0.32 }));
      pdf.setFillColor(0, 0, 0);
      pdf.rect(backX, backY, cardW, cardH, 'F');
      pdf.setGState(new GState({ opacity: 1 }));

      // Mask the artwork outside the frame.
      const framePad = 0.44;
      pdf.setFillColor(255, 255, 255);
      pdf.rect(backX, backY, cardW, framePad, 'F');
      pdf.rect(backX, backY + cardH - framePad, cardW, framePad, 'F');
      pdf.rect(backX, backY, framePad, cardH, 'F');
      pdf.rect(backX + cardW - framePad, backY, framePad, cardH, 'F');

      // White rounded panel for a clean QR quiet zone.
      const panelSize = qrSize + 0.5;
      const panelX = backX + (cardW - panelSize) / 2;
      const panelY = backY + (cardH - panelSize) / 2;
      pdf.setFillColor(255, 255, 255);
      pdf.roundedRect(panelX, panelY, panelSize, panelSize, 0.25, 0.25, 'F');
      qrX = panelX + 0.25;
      qrY = panelY + 0.25;
    } else {
      // White card (ink-saving). Optional disco corner-brackets for flair.
      pdf.setFillColor(255, 255, 255);
      pdf.rect(backX, backY, cardW, cardH, 'F');
      if (style === 'flair') {
        drawCornerBrackets(pdf, backX, backY, cardW, cardH);
      }
      qrX = backX + (cardW - qrSize) / 2;
      qrY = backY + (cardH - qrSize) / 2;
    }

    try {
      const spotifyUrl = songs[songIndex].spotifyUri.replace(
        'spotify:track:',
        'https://open.spotify.com/track/',
      );
      // Plain stays black for max contrast; the fun styles get a disco-gradient
      // QR (still dark enough to scan reliably).
      const qrDataUrl =
        style === 'plain'
          ? await QRCode.toDataURL(spotifyUrl, { width: 512, margin: 1 })
          : await createFunkyQrDataUrl(spotifyUrl, 512);
      pdf.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
    } catch (error) {
      console.error('Error generating QR code:', error);
    }

    if (style === 'art') {
      // Rounded "sticker" frame: a bold green border with a thin white accent.
      const m = 0.28;
      pdf.setDrawColor(29, 185, 84);
      pdf.setLineWidth(0.16);
      pdf.roundedRect(
        backX + m,
        backY + m,
        cardW - 2 * m,
        cardH - 2 * m,
        0.45,
        0.45,
        'S',
      );
      const m2 = m + 0.16;
      pdf.setDrawColor(255, 255, 255);
      pdf.setLineWidth(0.03);
      pdf.roundedRect(
        backX + m2,
        backY + m2,
        cardW - 2 * m2,
        cardH - 2 * m2,
        0.32,
        0.32,
        'S',
      );
    }

    // Thin cut border.
    pdf.setLineWidth(0.01);
    pdf.setDrawColor(0);
    pdf.rect(backX, backY, cardW, cardH);
  }
}

export async function generatePDF(
  songs: Song[],
  options: GeneratePDFOptions = {},
) {
  const {
    frontStyle = 'plain',
    backStyle = 'plain',
    playlistName = '',
    portrait = false,
    paperSize = 'a4',
    backdropArtUrl,
    backdropBlur = 12,
    includeLeaflet = true,
  } = options;
  const paper = PAPER[paperSize];
  const layout = getCardLayout(portrait, paper.width, paper.height);
  const albumArtCache =
    frontStyle === 'art'
      ? await buildAlbumArtCache(songs, layout.cardW / layout.cardH)
      : new Map<string, string>();
  // Sharp album art for the leaflet cover collage (only built when the leaflet
  // is rendered — later parts of a split playlist skip it).
  const coverArt = includeLeaflet
    ? await buildArtSet(songs, 10, (u) => createAlbumArtDataUrl(u))
    : [];
  // A single blurred cover for the QR-back backdrop — only for the art style.
  // Uses the chosen album art, falling back to the first track's cover.
  const backdropSource =
    backdropArtUrl ?? songs.find((s) => s.albumArtUrl)?.albumArtUrl;
  const backdrop =
    backStyle === 'art' && backdropSource
      ? await createBlurredArtDataUrl(
          backdropSource,
          layout.cardW / layout.cardH,
          backdropBlur,
        ).catch(() => null)
      : null;
  // QR linking to the web player, shown on the cover; null if it fails to
  // render or there is no leaflet on this part.
  const appQr = includeLeaflet
    ? await QRCode.toDataURL(PLAY_URL, { width: 512, margin: 1 }).catch(
        () => null,
      )
    : null;

  const pdf = new jsPDF({
    putOnlyUsedFonts: true,
    unit: 'cm',
    format: paper.format,
  });

  // Enable UTF-8 support by adding the default font
  pdf.setFont('helvetica');
  pdf.setLanguage('en-US');

  // Fold-down instruction leaflet on the first sheet. Its back carries a fun
  // disco-themed design and keeps the tiles aligned for double-sided printing —
  // tile fronts stay on odd pages and their QR backs on even pages. Skipped on
  // later parts of a split playlist, where the tiles simply start on page 1
  // (which is still an odd front page).
  if (includeLeaflet) {
    renderLeaflet(pdf, playlistName, paper, layout, coverArt, appQr);
    pdf.addPage(); // decorative back of the leaflet sheet
    renderLeafletBack(pdf, paper, layout, coverArt);
    pdf.addPage(); // song tiles begin on a fresh sheet
  }

  const { cardW, cardH, cols, marginX, marginY, perPage } = layout;

  for (let i = 0; i < songs.length; i++) {
    const positionOnPage = i % perPage;
    const row = Math.floor(positionOnPage / cols);
    const col = positionOnPage % cols;

    // Start a new front page for each subsequent set of tiles.
    if (i > 0 && positionOnPage === 0) {
      pdf.addPage();
    }

    // Footer link on the first tile of each front page.
    if (positionOnPage === 0) {
      drawFooter(pdf, paper.width, paper.height);
    }

    const x = marginX + col * (cardW + SPACING_CM);
    const y = marginY + row * (cardH + SPACING_CM);
    const artDataUrl = songs[i].albumArtUrl
      ? albumArtCache.get(songs[i].albumArtUrl!)
      : undefined;
    drawFrontTile(pdf, songs[i], x, y, layout, frontStyle, artDataUrl);

    // Once a front page is full, lay out the matching page of QR backs.
    if (positionOnPage === perPage - 1) {
      pdf.addPage();
      await drawQrBackPage(
        pdf,
        songs,
        i - positionOnPage,
        layout,
        backStyle,
        backdrop,
      );
    }
  }

  // Final page of QR backs for a partly filled last front page.
  if (songs.length % perPage !== 0) {
    pdf.addPage();
    const startIndex = Math.floor((songs.length - 1) / perPage) * perPage;
    await drawQrBackPage(pdf, songs, startIndex, layout, backStyle, backdrop);
  }

  drawFooter(pdf, paper.width, paper.height); // footer on the final back page

  return pdf;
}
