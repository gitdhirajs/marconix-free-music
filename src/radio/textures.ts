import * as THREE from 'three';
import { DEFAULT_STATIONS, getStationsForBand, RadioStation, WavebandId } from './stations';

export interface RadioTextures {
  dialAlbedo: THREE.CanvasTexture;
  dialEmissive: THREE.CanvasTexture;
  grilleAlbedo: THREE.CanvasTexture;
  grilleBump: THREE.CanvasTexture;
  grilleRoughness: THREE.CanvasTexture;
  woodAlbedo: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  bakeliteRoughness: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  rearBackplate: THREE.CanvasTexture;
  updateDialStations: (stations: RadioStation[], activeBand?: WavebandId) => void;
  dispose: () => void;
}

/**
 * Generates high-resolution, zero-dependency procedural PBR textures calibrated
 * for the classic 1957 mid-century Bakelite table radio palette:
 * - Deep espresso-chocolate reverse-painted glass dial (#130903)
 * - Warm antique parchment-cream scale window & burnished gold lettering
 * - Rich toasted golden-ochre woven basketweave speaker cloth
 */
export function createRadioTextures(
  maxAnisotropy: number,
  initialStations: RadioStation[] = DEFAULT_STATIONS,
  initialBand: WavebandId = 'VHF',
): RadioTextures {
  const dialAlbedoCanvas = document.createElement('canvas');
  const dialEmissiveCanvas = document.createElement('canvas');
  dialAlbedoCanvas.width = dialEmissiveCanvas.width = 2048;
  dialAlbedoCanvas.height = dialEmissiveCanvas.height = 768;

  drawDialCanvas(dialAlbedoCanvas, false, initialStations, initialBand);
  drawDialCanvas(dialEmissiveCanvas, true, initialStations, initialBand);

  const dialAlbedo = new THREE.CanvasTexture(dialAlbedoCanvas);
  dialAlbedo.colorSpace = THREE.SRGBColorSpace;
  dialAlbedo.anisotropy = maxAnisotropy;
  dialAlbedo.needsUpdate = true;

  const dialEmissive = new THREE.CanvasTexture(dialEmissiveCanvas);
  dialEmissive.colorSpace = THREE.SRGBColorSpace;
  dialEmissive.anisotropy = maxAnisotropy;
  dialEmissive.needsUpdate = true;

  const { albedo: grilleAlbedo, bump: grilleBump, roughness: grilleRoughness } =
    createSpeakerGrilleTextures(maxAnisotropy);
  const { albedo: woodAlbedo, bump: woodBump } = createWalnutWoodTextures(maxAnisotropy);
  const bakeliteRoughness = createBakeliteRoughnessTexture();
  const contactShadow = createContactShadowTexture();
  const rearBackplate = createRearBackplateTexture(maxAnisotropy);

  const updateDialStations = (stations: RadioStation[], activeBand: WavebandId = 'VHF') => {
    drawDialCanvas(dialAlbedoCanvas, false, stations, activeBand);
    drawDialCanvas(dialEmissiveCanvas, true, stations, activeBand);
    dialAlbedo.needsUpdate = true;
    dialEmissive.needsUpdate = true;
  };

  return {
    dialAlbedo,
    dialEmissive,
    grilleAlbedo,
    grilleBump,
    grilleRoughness,
    woodAlbedo,
    woodBump,
    bakeliteRoughness,
    contactShadow,
    rearBackplate,
    updateDialStations,
    dispose: () => {
      dialAlbedo.dispose();
      dialEmissive.dispose();
      grilleAlbedo.dispose();
      grilleBump.dispose();
      grilleRoughness.dispose();
      woodAlbedo.dispose();
      woodBump.dispose();
      bakeliteRoughness.dispose();
      contactShadow.dispose();
      rearBackplate.dispose();
    },
  };
}

/**
 * Renders the reverse-painted dark espresso glass tuning scale (2048x768),
 * dynamically printing the live location stations onto LONG, MEDIUM, and VHF bands.
 */
