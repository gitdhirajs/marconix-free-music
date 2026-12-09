import * as THREE from 'three';
import { DEFAULT_STATIONS, getStationsForBand, RadioStation, WavebandId } from './stations';

export interface Rsz50Textures {
  walnutAlbedo: THREE.CanvasTexture;
  walnutRoughness: THREE.CanvasTexture;
  walnutBump: THREE.CanvasTexture;
  clothAlbedo: THREE.CanvasTexture;
  clothBump: THREE.CanvasTexture;
  clothRoughness: THREE.CanvasTexture;
  knobCheckeredBump: THREE.CanvasTexture;
  dialAlbedo: THREE.CanvasTexture;
  dialEmissive: THREE.CanvasTexture;
  backplateAlbedo: THREE.CanvasTexture;
  backplateAlpha: THREE.CanvasTexture;
  steelRoughness: THREE.CanvasTexture;
  tabletopAlbedo: THREE.CanvasTexture;
  tabletopRoughness: THREE.CanvasTexture;
  updateDial: (stations: RadioStation[], activeBand: WavebandId) => void;
  dispose: () => void;
}

/**
 * Generates zero-dependency high-resolution procedural PBR textures for the
 * 1950 wooden table radio (RSZ-50):
 * - Warm honey-to-medium walnut wood veneer with organic cathedral grain
 * - Pale oatmeal-champagne coarse woven speaker cloth
 * - Slanted reverse-painted dark slate-charcoal dial glass with multi-column station listings
 * - Diamond-checkered dark Bakelite knob texture
 * - Perforated kraft-tan rear hardboard panel (with true alpha cutouts for 3x6 hole clusters)
 */
export function createRsz50Textures(
  maxAnisotropy: number,
  initialStations: RadioStation[] = DEFAULT_STATIONS,
  initialBand: WavebandId = 'VHF',
): Rsz50Textures {
  const walnut = createWalnutVeneerTextures(maxAnisotropy);
  const cloth = createOatmealClothTextures(maxAnisotropy);
  const knobCheckeredBump = createCheckeredKnobBump(maxAnisotropy);
  const steelRoughness = createBrushedSteelRoughness();
  const tabletop = createDarkTabletopTextures(maxAnisotropy);
  const backplate = createPerforatedBackplateTextures(maxAnisotropy);

  const dialAlbedoCanvas = document.createElement('canvas');
  const dialEmissiveCanvas = document.createElement('canvas');
  dialAlbedoCanvas.width = dialEmissiveCanvas.width = 2048;
  dialAlbedoCanvas.height = dialEmissiveCanvas.height = 512;

  drawRsz50DialCanvas(dialAlbedoCanvas, false, initialStations, initialBand);
  drawRsz50DialCanvas(dialEmissiveCanvas, true, initialStations, initialBand);

  const dialAlbedo = new THREE.CanvasTexture(dialAlbedoCanvas);
  dialAlbedo.colorSpace = THREE.SRGBColorSpace;
  dialAlbedo.anisotropy = maxAnisotropy;

  const dialEmissive = new THREE.CanvasTexture(dialEmissiveCanvas);
  dialEmissive.colorSpace = THREE.SRGBColorSpace;
  dialEmissive.anisotropy = maxAnisotropy;

  const updateDial = (stations: RadioStation[], activeBand: WavebandId) => {
    drawRsz50DialCanvas(dialAlbedoCanvas, false, stations, activeBand);
    drawRsz50DialCanvas(dialEmissiveCanvas, true, stations, activeBand);
    dialAlbedo.needsUpdate = true;
    dialEmissive.needsUpdate = true;
  };

  return {
    walnutAlbedo: walnut.albedo,
    walnutRoughness: walnut.roughness,
    walnutBump: walnut.bump,
    clothAlbedo: cloth.albedo,
    clothBump: cloth.bump,
    clothRoughness: cloth.roughness,
    knobCheckeredBump,
    dialAlbedo,
    dialEmissive,
    backplateAlbedo: backplate.albedo,
    backplateAlpha: backplate.alpha,
    steelRoughness,
    tabletopAlbedo: tabletop.albedo,
    tabletopRoughness: tabletop.roughness,
    updateDial,
    dispose() {
      walnut.albedo.dispose();
      walnut.roughness.dispose();
      walnut.bump.dispose();
      cloth.albedo.dispose();
      cloth.bump.dispose();
      cloth.roughness.dispose();
      knobCheckeredBump.dispose();
      dialAlbedo.dispose();
      dialEmissive.dispose();
      backplate.albedo.dispose();
      backplate.alpha.dispose();
      steelRoughness.dispose();
      tabletop.albedo.dispose();
      tabletop.roughness.dispose();
    },
  };
}

