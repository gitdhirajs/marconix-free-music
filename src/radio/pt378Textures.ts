import * as THREE from 'three';
import { getStationsForBand, RadioStation, WavebandId } from './stations';

export interface Pt378Textures {
  redRexineAlbedo: THREE.CanvasTexture;
  redRexineBump: THREE.CanvasTexture;
  creamRexineAlbedo: THREE.CanvasTexture;
  creamRexineBump: THREE.CanvasTexture;
  grilleAlbedo: THREE.CanvasTexture;
  grilleBump: THREE.CanvasTexture;
  dialAlbedo: THREE.CanvasTexture;
  sidePlateAlbedo: THREE.CanvasTexture;
  pcbAlbedo: THREE.CanvasTexture;
  pcbMetalness: THREE.CanvasTexture;
  pcbRoughness: THREE.CanvasTexture;
  backInnerNoteAlbedo: THREE.CanvasTexture;
  tabletopAlbedo: THREE.CanvasTexture;
  tabletopRoughness: THREE.CanvasTexture;
  updateDial: (stations: RadioStation[], activeBand: WavebandId) => void;
  dispose: () => void;
}

/**
 * Draws the iconic 1961 PT378 circular coral-red & cream reverse-printed rotary tuning scale
 * (matching BLOSM-839-20181 & BLOSM-839-20182, with live local station names and brand-safe lettering).
 * Dial rotates so the tuned station aligns directly with the 12 o'clock brass reference stud!
 */
