import * as THREE from 'three';
import { evaluateReception, RadioStation, WavebandId } from './stations';

export interface Crf230Textures {
  blackRexineAlbedo: THREE.CanvasTexture;
  blackRexineBump: THREE.CanvasTexture;
  speakerGrilleAlbedo: THREE.CanvasTexture;
  speakerGrilleBump: THREE.CanvasTexture;
  sonyBadgeAlbedo: THREE.CanvasTexture;
  sMeterAlbedo: THREE.CanvasTexture;
  sMeterEmissive: THREE.CanvasTexture;
  swBandWindowAlbedo: THREE.CanvasTexture;
  drumSw219Albedo: THREE.CanvasTexture;
  drumSw1MwLwAlbedo: THREE.CanvasTexture;
  drumFmAlbedo: THREE.CanvasTexture;
  frontDeckAlbedo: THREE.CanvasTexture;
  subPanelAlbedo: THREE.CanvasTexture;
  sideSelectorAlbedo: THREE.CanvasTexture;
  rearLowerPanelAlbedo: THREE.CanvasTexture;
  batteryTubeAlbedo: THREE.CanvasTexture;
  tabletopAlbedo: THREE.CanvasTexture;
  tabletopRoughness: THREE.CanvasTexture;
  updateDial: (stations: RadioStation[], activeBand: WavebandId, dialPosition?: number) => void;
  dispose: () => void;
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to acquire 2D canvas context');
  return [canvas, ctx];
}

function seededNoise(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function buildBlackRexine(maxAniso: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const [cA, ctxA] = createCanvas(size, size);
  const [cB, ctxB] = createCanvas(size, size);
  const rng = seededNoise(23001);

  ctxA.fillStyle = '#24272b';
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#787878';
  ctxB.fillRect(0, 0, size, size);

  // Authentic pebbled black Rexine vinyl-leatherette grain
  for (let i = 0; i < 6200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rx = 1.6 + rng() * 3.0;
    const ry = 1.2 + rng() * 2.4;
    const rot = rng() * Math.PI;
    const v = rng();

    ctxA.save();
    ctxA.translate(x, y);
    ctxA.rotate(rot);
    ctxA.fillStyle = v > 0.5 ? 'rgba(54, 58, 64, 0.24)' : 'rgba(14, 16, 18, 0.34)';
    ctxA.beginPath();
    ctxA.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctxA.fill();
    ctxA.restore();

    ctxB.save();
    ctxB.translate(x, y);
    ctxB.rotate(rot);
    const bVal = Math.round(112 + v * 92);
    ctxB.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    ctxB.beginPath();
    ctxB.ellipse(0, 0, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2);
    ctxB.fill();
    ctxB.restore();
  }

  const albedo = new THREE.CanvasTexture(cA);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(2.5, 2.5);
  albedo.anisotropy = Math.min(8, maxAniso);

  const bump = new THREE.CanvasTexture(cB);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2.5, 2.5);
  bump.anisotropy = Math.min(8, maxAniso);

  return { albedo, bump };
}

function buildSpeakerGrille(maxAniso: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 256;
  const [cA, ctxA] = createCanvas(w, h);
  const [cB, ctxB] = createCanvas(w, h);

  // Dark anodized black louvered aluminum grille matching BLOSM-876-20183
  ctxA.fillStyle = '#121417';
  ctxA.fillRect(0, 0, w, h);
  ctxB.fillStyle = '#202020';
  ctxB.fillRect(0, 0, w, h);

  // Subtle horizontal structural ribs
  const rows = 14;
  const rowH = h / rows;
  const cols = 128;
  const colW = w / cols;

  for (let r = 0; r < rows; r++) {
    const ry = r * rowH;
    // Metallic charcoal rib between perforation rows
    ctxA.fillStyle = '#2d3136';
    ctxA.fillRect(0, ry, w, 4.2);
    ctxA.fillStyle = '#484d54';
    ctxA.fillRect(0, ry + 0.6, w, 1.3);

    ctxB.fillStyle = '#e0e0e0';
    ctxB.fillRect(0, ry, w, 4.2);

    // Fine vertical punched louver teeth
    for (let c = 0; c < cols; c++) {
      const cx = c * colW;
      ctxA.fillStyle = '#2b2f35';
      ctxA.fillRect(cx, ry + 4, 2.6, rowH - 4);
      ctxA.fillStyle = '#43484f';
      ctxA.fillRect(cx + 0.4, ry + 4, 0.9, rowH - 4);

      ctxB.fillStyle = '#c8c8c8';
      ctxB.fillRect(cx, ry + 4, 2.6, rowH - 4);
    }
  }

  // Subtle dark acoustic cloth depth shadow behind grille center
  const radial = ctxA.createRadialGradient(w * 0.46, h * 0.5, 18, w * 0.46, h * 0.5, w * 0.48);
  radial.addColorStop(0, 'rgba(0,0,0,0.22)');
  radial.addColorStop(1, 'rgba(0,0,0,0.0)');
  ctxA.fillStyle = radial;
  ctxA.fillRect(0, 0, w, h);

  const albedo = new THREE.CanvasTexture(cA);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = Math.min(8, maxAniso);

  const bump = new THREE.CanvasTexture(cB);
  bump.anisotropy = Math.min(8, maxAniso);

  return { albedo, bump };
}