/**
 * Draws the iconic slanted dark-slate reverse-painted glass dial of the RSZ-50:
 * - Ornate circular emblem on the left
 * - Multi-band top frequency tracks in crimson/amber
 * - Crisp multi-column vintage white/ice-blue station table across the center
 * - Right side open circular port for the glowing green EM4 Magic Eye tube
 * - Far right 3-box waveband indicator stack
 */
function drawRsz50DialCanvas(
  canvas: HTMLCanvasElement,
  emissiveOnly: boolean,
  stations: RadioStation[],
  activeBand: WavebandId,
): void {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);

  // Dark smoked slate-charcoal glass backing (matches photo 1)
  if (emissiveOnly) {
    ctx.fillStyle = '#030405';
    ctx.fillRect(0, 0, W, H);
    // Warm subtle edge-lit incandescent wash from left/right dial lamps
    const lampWash = ctx.createLinearGradient(0, 0, W, 0);
    lampWash.addColorStop(0.0, 'rgba(218, 152, 68, 0.24)');
    lampWash.addColorStop(0.18, 'rgba(180, 126, 58, 0.10)');
    lampWash.addColorStop(0.5, 'rgba(155, 114, 62, 0.08)');
    lampWash.addColorStop(0.82, 'rgba(180, 126, 58, 0.11)');
    lampWash.addColorStop(1.0, 'rgba(218, 152, 68, 0.24)');
    ctx.fillStyle = lampWash;
    ctx.fillRect(0, 0, W, H);
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#292f36');
    bg.addColorStop(0.5, '#22282e');
    bg.addColorStop(1, '#1c2127');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
  }

  // Subtle metallic silver-grey inner border framing the slanted glass
  ctx.strokeStyle = emissiveOnly ? '#5b4b32' : '#70777f';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 24, W - 84, H - 48);

  // Inner vertical dividers separating emblem (left) and magic-eye/band box (right)
  ctx.strokeStyle = emissiveOnly ? '#4a3d2a' : '#575f68';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(300, 32);
  ctx.lineTo(300, H - 32);
  ctx.moveTo(W - 350, 32);
  ctx.lineTo(W - 350, H - 32);
  ctx.stroke();

  // --- Left Ornate Vintage Circular Emblem (non-infringing classic RSZ-50 crest) ---
  const embX = 172;
  const embY = H * 0.5;
  ctx.save();
  ctx.strokeStyle = emissiveOnly ? '#d9a452' : '#bcc4cc';
  ctx.fillStyle = emissiveOnly ? '#e0ae5c' : '#cbd3db';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(embX, embY, 64, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(embX, embY, 52, 0, Math.PI * 2);
  ctx.stroke();

  // Horizontal decorative radio-wave wings inside emblem
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(embX - 78, embY + i * 10);
    ctx.lineTo(embX - 54, embY + i * 10);
    ctx.moveTo(embX + 54, embY + i * 10);
    ctx.lineTo(embX + 78, embY + i * 10);
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 22px "Fraunces", serif';
  ctx.fillText('VINTAGE', embX, embY - 11);
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText('RSZ-50', embX, embY + 15);
  ctx.restore();

  // --- Main Center Scale Region ---
  const xMin = 355;
  const xMax = W - 405;
  const span = xMax - xMin;
  const posToX = (p: number) => xMin + p * span;

  // Top calibrated frequency tracks matching the RSZ-50's 3 real radio bands: SW / MED / LONG
  const swActive = activeBand === 'SW';
  const medActive = activeBand === 'MED';
  const longActive = activeBand === 'LONG';

  const trackColor = swActive
    ? emissiveOnly
      ? '#ff7a48'
      : '#e26244'
    : emissiveOnly
      ? 'rgba(232, 106, 58, 0.34)'
      : 'rgba(198, 80, 56, 0.42)';
  const amberColor = medActive
    ? emissiveOnly
      ? '#ffcb6b'
      : '#e8c47a'
    : emissiveOnly
      ? 'rgba(229, 178, 91, 0.34)'
      : 'rgba(199, 167, 108, 0.42)';
  const longColor = longActive
    ? emissiveOnly
      ? '#fff0cc'
      : '#f0f5fa'
    : emissiveOnly
      ? 'rgba(242, 223, 184, 0.34)'
      : 'rgba(213, 221, 228, 0.42)';

  // Track 1: Short Wave (3.2 - 21.8 MHz) in vintage vermilion-red
  const yTrack1 = 88;
  ctx.strokeStyle = trackColor;
  ctx.lineWidth = swActive ? 3.5 : 2;
  ctx.beginPath();
  ctx.moveTo(xMin - 16, yTrack1);
  ctx.lineTo(xMax + 16, yTrack1);
  ctx.stroke();

  ctx.fillStyle = trackColor;
  ctx.font = swActive ? '700 18px "IBM Plex Mono", monospace' : '600 16px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  for (let f = 4; f <= 20; f += 2) {
    const p = (f - 3.2) / (21.8 - 3.2);
    const x = posToX(p);
    ctx.beginPath();
    ctx.moveTo(x, yTrack1 - 7);
    ctx.lineTo(x, yTrack1 + 7);
    ctx.stroke();
    ctx.fillText(String(f), x, yTrack1 - 18);
  }
  ctx.textAlign = 'right';
  ctx.font = '700 16px "DM Sans", sans-serif';
  ctx.fillText('SW', xMin - 24, yTrack1 + 1);

  // Track 2: Medium Wave (200 - 550 MTRS) in warm gold
  const yTrack2 = 138;
  ctx.strokeStyle = amberColor;
  ctx.lineWidth = medActive ? 3.5 : 2;
  ctx.beginPath();
  ctx.moveTo(xMin - 16, yTrack2);
  ctx.lineTo(xMax + 16, yTrack2);
  ctx.stroke();

  ctx.fillStyle = amberColor;
  ctx.font = medActive ? '700 18px "IBM Plex Mono", monospace' : '600 16px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  for (let m = 200; m <= 550; m += 50) {
    const p = (m - 185) / (575 - 185);
    const x = posToX(p);
    ctx.beginPath();
    ctx.moveTo(x, yTrack2 - 6);
    ctx.lineTo(x, yTrack2 + 6);
    ctx.stroke();
    ctx.fillText(String(m), x, yTrack2 - 16);
  }
  ctx.textAlign = 'right';
  ctx.font = '700 16px "DM Sans", sans-serif';
  ctx.fillText('MED', xMin - 24, yTrack2 + 1);

  // Track 3: Long Wave (1200 - 2000 MTRS) in crisp white-blue
  const yTrack3 = 184;
  ctx.strokeStyle = longColor;
  ctx.lineWidth = longActive ? 3.5 : 2;
  ctx.beginPath();
  ctx.moveTo(xMin - 16, yTrack3);
  ctx.lineTo(xMax + 16, yTrack3);
  ctx.stroke();

  ctx.fillStyle = longColor;
  ctx.font = longActive ? '700 17px "IBM Plex Mono", monospace' : '600 15px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  for (let m = 1200; m <= 2000; m += 200) {
    const p = (m - 1150) / (2050 - 1150);
    const x = posToX(p);
    ctx.beginPath();
    ctx.moveTo(x, yTrack3 - 5);
    ctx.lineTo(x, yTrack3 + 5);
    ctx.stroke();
    ctx.fillText(String(m), x, yTrack3 - 15);
  }
  ctx.textAlign = 'right';
  ctx.font = '700 16px "DM Sans", sans-serif';
  ctx.fillText('LONG', xMin - 24, yTrack3 + 1);

  // --- Active-Band-Only Station Matrix (cleanly displays ONLY stations on the selected waveband) ---
  ctx.strokeStyle = emissiveOnly ? 'rgba(218, 175, 102, 0.16)' : 'rgba(180, 194, 206, 0.16)';
  ctx.lineWidth = 1.5;
  for (let row = 0; row < 4; row++) {
    const y = 236 + row * 64;
    ctx.beginPath();
    ctx.moveTo(xMin - 12, y);
    ctx.lineTo(xMax + 12, y);
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (activeBand === 'GRAM') {
    ctx.fillStyle = emissiveOnly ? '#ffda8c' : '#eef4fa';
    ctx.font = '700 26px "DM Sans", sans-serif';
    ctx.fillText('GRAMOPHONE  ·  78 RPM PHONO INPUT', (xMin + xMax) * 0.5, 330);
  } else {
    const activeStations = getStationsForBand(activeBand, stations);
    const activeTrackY = activeBand === 'SW' ? yTrack1 : activeBand === 'MED' ? yTrack2 : yTrack3;
    const primaryInk = emissiveOnly ? '#ffdc96' : '#f4f8fc';
    const subInk = emissiveOnly ? '#d9a452' : '#b7c3ce';
    const guideInk = emissiveOnly ? 'rgba(255, 210, 128, 0.34)' : 'rgba(230, 238, 246, 0.28)';

    // Active band header tag on left margin of station matrix
    ctx.save();
    ctx.textAlign = 'right';
    ctx.fillStyle = primaryInk;
    ctx.font = '700 18px "IBM Plex Mono", monospace';
    const bandBadge = activeBand === 'SW' ? 'SW' : activeBand === 'MED' ? 'MED' : 'LONG';
    ctx.fillText(bandBadge, xMin - 24, 330);
    ctx.restore();

    // Spread active-band stations across 2 rows (<=6) or 3 spacious rows (>6) so every station stays razor-clear
    const dense = activeStations.length > 6;
    const rowYs = dense ? [246, 326, 406] : [286, 382];
    activeStations.forEach((st, idx) => {
      const x = posToX(st.dialPosition);
      const y = rowYs[idx % rowYs.length];

      // Fine vertical alignment hairline connecting station marker up to its exact scale track
      ctx.strokeStyle = guideInk;
      ctx.lineWidth = dense ? 1.5 : 2;
      ctx.beginPath();
      ctx.moveTo(x, activeTrackY + 10);
      ctx.lineTo(x, y - 16);
      ctx.stroke();

      // Station marker bar & crisp name
      ctx.fillStyle = primaryInk;
      ctx.font = dense ? '700 20px "DM Sans", sans-serif' : '700 24px "DM Sans", sans-serif';
      ctx.fillText(st.dialLabel.slice(0, 12), x, y);
      ctx.fillRect(x - 11, y + 14, 22, 4);

      // Calibrated frequency reading underneath for effortless tuning
      ctx.fillStyle = subInk;
      ctx.font = dense ? '600 13px "IBM Plex Mono", monospace' : '600 15px "IBM Plex Mono", monospace';
      const freqLabel =
        activeBand === 'SW'
          ? `${st.frequency.toFixed(1)} MHz`
          : `${Math.round(st.frequency)} m`;
      ctx.fillText(freqLabel, x, y + 30);
    });
  }

  // --- Right Side: Magic Eye Window Ring + Waveband Indicator Boxes ---
  const eyeX = W - 262;
  const eyeY = H * 0.56;
  ctx.strokeStyle = emissiveOnly ? '#967c4c' : '#8e97a1';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, 44, 0, Math.PI * 2);
  ctx.stroke();

  // Dark recess behind the physical 3D EM4 Magic Eye mesh
  ctx.fillStyle = '#080b0a';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, 40, 0, Math.PI * 2);
  ctx.fill();

  // Authentic 1950 RSZ-50 Waveband Indicator Boxes (SW / MED / LONG / GRAM)
  const bandLabels: Array<{ id: WavebandId; label: string; y: number }> = [
    { id: 'SW', label: 'SW', y: 150 },
    { id: 'MED', label: 'MED', y: 230 },
    { id: 'LONG', label: 'LONG', y: 310 },
    { id: 'GRAM', label: 'GRAM', y: 390 },
  ];

  const boxX = W - 178;
  const boxW = 94;
  const boxH = 54;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  bandLabels.forEach((b) => {
    const isActive = b.id === activeBand;
    ctx.strokeStyle = isActive
      ? emissiveOnly
        ? '#ffd078'
        : '#eef4fa'
      : emissiveOnly
        ? '#6c5a3c'
        : '#76808a';
    ctx.lineWidth = isActive ? 4 : 2;
    ctx.strokeRect(boxX, b.y - boxH / 2, boxW, boxH);

    ctx.fillStyle = isActive
      ? emissiveOnly
        ? '#ffda8c'
        : '#f4f8fc'
      : emissiveOnly
        ? '#8f7750'
        : '#95a0aa';
    ctx.font = isActive ? '700 20px "IBM Plex Mono", monospace' : '600 18px "IBM Plex Mono", monospace';
    ctx.fillText(b.label, boxX + boxW / 2, b.y);

    // Classic horizontal pointer bar extending right on the active band
    if (isActive) {
      ctx.fillStyle = emissiveOnly ? '#ffdc96' : '#ffffff';
      ctx.fillRect(boxX + boxW + 8, b.y - 4, 46, 8);
    }
  });
}

