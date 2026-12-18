import QRCode from 'qrcode';
import type { TarotReading } from '../store';
import { TAROT_CARDS, TAROT_CARD_INDEX_BY_IMAGE, resolveTarotArtwork } from './tarotDeck';
import { drawWithTarotOrientation, getCardPositions } from './tarotPresentation';
import type { TarotPosition } from './tarotRandom';

export type SharePosterThemeId = 'cobalt' | 'alabaster' | 'prism';
export type SharePosterLayout = 'card' | 'full';

export interface SharePosterHook {
  state: string;
  headline: string;
  subtitle: string;
}

export interface SharePosterOptions {
  reading: TarotReading;
  hook: SharePosterHook;
  theme?: SharePosterThemeId;
  layout?: SharePosterLayout;
  hideQuestion?: boolean;
  shareUrl?: string;
  serialNumber?: number;
}

export interface SharePosterCardEntry {
  name: string;
  roman: string;
  keywords: string;
  image: string;
  position: TarotPosition;
}

export interface SharePosterThemeMeta {
  id: SharePosterThemeId;
  label: string;
  caption: string;
  swatch: string;
  accent: string;
}

export const DEFAULT_SHARE_URL = 'https://star-tarot-girl.vercel.app/?from=share';

const ROMAN_NUMERALS = [
  '0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X',
  'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI',
] as const;

export const SHARE_POSTER_THEMES: readonly SharePosterThemeMeta[] = [
  { id: 'cobalt', label: '钴蓝暗场', caption: '典藏黑卡', swatch: '#090e24', accent: '#4a60ff' },
  { id: 'alabaster', label: '冰瓷画廊', caption: '极简杂志', swatch: '#eef0fb', accent: '#1a2ffb' },
  { id: 'prism', label: '紫靛星涡', caption: '幻彩限定', swatch: '#140b33', accent: '#8b5cff' },
];

interface ThemePalette {
  bgStops: [string, string, string];
  aura1: [string, string];
  aura2: [string, string];
  frameStroke: string;
  divider: string;
  textPrimary: string;
  textMuted: string;
  textSubtle: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  reversedAccent: string;
  reversedSoft: string;
  stageBg: [string, string];
  stageBorder: string;
  quoteBg: [string, string];
  quoteBorder: string;
  bezelStops: [string, string, string];
  bezelInnerTrim: string;
  bezelHighlight: string;
  orbitPrimary: string;
  orbitSecondary: string;
  sculptAccentHex: string;
  sculptChromeHex: string;
  sculptDarkHex: string;
  sculptRimHex: string;
  footerBg: [string, string];
  footerBorder: string;
  footerText: string;
  footerMuted: string;
  grainRgb: string;
}