function drawDialCanvas(
  canvas: HTMLCanvasElement,
  emissiveOnly: boolean,
  stations: RadioStation[],
  activeBand: WavebandId = 'VHF',
): void {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);

  // Deep espresso-chocolate reverse-painted glass
  if (emissiveOnly) {
    ctx.fillStyle = '#020100';
    ctx.fillRect(0, 0, W, H);
  } else {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#160b05');
    bgGrad.addColorStop(0.5, '#110803');
    bgGrad.addColorStop(1, '#0d0602');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);
  }

  // Outer fine antique gold frame lines
  ctx.strokeStyle = emissiveOnly ? '#54350d' : '#bf9744';
  ctx.lineWidth = 5;
  ctx.strokeRect(20, 18, W - 40, H - 36);

  // Header horizontal gold sweep lines
  ctx.strokeStyle = emissiveOnly ? '#6b4514' : '#caa24f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(32, 178);
  ctx.lineTo(310, 178);
  ctx.moveTo(W - 310, 178);
  ctx.lineTo(W - 32, 178);
  ctx.stroke();

  // Brand header: E K C O   VHF/AM   R A D I O
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = emissiveOnly ? '#e8a440' : '#d6b05c';

  ctx.font = '600 40px "DM Sans", sans-serif';
  ctx.fillText('E  K  C  O', W * 0.34, 92);
  ctx.fillText('R  A  D  I  O', W * 0.652, 92);

  ctx.font = '600 28px "DM Sans", sans-serif';
  ctx.fillStyle = emissiveOnly ? '#d48d30' : '#c49b49';
  ctx.fillText('VHF/AM', W * 0.506, 92);

  // Winged antique parchment-ivory tuning scale window
  const scaleLeft = 340;
  const scaleRight = W - 340;
  const scaleTop = 152;
  const scaleBottom = 696;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(scaleLeft - 18, scaleTop);
  ctx.lineTo(scaleRight + 18, scaleTop);
  ctx.lineTo(scaleRight + 10, scaleTop + 68);
  ctx.quadraticCurveTo(
    scaleRight - 72,
    (scaleTop + scaleBottom) * 0.5,
    scaleRight + 14,
    scaleBottom - 62,
  );
  ctx.lineTo(scaleRight + 6, scaleBottom);
  ctx.lineTo(scaleLeft - 6, scaleBottom);
  ctx.lineTo(scaleLeft - 14, scaleBottom - 62);
  ctx.quadraticCurveTo(
    scaleLeft + 72,
    (scaleTop + scaleBottom) * 0.5,
    scaleLeft - 10,
    scaleTop + 68,
  );
  ctx.closePath();

  if (emissiveOnly) {
    // Warm golden-amber incandescent edge glow (deep enough to preserve dark ink contrast)
    const glow = ctx.createLinearGradient(scaleLeft, scaleTop, scaleRight, scaleTop);
    glow.addColorStop(0.0, '#b56c18');
    glow.addColorStop(0.16, '#cf913a');
    glow.addColorStop(0.5, '#b87d2e');
    glow.addColorStop(0.84, '#cf913a');
    glow.addColorStop(1.0, '#b56c18');
    ctx.fillStyle = glow;
    ctx.fill();
  } else {
    const creamGrad = ctx.createLinearGradient(0, scaleTop, 0, scaleBottom);
    creamGrad.addColorStop(0, '#dad0aa');
    creamGrad.addColorStop(0.5, '#e3dab6');
    creamGrad.addColorStop(1, '#cfc298');
    ctx.fillStyle = creamGrad;
    ctx.fill();
  }

  ctx.lineWidth = 4;
  ctx.strokeStyle = emissiveOnly ? '#7a4911' : '#a88337';
  ctx.stroke();
  ctx.restore();

  const xMin = 485;
  const xMax = W - 485;
  const trackSpan = xMax - xMin;
  const posToX = (p: number) => xMin + p * trackSpan;

  const inkColor = emissiveOnly ? '#140a03' : '#140d07';
  const bandBarColor = emissiveOnly ? '#2c1a08' : '#2a1f12';
  const numColor = emissiveOnly ? '#f2c26d' : '#e0cf9f';

  // ---------------- BAND 1: LONG WAVE ----------------
  const longTextY = 198;
  const longBarY = 232;
  const barH = 44;

  ctx.fillStyle = inkColor;
  ctx.font = '700 24px "DM Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LONG', 378, longTextY);

  const longStations = activeBand === 'LONG' ? getStationsForBand('LONG', stations) : [];
  ctx.font = '700 22px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  longStations.forEach((st) => {
    const x = posToX(st.dialPosition);
    ctx.fillText(st.dialLabel.slice(0, 12), x, longTextY - 2);
    ctx.fillRect(x - 10, longTextY + 13, 20, 9);
  });

  ctx.fillStyle = bandBarColor;
  ctx.fillRect(xMin - 24, longBarY, trackSpan + 48, barH);
  ctx.fillStyle = inkColor;
  ctx.font = '700 22px "DM Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MTRS', 378, longBarY + barH * 0.52);

  ctx.fillStyle = numColor;
  ctx.strokeStyle = numColor;
  ctx.lineWidth = 2;
  ctx.font = '600 23px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  for (let m = 1200; m <= 2000; m += 200) {
    const p = (m - 1150) / (2050 - 1150);
    const x = posToX(p);
    ctx.fillText(String(m), x, longBarY + barH * 0.56);
    ctx.beginPath();
    ctx.moveTo(x, longBarY + 2);
    ctx.lineTo(x, longBarY + 10);
    ctx.stroke();
  }

  // ---------------- BAND 2: MEDIUM WAVE ----------------
  const medBarY = 500;
  ctx.fillStyle = inkColor;
  ctx.font = '700 22px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  const medVertical = 'MEDIUM';
  for (let i = 0; i < medVertical.length; i++) {
    ctx.fillText(medVertical[i], 402, 315 + i * 28);
  }

  const medStations = activeBand === 'MED' ? getStationsForBand('MED', stations) : [];
  const medDense = medStations.length > 6;
  ctx.font = medDense ? '700 18px "DM Sans", sans-serif' : '700 22px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  medStations.forEach((st, idx) => {
    const x = posToX(st.dialPosition);
    const row = medDense ? idx % 3 : idx % 2;
    const y = medDense ? 322 + row * 56 : 342 + row * 72;
    ctx.fillStyle = inkColor;
    ctx.fillText(st.dialLabel.slice(0, 12), x, y);
    ctx.fillRect(x - 8, y + 11, 16, 7);
  });

  ctx.fillStyle = bandBarColor;
  ctx.fillRect(xMin - 24, medBarY, trackSpan + 48, barH);
  ctx.fillStyle = inkColor;
  ctx.font = '700 22px "DM Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MTRS', 378, medBarY + barH * 0.54);

  ctx.fillStyle = numColor;
  ctx.font = '600 23px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  for (let m = 200; m <= 550; m += 50) {
    const p = (m - 185) / (575 - 185);
    const x = posToX(p);
    ctx.fillText(String(m), x, medBarY + barH * 0.56);
  }

  // ---------------- BAND 3: VHF / FM ----------------
  const vhfTextY = 584;
  const vhfBarY = 618;

  ctx.fillStyle = inkColor;
  ctx.font = '700 24px "DM Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('VHF', 378, vhfTextY);

  const vhfStations = activeBand === 'VHF' ? getStationsForBand('VHF', stations) : [];
  const vhfDense = vhfStations.length > 6;
  ctx.font = vhfDense ? '700 17px "DM Sans", sans-serif' : '700 21px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  vhfStations.forEach((st, idx) => {
    const x = posToX(st.dialPosition);
    const yOffset = vhfDense ? (idx % 3 === 0 ? -16 : idx % 3 === 1 ? 0 : 16) : idx % 2 === 0 ? -8 : 10;
    ctx.fillText(st.dialLabel.slice(0, 11), x, vhfTextY + yOffset);
    ctx.fillRect(x - 7, vhfBarY - 12, 14, 6);
  });

  ctx.fillStyle = bandBarColor;
  ctx.fillRect(xMin - 24, vhfBarY, trackSpan + 48, barH);
  ctx.fillStyle = inkColor;
  ctx.font = '700 22px "DM Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MC/S', 378, vhfBarY + barH * 0.54);

  ctx.fillStyle = numColor;
  ctx.font = '600 22px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  for (let f = 86; f <= 100; f += 1) {
    const p = (f - 86.0) / (100.5 - 86.0);
    const x = posToX(p);
    ctx.fillText(String(f), x, vhfBarY + barH * 0.56);
  }

  // ---------------- RIGHT KNOB WAVEBAND LABELS ----------------
  const bandLabels = [
    { text: 'GRAM', x: scaleRight - 66, y: 214 },
    { text: 'LONG', x: scaleRight - 88, y: 336 },
    { text: 'MED', x: scaleRight - 84, y: 492 },
    { text: 'VHF', x: scaleRight - 66, y: 622 },
  ];
  ctx.fillStyle = inkColor;
  ctx.font = '700 24px "DM Sans", sans-serif';
  ctx.textAlign = 'right';
  for (const b of bandLabels) {
    ctx.fillText(b.text, b.x, b.y);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x + 12, b.y);
    ctx.lineTo(b.x + 38, b.y);
    ctx.stroke();
  }

  // ---------------- BOTTOM KNOB FUNCTION LEGENDS ----------------
  ctx.fillStyle = emissiveOnly ? '#a66d20' : '#cfa852';
  ctx.font = '600 22px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('INNER - VOLUME', 184, 682);
  ctx.fillText('OUTER - TONE', 184, 714);

  ctx.fillText('INNER - WAVEBAND', W - 184, 682);
  ctx.fillText('OUTER - TUNING', W - 184, 714);
}