/**
 * Generates warm honey-to-medium walnut wood veneer textures (albedo, roughness, bump)
 * matching the richly varnished curved cabinet of the RSZ-50 in photo 1.
 */
function createWalnutVeneerTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const S = 1024;
  const albedoCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  albedoCanvas.width = roughCanvas.width = bumpCanvas.width = S;
  albedoCanvas.height = roughCanvas.height = bumpCanvas.height = S;

  const aCtx = albedoCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Base warm golden-chestnut walnut gradient
  const baseGrad = aCtx.createLinearGradient(0, 0, S, 0);
  baseGrad.addColorStop(0.0, '#6e401d');
  baseGrad.addColorStop(0.24, '#885126');
  baseGrad.addColorStop(0.5, '#7a4620');
  baseGrad.addColorStop(0.76, '#92592c');
  baseGrad.addColorStop(1.0, '#6c3e1b');
  aCtx.fillStyle = baseGrad;
  aCtx.fillRect(0, 0, S, S);

  rCtx.fillStyle = 'rgb(92,92,92)';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, S, S);

  // Flowing walnut figure bands & fine wood pores
  for (let i = 0; i < 420; i++) {
    const xBase = (i / 420) * S;
    const waveFreq = 0.0045 + (i % 7) * 0.0007;
    const waveAmp = 14 + (i % 9) * 4;
    const phase = i * 0.37;
    const dark = i % 3 === 0;
    const alpha = dark ? 0.16 + (i % 5) * 0.03 : 0.11 + (i % 4) * 0.025;

    aCtx.strokeStyle = dark
      ? `rgba(42, 20, 8, ${alpha.toFixed(2)})`
      : `rgba(176, 118, 60, ${alpha.toFixed(2)})`;
    aCtx.lineWidth = dark ? 2.4 : 1.8;

    rCtx.strokeStyle = dark ? 'rgba(135,135,135,0.22)' : 'rgba(72,72,72,0.18)';
    rCtx.lineWidth = 2.2;

    bCtx.strokeStyle = dark ? 'rgba(96,96,96,0.22)' : 'rgba(156,156,156,0.18)';
    bCtx.lineWidth = 1.8;

    aCtx.beginPath();
    rCtx.beginPath();
    bCtx.beginPath();
    for (let y = 0; y <= S; y += 32) {
      const dx = Math.sin(y * waveFreq + phase) * waveAmp + Math.cos(y * 0.011 + i * 0.13) * 5;
      const px = xBase + dx;
      if (y === 0) {
        aCtx.moveTo(px, y);
        rCtx.moveTo(px, y);
        bCtx.moveTo(px, y);
      } else {
        aCtx.lineTo(px, y);
        rCtx.lineTo(px, y);
        bCtx.lineTo(px, y);
      }
    }
    aCtx.stroke();
    rCtx.stroke();
    bCtx.stroke();
  }

  // Subtle natural cross-grain shimmer & vintage satin patina
  for (let i = 0; i < 900; i++) {
    const x = (i * 197) % S;
    const y = (i * 313) % S;
    aCtx.fillStyle = i % 2 === 0 ? 'rgba(30, 14, 5, 0.12)' : 'rgba(195, 138, 76, 0.07)';
    aCtx.fillRect(x, y, 2, 18 + (i % 24));
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.anisotropy = maxAnisotropy;

  const roughness = new THREE.CanvasTexture(roughCanvas);
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;

  return { albedo, roughness, bump };
}