const THEME_PALETTES: Record<SharePosterThemeId, ThemePalette> = {
  cobalt: {
    bgStops: ['#050713', '#0a1029', '#04060e'],
    aura1: ['rgba(26, 47, 251, 0.34)', 'rgba(26, 47, 251, 0)'],
    aura2: ['rgba(104, 128, 255, 0.22)', 'rgba(104, 128, 255, 0)'],
    frameStroke: 'rgba(216, 224, 255, 0.14)',
    divider: 'rgba(216, 224, 255, 0.12)',
    textPrimary: '#f5f7ff',
    textMuted: 'rgba(214, 220, 245, 0.78)',
    textSubtle: 'rgba(176, 186, 222, 0.56)',
    accent: '#4a60ff',
    accentSoft: 'rgba(74, 96, 255, 0.20)',
    accentText: '#ffffff',
    reversedAccent: '#a580ff',
    reversedSoft: 'rgba(165, 128, 255, 0.22)',
    stageBg: ['rgba(22, 28, 54, 0.74)', 'rgba(11, 15, 32, 0.88)'],
    stageBorder: 'rgba(130, 150, 255, 0.22)',
    quoteBg: ['rgba(18, 23, 46, 0.82)', 'rgba(10, 14, 28, 0.90)'],
    quoteBorder: 'rgba(216, 224, 255, 0.12)',
    bezelStops: ['#c9d4ff', '#4b5c9e', '#dce4ff'],
    bezelInnerTrim: '#5c72ff',
    bezelHighlight: 'rgba(255, 255, 255, 0.62)',
    orbitPrimary: 'rgba(98, 122, 255, 0.26)',
    orbitSecondary: 'rgba(226, 232, 255, 0.14)',
    sculptAccentHex: '#2542ff',
    sculptChromeHex: '#eef2ff',
    sculptDarkHex: '#151a30',
    sculptRimHex: '#5a74ff',
    footerBg: ['rgba(16, 21, 44, 0.92)', 'rgba(10, 13, 28, 0.96)'],
    footerBorder: 'rgba(112, 134, 255, 0.28)',
    footerText: '#f5f7ff',
    footerMuted: 'rgba(196, 204, 236, 0.76)',
    grainRgb: '255, 255, 255',
  },
  alabaster: {
    bgStops: ['#eef0fb', '#f5f6fd', '#e4e8fa'],
    aura1: ['rgba(26, 47, 251, 0.16)', 'rgba(26, 47, 251, 0)'],
    aura2: ['rgba(142, 156, 255, 0.22)', 'rgba(142, 156, 255, 0)'],
    frameStroke: 'rgba(11, 13, 20, 0.10)',
    divider: 'rgba(11, 13, 20, 0.09)',
    textPrimary: '#0b0d14',
    textMuted: '#3e445c',
    textSubtle: '#6d738d',
    accent: '#1a2ffb',
    accentSoft: 'rgba(26, 47, 251, 0.10)',
    accentText: '#ffffff',
    reversedAccent: '#6938ef',
    reversedSoft: 'rgba(105, 56, 239, 0.12)',
    stageBg: ['rgba(255, 255, 255, 0.92)', 'rgba(247, 248, 254, 0.86)'],
    stageBorder: 'rgba(11, 13, 20, 0.08)',
    quoteBg: ['rgba(255, 255, 255, 0.95)', 'rgba(249, 250, 255, 0.92)'],
    quoteBorder: 'rgba(11, 13, 20, 0.08)',
    bezelStops: ['#404e85', '#171d38', '#334073'],
    bezelInnerTrim: '#475eff',
    bezelHighlight: 'rgba(255, 255, 255, 0.42)',
    orbitPrimary: 'rgba(26, 47, 251, 0.18)',
    orbitSecondary: 'rgba(11, 13, 20, 0.08)',
    sculptAccentHex: '#1a2ffb',
    sculptChromeHex: '#f5f7ff',
    sculptDarkHex: '#121626',
    sculptRimHex: '#4f68ff',
    footerBg: ['#0d1020', '#090b17'],
    footerBorder: 'rgba(74, 96, 255, 0.34)',
    footerText: '#f5f7ff',
    footerMuted: 'rgba(202, 209, 238, 0.78)',
    grainRgb: '11, 13, 20',
  },
  prism: {
    bgStops: ['#0b061d', '#160c38', '#070414'],
    aura1: ['rgba(139, 92, 255, 0.36)', 'rgba(139, 92, 255, 0)'],
    aura2: ['rgba(56, 189, 248, 0.20)', 'rgba(56, 189, 248, 0)'],
    frameStroke: 'rgba(220, 208, 255, 0.16)',
    divider: 'rgba(220, 208, 255, 0.13)',
    textPrimary: '#f7f5ff',
    textMuted: 'rgba(224, 216, 248, 0.80)',
    textSubtle: 'rgba(186, 174, 224, 0.58)',
    accent: '#8b5cff',
    accentSoft: 'rgba(139, 92, 255, 0.24)',
    accentText: '#ffffff',
    reversedAccent: '#38bdf8',
    reversedSoft: 'rgba(56, 189, 248, 0.20)',
    stageBg: ['rgba(30, 18, 66, 0.74)', 'rgba(16, 10, 38, 0.88)'],
    stageBorder: 'rgba(168, 132, 255, 0.26)',
    quoteBg: ['rgba(26, 16, 56, 0.84)', 'rgba(14, 9, 34, 0.90)'],
    quoteBorder: 'rgba(216, 200, 255, 0.14)',
    bezelStops: ['#e0d4ff', '#6a4dc4', '#9be7ff'],
    bezelInnerTrim: '#a87dff',
    bezelHighlight: 'rgba(255, 255, 255, 0.65)',
    orbitPrimary: 'rgba(156, 114, 255, 0.28)',
    orbitSecondary: 'rgba(98, 210, 255, 0.16)',
    sculptAccentHex: '#8b5cff',
    sculptChromeHex: '#f4f0ff',
    sculptDarkHex: '#1c123a',
    sculptRimHex: '#38bdf8',
    footerBg: ['rgba(24, 14, 54, 0.94)', 'rgba(13, 8, 32, 0.98)'],
    footerBorder: 'rgba(156, 114, 255, 0.34)',
    footerText: '#f7f5ff',
    footerMuted: 'rgba(212, 202, 242, 0.78)',
    grainRgb: '245, 240, 255',
  },
};

export function cleanPosterMarkdown(text: string): string {
  return String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/刚才连接有点不稳[^。\n]*。(?:\s*你的问题和牌面[^。\n]*。)?\s*/g, '')
    .replace(/当前网络略有波动[^。\n]*。\s*/g, '')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-*•]\s+/gm, '· ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function buildShareSummaryExcerpt(summary: string, maxChars = 112): string {
  const cleaned = cleanPosterMarkdown(summary)
    .replace(/\n+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!cleaned) return '把今天交给一张牌，慢下来听见自己的节奏。';
  if (cleaned.length <= maxChars) return cleaned;

  const slice = cleaned.slice(0, maxChars);
  const lastSentenceEnd = Math.max(slice.lastIndexOf('。'), slice.lastIndexOf('！'), slice.lastIndexOf('？'));
  if (lastSentenceEnd >= Math.floor(maxChars * 0.52)) {
    return slice.slice(0, lastSentenceEnd + 1);
  }
  const lastPause = Math.max(slice.lastIndexOf('，'), slice.lastIndexOf('；'));
  if (lastPause >= Math.floor(maxChars * 0.65)) {
    return `${slice.slice(0, lastPause)}…`;
  }
  return `${slice.trim()}…`;
}