function buildSonyBadge(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 192);

  // Brushed dark charcoal metallic nameplate with crisp silver border (crf_9.jpg)
  const bg = ctx.createLinearGradient(0, 0, 0, 192);
  bg.addColorStop(0, '#2a2e33');
  bg.addColorStop(0.5, '#191c20');
  bg.addColorStop(1, '#262a2f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 192);

  // Outer raised silver chrome rim
  ctx.strokeStyle = '#dfe4ea';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 172);
  ctx.strokeStyle = '#6c737b';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 472, 152);

  // Classic serif SONY wordmark
  ctx.fillStyle = '#eef2f6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 72px Georgia, "Times New Roman", serif';
  ctx.fillText('S O N Y', 256, 74);

  // Fine horizontal divider rule
  ctx.fillStyle = '#aeb6bf';
  ctx.fillRect(42, 114, 428, 2);

  // WORLD ZONE & FM/AM SOLID STATE 23 BAND
  ctx.fillStyle = '#dde3ea';
  ctx.font = '600 26px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('W O R L D   Z O N E', 256, 138);

  ctx.fillStyle = '#c4ccd4';
  ctx.font = '600 17px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('FM/AM  SOLID STATE  23 BAND', 256, 162);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function buildSMeterTextures(maxAniso: number): {
  albedo: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
} {
  const [canvas, ctx] = createCanvas(512, 320);

  // Deep matte-black S-UNIT / BATTERY INDICATOR analog meter face (crf_9.jpg)
  ctx.fillStyle = '#14171a';
  ctx.fillRect(0, 0, 512, 320);

  const cx = 256;
  const cy = 342;
  const rOuter = 232;
  const rInner = 194;

  // White scale arc (left-to-right from -124 deg to -56 deg)
  const startA = -Math.PI * 0.72;
  const endA = -Math.PI * 0.28;

  // Main white S-unit arc
  ctx.strokeStyle = '#edf1f4';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, rOuter, startA, endA);
  ctx.stroke();

  // Green battery OK band on right third of arc (matching crf_9.jpg)
  const greenStart = startA + (endA - startA) * 0.52;
  ctx.strokeStyle = '#38b55d';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, rInner + 14, greenStart, endA);
  ctx.stroke();

  // White lower battery arc on left half
  ctx.strokeStyle = '#d7dde3';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, rInner + 14, startA, greenStart);
  ctx.stroke();

  // Numeric S-Unit ticks: 1 2 3 4 5 6 8 9
  const labels = ['1', '2', '3', '4', '5', '6', '8', '9'];
  ctx.fillStyle = '#f2f5f7';
  ctx.font = '700 22px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  labels.forEach((lbl, i) => {
    const t = i / (labels.length - 1);
    const a = startA + t * (endA - startA);
    const x1 = cx + Math.cos(a) * (rOuter - 12);
    const y1 = cy + Math.sin(a) * (rOuter - 12);
    const x2 = cx + Math.cos(a) * (rOuter + 10);
    const y2 = cy + Math.sin(a) * (rOuter + 10);
    ctx.strokeStyle = '#f4f7f9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    const lx = cx + Math.cos(a) * (rOuter + 28);
    const ly = cy + Math.sin(a) * (rOuter + 28);
    ctx.fillText(lbl, lx, ly);
  });

  // Top & inner legends
  ctx.fillStyle = '#dce2e8';
  ctx.font = '700 18px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('S - UNIT', 256, 46);

  ctx.fillStyle = '#cfd6dc';
  ctx.font = '700 16px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('BATTERY INDICATOR', 256, 206);

  // Subtle lower pivot bezel shadow
  ctx.fillStyle = '#0c0e10';
  ctx.beginPath();
  ctx.arc(cx, 314, 58, Math.PI, 0);
  ctx.fill();

  const albedo = new THREE.CanvasTexture(canvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = Math.min(8, maxAniso);

  // Warm backlit emissive version
  const [cE, ctxE] = createCanvas(512, 320);
  ctxE.fillStyle = '#090705';
  ctxE.fillRect(0, 0, 512, 320);
  ctxE.drawImage(canvas, 0, 0);
  ctxE.globalCompositeOperation = 'multiply';
  const warm = ctxE.createRadialGradient(256, 150, 20, 256, 150, 250);
  warm.addColorStop(0, '#ffe3a8');
  warm.addColorStop(0.75, '#d6a45b');
  warm.addColorStop(1, '#5c3c18');
  ctxE.fillStyle = warm;
  ctxE.fillRect(0, 0, 512, 320);

  const emissive = new THREE.CanvasTexture(cE);
  emissive.colorSpace = THREE.SRGBColorSpace;
  emissive.anisotropy = Math.min(8, maxAniso);

  return { albedo, emissive };
}