/**
 * Generates coarse pale champagne / oatmeal linen speaker cloth matching photo 1.
 */
function createOatmealClothTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const S = 512;
  const albedoCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  albedoCanvas.width = bumpCanvas.width = roughCanvas.width = S;
  albedoCanvas.height = bumpCanvas.height = roughCanvas.height = S;

  const aCtx = albedoCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;

  aCtx.fillStyle = '#9c8c6c';
  aCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#303030';
  bCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#d8d8d8';
  rCtx.fillRect(0, 0, S, S);

  const cell = 12;
  for (let y = 0; y < S; y += cell) {
    for (let x = 0; x < S; x += cell) {
      const parity = ((x / cell) + (y / cell)) % 2 === 0;
      const jitter = (((x * 13 + y * 29) % 17) - 8) * 1.1;
      const r = Math.min(255, Math.max(0, Math.round((parity ? 206 : 186) + jitter)));
      const g = Math.min(255, Math.max(0, Math.round((parity ? 192 : 172) + jitter * 0.9)));
      const b = Math.min(255, Math.max(0, Math.round((parity ? 156 : 138) + jitter * 0.7)));

      aCtx.fillStyle = `rgb(${r},${g},${b})`;
      if (parity) {
        aCtx.fillRect(x + 1, y + 2, cell - 2, cell - 4);
      } else {
        aCtx.fillRect(x + 2, y + 1, cell - 4, cell - 2);
      }

      // Dark woven interstices so speaker cloth looks breathable & authentic
      aCtx.fillStyle = 'rgba(42, 34, 22, 0.34)';
      aCtx.fillRect(x, y, 2, 2);

      bCtx.fillStyle = parity ? '#d2d2d2' : '#969696';
      bCtx.fillRect(x + 2, y + 2, cell - 4, cell - 4);

      rCtx.fillStyle = parity ? '#bcbcbc' : '#dcdcdc';
      rCtx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    }
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(5.5, 3.0);
  albedo.anisotropy = maxAnisotropy;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(5.5, 3.0);

  const roughness = new THREE.CanvasTexture(roughCanvas);
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(5.5, 3.0);

  return { albedo, bump, roughness };
}