export function resolveShareCardEntries(reading: TarotReading): SharePosterCardEntry[] {
  const positions = getCardPositions(reading);
  const parsedNames = [...String(reading.cards || '').matchAll(/([^，,、]+?)[（(]\s*(正位|逆位)\s*[）)]/g)].map(
    (m) => ({ name: m[1].trim(), position: m[2] as TarotPosition }),
  );
  const rawImages = (
    reading.cardImages?.length ? reading.cardImages : reading.cardImage ? [reading.cardImage] : []
  ).filter(Boolean);

  const count = Math.max(1, Math.min(3, Math.max(rawImages.length, parsedNames.length)));
  const entries: SharePosterCardEntry[] = [];

  for (let i = 0; i < count; i += 1) {
    const rawImg = rawImages[i] || rawImages[0] || '';
    const idxFromImg = TAROT_CARD_INDEX_BY_IMAGE.get(rawImg);
    const parsedName = parsedNames[i]?.name;
    const cardFromName = parsedName
      ? TAROT_CARDS.find((c) => c.name === parsedName || parsedName.includes(c.name))
      : undefined;
    const card =
      (idxFromImg !== undefined ? TAROT_CARDS[idxFromImg] : undefined) ||
      cardFromName ||
      TAROT_CARDS[17];

    entries.push({
      name: parsedName || card.name,
      roman: ROMAN_NUMERALS[card.index] ?? 'XVII',
      keywords: card.keywords,
      image: resolveTarotArtwork(rawImg || card.image, 640),
      position: positions[i] || parsedNames[i]?.position || '正位',
    });
  }

  return entries;
}

export function buildShareQrMatrix(url = DEFAULT_SHARE_URL): { size: number; data: Uint8Array } {
  const qr = QRCode.create(url || DEFAULT_SHARE_URL, { errorCorrectionLevel: 'M' });
  return {
    size: qr.modules.size,
    data: qr.modules.data,
  };
}

export function resolvePosterShareUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_SHARE_URL;
  const { protocol, hostname, origin } = window.location;
  if (protocol === 'https:' && hostname && hostname !== 'localhost' && hostname !== '127.0.0.1') {
    return `${origin}/?from=share`;
  }
  return DEFAULT_SHARE_URL;
}

function getCanvasTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = String(text || '')
    .split(/\n+/)
    .map((part) => part.trim())
    .filter(Boolean);
  const lines: string[] = [];

  paragraphs.forEach((paragraph, index) => {
    let line = '';
    for (const char of paragraph) {
      const testLine = line + char;
      if (ctx.measureText(testLine).width > maxWidth && line) {
        lines.push(line);
        line = char;
      } else {
        line = testLine;
      }
    }
    if (line) lines.push(line);
    if (index < paragraphs.length - 1) lines.push('');
  });

  return lines.length ? lines : [''];
}

function drawCanvasLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  y: number,
  lineHeight: number,
  maxLines?: number,
): number {
  const visible = typeof maxLines === 'number' ? lines.slice(0, maxLines) : lines;
  visible.forEach((line, index) => {
    if (!line) return;
    const isTruncatedLast = typeof maxLines === 'number' && index === maxLines - 1 && lines.length > maxLines;
    const rendered = isTruncatedLast ? `${line.replace(/[，。；、\s]+$/, '')}…` : line;
    ctx.fillText(rendered, x, y + index * lineHeight);
  });
  return y + visible.length * lineHeight;
}

function traceRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fillStyle?: string | CanvasGradient,
  strokeStyle?: string | CanvasGradient,
  lineWidth = 1,
) {
  traceRoundRect(ctx, x, y, width, height, radius);
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  targetImage: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const imageRatio = targetImage.naturalWidth / Math.max(1, targetImage.naturalHeight);
  const boxRatio = width / Math.max(1, height);
  let sourceX = 0;
  let sourceY = 0;
  let sourceWidth = targetImage.naturalWidth;
  let sourceHeight = targetImage.naturalHeight;
  if (imageRatio > boxRatio) {
    sourceWidth = targetImage.naturalHeight * boxRatio;
    sourceX = (targetImage.naturalWidth - sourceWidth) / 2;
  } else {
    sourceHeight = targetImage.naturalWidth / boxRatio;
    sourceY = (targetImage.naturalHeight - sourceHeight) / 2;
  }
  ctx.drawImage(targetImage, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height);
}

/**
 * Renders genuine Three.js HDR-reflected PBR 3D chrome/cobalt sculptures & orbital wire rings
 * onto an offscreen WebGL buffer, composites onto the 2D poster canvas, and releases the GL context immediately.
 */