function paintPt378CircularDial(
  ctx: CanvasRenderingContext2D,
  S: number,
  stations: RadioStation[],
  activeBand: WavebandId,
): void {
  const cx = S / 2;
  const cy = S / 2;
  const R = S * 0.48;

  ctx.clearRect(0, 0, S, S);

  // Soft translucent ivory-cream circular dial face
  const bg = ctx.createRadialGradient(cx, cy, R * 0.16, cx, cy, R);
  bg.addColorStop(0.0, '#f4efe0');
  bg.addColorStop(0.76, '#f6f2e4');
  bg.addColorStop(0.96, '#ebe5d4');
  bg.addColorStop(1.0, '#dfd8c6');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();

  // Signature Outer Coral-Red Translucent Ring (exact look of BLOSM-839-20182!)
  ctx.strokeStyle = '#cf5258';
  ctx.lineWidth = R * 0.125;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.9, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp subtle white hairline ring inside coral border
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.83, 0, Math.PI * 2);
  ctx.stroke();

  // Vertical double center divider lines splitting Left Half (VHF/MW) and Right Half (LW)
  ctx.strokeStyle = '#3d362e';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy - R * 0.94);
  ctx.lineTo(cx - 8, cy - R * 0.28);
  ctx.moveTo(cx + 8, cy - R * 0.94);
  ctx.lineTo(cx + 8, cy - R * 0.28);
  ctx.moveTo(cx - 8, cy + R * 0.28);
  ctx.lineTo(cx - 8, cy + R * 0.94);
  ctx.moveTo(cx + 8, cy + R * 0.28);
  ctx.lineTo(cx + 8, cy + R * 0.94);
  ctx.stroke();

  // Helper to draw text tangentially around the circular scale
  const drawArcLabel = (
    text: string,
    angleRad: number,
    radius: number,
    font: string,
    color: string,
  ) => {
    ctx.save();
    ctx.translate(cx + Math.cos(angleRad) * radius, cy + Math.sin(angleRad) * radius);
    ctx.rotate(angleRad + Math.PI / 2);
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };

  // Helper to draw radial station names pointing inward like BLOSM-839-20182!
  const drawRadialLabel = (
    text: string,
    angleRad: number,
    radius: number,
    font: string,
    color: string,
    flipLeft: boolean,
  ) => {
    ctx.save();
    ctx.translate(cx + Math.cos(angleRad) * radius, cy + Math.sin(angleRad) * radius);
    ctx.rotate(flipLeft ? angleRad + Math.PI : angleRad);
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };

  // --- Left Semicircle (angle from -102 deg at top-left counter-clockwise to +102 deg at bottom-left) ---
  // Calibrated outer frequency / meter numerals along the coral ring
  const leftTicks =
    activeBand === 'VHF'
      ? ['86', '88', '90', '92', '94', '96', '98', '100']
      : ['200', '250', '300', '350', '400', '450', '500', '550'];

  leftTicks.forEach((lbl, idx) => {
    const t = idx / (leftTicks.length - 1);
    // Top-left (-104 deg) sweeping down left side to bottom-left (-256 deg)
    const ang = THREE.MathUtils.degToRad(-104 - t * 152);
    drawArcLabel(lbl, ang, R * 0.9, '700 30px "IBM Plex Mono", monospace', '#2c1715');

    // Fine dot tick inside coral band
    const dx = cx + Math.cos(ang) * R * 0.78;
    const dy = cy + Math.sin(ang) * R * 0.78;
    ctx.fillStyle = '#3c3229';
    ctx.beginPath();
    ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Right Semicircle: Long Wave 2000 -> 1200 MTRS along the coral ring (exact match to BLOSM-839-20182!)
  const rightTicks = ['2000', '1800', '1600', '1400', '1200'];
  rightTicks.forEach((lbl, idx) => {
    const t = idx / (rightTicks.length - 1);
    const ang = THREE.MathUtils.degToRad(-76 + t * 152);
    drawArcLabel(lbl, ang, R * 0.9, '700 30px "IBM Plex Mono", monospace', '#2c1715');

    const dx = cx + Math.cos(ang) * R * 0.78;
    const dy = cy + Math.sin(ang) * R * 0.78;
    ctx.fillStyle = '#3c3229';
    ctx.beginPath();
    ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Plot Medium Wave (M.W.) Live Stations radially along the Left Semicircle only when on MED band
  const medStations = activeBand === 'MED' ? getStationsForBand('MED', stations) : [];
  medStations.forEach((st, idx) => {
    const ang = THREE.MathUtils.degToRad(-106 - st.dialPosition * 148);
    const rad = idx % 2 === 0 ? R * 0.62 : R * 0.5;
    drawRadialLabel(
      st.dialLabel.slice(0, 10).toUpperCase(),
      ang,
      rad,
      '700 22px "DM Sans", sans-serif',
      '#1e1a16',
      true,
    );
    // Tiny station index pip
    const px = cx + Math.cos(ang) * (rad + R * 0.13);
    const py = cy + Math.sin(ang) * (rad + R * 0.13);
    ctx.fillStyle = '#b4353d';
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Plot Long Wave (L.W.) Live Stations radially along the Right Semicircle only when on LONG band
  const longStations = activeBand === 'LONG' ? getStationsForBand('LONG', stations) : [];
  longStations.forEach((st, idx) => {
    const ang = THREE.MathUtils.degToRad(-74 + st.dialPosition * 148);
    const rad = idx % 2 === 0 ? R * 0.6 : R * 0.48;
    drawRadialLabel(
      st.dialLabel.slice(0, 10).toUpperCase(),
      ang,
      rad,
      '700 21px "DM Sans", sans-serif',
      '#352e27',
      false,
    );
    const px = cx + Math.cos(ang) * (rad + R * 0.13);
    const py = cy + Math.sin(ang) * (rad + R * 0.13);
    ctx.fillStyle = '#b4353d';
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Signature small "L.W." and "M.W." directional badge arrows near top-right & bottom-left divider
  ctx.fillStyle = '#3b352f';
  ctx.font = '700 19px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('L.W.', cx + 44, cy - R * 0.72);
  ctx.fillText('M.W.', cx - 46, cy + R * 0.72);

  // Subtle brand-safe model stamp near inner ring
  drawArcLabel('EKCO PT378', THREE.MathUtils.degToRad(90), R * 0.34, '700 18px "DM Sans", sans-serif', '#8a4c4e');

  // Center Coral-Red Ring around the brass hub cap (exact detail from BLOSM-839-20182!)
  ctx.strokeStyle = '#d45a60';
  ctx.lineWidth = R * 0.095;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.24, 0, Math.PI * 2);
  ctx.stroke();
}

/**
 * Generates authentic 1961 pebble-grained Rexine leatherette (either rose-coral red or warm ivory cream).
 */
function createRexineTextures(
  maxAnisotropy: number,
  variant: 'red' | 'cream',
): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const S = 512;
  const aCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  aCanvas.width = bCanvas.width = S;
  aCanvas.height = bCanvas.height = S;
  const aCtx = aCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;

  if (variant === 'red') {
    // Rich 1961 British cherry-crimson Rexine (balanced for studio key lighting to match BLOSM-839-20181/20184!)
    aCtx.fillStyle = '#a42e36';
    aCtx.fillRect(0, 0, S, S);
  } else {
    // Soft warm vintage ivory-cream Rexine wrap
    aCtx.fillStyle = '#ece3c8';
    aCtx.fillRect(0, 0, S, S);
  }

  bCtx.fillStyle = 'rgb(118,118,118)';
  bCtx.fillRect(0, 0, S, S);

  // Fine organic leatherette pebble grain cells
  for (let i = 0; i < 6500; i++) {
    const x = (i * 173 + (i % 19) * 11) % S;
    const y = (i * 269 + (i % 13) * 7) % S;
    const r = 1.4 + (i % 3) * 0.7;
    const bright = i % 2 === 0;

    if (variant === 'red') {
      aCtx.fillStyle = bright ? 'rgba(202, 74, 82, 0.22)' : 'rgba(92, 16, 22, 0.28)';
    } else {
      aCtx.fillStyle = bright ? 'rgba(255, 251, 236, 0.26)' : 'rgba(176, 162, 128, 0.24)';
    }
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();

    bCtx.fillStyle = bright ? 'rgb(178,178,178)' : 'rgb(74,74,74)';
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(3, 2);
  albedo.anisotropy = maxAnisotropy;

  const bump = new THREE.CanvasTexture(bCanvas);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(3, 2);

  return { albedo, bump };
}

/**
 * Generates the iconic cream-ivory perforated metal speaker grille mesh (exact match to BLOSM-839-20182!).
 */
function createPerforatedGrilleTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const S = 512;
  const aCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  aCanvas.width = bCanvas.width = S;
  aCanvas.height = bCanvas.height = S;
  const aCtx = aCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;

  // Cream-ivory lacquered expanded metal grille surface
  aCtx.fillStyle = '#f2edd9';
  aCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = 'rgb(210,210,210)';
  bCtx.fillRect(0, 0, S, S);

  // Tight staggered diamond-oval dark speaker perforations
  const stepX = 16;
  const stepY = 12;
  for (let row = 0; row < S / stepY + 1; row++) {
    const y = row * stepY;
    const xOff = row % 2 === 0 ? 0 : stepX / 2;
    for (let col = -1; col < S / stepX + 1; col++) {
      const x = col * stepX + xOff;
      // Dark recess shadow inside each perforation
      aCtx.fillStyle = '#332c22';
      aCtx.beginPath();
      aCtx.ellipse(x, y, 4.4, 3.2, 0, 0, Math.PI * 2);
      aCtx.fill();

      // Subtle warm metallic rim highlight on bottom lip
      aCtx.strokeStyle = 'rgba(210, 198, 166, 0.65)';
      aCtx.lineWidth = 1.2;
      aCtx.beginPath();
      aCtx.arc(x, y + 0.5, 4.4, 0.2, Math.PI - 0.2);
      aCtx.stroke();

      bCtx.fillStyle = 'rgb(30,30,30)';
      bCtx.beginPath();
      bCtx.ellipse(x, y, 4.6, 3.4, 0, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(2.8, 1.8);
  albedo.anisotropy = maxAnisotropy;

  const bump = new THREE.CanvasTexture(bCanvas);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2.8, 1.8);

  return { albedo, bump };
}

/**
 * Generates the brushed-aluminum right-flank control plate ("vol / off" and "L / M" from BLOSM-839-20184!).
 */
function createSideControlPlateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const W = 256;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#dcdfe0');
  grad.addColorStop(0.5, '#eef0f0');
  grad.addColorStop(1, '#c8ccce');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle brushed aluminum grain
  for (let y = 0; y < H; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(120,125,130,0.12)';
    ctx.fillRect(0, y, W, 1);
  }

  // Dark cutout slots for the thumbwheel (left) and waveband rocker (right)
  ctx.fillStyle = '#181818';
  ctx.fillRect(46, 152, 46, 200);
  ctx.fillRect(160, 118, 48, 250);

  // Crisp black screen-printed labels (exact match to BLOSM-839-20184!)
  ctx.fillStyle = '#1d1c1b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 40px "DM Sans", sans-serif';
  ctx.fillText('vol', 72, 108);
  ctx.fillText('off', 72, 396);
  ctx.font = '700 42px "DM Sans", sans-serif';
  ctx.fillText('L', 184, 78);
  ctx.fillText('M', 184, 412);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates the authentic 1961 tan phenolic Printed Circuit Board with organic hand-drawn silver-tinned
 * solder traces, circular component pads, and stamped "SER. NO. 57919" (exact match to BLOSM-839-20185!).
 */
function create1961PcbTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  metalness: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const W = 1024;
  const H = 768;
  const aCanvas = document.createElement('canvas');
  const mCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  aCanvas.width = mCanvas.width = rCanvas.width = W;
  aCanvas.height = mCanvas.height = rCanvas.height = H;

  const aCtx = aCanvas.getContext('2d')!;
  const mCtx = mCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;

  // Warm amber-tan phenolic resin substrate
  const grad = aCtx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#c89e64');
  grad.addColorStop(0.5, '#be9357');
  grad.addColorStop(1, '#b4874b');
  aCtx.fillStyle = grad;
  aCtx.fillRect(0, 0, W, H);

  mCtx.fillStyle = 'rgb(10,10,10)';
  mCtx.fillRect(0, 0, W, H);
  rCtx.fillStyle = 'rgb(165,165,165)';
  rCtx.fillRect(0, 0, W, H);

  const drawTrace = (pts: Array<[number, number]>, width: number) => {
    const strokeOn = (ctx: CanvasRenderingContext2D, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
    };
    strokeOn(aCtx, '#dfe4e8');
    strokeOn(mCtx, 'rgb(235,235,235)');
    strokeOn(rCtx, 'rgb(62,62,62)');
  };

  const drawPad = (x: number, y: number, r: number) => {
    aCtx.fillStyle = '#e8edf0';
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();
    aCtx.fillStyle = '#70583c';
    aCtx.beginPath();
    aCtx.arc(x, y, r * 0.34, 0, Math.PI * 2);
    aCtx.fill();

    mCtx.fillStyle = 'rgb(245,245,245)';
    mCtx.beginPath();
    mCtx.arc(x, y, r, 0, Math.PI * 2);
    mCtx.fill();
    rCtx.fillStyle = 'rgb(48,48,48)';
    rCtx.beginPath();
    rCtx.arc(x, y, r, 0, Math.PI * 2);
    rCtx.fill();
  };

  // Wide perimeter ground bus copper/tin pour (matching the thick shiny ground edges in BLOSM-839-20185!)
  drawTrace([[36, 36], [988, 36], [988, 732], [36, 732], [36, 36]], 34);
  drawTrace([[36, 36], [190, 36], [190, 140], [36, 140]], 38);
  drawTrace([[820, 36], [988, 36], [988, 170], [890, 170]], 36);

  // Authentic organic curved 1960s hand-taped PCB traces
  const tracePaths: Array<Array<[number, number]>> = [
    [[110, 180], [260, 170], [390, 110], [560, 130], [720, 95], [880, 120]],
    [[120, 260], [290, 240], [420, 270], [590, 210], [760, 225], [910, 200]],
    [[140, 355], [270, 340], [360, 410], [510, 380], [680, 330], [870, 350]],
    [[95, 480], [220, 465], [330, 520], [490, 495], [640, 540], [840, 510], [940, 560]],
    [[130, 610], [280, 625], [410, 595], [560, 640], [720, 615], [890, 650]],
    [[260, 170], [270, 340], [220, 465], [280, 625]],
    [[420, 270], [360, 410], [410, 595]],
    [[590, 210], [510, 380], [560, 640]],
    [[760, 225], [680, 330], [640, 540], [720, 615]],
  ];
  tracePaths.forEach((path, idx) => drawTrace(path, idx % 3 === 0 ? 18 : 13));

  // Component solder pads scattered along trace intersections
  tracePaths.forEach((path) => {
    path.forEach(([x, y]) => drawPad(x, y, 14));
  });
  for (let i = 0; i < 42; i++) {
    const px = 110 + ((i * 197) % 810);
    const py = 95 + ((i * 139) % 580);
    drawPad(px, py, 10 + (i % 5));
  }

  // Hand-stamped vintage serial number right in the center clearing (exact touch from BLOSM-839-20185!)
  aCtx.fillStyle = '#5c4228';
  aCtx.font = '700 22px "IBM Plex Mono", monospace';
  aCtx.fillText('SER. NO.', 558, 422);
  aCtx.fillStyle = '#1f2328';
  aCtx.font = 'italic 700 34px "Fraunces", serif';
  aCtx.fillText('57 919', 574, 466);

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = maxAnisotropy;

  const metalness = new THREE.CanvasTexture(mCanvas);
  const roughness = new THREE.CanvasTexture(rCanvas);

  return { albedo, metalness, roughness };
}

/**
 * Generates the inside face of the removable rear lid: fibrous brown hardboard with the
 * iconic white battery-saving NOTE card (exact match to BLOSM-839-20186!).
 */
function createBackInnerNoteTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const W = 768;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;

  // Textured fibrous brown hardboard (reverse side of red Rexine lid)
  ctx.fillStyle = '#8b6442';
  ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 6) {
    for (let x = 0; x < W; x += 6) {
      ctx.fillStyle = ((x + y) / 6) % 2 === 0 ? 'rgba(164, 120, 78, 0.38)' : 'rgba(72, 46, 26, 0.34)';
      ctx.fillRect(x, y, 5, 5);
    }
  }

  // Slightly tilted white printed NOTE card glued to inside center (BLOSM-839-20186!)
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-0.08);
  ctx.fillStyle = '#f4f2ea';
  ctx.fillRect(-130, -146, 260, 292);

  ctx.fillStyle = '#383633';
  ctx.textAlign = 'center';
  ctx.font = '700 20px "Fraunces", serif';
  ctx.fillText('NOTE', 0, -104);

  ctx.textAlign = 'left';
  ctx.font = '500 17px "Fraunces", serif';
  const lines = [
    'This receiver is capable',
    'of excellent sound quality',
    'and volume. However, the',
    'battery will last longer if',
    'the volume is limited to',
    'the minimum required',
    'for reasonable listening.',
  ];
  lines.forEach((ln, idx) => ctx.fillText(ln, -102, -52 + idx * 24));

  ctx.font = '600 14px "IBM Plex Mono", monospace';
  ctx.fillText('58172', -102, 126);
  ctx.textAlign = 'right';
  ctx.fillText('1/61', 102, 126);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createTabletopTextures(maxAnisotropy: number): {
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

  aCtx.fillStyle = '#241b15';
  aCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = 'rgb(168,168,168)';
  rCtx.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y += 2) {
    const wave = Math.sin(y * 0.045) * 8;
    aCtx.fillStyle = y % 4 === 0 ? 'rgba(15, 9, 5, 0.24)' : 'rgba(66, 46, 30, 0.14)';
    aCtx.fillRect(0, y, S, 2 + (wave > 2 ? 1 : 0));
    rCtx.fillStyle = y % 6 === 0 ? 'rgba(130,130,130,0.22)' : 'rgba(195,195,195,0.18)';
    rCtx.fillRect(0, y, S, 2);
  }

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(4, 3);
  albedo.anisotropy = maxAnisotropy;

  const roughness = new THREE.CanvasTexture(rCanvas);
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(4, 3);

  return { albedo, roughness };
}

export function createPt378Textures(
  maxAnisotropy: number,
  initialStations: RadioStation[],
  initialBand: WavebandId = 'VHF',
): Pt378Textures {
  const redRex = createRexineTextures(maxAnisotropy, 'red');
  const creamRex = createRexineTextures(maxAnisotropy, 'cream');
  const grille = createPerforatedGrilleTextures(maxAnisotropy);
  const sidePlateAlbedo = createSideControlPlateTexture(maxAnisotropy);
  const pcb = create1961PcbTextures(maxAnisotropy);
  const backInnerNoteAlbedo = createBackInnerNoteTexture(maxAnisotropy);
  const tabletop = createTabletopTextures(maxAnisotropy);

  const dialSize = 1024;
  const dialCanvas = document.createElement('canvas');
  dialCanvas.width = dialCanvas.height = dialSize;
  const dialCtx = dialCanvas.getContext('2d')!;
  paintPt378CircularDial(dialCtx, dialSize, initialStations, initialBand);

  const dialAlbedo = new THREE.CanvasTexture(dialCanvas);
  dialAlbedo.colorSpace = THREE.SRGBColorSpace;
  dialAlbedo.anisotropy = maxAnisotropy;

  const updateDial = (stations: RadioStation[], activeBand: WavebandId) => {
    paintPt378CircularDial(dialCtx, dialSize, stations, activeBand);
    dialAlbedo.needsUpdate = true;
  };

  return {
    redRexineAlbedo: redRex.albedo,
    redRexineBump: redRex.bump,
    creamRexineAlbedo: creamRex.albedo,
    creamRexineBump: creamRex.bump,
    grilleAlbedo: grille.albedo,
    grilleBump: grille.bump,
    dialAlbedo,
    sidePlateAlbedo,
    pcbAlbedo: pcb.albedo,
    pcbMetalness: pcb.metalness,
    pcbRoughness: pcb.roughness,
    backInnerNoteAlbedo,
    tabletopAlbedo: tabletop.albedo,
    tabletopRoughness: tabletop.roughness,
    updateDial,
    dispose: () => {
      redRex.albedo.dispose();
      redRex.bump.dispose();
      creamRex.albedo.dispose();
      creamRex.bump.dispose();
      grille.albedo.dispose();
      grille.bump.dispose();
      dialAlbedo.dispose();
      sidePlateAlbedo.dispose();
      pcb.albedo.dispose();
      pcb.metalness.dispose();
      pcb.roughness.dispose();
      backInnerNoteAlbedo.dispose();
      tabletop.albedo.dispose();
      tabletop.roughness.dispose();
    },
  };
}