/**
 * Generates diamond-checkered knurling bump texture for the large Bakelite knobs in photo 1.
 */
function createCheckeredKnobBump(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#404040';
  ctx.fillRect(0, 0, S, S);

  const step = 16;
  for (let y = 0; y < S; y += step) {
    for (let x = 0; x < S; x += step) {
      const even = ((x / step) + (y / step)) % 2 === 0;
      ctx.fillStyle = even ? '#d8d8d8' : '#707070';
      ctx.beginPath();
      ctx.moveTo(x + step / 2, y + 1);
      ctx.lineTo(x + step - 1, y + step / 2);
      ctx.lineTo(x + step / 2, y + step - 1);
      ctx.lineTo(x + 1, y + step / 2);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates the authentic tan pressed-fiberboard rear backplate from photo 2:
 * - 3 rows x 6 columns of hexagonal clusters of circular vent holes (true alpha cutouts!)
 * - Top two wide horizontal vent slots
 * - Vintage dark-brown tube layout schematic & socket labels
 */
function createPerforatedBackplateTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  alpha: THREE.CanvasTexture;
} {
  const W = 1024;
  const H = 740;
  const albedoCanvas = document.createElement('canvas');
  const alphaCanvas = document.createElement('canvas');
  albedoCanvas.width = alphaCanvas.width = W;
  albedoCanvas.height = alphaCanvas.height = H;

  const aCtx = albedoCanvas.getContext('2d')!;
  const mCtx = alphaCanvas.getContext('2d')!;

  // Kraft-tan fiberboard surface
  const grad = aCtx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#c8b291');
  grad.addColorStop(0.5, '#bda583');
  grad.addColorStop(1, '#ae9674');
  aCtx.fillStyle = grad;
  aCtx.fillRect(0, 0, W, H);

  // Subtle fiberboard speckles
  for (let i = 0; i < 1600; i++) {
    const x = (i * 97) % W;
    const y = (i * 149) % H;
    aCtx.fillStyle = i % 2 === 0 ? 'rgba(92, 68, 42, 0.08)' : 'rgba(240, 224, 198, 0.08)';
    aCtx.fillRect(x, y, 4 + (i % 6), 2);
  }

  // Opaque white alpha mask initially (black = perforated cutout holes)
  mCtx.fillStyle = '#ffffff';
  mCtx.fillRect(0, 0, W, H);

  const punchHole = (cx: number, cy: number, r: number) => {
    mCtx.fillStyle = '#000000';
    mCtx.beginPath();
    mCtx.arc(cx, cy, r, 0, Math.PI * 2);
    mCtx.fill();

    // Subtle dark bevel around punched hole edge on albedo
    aCtx.strokeStyle = '#5c462e';
    aCtx.lineWidth = 2;
    aCtx.beginPath();
    aCtx.arc(cx, cy, r + 1, 0, Math.PI * 2);
    aCtx.stroke();
  };

  // Top two elongated vent slots (matching photo 2)
  mCtx.fillStyle = '#000000';
  mCtx.fillRect(92, 16, 376, 20);
  mCtx.fillRect(556, 16, 376, 20);

  // 3 rows x 6 columns of hexagonal/diamond hole clusters (19 holes per cluster!)
  const cols = 6;
  const rows = 3;
  const startX = 148;
  const stepX = 145;
  const startY = 128;
  const stepY = 136;

  // Relative offsets for a 19-hole rounded hexagonal cluster (rows of 3, 4, 5, 4, 3 holes)
  const clusterRows = [
    { dy: -36, count: 3 },
    { dy: -18, count: 4 },
    { dy: 0, count: 5 },
    { dy: 18, count: 4 },
    { dy: 36, count: 3 },
  ];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = startX + c * stepX;
      const cy = startY + r * stepY;
      for (const cr of clusterRows) {
        const spacing = 22;
        const rowStartX = cx - ((cr.count - 1) * spacing) / 2;
        for (let k = 0; k < cr.count; k++) {
          punchHole(rowStartX + k * spacing, cy + cr.dy, 6.2);
        }
      }
    }
  }

  // Printed dark-brown workshop crest & schematic diagram on lower third (matches photo 2)
  const ink = '#4a3624';
  aCtx.strokeStyle = ink;
  aCtx.fillStyle = ink;
  aCtx.textAlign = 'center';
  aCtx.textBaseline = 'middle';

  // Small circular emblem
  aCtx.lineWidth = 2.5;
  aCtx.beginPath();
  aCtx.arc(W / 2, 502, 22, 0, Math.PI * 2);
  aCtx.stroke();
  aCtx.beginPath();
  aCtx.moveTo(W / 2 - 28, 502);
  aCtx.lineTo(W / 2 + 28, 502);
  aCtx.moveTo(W / 2, 474);
  aCtx.lineTo(W / 2, 530);
  aCtx.stroke();

  aCtx.font = '700 18px "DM Sans", sans-serif';
  aCtx.fillText('VINTAGE RADIO WORKSHOP  ·  CLASSIC TUBE RECEIVER', W / 2, 544);
  aCtx.font = '600 14px "IBM Plex Mono", monospace';
  aCtx.fillText('TYPE RSZ-50  ·  SUPERHETERODYNE  ·  110 / 220V A.C.  50 Hz', W / 2, 568);

  // Tube layout schematic box (bottom center)
  const boxX = W / 2 - 122;
  const boxY = 610;
  const boxW = 244;
  const boxH = 104;
  aCtx.lineWidth = 2;
  aCtx.strokeRect(boxX, boxY, boxW, boxH);

  // Speaker cone icon inside schematic
  aCtx.beginPath();
  aCtx.arc(W / 2, boxY + 26, 16, Math.PI, Math.PI * 2);
  aCtx.stroke();

  // 6 valve circles along bottom of schematic
  const tubeNames = ['EM4', 'ECH21', 'ECH21', 'EBL21', 'AZ1', 'PWR'];
  aCtx.font = '700 11px "IBM Plex Mono", monospace';
  tubeNames.forEach((label, idx) => {
    const tx = boxX + 24 + idx * 39;
    const ty = boxY + 76;
    aCtx.beginPath();
    aCtx.arc(tx, ty, 15, 0, Math.PI * 2);
    aCtx.stroke();
    aCtx.fillText(label, tx, ty);
  });

  // Left Antenna/Earth, Center-Left Phono, Center-Right External Speaker cutouts & labels
  aCtx.font = '600 13px "IBM Plex Mono", monospace';
  aCtx.textAlign = 'right';
  aCtx.fillText('ANT', 132, 622);
  aCtx.fillText('GND', 132, 654);
  punchHole(152, 622, 8);
  punchHole(152, 654, 8);

  aCtx.textAlign = 'center';
  aCtx.fillText('PHONO ADAPTER', 300, 620);
  punchHole(282, 646, 8);
  punchHole(318, 646, 8);

  aCtx.fillText('EXT. SPEAKER', 734, 620);
  punchHole(716, 646, 8);
  punchHole(752, 646, 8);

  aCtx.fillText('MAINS', 862, 540);
  mCtx.fillStyle = '#000000';
  mCtx.fillRect(844, 552, 36, 18);

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = maxAnisotropy;

  const alpha = new THREE.CanvasTexture(alphaCanvas);
  alpha.anisotropy = maxAnisotropy;

  return { albedo, alpha };
}

function createBrushedSteelRoughness(): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgb(138,138,138)';
  ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y++) {
    const v = 115 + ((y * 37) % 55);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, S, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createDarkTabletopTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const S = 512;
  const aCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  aCanvas.width = rCanvas.width = S;
  aCanvas.height = rCanvas.height = S;
  const aCtx = aCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;

  aCtx.fillStyle = '#2d1e15';
  aCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = 'rgb(132,132,132)';
  rCtx.fillRect(0, 0, S, S);

  for (let i = 0; i < 160; i++) {
    const y = (i / 160) * S;
    const h = 1 + (i % 5);
    aCtx.fillStyle = i % 3 === 0 ? 'rgba(18,10,6,0.28)' : 'rgba(84,56,38,0.16)';
    aCtx.fillRect(0, y, S, h);
    rCtx.fillStyle = i % 3 === 0 ? 'rgba(165,165,165,0.22)' : 'rgba(102,102,102,0.18)';
    rCtx.fillRect(0, y, S, h);
  }

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(3, 2);
  albedo.anisotropy = maxAnisotropy;

  const roughness = new THREE.CanvasTexture(rCanvas);
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(3, 2);

  return { albedo, roughness };
}