async function renderPoster3DSculptures(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: ThemePalette,
): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  try {
    const [THREE, { RoomEnvironment }] = await Promise.all([
      import('three'),
      import('three/examples/jsm/environments/RoomEnvironment.js'),
    ]);

    const plateH = Math.min(height, 1440);
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(1);
    renderer.setSize(width, plateH, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / plateH, 0.1, 60);
    camera.position.set(0, 0, 11.2);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const ambient = new THREE.AmbientLight('#dce4ff', 0.55);
    const keyLight = new THREE.DirectionalLight('#ffffff', 2.1);
    keyLight.position.set(-5, 7, 8);
    const rimLight = new THREE.DirectionalLight(palette.sculptRimHex, 3.2);
    rimLight.position.set(7, -3, 5);
    const accentPt = new THREE.PointLight(palette.sculptAccentHex, 14, 22, 1.5);
    accentPt.position.set(2.5, 2.2, 4.5);
    scene.add(ambient, keyLight, rimLight, accentPt);

    const chromeMat = new THREE.MeshPhysicalMaterial({
      color: palette.sculptChromeHex,
      metalness: 0.98,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.65,
    });
    const accentMat = new THREE.MeshPhysicalMaterial({
      color: palette.sculptAccentHex,
      metalness: 0.28,
      roughness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: 0.68,
      iridescenceIOR: 1.35,
      envMapIntensity: 1.55,
    });
    const obsidianMat = new THREE.MeshPhysicalMaterial({
      color: palette.sculptDarkHex,
      metalness: 0.94,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.7,
    });
    const ringMat1 = new THREE.MeshStandardMaterial({
      color: palette.sculptRimHex,
      metalness: 0.9,
      roughness: 0.15,
      transparent: true,
      opacity: 0.52,
    });
    const ringMat2 = new THREE.MeshStandardMaterial({
      color: palette.sculptChromeHex,
      metalness: 0.92,
      roughness: 0.12,
      transparent: true,
      opacity: 0.32,
    });

    const geos: import('three').BufferGeometry[] = [];
    const track = <T extends import('three').BufferGeometry>(g: T): T => {
      geos.push(g);
      return g;
    };

    // 1. Real 3D Metallic Orbital Wire Rings
    const orbit1 = new THREE.Mesh(track(new THREE.TorusGeometry(3.45, 0.015, 16, 140)), ringMat1);
    orbit1.position.set(0.35, 0.25, -1.6);
    orbit1.rotation.set(1.18, 0.32, -0.34);

    const orbit2 = new THREE.Mesh(track(new THREE.TorusGeometry(2.65, 0.011, 16, 120)), ringMat2);
    orbit2.position.set(-0.2, 0.1, -1.8);
    orbit2.rotation.set(-0.92, 0.54, 0.25);

    // 2. Sculptural 3D PBR Bodies framed cleanly around poster margins
    const topRightKnot = new THREE.Mesh(track(new THREE.TorusKnotGeometry(0.48, 0.16, 128, 26)), accentMat);
    topRightKnot.position.set(2.42, 2.38, -0.2);
    topRightKnot.rotation.set(0.55, 0.78, -0.22);

    const upperLeftChrome = new THREE.Mesh(track(new THREE.SphereGeometry(0.36, 48, 48)), chromeMat);
    upperLeftChrome.position.set(-2.55, 1.42, -0.95);

    const midLeftCapsule = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.24, 0.56, 20, 36)), chromeMat);
    midLeftCapsule.position.set(-2.58, -0.42, -0.35);
    midLeftCapsule.rotation.set(0.38, 0.3, -0.58);

    const midRightFacet = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.42, 0)), obsidianMat);
    midRightFacet.position.set(2.6, -0.55, -0.6);
    midRightFacet.rotation.set(0.62, 0.92, 0.24);

    const lowerLeftTorus = new THREE.Mesh(track(new THREE.TorusGeometry(0.42, 0.14, 28, 72)), accentMat);
    lowerLeftTorus.position.set(-2.42, -2.26, -0.45);
    lowerLeftTorus.rotation.set(0.88, -0.42, 0.34);

    const lowerRightChrome = new THREE.Mesh(track(new THREE.SphereGeometry(0.38, 48, 48)), chromeMat);
    lowerRightChrome.position.set(2.56, -2.18, -0.35);

    scene.add(
      orbit1,
      orbit2,
      topRightKnot,
      upperLeftChrome,
      midLeftCapsule,
      midRightFacet,
      lowerLeftTorus,
      lowerRightChrome,
    );

    renderer.render(scene, camera);
    ctx.drawImage(renderer.domElement, 0, 0, width, plateH);

    // Release every GPU geometry, material, PMREM texture, and GL context immediately
    geos.forEach((g) => g.dispose());
    chromeMat.dispose();
    accentMat.dispose();
    obsidianMat.dispose();
    ringMat1.dispose();
    ringMat2.dispose();
    envTex.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    return true;
  } catch {
    return false;
  }
}

