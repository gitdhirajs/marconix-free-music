import * as THREE from 'three';
import { getStationsForBand, RadioStation, WavebandId } from './stations';

export interface A34Textures {
  walnutAlbedo: THREE.CanvasTexture;
  walnutRoughness: THREE.CanvasTexture;
  walnutBump: THREE.CanvasTexture;
  clothAlbedo: THREE.CanvasTexture;
  clothBump: THREE.CanvasTexture;
  clothRoughness: THREE.CanvasTexture;
  dialAlbedo: THREE.CanvasTexture;
  dialEmissive: THREE.CanvasTexture;
  drumAlbedo: THREE.CanvasTexture;
  drumEmissive: THREE.CanvasTexture;
  backplateAlbedo: THREE.CanvasTexture;
  backplateAlpha: THREE.CanvasTexture;
  steelRoughness: THREE.CanvasTexture;
  tabletopAlbedo: THREE.CanvasTexture;
  tabletopRoughness: THREE.CanvasTexture;
  updateDial: (stations: RadioStation[], activeBand: WavebandId) => void;
  dispose: () => void;
}

/**
 * Draws the authentic 1937 Type A34 vertical cream-ivory backlit Alphabetic Station Index
 * (right half of the tall narrow dial window, matching the Snellings Museum A34 photographs).
 * Uses brand-safe "VINTAGE · TYPE A34" wording.
 */
function paintA34StationSheet(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  stations: RadioStation[],
  activeBand: WavebandId,
  emissiveOnly: boolean,
): void {
  ctx.clearRect(0, 0, W, H);

  if (emissiveOnly) {
    // Soft warm cream-ivory backlight (kept moderate so dark printed ink stays razor-sharp under ACES tone mapping)
    const glow = ctx.createLinearGradient(0, 0, 0, H);
    glow.addColorStop(0.0, '#78725a');
    glow.addColorStop(0.5, '#8c866c');
    glow.addColorStop(1.0, '#706a54');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  } else {
    // Pale antique cream-ivory frosted glass scale (exact match to BLOSM-849-20183)
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0.0, '#e3e0cf');
    bg.addColorStop(0.5, '#eae7d6');
    bg.addColorStop(1.0, '#d8d4c2');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
  }

  // Subtle vertical dividing column line separating left drum-margin scale from right station list
  const xRule = 36;
  ctx.strokeStyle = 'rgba(42, 48, 52, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(xRule, 20);
  ctx.lineTo(xRule, H - 20);
  ctx.stroke();

  // Top Header: Brand-safe "VINTAGE TYPE A34" + active waveband heading
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2d353b';
  ctx.font = '700 20px "DM Sans", sans-serif';
  ctx.fillText('VINTAGE · A34', xRule + 16, 46);

  const bandTitle =
    activeBand === 'SW'
      ? 'SHORT WAVES'
      : activeBand === 'VHF'
        ? 'VHF / FM WAVES'
        : activeBand === 'MED'
          ? 'MEDIUM WAVES'
          : activeBand === 'LONG'
            ? 'LONG WAVES'
            : 'GRAMOPHONE';
  ctx.fillStyle = '#a64126';
  ctx.font = '700 17px "IBM Plex Mono", monospace';
  ctx.fillText(bandTitle, xRule + 16, 80);

  ctx.strokeStyle = 'rgba(45, 53, 59, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(xRule + 12, 102);
  ctx.lineTo(W - 22, 102);
  ctx.stroke();

  // Vertical Alphabetic Station List (dense crisp vintage blue-slate & burnt-sienna typography)
  const yTop = 132;
  const yBot = H - 108;
  const ySpan = yBot - yTop;
  const posToY = (p: number) => yTop + (1 - Math.max(0, Math.min(1, p))) * ySpan;

  // Background subtle horizontal index guide lines & A-Z micro index on far left
  const alphaMarks = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'V', 'W'];
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  alphaMarks.forEach((letter, idx) => {
    const y = yTop + (idx / (alphaMarks.length - 1)) * ySpan;
    ctx.fillStyle = idx % 3 === 0 ? '#a84228' : '#4a5864';
    ctx.fillText(letter, 18, y);

    ctx.strokeStyle = 'rgba(74, 88, 100, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(xRule + 6, y);
    ctx.lineTo(W - 18, y);
    ctx.stroke();
  });

  // Render ONLY active-band live stations in crisp bold ink with frequency numbers
  const activeStations = activeBand === 'GRAM' ? [] : getStationsForBand(activeBand, stations);
  activeStations.forEach((st, idx) => {
    const y = posToY(st.dialPosition);
    const isRed = idx % 2 === 1;
    ctx.fillStyle = isRed ? '#9f331c' : '#1b2630';
    ctx.font = '700 22px "DM Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(st.dialLabel.slice(0, 13).toUpperCase(), xRule + 16, y);

    // Frequency / wavelength readout flush right
    ctx.textAlign = 'right';
    ctx.font = '600 15px "IBM Plex Mono", monospace';
    ctx.fillStyle = isRed ? '#a83c24' : '#3a4a58';
    const freqStr =
      st.band === 'SW'
        ? `${st.frequency.toFixed(2)}`
        : st.band === 'VHF'
          ? `${st.frequency.toFixed(1)}`
          : `${Math.round(st.frequency)}`;
    ctx.fillText(freqStr, W - 18, y);

    // Tiny leader tick into the left drum edge
    ctx.strokeStyle = isRed ? '#a83c24' : '#1b2630';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(xRule - 6, y);
    ctx.lineTo(xRule + 8, y);
    ctx.stroke();
  });

  // Bottom Waveband Annunciator Strip (Authentic 1937 All-Wave A34: GRAM / LONG / MED / SW)
  const bands: WavebandId[] = ['GRAM', 'LONG', 'MED', 'SW'];
  const bw = 96;
  const bh = 38;
  const startX = (W - (bands.length * bw + (bands.length - 1) * 10)) / 2;
  const by = H - 46;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  bands.forEach((b, idx) => {
    const x = startX + idx * (bw + 10);
    const act = b === activeBand;
    if (act) {
      ctx.fillStyle = '#a64126';
      ctx.fillRect(x, by - bh / 2, bw, bh);
    } else {
      ctx.strokeStyle = 'rgba(45, 53, 59, 0.45)';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(x, by - bh / 2, bw, bh);
    }
    ctx.fillStyle = act ? '#f6f2e2' : '#3d4850';
    ctx.font = act ? '700 16px "IBM Plex Mono", monospace' : '600 15px "IBM Plex Mono", monospace';
    ctx.fillText(b, x + bw / 2, by);
  });
}