/**
 * Generates the classic 1957 rich toasted-gold diamond/lozenge
 * woven speaker grille cloth texture set.
 */
function createSpeakerGrilleTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const S = 512;
  const colCanvas = document.createElement('canvas');
  const bmpCanvas = document.createElement('canvas');
  const rghCanvas = document.createElement('canvas');
  colCanvas.width = bmpCanvas.width = rghCanvas.width = S;
  colCanvas.height = bmpCanvas.height = rghCanvas.height = S;

  const cCtx = colCanvas.getContext('2d')!;
  const bCtx = bmpCanvas.getContext('2d')!;
  const rCtx = rghCanvas.getContext('2d')!;

  // Rich warm dark-brown acoustic backing behind the golden weave
  cCtx.fillStyle = '#4e3616';
  cCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#e6e6e6';
  rCtx.fillRect(0, 0, S, S);

  const cellW = 32;
  const cellH = 16;

  for (let row = -1; row <= S / cellH + 1; row++) {
    const offset = (row % 2) * (cellW * 0.5);
    for (let col = -1; col <= S / cellW + 1; col++) {
      const cx = col * cellW + offset;
      const cy = row * cellH;
      const toneShift = ((row * 17 + col * 31) % 11) - 5;

      // Rich toasted antique gold / honey-straw woven linen thread pod
      const grad = cCtx.createLinearGradient(
        cx - cellW * 0.45,
        cy - cellH * 0.4,
        cx + cellW * 0.45,
        cy + cellH * 0.4,
      );
      grad.addColorStop(0, `rgb(${156 + toneShift}, ${122 + toneShift}, ${66 + toneShift})`);
      grad.addColorStop(0.42, `rgb(${212 + toneShift}, ${182 + toneShift}, ${116 + toneShift})`);
      grad.addColorStop(0.7, `rgb(${190 + toneShift}, ${156 + toneShift}, ${90 + toneShift})`);
      grad.addColorStop(1, `rgb(${118 + toneShift}, ${88 + toneShift}, ${44 + toneShift})`);

      cCtx.fillStyle = grad;
      cCtx.beginPath();
      cCtx.ellipse(cx, cy, cellW * 0.45, cellH * 0.38, 0, 0, Math.PI * 2);
      cCtx.fill();

      cCtx.strokeStyle = 'rgba(246, 224, 170, 0.45)';
      cCtx.lineWidth = 1.2;
      cCtx.beginPath();
      cCtx.moveTo(cx - cellW * 0.34, cy - 1.5);
      cCtx.lineTo(cx + cellW * 0.34, cy - 1.5);
      cCtx.stroke();

      cCtx.strokeStyle = 'rgba(68, 44, 16, 0.48)';
      cCtx.lineWidth = 1.1;
      cCtx.beginPath();
      cCtx.moveTo(cx - cellW * 0.34, cy + 2.5);
      cCtx.lineTo(cx + cellW * 0.34, cy + 2.5);
      cCtx.stroke();

      const bGrad = bCtx.createRadialGradient(cx, cy - 1, 1, cx, cy, cellW * 0.46);
      bGrad.addColorStop(0, '#ffffff');
      bGrad.addColorStop(0.65, '#a8a8a8');
      bGrad.addColorStop(1, '#1e1e1e');
      bCtx.fillStyle = bGrad;
      bCtx.beginPath();
      bCtx.ellipse(cx, cy, cellW * 0.45, cellH * 0.38, 0, 0, Math.PI * 2);
      bCtx.fill();

      rCtx.fillStyle = '#a0a0a0';
      rCtx.beginPath();
      rCtx.ellipse(cx, cy, cellW * 0.42, cellH * 0.34, 0, 0, Math.PI * 2);
      rCtx.fill();
    }
  }

  const setupRepeat = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4.5, 2.7);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    albedo: setupRepeat(colCanvas, true),
    bump: setupRepeat(bmpCanvas, false),
    roughness: setupRepeat(rghCanvas, false),
  };
}

function createWalnutWoodTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const W = 512;
  const H = 512;
  const col = document.createElement('canvas');
  const bmp = document.createElement('canvas');
  col.width = bmp.width = W;
  col.height = bmp.height = H;

  const cCtx = col.getContext('2d')!;
  const bCtx = bmp.getContext('2d')!;

  cCtx.fillStyle = '#362114';
  cCtx.fillRect(0, 0, W, H);
  bCtx.fillStyle = '#7f7f7f';
  bCtx.fillRect(0, 0, W, H);

  for (let y = 0; y < H; y++) {
    const wave = Math.sin(y * 0.045) * 14 + Math.sin(y * 0.14) * 5;
    const band = Math.sin((y + wave) * 0.18) * 0.5 + 0.5;
    const fine = Math.sin(y * 0.9 + Math.cos(y * 0.05) * 4) * 0.5 + 0.5;

    const r = Math.round(42 + band * 24 + fine * 8);
    const g = Math.round(25 + band * 15 + fine * 5);
    const b = Math.round(15 + band * 8 + fine * 3);
    cCtx.fillStyle = `rgb(${r},${g},${b})`;
    cCtx.fillRect(0, y, W, 1);

    const hVal = Math.round(110 + band * 24 + fine * 14);
    bCtx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
    bCtx.fillRect(0, y, W, 1);
  }

  cCtx.fillStyle = 'rgba(18, 9, 4, 0.22)';
  bCtx.fillStyle = 'rgba(40, 40, 40, 0.35)';
  for (let i = 0; i < 420; i++) {
    const x = (i * 97) % W;
    const y = (i * 53) % H;
    const len = 18 + (i % 38);
    cCtx.fillRect(x, y, len, 1.3);
    bCtx.fillRect(x, y, len, 1.3);
  }

  const albedo = new THREE.CanvasTexture(col);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(3, 2);
  albedo.anisotropy = maxAnisotropy;

  const bump = new THREE.CanvasTexture(bmp);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(3, 2);
  bump.anisotropy = maxAnisotropy;

  return { albedo, bump };
}