function drawFramedTarotCard(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  position: TarotPosition,
  x: number,
  y: number,
  width: number,
  height: number,
  palette: ThemePalette,
  tiltRad = 0,
  elevated = true,
) {
  ctx.save();
  if (tiltRad !== 0) {
    ctx.translate(x + width / 2, y + height / 2);
    ctx.rotate(tiltRad);
    ctx.translate(-(x + width / 2), -(y + height / 2));
  }

  const bezelPad = Math.round(width * 0.048);
  const outerRadius = Math.round(width * 0.105);
  const innerRadius = Math.max(12, outerRadius - Math.round(bezelPad * 0.75));
  const bx = x - bezelPad;
  const by = y - bezelPad;
  const bw = width + bezelPad * 2;
  const bh = height + bezelPad * 2;

  // Deep sculpted shadow beneath metallic monolith
  ctx.shadowColor = elevated ? 'rgba(5, 8, 24, 0.42)' : 'rgba(5, 8, 24, 0.28)';
  ctx.shadowBlur = elevated ? 44 : 26;
  ctx.shadowOffsetY = elevated ? 22 : 12;

  const bezelGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  bezelGrad.addColorStop(0, palette.bezelStops[0]);
  bezelGrad.addColorStop(0.48, palette.bezelStops[1]);
  bezelGrad.addColorStop(1, palette.bezelStops[2]);
  drawRoundRect(ctx, bx, by, bw, bh, outerRadius, bezelGrad, palette.bezelHighlight, 1.8);

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Inner electric-cobalt / iridescent metallic hairline
  drawRoundRect(
    ctx,
    x - 2,
    y - 2,
    width + 4,
    height + 4,
    innerRadius + 2,
    undefined,
    palette.bezelInnerTrim,
    1.8,
  );

  // Rounded clipped artwork with preserved upright/reversed orientation
  ctx.save();
  traceRoundRect(ctx, x, y, width, height, innerRadius);
  ctx.clip();
  if (image) {
    drawWithTarotOrientation(ctx, position, x, y, width, height, () => {
      drawImageCover(ctx, image, x, y, width, height);
    });
  } else {
    const fallbackGrad = ctx.createLinearGradient(x, y, x + width, y + height);
    fallbackGrad.addColorStop(0, '#182042');
    fallbackGrad.addColorStop(1, '#090c1c');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(x, y, width, height);
  }
  ctx.restore();

  // Subtle specular inner edge bevel
  drawRoundRect(ctx, x, y, width, height, innerRadius, undefined, 'rgba(255, 255, 255, 0.22)', 1);

  ctx.restore();
}

function drawQrCodeBadge(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
  boxSize: number,
  accentColor: string,
) {
  const { size, data } = buildShareQrMatrix(url);

  // Crisp pure-white rounded quiet-zone container for guaranteed WeChat/iOS scanning
  drawRoundRect(ctx, x, y, boxSize, boxSize, 20, '#ffffff', 'rgba(255, 255, 255, 0.9)', 1);

  const quietPad = 12;
  const innerSize = boxSize - quietPad * 2;
  const cell = innerSize / size;
  const offsetX = x + quietPad;
  const offsetY = y + quietPad;

  const isFinderCenter = (row: number, col: number) =>
    (row >= 2 && row <= 4 && col >= 2 && col <= 4) ||
    (row >= 2 && row <= 4 && col >= size - 5 && col <= size - 3) ||
    (row >= size - 5 && row <= size - 3 && col >= 2 && col <= 4);

  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (!data[row * size + col]) continue;
      ctx.fillStyle = isFinderCenter(row, col) ? accentColor : '#0b0d14';
      const px = offsetX + col * cell;
      const py = offsetY + row * cell;
      ctx.fillRect(px, py, Math.ceil(cell + 0.15), Math.ceil(cell + 0.15));
    }
  }
}