function drawSwBandWindow(
  ctx: CanvasRenderingContext2D,
  activeBand: WavebandId,
  stations: RadioStation[],
  dialPosition: number,
): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;

  ctx.fillStyle = '#1b1e22';
  ctx.fillRect(0, 0, w, h);

  // Subtle recessed drum card shadow
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(0,0,0,0.48)');
  grad.addColorStop(0.25, 'rgba(0,0,0,0.0)');
  grad.addColorStop(0.75, 'rgba(0,0,0,0.0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.52)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const reception = evaluateReception(activeBand, dialPosition, stations);
  const lockedSt = reception.lockedStation;
  const freq = reception.frequency;

  let bandCode: { top: string; sub: string; val: string; unit: string };
  if (activeBand === 'VHF') {
    bandCode = {
      top: freq >= 96.0 ? 'FM 2' : 'FM 1',
      sub: '(VHF)',
      val: freq.toFixed(1),
      unit: 'MHz',
    };
  } else if (activeBand === 'SW') {
    const swMeter = Math.round(300 / Math.max(2.0, freq));
    bandCode = {
      top: freq < 7.0 ? 'SW 3' : freq < 13.0 ? 'SW 5' : 'SW 9',
      sub: `(${swMeter}m)`,
      val: freq.toFixed(1),
      unit: 'MHz',
    };
  } else if (activeBand === 'MED') {
    const khz = Math.round(300000 / Math.max(185, freq));
    bandCode = {
      top: 'MW',
      sub: `${Math.round(freq)}m`,
      val: String(khz),
      unit: 'kHz',
    };
  } else {
    const khz = Math.round(300000 / Math.max(1000, freq));
    bandCode = {
      top: 'LW',
      sub: `${Math.round(freq)}m`,
      val: String(khz),
      unit: 'kHz',
    };
  }

  ctx.fillStyle = '#dde3e8';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '700 26px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(bandCode.top, 14, 42);
  ctx.font = '600 18px "Helvetica Neue", Arial, sans-serif';
  ctx.fillStyle = '#b4bdc5';
  ctx.fillText(bandCode.sub, 14, 70);

  ctx.fillStyle = '#f4f7f9';
  ctx.textAlign = 'center';
  ctx.font = bandCode.val.length >= 4 ? '700 36px "Helvetica Neue", Arial, sans-serif' : '700 42px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(bandCode.val, 148, 56);

  ctx.fillStyle = '#c8d0d8';
  ctx.textAlign = 'right';
  ctx.font = '600 20px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(bandCode.unit, w - 14, 58);

  if (lockedSt) {
    ctx.fillStyle = '#f0a25a';
    ctx.textAlign = 'center';
    ctx.font = '700 15px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(lockedSt.dialLabel.slice(0, 16), w * 0.5, h - 18);
  } else {
    ctx.fillStyle = '#8b95a0';
    ctx.textAlign = 'center';
    ctx.font = '600 14px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('TUNING', w * 0.5, h - 18);
  }
}