/**
 * Draws the physical rotating vertical cream-ivory calibration drum seen in BLOSM-849-20183 & 20185!
 * Wraps around the vertical cylinder behind the left half of the dial window.
 */
function createTuningDrumTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
} {
  const W = 512;
  const H = 1024;
  const aCanvas = document.createElement('canvas');
  const eCanvas = document.createElement('canvas');
  aCanvas.width = eCanvas.width = W;
  aCanvas.height = eCanvas.height = H;
  const aCtx = aCanvas.getContext('2d')!;
  const eCtx = eCanvas.getContext('2d')!;

  const drawDrum = (ctx: CanvasRenderingContext2D, isEmissive: boolean) => {
    ctx.fillStyle = isEmissive ? '#78725a' : '#e4dec6';
    ctx.fillRect(0, 0, W, H);

    // Vertical column scale tracks wrapped around the drum
    for (let col = 0; col < 4; col++) {
      const cx = (col + 0.5) * (W / 4);
      ctx.strokeStyle = 'rgba(42, 46, 48, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, 24);
      ctx.lineTo(cx, H - 24);
      ctx.stroke();

      // Horizontal engraved ruling lines & numbered wavelength markers (matching BLOSM-849-20185!)
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 14px "IBM Plex Mono", monospace';
      for (let i = 0; i < 42; i++) {
        const y = 36 + (i / 41) * (H - 72);
        const major = i % 4 === 0;
        ctx.strokeStyle = major ? 'rgba(32, 36, 38, 0.72)' : 'rgba(55, 60, 62, 0.34)';
        ctx.lineWidth = major ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(cx - (major ? 44 : 28), y);
        ctx.lineTo(cx + (major ? 44 : 28), y);
        ctx.stroke();

        if (major) {
          const val = 100 - i * 0.35;
          ctx.fillStyle = '#252b2e';
          ctx.fillText(val.toFixed(0), cx + (col % 2 === 0 ? -24 : 24), y - 8);
          // Small circular station indicator dot along the vertical wire
          ctx.beginPath();
          ctx.arc(cx, y, 4.5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
  };

  drawDrum(aCtx, false);
  drawDrum(eCtx, true);

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.anisotropy = maxAnisotropy;

  const emissive = new THREE.CanvasTexture(eCanvas);
  emissive.colorSpace = THREE.SRGBColorSpace;
  emissive.wrapS = THREE.RepeatWrapping;
  emissive.anisotropy = maxAnisotropy;

  return { albedo, emissive };
}

/**
 * Generates warm glossy chestnut-brown English walnut plywood with the authentic
 * subtle vertical book-matched panel seam lines seen on the Snellings Museum Murphy A34.
 */
function createA34WalnutTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const S = 1024;
  const aCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  aCanvas.width = rCanvas.width = bCanvas.width = S;
  aCanvas.height = rCanvas.height = bCanvas.height = S;

  const aCtx = aCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;

  // Rich chestnut-walnut lacquer base (exact warm mahogany-brown tone of BLOSM-849-20181)
  const grad = aCtx.createLinearGradient(0, 0, S, 0);
  grad.addColorStop(0.0, '#5a3217');
  grad.addColorStop(0.2, '#693c1d');
  grad.addColorStop(0.4, '#5e3418');
  grad.addColorStop(0.6, '#6d3f20');
  grad.addColorStop(0.8, '#5c3317');
  grad.addColorStop(1.0, '#542e15');
  aCtx.fillStyle = grad;
  aCtx.fillRect(0, 0, S, S);

  rCtx.fillStyle = 'rgb(84,84,84)';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, S, S);

  // Flowing vertical straight-grain walnut ribbons
  for (let i = 0; i < 440; i++) {
    const xBase = (i / 440) * S;
    const freq = 0.004 + (i % 7) * 0.0006;
    const amp = 10 + (i % 6) * 3.2;
    const phase = i * 0.37;
    const dark = i % 3 !== 1;
    const alpha = dark ? 0.16 + (i % 4) * 0.03 : 0.1 + (i % 4) * 0.025;

    aCtx.strokeStyle = dark
      ? `rgba(28, 13, 5, ${alpha.toFixed(2)})`
      : `rgba(154, 96, 48, ${alpha.toFixed(2)})`;
    aCtx.lineWidth = dark ? 2.2 : 1.5;

    rCtx.strokeStyle = dark ? 'rgba(124,124,124,0.22)' : 'rgba(66,66,66,0.18)';
    rCtx.lineWidth = 2.0;
    bCtx.strokeStyle = dark ? 'rgba(98,98,98,0.2)' : 'rgba(154,154,154,0.18)';
    bCtx.lineWidth = 1.6;

    aCtx.beginPath();
    rCtx.beginPath();
    bCtx.beginPath();
    for (let y = 0; y <= S; y += 32) {
      const dx = Math.sin(y * freq + phase) * amp + Math.cos(y * 0.011 + i * 0.19) * 3;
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

  // Subtle fine wood pores & authentic vintage patina
  for (let i = 0; i < 800; i++) {
    const x = (i * 193) % S;
    const y = (i * 277) % S;
    aCtx.fillStyle = i % 2 === 0 ? 'rgba(26, 12, 4, 0.14)' : 'rgba(176, 118, 66, 0.08)';
    aCtx.fillRect(x, y, 2, 16 + (i % 26));
  }

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.anisotropy = maxAnisotropy;

  const roughness = new THREE.CanvasTexture(rCanvas);
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;

  const bump = new THREE.CanvasTexture(bCanvas);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;

  return { albedo, roughness, bump };
}

/**
 * Generates the exact golden-ochre diamond-quilted woven speaker cloth seen in BLOSM-849-20181 & 20183!
 */
function createDiamondQuiltedClothTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const S = 512;
  const aCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  aCanvas.width = bCanvas.width = rCanvas.width = S;
  aCanvas.height = bCanvas.height = rCanvas.height = S;

  const aCtx = aCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;

  // Warm golden-tan wool/silk base
  aCtx.fillStyle = '#b49257';
  aCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = 'rgb(120,120,120)';
  bCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = 'rgb(210,210,210)';
  rCtx.fillRect(0, 0, S, S);

  // Fine woven canvas micro-texture
  for (let y = 0; y < S; y += 4) {
    for (let x = 0; x < S; x += 4) {
      const odd = ((x + y) / 4) % 2 === 0;
      aCtx.fillStyle = odd ? 'rgba(218, 188, 126, 0.35)' : 'rgba(116, 86, 42, 0.32)';
      aCtx.fillRect(x, y, 3, 3);
      bCtx.fillStyle = odd ? 'rgb(162,162,162)' : 'rgb(92,92,92)';
      bCtx.fillRect(x, y, 3, 3);
    }
  }

  // Signature tall stretched diamond-lattice quilted weave (exact pattern from BLOSM-849-20183!)
  const tileW = 48;
  const tileH = 92;
  const drawDiamonds = (
    ctx: CanvasRenderingContext2D,
    strokeStyle: string,
    lineWidth: number,
    offset = 0,
  ) => {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    for (let row = -1; row <= S / tileH + 1; row++) {
      for (let col = -1; col <= S / tileW + 1; col++) {
        const cx = col * tileW + (row % 2 === 0 ? 0 : tileW / 2) + offset;
        const cy = row * tileH + offset;
        ctx.beginPath();
        ctx.moveTo(cx, cy - tileH / 2);
        ctx.lineTo(cx + tileW / 2, cy);
        ctx.lineTo(cx, cy + tileH / 2);
        ctx.lineTo(cx - tileW / 2, cy);
        ctx.closePath();
        ctx.stroke();
      }
    }
  };

  drawDiamonds(aCtx, 'rgba(92, 66, 32, 0.62)', 4.5, 0);
  drawDiamonds(aCtx, 'rgba(232, 204, 144, 0.45)', 2.0, 2);
  drawDiamonds(bCtx, 'rgb(52,52,52)', 4.5, 0);
  drawDiamonds(bCtx, 'rgb(218,218,218)', 2.5, 2);
  drawDiamonds(rCtx, 'rgb(238,238,238)', 4.5, 0);

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(2.2, 2.2);
  albedo.anisotropy = maxAnisotropy;

  const bump = new THREE.CanvasTexture(bCanvas);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2.2, 2.2);

  const roughness = new THREE.CanvasTexture(rCanvas);
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(2.2, 2.2);

  return { albedo, bump, roughness };
}

/**
 * Generates the exact pebble-textured matte-black rear backplate seen in BLOSM-849-20184:
 * - 2 full-width rows of 26 vertical pill vent slots at the top
 * - 4 stepped right-side-only vent slot rows below
 * - Brass/black center rating plate ("VINTAGE RADIO · TYPE A34")
 * - Bottom-left Noise Suppression / Aerial / Earth legend & bottom-right Loud Speaker legend
 */
function createA34BackplateTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  alpha: THREE.CanvasTexture;
} {
  const W = 1280;
  const H = 960;
  const aCanvas = document.createElement('canvas');
  const mCanvas = document.createElement('canvas');
  aCanvas.width = mCanvas.width = W;
  aCanvas.height = mCanvas.height = H;

  const aCtx = aCanvas.getContext('2d')!;
  const mCtx = mCanvas.getContext('2d')!;

  // Matte black pebble-grained millboard (exact look of BLOSM-849-20184)
  aCtx.fillStyle = '#1d1d1d';
  aCtx.fillRect(0, 0, W, H);
  for (let i = 0; i < 6500; i++) {
    const x = (i * 197) % W;
    const y = (i * 283) % H;
    aCtx.fillStyle = i % 2 === 0 ? 'rgba(54, 54, 54, 0.34)' : 'rgba(8, 8, 8, 0.42)';
    aCtx.fillRect(x, y, 3, 2);
  }

  // Opaque white alpha mask
  mCtx.fillStyle = '#ffffff';
  mCtx.fillRect(0, 0, W, H);

  const punchPill = (cx: number, cy: number, sw: number, sh: number) => {
    const r = sw / 2;
    const draw = (ctx: CanvasRenderingContext2D) => {
      ctx.beginPath();
      ctx.moveTo(cx - r, cy - sh / 2 + r);
      ctx.arc(cx, cy - sh / 2 + r, r, Math.PI, 0, false);
      ctx.lineTo(cx + r, cy + sh / 2 - r);
      ctx.arc(cx, cy + sh / 2 - r, r, 0, Math.PI, false);
      ctx.closePath();
      ctx.fill();
    };
    mCtx.fillStyle = '#000000';
    draw(mCtx);
    aCtx.fillStyle = '#080808';
    draw(aCtx);
  };

  // Authentic L-shaped ventilation pattern from BLOSM-849-20184:
  // 26 slot columns spanning x = 140 .. 1140
  const totalCols = 26;
  const colX = (c: number) => 140 + (c / (totalCols - 1)) * (W - 280);

  // Top 2 full-width rows
  for (let c = 0; c < totalCols; c++) {
    punchPill(colX(c), 156, 15, 76);
    punchPill(colX(c), 258, 15, 76);
  }
  // Right-side-only 4 lower rows (cols 17..25, then 18..25, 19..25, 20..25 matching the photo taper!)
  const rowStarts = [17, 18, 19, 20];
  rowStarts.forEach((startCol, rIdx) => {
    const cy = 360 + rIdx * 102;
    for (let c = startCol; c < totalCols; c++) {
      punchPill(colX(c), cy, 15, 76);
    }
  });

  // Authentic center-bottom brass/black specification nameplate (brand-safe wording)
  const px = 490;
  const py = 650;
  const pw = 290;
  const ph = 94;
  aCtx.fillStyle = '#25231e';
  aCtx.fillRect(px, py, pw, ph);
  aCtx.strokeStyle = '#b9a67a';
  aCtx.lineWidth = 3;
  aCtx.strokeRect(px, py, pw, ph);
  aCtx.strokeStyle = 'rgba(185, 166, 122, 0.55)';
  aCtx.lineWidth = 1.5;
  aCtx.strokeRect(px + 6, py + 6, pw - 12, ph - 12);

  aCtx.fillStyle = '#cbb889';
  aCtx.textAlign = 'left';
  aCtx.textBaseline = 'middle';
  aCtx.font = '700 17px "DM Sans", sans-serif';
  aCtx.fillText('VINTAGE RADIO · 1937', px + 16, py + 24);
  aCtx.font = '600 15px "IBM Plex Mono", monospace';
  aCtx.fillText('TYPE A34 · 5-VALVE AC', px + 16, py + 50);
  aCtx.font = '500 12px "IBM Plex Mono", monospace';
  aCtx.fillStyle = '#a8966c';
  aCtx.fillText('200–250 VOLTS · 50 CYCLES', px + 16, py + 74);

  // Bottom-left recessed cutout for Noise Suppression toggle + Aerial / Earth sockets
  mCtx.fillStyle = '#000000';
  mCtx.fillRect(92, 792, 92, 96);
  aCtx.fillStyle = '#d6d1c2';
  aCtx.textAlign = 'center';
  aCtx.font = '600 13px "DM Sans", sans-serif';
  aCtx.fillText('NOISE', 120, 756);
  aCtx.fillText('SUPPRESSION', 120, 772);
  aCtx.font = '600 12px "IBM Plex Mono", monospace';
  aCtx.fillText('OFF', 112, 788);
  aCtx.fillText('AERIAL', 166, 788);
  aCtx.fillText('ON', 112, 904);
  aCtx.fillText('EARTH', 166, 904);

  // Bottom-right recessed pill cutout for Loud Speaker Internal / External sockets
  mCtx.fillStyle = '#000000';
  mCtx.beginPath();
  mCtx.roundRect(710, 818, 226, 48, 24);
  mCtx.fill();
  aCtx.fillStyle = '#d6d1c2';
  aCtx.font = '600 13px "IBM Plex Mono", monospace';
  aCtx.fillText('LOUD SPEAKER', 822, 804);
  aCtx.fillText('INTERNAL', 762, 886);
  aCtx.fillText('EXTERNAL', 844, 886);

  // Mains cord exit hole bottom right
  mCtx.fillStyle = '#000000';
  mCtx.beginPath();
  mCtx.arc(1078, 886, 16, 0, Math.PI * 2);
  mCtx.fill();

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = maxAnisotropy;

  const alpha = new THREE.CanvasTexture(mCanvas);
  alpha.anisotropy = maxAnisotropy;

  return { albedo, alpha };
}

function createSteelRoughnessTexture(): THREE.CanvasTexture {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgb(122,122,122)';
  ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y++) {
    const v = 98 + ((y * 37) % 50);
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.fillRect(0, y, S, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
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

export function createA34Textures(
  maxAnisotropy: number,
  initialStations: RadioStation[],
  initialBand: WavebandId = 'VHF',
): A34Textures {
  const walnut = createA34WalnutTextures(maxAnisotropy);
  const cloth = createDiamondQuiltedClothTextures(maxAnisotropy);
  const drum = createTuningDrumTextures(maxAnisotropy);
  const backplate = createA34BackplateTextures(maxAnisotropy);
  const steelRoughness = createSteelRoughnessTexture();
  const tabletop = createTabletopTextures(maxAnisotropy);

  const dialW = 512;
  const dialH = 1280;
  const dialAlbedoCanvas = document.createElement('canvas');
  const dialEmissiveCanvas = document.createElement('canvas');
  dialAlbedoCanvas.width = dialEmissiveCanvas.width = dialW;
  dialAlbedoCanvas.height = dialEmissiveCanvas.height = dialH;
  const dialAlbedoCtx = dialAlbedoCanvas.getContext('2d')!;
  const dialEmissiveCtx = dialEmissiveCanvas.getContext('2d')!;

  paintA34StationSheet(dialAlbedoCtx, dialW, dialH, initialStations, initialBand, false);
  paintA34StationSheet(dialEmissiveCtx, dialW, dialH, initialStations, initialBand, true);

  const dialAlbedo = new THREE.CanvasTexture(dialAlbedoCanvas);
  dialAlbedo.colorSpace = THREE.SRGBColorSpace;
  dialAlbedo.anisotropy = maxAnisotropy;

  const dialEmissive = new THREE.CanvasTexture(dialEmissiveCanvas);
  dialEmissive.colorSpace = THREE.SRGBColorSpace;
  dialEmissive.anisotropy = maxAnisotropy;

  const updateDial = (stations: RadioStation[], activeBand: WavebandId) => {
    paintA34StationSheet(dialAlbedoCtx, dialW, dialH, stations, activeBand, false);
    paintA34StationSheet(dialEmissiveCtx, dialW, dialH, stations, activeBand, true);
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
    dialAlbedo,
    dialEmissive,
    drumAlbedo: drum.albedo,
    drumEmissive: drum.emissive,
    backplateAlbedo: backplate.albedo,
    backplateAlpha: backplate.alpha,
    steelRoughness,
    tabletopAlbedo: tabletop.albedo,
    tabletopRoughness: tabletop.roughness,
    updateDial,
    dispose: () => {
      walnut.albedo.dispose();
      walnut.roughness.dispose();
      walnut.bump.dispose();
      cloth.albedo.dispose();
      cloth.bump.dispose();
      cloth.roughness.dispose();
      dialAlbedo.dispose();
      dialEmissive.dispose();
      drum.albedo.dispose();
      drum.emissive.dispose();
      backplate.albedo.dispose();
      backplate.alpha.dispose();
      steelRoughness.dispose();
      tabletop.albedo.dispose();
      tabletop.roughness.dispose();
    },
  };
}