function createBakeliteRoughnessTexture(): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#404040';
  ctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 120; i++) {
    const x = (i * 41) % S;
    const y = (i * 73) % S;
    const r = 18 + (i % 34);
    const grad = ctx.createRadialGradient(x, y, 1, x, y, r);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(98,98,98,0.16)' : 'rgba(28,28,28,0.18)');
    grad.addColorStop(1, 'rgba(64,64,64,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(S / 2, S / 2, S * 0.08, S / 2, S / 2, S * 0.48);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.45)');
  grad.addColorStop(0.85, 'rgba(0, 0, 0, 0.12)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createRearBackplateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const W = 1024;
  const H = 640;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#221610';
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,220,180,0.03)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect((i * 83) % W, (i * 47) % H, 24, 3);
  }

  ctx.fillStyle = '#c9b385';
  ctx.textAlign = 'center';
  ctx.font = '700 32px "DM Sans", sans-serif';
  ctx.fillText('E. K. COLE LTD.  ·  SOUTHEND-ON-SEA  ·  ENGLAND', W / 2, 68);

  ctx.font = '600 22px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#a9936a';
  ctx.fillText('MODEL U319  ·  VHF / AM SUPERHETERODYNE  ·  200–250V A.C./D.C.', W / 2, 108);

  ctx.strokeStyle = '#9c8358';
  ctx.lineWidth = 3;
  ctx.strokeRect(180, 520, W - 360, 74);
  ctx.fillStyle = '#c9b385';
  ctx.font = '600 18px "DM Sans", sans-serif';
  ctx.fillText('CAUTION — DISCONNECT MAINS PLUG BEFORE REMOVING BACK', W / 2, 564);

  ctx.fillStyle = '#120b07';
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 10; col++) {
      const x = 140 + col * 76;
      const y = 165 + row * 62;
      ctx.beginPath();
      ctx.roundRect(x, y, 50, 22, 11);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