function buildDrumSw219(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 1024);
  ctx.fillStyle = '#1b1e23';
  ctx.fillRect(0, 0, 256, 1024);

  // Vertical shortwave fine-tuning drum: 0 .. 500 kHz spread smoothly
  ctx.strokeStyle = '#e8edf2';
  ctx.fillStyle = '#eef2f6';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  const startY = 80;
  const endY = 944;
  const steps = 20; // 0 to 500 in 25 kHz steps
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = endY - t * (endY - startY);
    const val = i * 25;
    const isMajor = val % 50 === 0;

    ctx.lineWidth = isMajor ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(isMajor ? 74 : 92, y);
    ctx.lineTo(126, y);
    ctx.stroke();

    if (isMajor) {
      ctx.font = '700 28px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(String(val), 136, y);
    }
  }

  // Red kHz unit markers along right edge
  ctx.fillStyle = '#ff6338';
  ctx.font = '700 20px "Helvetica Neue", Arial, sans-serif';
  for (let y = 160; y <= 900; y += 160) {
    ctx.fillText('kHz', 204, y);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function buildDrumSw1MwLw(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 1024);
  ctx.fillStyle = '#1b1e23';
  ctx.fillRect(0, 0, 512, 1024);

  // 3 parallel calibrated vertical columns matching BLOSM-876-20183:
  // Left: SW1 (1600..2600 kHz), Center: MW (550..1600 kHz), Right: LW (150..350 kHz)
  const drawColumn = (
    xTick: number,
    minVal: number,
    maxVal: number,
    step: number,
    labelEvery: number,
  ) => {
    const startY = 64;
    const endY = 960;
    const count = Math.round((maxVal - minVal) / step);
    ctx.strokeStyle = '#e9eef2';
    ctx.fillStyle = '#eff3f7';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    for (let i = 0; i <= count; i++) {
      const val = minVal + i * step;
      const t = i / count;
      const y = endY - t * (endY - startY);
      const isMajor = i % labelEvery === 0;
      ctx.lineWidth = isMajor ? 2.8 : 1.4;
      ctx.beginPath();
      ctx.moveTo(xTick - (isMajor ? 28 : 14), y);
      ctx.lineTo(xTick, y);
      ctx.stroke();

      if (isMajor) {
        ctx.font = '700 24px "Helvetica Neue", Arial, sans-serif';
        ctx.fillText(String(val), xTick + 10, y);
      }
    }
  };

  drawColumn(92, 1600, 2600, 25, 2);
  drawColumn(246, 550, 1550, 50, 2);
  drawColumn(396, 150, 350, 10, 2);

  // Red kHz annotations on left & right flanks
  ctx.fillStyle = '#ff6338';
  ctx.font = '700 18px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'left';
  for (let y = 140; y <= 920; y += 155) {
    ctx.fillText('kHz', 14, y);
    ctx.fillText('kHz', 462, y);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function buildDrumFm(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(384, 1024);
  ctx.fillStyle = '#1b1e23';
  ctx.fillRect(0, 0, 384, 1024);

  // Dual FM 1 (86..96 MHz) & FM 2 (96..108 MHz) bold stepped white bars + numerals (crf_9.jpg)
  const startY = 72;
  const endY = 952;
  const rows = 20;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const y = endY - t * (endY - startY);
    const fm1 = (86.0 + t * 10.0).toFixed(1);
    const fm2 = (96.0 + t * 12.0).toFixed(0);
    const isMajor = i % 2 === 0;

    if (isMajor) {
      // Bold white rectangular calibration block (iconic Sony CRF-230 FM dial style)
      ctx.fillStyle = '#edf1f5';
      ctx.fillRect(58, y - 5, 34, 10);
      ctx.fillRect(202, y - 5, 34, 10);

      ctx.font = '700 24px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(fm1, 104, y);
      ctx.fillText(fm2, 248, y);
    } else {
      ctx.fillStyle = '#9aa3ad';
      ctx.fillRect(70, y - 2, 22, 4);
      ctx.fillRect(214, y - 2, 22, 4);
    }
  }

  // Red MHz legends on far right
  ctx.fillStyle = '#ff6338';
  ctx.font = '700 18px "Helvetica Neue", Arial, sans-serif';
  for (let y = 160; y <= 900; y += 160) {
    ctx.fillText('MHz', 322, y);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function buildFrontDeck(maxAniso: number): THREE.CanvasTexture {
  // Maps across the full satin gunmetal mid+lower deck (y = 0.62..1.64, x = -2.17..+2.17)
  const w = 2048;
  const h = 512;
  const [canvas, ctx] = createCanvas(w, h);

  // Satin gunmetal anodized aluminum finish matching crf_9.jpg
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#6a6f74');
  grad.addColorStop(0.24, '#62676c');
  grad.addColorStop(0.27, '#585d62');
  grad.addColorStop(1, '#5e6368');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Fine horizontal brushed-metal hairlines
  const rng = seededNoise(23099);
  for (let y = 0; y < h; y += 2) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.03)';
    ctx.fillRect(0, y, w, 1);
  }

  // Crisp recessed horizontal groove line separating the top pushbutton strip from the lower control deck
  // Pushbutton strip occupies top 28% (y = 0..143), lower control deck occupies y = 143..512
  ctx.fillStyle = '#26292d';
  ctx.fillRect(0, 140, w, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(0, 146, w, 2);

  // Helper mapping 3D faceplate coordinates (x in [-2.17, 2.17], y in [0.62, 1.64]) -> canvas px
  const toPxX = (x3d: number) => ((x3d + 2.17) / 4.34) * w;
  const toPxY = (y3d: number) => ((1.64 - y3d) / 1.02) * h;

  ctx.fillStyle = '#edf1f4';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // --- Row A: Pushbutton & Utility Legends (y3d ≈ 1.57) ---
  ctx.font = '700 20px "Helvetica Neue", Arial, sans-serif';
  const rowAY = toPxY(1.585);
  ctx.fillText('A C', toPxX(-1.90), rowAY);
  ctx.fillText('LIGHT', toPxX(-1.66), rowAY);
  ctx.fillText('BATTERY CHECK', toPxX(-1.36), rowAY);
  ctx.fillText('CALIBRATOR', toPxX(-0.92), rowAY);

  ctx.font = '700 22px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('SW2-19', toPxX(-0.48), rowAY);
  ctx.fillText('SW 1', toPxX(0.14), rowAY);
  ctx.fillText('M  W', toPxX(0.46), rowAY);
  ctx.fillText('L  W', toPxX(0.78), rowAY);
  ctx.fillText('FM 1', toPxX(1.32), rowAY);
  ctx.fillText('FM 2', toPxX(1.64), rowAY);

  // --- Row B: Small Left Control Knobs (BASS, TREBLE, VOLUME, POWER, MGC) ---
  const drawRadialTicks = (x3d: number, y3d: number, rPx: number, count: number) => {
    const cx = toPxX(x3d);
    const cy = toPxY(y3d);
    ctx.strokeStyle = '#e5ebf0';
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * 1.25 + (i / (count - 1)) * (Math.PI * 1.5);
      const major = i === 0 || i === count - 1 || i === Math.floor(count / 2);
      ctx.lineWidth = major ? 3.2 : 1.8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (rPx - 6), cy + Math.sin(a) * (rPx - 6));
      ctx.lineTo(cx + Math.cos(a) * (rPx + (major ? 14 : 9)), cy + Math.sin(a) * (rPx + (major ? 14 : 9)));
      ctx.stroke();
    }
  };

  drawRadialTicks(-1.86, 1.15, 44, 11);
  drawRadialTicks(-1.51, 1.15, 44, 11);
  drawRadialTicks(-1.14, 1.15, 46, 11);
  drawRadialTicks(-1.14, 0.80, 42, 9);

  ctx.fillStyle = '#f0f4f7';
  ctx.font = '700 22px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('B A S S', toPxX(-1.86), toPxY(1.31));
  ctx.fillText('T R E B L E', toPxX(-1.51), toPxY(1.31));
  ctx.fillText('V O L U M E', toPxX(-1.14), toPxY(1.31));

  ctx.font = '600 15px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('FLAT', toPxX(-1.86), toPxY(1.27));
  ctx.fillText('FLAT', toPxX(-1.51), toPxY(1.27));

  ctx.font = '700 20px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('POWER', toPxX(-1.68), toPxY(0.95));
  ctx.font = '600 16px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('O N', toPxX(-1.68), toPxY(0.90));
  ctx.fillText('OFF', toPxX(-1.68), toPxY(0.71));

  ctx.font = '700 19px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('M G C', toPxX(-1.14), toPxY(0.96));
  ctx.font = '600 14px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('PULL ON', toPxX(-1.14), toPxY(0.92));

  // --- 3 Giant Flywheel Tuning Legends ---
  ctx.font = '700 23px "Helvetica Neue", Arial, sans-serif';
  ctx.fillStyle = '#f3f6f9';
  ctx.fillText('SW2-19 TUNING', toPxX(-0.46), toPxY(1.29));
  ctx.fillText('SW1  MW  LW  TUNING', toPxX(0.49), toPxY(1.29));
  ctx.fillText('FM TUNING', toPxX(1.44), toPxY(1.29));

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function buildSubPanel(maxAniso: number): THREE.CanvasTexture {
  // Bottom black communications sub-panel (y = 0.26..0.60, x = -2.17..+2.17)
  const w = 2048;
  const h = 192;
  const [canvas, ctx] = createCanvas(w, h);

  ctx.fillStyle = '#25282c';
  ctx.fillRect(0, 0, w, h);

  // Subtle fine perforated/textured black anodized grain
  const rng = seededNoise(23055);
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(rng() * w, rng() * h, 2, 2);
  }

  const toPxX = (x3d: number) => ((x3d + 2.17) / 4.34) * w;
  ctx.fillStyle = '#edf1f4';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Left audio jacks
  ctx.font = '700 21px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('HEADPHONE', toPxX(-1.86), 158);
  ctx.fillText('EARPHONE', toPxX(-1.52), 158);

  // BFO cluster
  ctx.font = '700 20px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('B F O', toPxX(-0.80), 160);
  ctx.font = '700 18px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('LSB', toPxX(-0.91), 46);
  ctx.fillText('USB', toPxX(-0.69), 46);
  ctx.fillText('O N', toPxX(-0.55), 62);
  ctx.fillText('OFF', toPxX(-0.55), 124);

  // Center-right 3 toggle switches: SENSITIVITY, ANL, SELECTIVITY
  ctx.font = '700 17px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('D X', toPxX(0.32), 48);
  ctx.fillText('LOCAL', toPxX(0.32), 122);
  ctx.fillText('SENSITIVITY', toPxX(0.41), 158);

  ctx.fillText('OFF', toPxX(0.55), 48);
  ctx.fillText('O N', toPxX(0.55), 122);
  ctx.fillText('ANL', toPxX(0.64), 158);

  ctx.fillText('BROAD', toPxX(0.79), 48);
  ctx.fillText('SHARP', toPxX(0.79), 122);
  ctx.fillText('SELECTIVITY', toPxX(0.88), 158);

  // Far-right 2 toggle switches: MUTING, AFC
  ctx.fillText('O N', toPxX(1.33), 56);
  ctx.fillText('OFF', toPxX(1.33), 116);
  ctx.fillText('MUTING', toPxX(1.23), 158);

  ctx.fillText('O N', toPxX(1.57), 56);
  ctx.fillText('OFF', toPxX(1.57), 116);
  ctx.fillText('A F C', toPxX(1.48), 158);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function buildSideSelector(maxAniso: number): THREE.CanvasTexture {
  // Left flank square matte-black escutcheon (crf_10.jpg & crf_13.jpg)
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#25282c';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle chamfer highlight border
  ctx.strokeStyle = '#3f444b';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 500);

  ctx.fillStyle = '#eef2f6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 25px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('SHORT WAVE BAND SELECTOR', 256, 54);
  ctx.font = '600 20px "Helvetica Neue", Arial, sans-serif';
  ctx.fillStyle = '#d3dae2';
  ctx.fillText('PULL OUT THE HANDLE AND TURN', 256, 90);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function buildRearLowerPanel(maxAniso: number): THREE.CanvasTexture {
  // Lower rear communications bay (y = 0.24..1.50, x = -2.14..+2.14, viewed from -Z)
  const w = 2048;
  const h = 640;
  const [canvas, ctx] = createCanvas(w, h);

  ctx.fillStyle = '#282b30';
  ctx.fillRect(0, 0, w, h);

  // Subtle top satin frame strip
  ctx.fillStyle = '#32363c';
  ctx.fillRect(0, 0, w, 126);
  ctx.fillStyle = '#181a1d';
  ctx.fillRect(0, 124, w, 4);

  // CAUTION text top-right (crf_14.jpg)
  ctx.fillStyle = '#dfe4e8';
  ctx.textAlign = 'left';
  ctx.font = '700 18px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('CAUTION', 1738, 42);
  ctx.font = '600 15px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('KEEP BATTERIES OUT,', 1702, 66);
  ctx.fillText('IF YOU MOSTLY USE', 1702, 86);
  ctx.fillText('HOUSE CURRENT.', 1702, 106);

  // --- Far Left: CRF-230 (WORLD ZONE) 23 BAND Spec Plate ---
  ctx.fillStyle = '#141618';
  ctx.fillRect(46, 166, 376, 412);
  ctx.strokeStyle = '#c8cfd6';
  ctx.lineWidth = 3;
  ctx.strokeRect(52, 172, 364, 400);

  ctx.fillStyle = '#eef2f6';
  ctx.textAlign = 'center';
  ctx.font = '700 19px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('CRF-230 (WORLD ZONE) 23 BAND RADIO RECEIVER', 234, 196);
  ctx.font = '700 16px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('FREQUENCY RANGE', 234, 222);

  // Two-column frequency range list matching crf_15.jpg
  ctx.textAlign = 'left';
  ctx.font = '600 14px "Helvetica Neue", Arial, sans-serif';
  const leftCols = [
    'FM 1  84~96 MHz',
    'FM 2  97~108 MHz',
    'MW   530~1605 kHz',
    'LW   150~400 kHz',
    'SW 1  1.6~2.6 MHz',
    'SW 2  2.8~3.6 MHz',
    'SW 3  3.6~4.5 MHz',
    'SW 4  4.5~5.1 MHz',
    'SW 5  5.1~6.0 MHz',
    'SW 6  6.0~7.0 MHz',
  ];
  const rightCols = [
    'SW 9  11.5~12.0 MHz',
    'SW 10 14.0~14.5 MHz',
    'SW 11 15.0~15.5 MHz',
    'SW 12 17.5~18.0 MHz',
    'SW 13 21.0~21.5 MHz',
    'SW 14 21.5~22.0 MHz',
    'SW 15 25.0~25.5 MHz',
    'SW 16 25.5~26.0 MHz',
    'SW 17 26.0~26.5 MHz',
    'SW 18 27.5~28.0 MHz',
  ];
  leftCols.forEach((line, i) => ctx.fillText(line, 66, 248 + i * 20));
  rightCols.forEach((line, i) => ctx.fillText(line, 238, 248 + i * 20));

  ctx.fillStyle = '#c8d0d8';
  ctx.font = '600 13px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('2 FET + 27 TRANSISTOR + 19 DIODES', 66, 468);
  ctx.fillText('AC 100V / 117V / 220V / 240V  50/60Hz', 66, 488);
  ctx.fillText('DC 9V (6 × UM-1 SIZE D BATTERIES)', 66, 508);

  // Serial box
  ctx.fillStyle = '#d6dce2';
  ctx.fillRect(216, 518, 120, 24);
  ctx.fillStyle = '#181a1d';
  ctx.font = '700 16px monospace';
  ctx.fillText('42166', 248, 536);

  ctx.fillStyle = '#eef2f6';
  ctx.font = '700 14px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('SERIAL NO.', 112, 536);
  ctx.textAlign = 'center';
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText('TOKYO   S O N Y   CORP. JAPAN', 234, 560);

  // --- Center-Left: External Antenna Terminal Markings ---
  ctx.strokeStyle = '#cfd5dc';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(462, 168, 394, 384);
  ctx.fillStyle = '#eef2f6';
  ctx.textAlign = 'center';
  ctx.font = '700 20px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('F M', 552, 194);
  ctx.fillText('LW / MW / SW1', 694, 194);
  ctx.fillText('SW 2-19', 804, 194);

  ctx.font = '600 16px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('300Ω', 514, 316);
  ctx.fillText('75Ω', 588, 316);
  ctx.fillText('HIGH-Z', 694, 316);
  ctx.fillText('75Ω', 804, 316);

  ctx.font = '700 18px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('ROD ANT  ◀━━▶  EXT ANT', 604, 488);

  // --- Muting Level & Center Vent Slots ---
  ctx.textAlign = 'center';
  ctx.font = '700 17px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('MUTING', 918, 324);
  ctx.fillText('LEVEL', 918, 346);

  // Two rows of vertical dark ventilation louvers (crf_14.jpg)
  ctx.fillStyle = '#0d0f11';
  for (let i = 0; i < 22; i++) {
    const vx = 978 + i * 24;
    ctx.fillRect(vx, 174, 11, 134);
    ctx.fillRect(vx, 372, 11, 134);
  }

  // --- Right Bay: Fuse, RCA Jacks, 5-Pin TAPE DIN, AC/DC IN & Yellow 220V Sticker ---
  ctx.strokeStyle = '#9aa2ab';
  ctx.lineWidth = 2;
  ctx.strokeRect(1544, 164, 434, 386);

  // DISCONNECT SUPPLY BEFORE CHANGING FUSE white-outlined black box
  ctx.fillStyle = '#15171a';
  ctx.fillRect(1572, 184, 242, 92);
  ctx.strokeStyle = '#dde3e8';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(1578, 190, 230, 80);
  ctx.fillStyle = '#eef2f6';
  ctx.font = '700 17px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('DISCONNECT SUPPLY', 1693, 220);
  ctx.fillText('BEFORE CHANGING FUSE', 1693, 246);

  // 500mA label
  ctx.font = '700 19px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('500 mA', 1898, 286);

  // RCA & TAPE & AC/DC labels
  ctx.font = '700 17px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('REC', 1598, 354);
  ctx.fillText('EXT SP', 1664, 354);
  ctx.font = '600 14px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('MPX-OUT   AUX-IN', 1632, 444);

  ctx.font = '700 18px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('TAPE', 1774, 354);
  ctx.fillText('AC / DC IN', 1896, 354);

  // Iconic bright yellow 220V sticker (crf_14.jpg & crf_2.jpg!)
  ctx.fillStyle = '#f2d03b';
  ctx.fillRect(1848, 492, 96, 40);
  ctx.fillStyle = '#1a1814';
  ctx.font = '700 22px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('220V', 1896, 513);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function buildBatteryTube(maxAniso: number): THREE.CanvasTexture {
  // White Sony 3xD cylindrical battery tube (crf_14.jpg)
  // CylinderGeometry U wraps circumference, V runs along length -> draw rotated 90 deg so text runs horizontally along tube length!
  const [canvas, ctx] = createCanvas(512, 1024);

  // Subtle plastic sheen bands wrapping cleanly around circumference (U = X)
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#dde1e5');
  grad.addColorStop(0.35, '#f8f9fa');
  grad.addColorStop(0.65, '#eef0f2');
  grad.addColorStop(1, '#d2d7dc');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1024);

  // Rotate canvas -90° so text runs horizontally along the cylinder's length axis (V)
  ctx.save();
  ctx.translate(256, 512);
  ctx.rotate(-Math.PI / 2);

  ctx.fillStyle = '#3c4045';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 28px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('BATTERY  SUPPLY   1.5 VOLT × 3', 0, -56);
  ctx.font = '600 21px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('USE  JIS  UM-1  SIZE  D  STANDARD', 0, -14);
  ctx.fillText('FLASHLIGHT  BATTERY  OR  EQUIVALENT', 0, 18);
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText('TOKYO   S O N Y   CORP.   JAPAN', 0, 66);

  // Polarity symbols near ends
  ctx.font = '700 44px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('−', -390, 0);
  ctx.fillText('+', 390, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function buildTabletop(maxAniso: number): {
  albedo: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const [cA, ctxA] = createCanvas(512, 512);
  const [cR, ctxR] = createCanvas(512, 512);
  const rng = seededNoise(23077);

  ctxA.fillStyle = '#3d3026';
  ctxA.fillRect(0, 0, 512, 512);
  ctxR.fillStyle = '#9c9c9c';
  ctxR.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 2) {
    const shade = Math.sin(y * 0.045) * 10 + (rng() - 0.5) * 14;
    const r = Math.max(24, Math.min(92, Math.round(62 + shade)));
    const g = Math.max(18, Math.min(72, Math.round(48 + shade * 0.78)));
    const b = Math.max(14, Math.min(58, Math.round(37 + shade * 0.6)));
    ctxA.fillStyle = `rgb(${r},${g},${b})`;
    ctxA.fillRect(0, y, 512, 2);

    const rv = Math.max(118, Math.min(206, Math.round(156 + shade * 1.4)));
    ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
    ctxR.fillRect(0, y, 512, 2);
  }

  const albedo = new THREE.CanvasTexture(cA);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(4, 4);
  albedo.anisotropy = Math.min(8, maxAniso);

  const roughness = new THREE.CanvasTexture(cR);
  roughness.wrapS = THREE.RepeatWrapping;
  roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(4, 4);
  roughness.anisotropy = Math.min(8, maxAniso);

  return { albedo, roughness };
}

export function createCrf230Textures(
  maxAniso: number,
  initialStations: RadioStation[],
  initialBand: WavebandId = 'VHF',
  initialDialPosition = 0.5,
): Crf230Textures {
  const rexine = buildBlackRexine(maxAniso);
  const grille = buildSpeakerGrille(maxAniso);
  const sonyBadgeAlbedo = buildSonyBadge(maxAniso);
  const sMeter = buildSMeterTextures(maxAniso);

  const [swWinCanvas, swWinCtx] = createCanvas(256, 128);
  drawSwBandWindow(swWinCtx, initialBand, initialStations, initialDialPosition);
  const swBandWindowAlbedo = new THREE.CanvasTexture(swWinCanvas);
  swBandWindowAlbedo.colorSpace = THREE.SRGBColorSpace;
  swBandWindowAlbedo.anisotropy = Math.min(8, maxAniso);

  const drumSw219Albedo = buildDrumSw219(maxAniso);
  const drumSw1MwLwAlbedo = buildDrumSw1MwLw(maxAniso);
  const drumFmAlbedo = buildDrumFm(maxAniso);
  const frontDeckAlbedo = buildFrontDeck(maxAniso);
  const subPanelAlbedo = buildSubPanel(maxAniso);
  const sideSelectorAlbedo = buildSideSelector(maxAniso);
  const rearLowerPanelAlbedo = buildRearLowerPanel(maxAniso);
  const batteryTubeAlbedo = buildBatteryTube(maxAniso);
  const tabletop = buildTabletop(maxAniso);

  const updateDial = (stations: RadioStation[], activeBand: WavebandId, dialPosition = 0.5) => {
    drawSwBandWindow(swWinCtx, activeBand, stations, dialPosition);
    swBandWindowAlbedo.needsUpdate = true;
  };

  const allTextures: THREE.Texture[] = [
    rexine.albedo,
    rexine.bump,
    grille.albedo,
    grille.bump,
    sonyBadgeAlbedo,
    sMeter.albedo,
    sMeter.emissive,
    swBandWindowAlbedo,
    drumSw219Albedo,
    drumSw1MwLwAlbedo,
    drumFmAlbedo,
    frontDeckAlbedo,
    subPanelAlbedo,
    sideSelectorAlbedo,
    rearLowerPanelAlbedo,
    batteryTubeAlbedo,
    tabletop.albedo,
    tabletop.roughness,
  ];

  return {
    blackRexineAlbedo: rexine.albedo,
    blackRexineBump: rexine.bump,
    speakerGrilleAlbedo: grille.albedo,
    speakerGrilleBump: grille.bump,
    sonyBadgeAlbedo,
    sMeterAlbedo: sMeter.albedo,
    sMeterEmissive: sMeter.emissive,
    swBandWindowAlbedo,
    drumSw219Albedo,
    drumSw1MwLwAlbedo,
    drumFmAlbedo,
    frontDeckAlbedo,
    subPanelAlbedo,
    sideSelectorAlbedo,
    rearLowerPanelAlbedo,
    batteryTubeAlbedo,
    tabletopAlbedo: tabletop.albedo,
    tabletopRoughness: tabletop.roughness,
    updateDial,
    dispose: () => {
      allTextures.forEach((t) => t.dispose());
    },
  };
}