function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function formatEditorialDate(dateStr?: string): string {
  const parsed = dateStr ? new Date(dateStr) : new Date();
  const safe = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const y = safe.getFullYear();
  const m = String(safe.getMonth() + 1).padStart(2, '0');
  const d = String(safe.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export async function renderTarotSharePoster(options: SharePosterOptions): Promise<Blob> {
  const {
    reading,
    hook,
    theme = 'cobalt',
    layout = 'card',
    hideQuestion = false,
    shareUrl = resolvePosterShareUrl(),
    serialNumber,
  } = options;

  const palette = THEME_PALETTES[theme] ?? THEME_PALETTES.cobalt;
  const entries = resolveShareCardEntries(reading);
  const loadedImages = await Promise.all(entries.map((entry) => loadCanvasImage(entry.image)));

  const W = 1080;
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = W;
  measureCanvas.height = 10;
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) throw new Error('Unable to initialize canvas context');

  const FONT_SANS = '"Railstar Sans", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif';
  const FONT_MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';

  mctx.font = `800 58px ${FONT_SANS}`;
  const headlineLines = getCanvasTextLines(mctx, hook.headline || '给今天留一点星光', 916).slice(0, 2);

  mctx.font = `500 26px ${FONT_SANS}`;
  const subtitleLines = getCanvasTextLines(mctx, hook.subtitle || '每一张牌都在替你照亮当下的线索', 916).slice(0, 2);

  const headlineTop = 286;
  const headlineBottom = headlineTop + headlineLines.length * 68;
  const subtitleTop = headlineBottom + 8;
  const subtitleBottom = subtitleTop + subtitleLines.length * 36;

  const stageY = Math.max(408, subtitleBottom + 26);
  const isMulti = entries.length > 1;
  const stageH = isMulti ? 470 : 458;

  const cleanedSummary = cleanPosterMarkdown(reading.summary || '这次牌面已经留在档案里。');
  const quoteText = layout === 'card' ? buildShareSummaryExcerpt(cleanedSummary, 108) : cleanedSummary;

  mctx.font = `500 29px ${FONT_SANS}`;
  const summaryLines = getCanvasTextLines(mctx, quoteText, 846);
  const quoteY = stageY + stageH + 26;
  const maxCardSummaryLines = 4;
  const visibleSummaryLineCount =
    layout === 'card' ? Math.min(maxCardSummaryLines, summaryLines.length) : summaryLines.length;
  const quoteLineH = layout === 'card' ? 46 : 49;
  const quoteH = layout === 'card' ? Math.max(232, 114 + visibleSummaryLineCount * quoteLineH) : 124 + visibleSummaryLineCount * quoteLineH;

  const footerH = 172;
  const footerY =
    layout === 'card'
      ? Math.max(1206, quoteY + quoteH + 26)
      : quoteY + quoteH + 34;
  const H = layout === 'card' ? Math.max(1440, footerY + footerH + 62) : footerY + footerH + 68;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to initialize canvas context');

  // 1. Studio Backdrop + Luminous Lusion Radial Blooms
  const bg = ctx.createLinearGradient(0, 0, W * 0.25, H);
  bg.addColorStop(0, palette.bgStops[0]);
  bg.addColorStop(0.5, palette.bgStops[1]);
  bg.addColorStop(1, palette.bgStops[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const aura1 = ctx.createRadialGradient(840, 260, 20, 840, 260, 680);
  aura1.addColorStop(0, palette.aura1[0]);
  aura1.addColorStop(1, palette.aura1[1]);
  ctx.fillStyle = aura1;
  ctx.fillRect(0, 0, W, H);

  const aura2 = ctx.createRadialGradient(210, stageY + 260, 20, 210, stageY + 260, 620);
  aura2.addColorStop(0, palette.aura2[0]);
  aura2.addColorStop(1, palette.aura2[1]);
  ctx.fillStyle = aura2;
  ctx.fillRect(0, 0, W, H);

  // Real Three.js HDR-Reflected PBR 3D Sculptures & Orbital Rings (zero fake 2D gradient balls!)
  const rendered3D = await renderPoster3DSculptures(ctx, W, H, palette);
  if (!rendered3D) {
    // Graceful architectural wireframe fallback when WebGL is unavailable
    ctx.save();
    ctx.translate(W * 0.72, stageY + 110);
    ctx.rotate(-0.34);
    ctx.strokeStyle = palette.orbitPrimary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 520, 148, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = palette.orbitSecondary;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-80, 36, 410, 108, 0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Fine Seeded Studio Print Grain (subtle luxury paper feel, zero banding)
  let seed = Array.from(`${reading.id || reading.date || reading.cards}:${theme}`).reduce(
    (acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0,
    97,
  );
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 420; i += 1) {
    const gx = rand() * W;
    const gy = rand() * H;
    const gr = rand() > 0.85 ? 1.5 : 0.85;
    ctx.fillStyle = `rgba(${palette.grainRgb}, ${0.02 + rand() * 0.045})`;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Outer Architectural Gallery Border
  drawRoundRect(ctx, 36, 36, W - 72, H - 72, 46, undefined, palette.frameStroke, 1.5);

  // 3. Top Editorial Masthead
  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.arc(88, 108, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette.textPrimary;
  ctx.font = `800 32px ${FONT_SANS}`;
  ctx.fillText('塔罗少女', 108, 119);

  ctx.fillStyle = palette.textSubtle;
  ctx.font = `600 18px ${FONT_MONO}`;
  ctx.fillText('TAROT GIRL // 3D ORACLE', 256, 117);

  const serialTag = `${formatEditorialDate(reading.date)}${serialNumber ? ` · NO.${String(serialNumber).padStart(3, '0')}` : ''}`;
  ctx.font = `600 19px ${FONT_MONO}`;
  const serialW = ctx.measureText(serialTag).width + 38;
  drawRoundRect(ctx, W - 76 - serialW, 85, serialW, 44, 22, palette.accentSoft, palette.frameStroke, 1);
  ctx.fillStyle = palette.textPrimary;
  ctx.fillText(serialTag, W - 76 - serialW + 19, 114);

  ctx.fillStyle = palette.divider;
  ctx.fillRect(76, 152, W - 152, 1.5);

  // 4. State Pill + Editorial Headline & Subtitle
  const stateLabel = `今日状态 · ${hook.state || '清醒觉察'}`;
  ctx.font = `700 22px ${FONT_SANS}`;
  const statePillW = Math.min(460, ctx.measureText(stateLabel).width + 44);
  drawRoundRect(ctx, 76, 178, statePillW, 44, 22, palette.accent);
  ctx.fillStyle = palette.accentText;
  ctx.fillText(stateLabel, 98, 208);

  const spreadTag = entries.length === 1 ? 'SINGLE ARCANA · 单牌神谕' : `${entries.length} CARDS · 多牌牌阵`;
  ctx.font = `600 18px ${FONT_MONO}`;
  const spreadW = ctx.measureText(spreadTag).width + 34;
  drawRoundRect(ctx, 76 + statePillW + 14, 178, spreadW, 44, 22, palette.accentSoft, palette.frameStroke, 1);
  ctx.fillStyle = palette.textMuted;
  ctx.fillText(spreadTag, 76 + statePillW + 31, 207);

  ctx.fillStyle = palette.textPrimary;
  ctx.font = `800 58px ${FONT_SANS}`;
  drawCanvasLines(ctx, headlineLines, 76, headlineTop, 68);

  ctx.fillStyle = palette.textMuted;
  ctx.font = `500 26px ${FONT_SANS}`;
  drawCanvasLines(ctx, subtitleLines, 78, subtitleTop, 36);

  // 5. Hero 3D-Bezel Rounded Tarot Card Showcase Stage
  const stageGrad = ctx.createLinearGradient(76, stageY, W - 76, stageY + stageH);
  stageGrad.addColorStop(0, palette.stageBg[0]);
  stageGrad.addColorStop(1, palette.stageBg[1]);
  drawRoundRect(ctx, 76, stageY, W - 152, stageH, 36, stageGrad, palette.stageBorder, 1.5);

  if (!isMulti) {
    const primary = entries[0];
    // Subtle giant Roman numeral museum watermark inside right half
    ctx.save();
    traceRoundRect(ctx, 76, stageY, W - 152, stageH, 36);
    ctx.clip();
    ctx.fillStyle = theme === 'alabaster' ? 'rgba(26, 47, 251, 0.055)' : 'rgba(255, 255, 255, 0.045)';
    ctx.font = `800 210px ${FONT_MONO}`;
    ctx.fillText(primary.roman, 650, stageY + 235);
    ctx.restore();

    const cardW = 248;
    const cardH = 374;
    const cardX = 128;
    const cardY = stageY + Math.round((stageH - cardH) / 2);
    drawFramedTarotCard(ctx, loadedImages[0], primary.position, cardX, cardY, cardW, cardH, palette, 0, true);

    const infoX = 434;
    const infoW = 530;

    ctx.fillStyle = palette.accent;
    ctx.font = `700 19px ${FONT_MONO}`;
    ctx.fillText(`ARCANA ${primary.roman} // MECHA-V1`, infoX, stageY + 76);

    ctx.fillStyle = palette.textPrimary;
    ctx.font = `800 50px ${FONT_SANS}`;
    ctx.fillText(primary.name, infoX, stageY + 144);
    const nameW = ctx.measureText(primary.name).width;

    const isRev = primary.position === '逆位';
    const posText = primary.position;
    ctx.font = `700 22px ${FONT_SANS}`;
    const posW = ctx.measureText(posText).width + 32;
    const posX = Math.min(infoX + nameW + 18, W - 108 - posW);
    drawRoundRect(
      ctx,
      posX,
      stageY + 106,
      posW,
      40,
      20,
      isRev ? palette.reversedSoft : palette.accentSoft,
      isRev ? palette.reversedAccent : palette.accent,
      1.2,
    );
    ctx.fillStyle = isRev ? palette.reversedAccent : palette.accent;
    ctx.fillText(posText, posX + 16, stageY + 134);

    ctx.fillStyle = palette.textMuted;
    ctx.font = `600 24px ${FONT_SANS}`;
    ctx.fillText(primary.keywords, infoX, stageY + 194);

    ctx.fillStyle = palette.divider;
    ctx.fillRect(infoX, stageY + 224, infoW - 24, 1.5);

    if (hideQuestion) {
      ctx.fillStyle = palette.textSubtle;
      ctx.font = `600 18px ${FONT_MONO}`;
      ctx.fillText('PRIVATE READING // 仅分享牌面与神谕', infoX, stageY + 266);
      ctx.fillStyle = palette.textPrimary;
      ctx.font = `700 30px ${FONT_SANS}`;
      drawCanvasLines(
        ctx,
        getCanvasTextLines(ctx, '把心事收进秘密档案，只把此刻的光分享给你。', infoW - 24),
        infoX,
        stageY + 318,
        46,
        3,
      );
    } else {
      ctx.fillStyle = palette.textSubtle;
      ctx.font = `600 18px ${FONT_MONO}`;
      ctx.fillText('QUESTION // 所问之事', infoX, stageY + 264);
      ctx.fillStyle = palette.textPrimary;
      ctx.font = `700 32px ${FONT_SANS}`;
      const qLines = getCanvasTextLines(ctx, reading.question || '今日运势指引', infoW - 24);
      drawCanvasLines(ctx, qLines, infoX, stageY + 314, 46, 3);
    }
  } else {
    // Multi-card 3D Fanned Showcase
    const centerX = W / 2;
    const fanCardW = 196;
    const fanCardH = 296;
    const fanTop = stageY + 46;

    // Draw side cards first, center hero card on top
    if (entries.length === 2) {
      drawFramedTarotCard(ctx, loadedImages[0], entries[0].position, centerX - fanCardW - 22, fanTop + 10, fanCardW, fanCardH, palette, -0.08, false);
      drawFramedTarotCard(ctx, loadedImages[1], entries[1].position, centerX + 22, fanTop + 10, fanCardW, fanCardH, palette, 0.08, true);
    } else {
      drawFramedTarotCard(ctx, loadedImages[0], entries[0].position, centerX - fanCardW - 86, fanTop + 26, fanCardW - 14, fanCardH - 22, palette, -0.14, false);
      drawFramedTarotCard(ctx, loadedImages[2], entries[2].position, centerX + 100, fanTop + 26, fanCardW - 14, fanCardH - 22, palette, 0.14, false);
      drawFramedTarotCard(ctx, loadedImages[1], entries[1].position, centerX - fanCardW / 2, fanTop, fanCardW, fanCardH, palette, 0, true);
    }

    const spreadSummary = entries.map((e) => `${e.name}·${e.position}`).join('   /   ');
    ctx.font = `700 23px ${FONT_SANS}`;
    const sW = ctx.measureText(spreadSummary).width;
    ctx.fillStyle = palette.textPrimary;
    ctx.fillText(spreadSummary, Math.max(106, (W - sW) / 2), stageY + stageH - (hideQuestion ? 36 : 68));

    if (!hideQuestion) {
      const qText = `「${(reading.question || '多牌阵指引').slice(0, 26)}${(reading.question || '').length > 26 ? '…' : ''}」`;
      ctx.font = `500 22px ${FONT_SANS}`;
      const qW = ctx.measureText(qText).width;
      ctx.fillStyle = palette.textMuted;
      ctx.fillText(qText, Math.max(106, (W - qW) / 2), stageY + stageH - 28);
    }
  }

  // 6. Oracle Insight Pull-Quote / Full Reader Panel
  const quoteGrad = ctx.createLinearGradient(76, quoteY, W - 76, quoteY + quoteH);
  quoteGrad.addColorStop(0, palette.quoteBg[0]);
  quoteGrad.addColorStop(1, palette.quoteBg[1]);
  drawRoundRect(ctx, 76, quoteY, W - 152, quoteH, 32, quoteGrad, palette.quoteBorder, 1.5);

  // Left vertical electric-cobalt editorial accent rule
  drawRoundRect(ctx, 108, quoteY + 34, 5, quoteH - 68, 3, palette.accent);

  ctx.fillStyle = palette.accent;
  ctx.font = `700 19px ${FONT_MONO}`;
  ctx.fillText(
    layout === 'card' ? 'ORACLE INSIGHT // 今日神谕摘录' : 'FULL READING // 塔罗少女完整解读',
    134,
    quoteY + 62,
  );

  ctx.fillStyle = palette.textPrimary;
  ctx.font = `500 29px ${FONT_SANS}`;
  drawCanvasLines(
    ctx,
    summaryLines,
    134,
    quoteY + 114,
    quoteLineH,
    layout === 'card' ? maxCardSummaryLines : undefined,
  );

  // 7. High-Converting Viral Acquisition QR Footer Dock
  const footGrad = ctx.createLinearGradient(76, footerY, W - 76, footerY + footerH);
  footGrad.addColorStop(0, palette.footerBg[0]);
  footGrad.addColorStop(1, palette.footerBg[1]);
  drawRoundRect(ctx, 76, footerY, W - 152, footerH, 32, footGrad, palette.footerBorder, 1.8);

  // Brand + Acquisition Hook on Left
  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.arc(120, footerY + 52, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette.footerText;
  ctx.font = `800 28px ${FONT_SANS}`;
  ctx.fillText('塔罗少女 TAROT GIRL', 138, footerY + 62);

  ctx.fillStyle = palette.footerText;
  ctx.font = `700 25px ${FONT_SANS}`;
  ctx.fillText('扫码免费抽一张你的今日 3D 塔罗牌', 112, footerY + 106);

  ctx.fillStyle = palette.footerMuted;
  ctx.font = `500 19px ${FONT_MONO}`;
  const cleanDisplayHost = shareUrl.replace(/^https?:\/\//, '').replace(/\/\?.*$/, '');
  ctx.fillText(`${cleanDisplayHost}  ·  全屏 3D 实时交互 · 无需下载`, 112, footerY + 142);

  // Crisp Real Scannable QR Code on Right
  const qrSize = 132;
  drawQrCodeBadge(ctx, shareUrl, W - 76 - qrSize - 22, footerY + Math.round((footerH - qrSize) / 2), qrSize, palette.accent);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('分享海报生成失败');
  return blob;
}
