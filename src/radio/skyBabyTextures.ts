import * as THREE from 'three';
import { getStationsForBand, RadioStation, WavebandId } from './stations';

export interface SkyBabyTextures {
  dialStripAlbedo: THREE.CanvasTexture;
  nameplateAlbedo: THREE.CanvasTexture;
  blackCaseBump: THREE.CanvasTexture;
  pcbSurfaceAlbedo: THREE.CanvasTexture;
  tabletopAlbedo: THREE.CanvasTexture;
  tabletopRoughness: THREE.CanvasTexture;
  updateDial: (stations: RadioStation[], activeBand: WavebandId) => void;
  dispose: () => void;
}

/**
 * Paints the iconic 1960s Sky Baby upper crimson-red tuning & control escutcheon strip
 * (matching BLOSM-964-20181 & BLOSM-964-20182):
 *  - Left: "VOL" ... dark slot for white volume thumbwheel ... "OFF"
 *  - Center: Crimson red window with crisp white live station callouts + lower ivory wavelength scale
 *  - Right: dark slot for white tuning thumbwheel ... "TUNE"
 */
function paintSkyBabyDialStrip(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  stations: RadioStation[],
  activeBand: WavebandId,
): void {
  // Rich 1960s signal crimson-red painted acrylic bezel
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#c83028');
  bg.addColorStop(0.55, '#bd2922');
  bg.addColorStop(1, '#a9221c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal brushed-lacquer micro sheen
  for (let y = 0; y < H; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
    ctx.fillRect(0, y, W, 1);
  }

  // Left & Right thumbwheel recessed dark bezels (matches BLOSM-964-20182 layout)
  const volSlotX = W * 0.082;
  const volSlotW = W * 0.125;
  const slotY = H * 0.22;
  const slotH = H * 0.56;

  ctx.fillStyle = '#181412';
  ctx.fillRect(volSlotX, slotY, volSlotW, slotH);
  ctx.strokeStyle = 'rgba(255,245,230,0.32)';
  ctx.lineWidth = 3;
  ctx.strokeRect(volSlotX, slotY, volSlotW, slotH);

  const tuneSlotX = W * 0.798;
  const tuneSlotW = W * 0.125;
  ctx.fillStyle = '#181412';
  ctx.fillRect(tuneSlotX, slotY, tuneSlotW, slotH);
  ctx.strokeStyle = 'rgba(255,245,230,0.32)';
  ctx.lineWidth = 3;
  ctx.strokeRect(tuneSlotX, slotY, tuneSlotW, slotH);

  // Crisp white modernist control labels ("VOL", "OFF", "TUNE")
  ctx.fillStyle = '#f6f2e8';
  ctx.font = '700 28px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VOL', W * 0.042, H * 0.52);
  ctx.fillText('OFF', W * 0.236, H * 0.52);
  ctx.fillText('TUNE', W * 0.96, H * 0.52);

  // Center recessed transparent dial window frame (x from 0.268*W to 0.768*W)
  const winX = W * 0.268;
  const winW = W * 0.5;
  const winY = H * 0.1;
  const winH = H * 0.62;

  const winBg = ctx.createLinearGradient(0, winY, 0, winY + winH);
  winBg.addColorStop(0, '#a8221c');
  winBg.addColorStop(0.5, '#b92b24');
  winBg.addColorStop(1, '#c83b32');
  ctx.fillStyle = winBg;
  ctx.fillRect(winX, winY, winW, winH);

  // Bottom cream-white frosted calibration band right below the red dial window (BLOSM-964-20182!)
  const calY = H * 0.72;
  const calH = H * 0.28;
  ctx.fillStyle = '#f4f1e6';
  ctx.fillRect(winX, calY, winW, calH);

  // Subtle horizontal divider shadow between red window and cream wavelength strip
  ctx.fillStyle = 'rgba(90, 20, 16, 0.28)';
  ctx.fillRect(winX, calY, winW, 4);

  // Plot active band live stations cleanly in two staggered rows inside the crimson dial window
  const bandKey = activeBand === 'GRAM' ? 'VHF' : activeBand;
  const activeStations = getStationsForBand(bandKey, stations);
  const padX = winW * 0.06;
  const usableW = winW - padX * 2;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  activeStations.forEach((st, idx) => {
    const sx = winX + padX + st.dialPosition * usableW;
    const sy = idx % 2 === 0 ? winY + winH * 0.34 : winY + winH * 0.68;
    ctx.fillStyle = '#fff9f0';
    ctx.font = '700 26px "DM Sans", sans-serif';
    ctx.fillText(st.dialLabel.slice(0, 9).toUpperCase(), sx, sy);
  });

  // Secondary Long Wave accent mark ("LIGHT" / band tag) in lower center of red strip like BLOSM-964-20182
  ctx.fillStyle = '#ffeae0';
  ctx.font = '700 22px "IBM Plex Mono", monospace';
  ctx.fillText(activeBand === 'LONG' ? 'LONG WAVE' : activeBand === 'MED' ? 'MED WAVE' : 'LIGHT / VHF', winX + winW * 0.5, winY + winH * 0.88);

  // Crisp small golden-brown calibration numerals along the lower cream strip
  const scaleNums =
    activeBand === 'VHF'
      ? ['86', '88', '90', '92', '94', '96', '98', '100']
      : activeBand === 'LONG'
        ? ['12', '14', '15', '17', '19', '20']
        : ['2', '2.5', '3', '3.5', '4', '4.5', '5'];

  ctx.fillStyle = '#5c4b3a';
  ctx.font = '700 21px "IBM Plex Mono", monospace';
  scaleNums.forEach((lbl, i) => {
    const t = i / (scaleNums.length - 1);
    const nx = winX + padX + t * usableW;
    ctx.fillText(lbl, nx, calY + calH * 0.54);
    ctx.fillStyle = '#8b735a';
    ctx.fillRect(nx - 1.5, calY + 3, 3, 8);
    ctx.fillStyle = '#5c4b3a';
  });

  // Tiny decorative dot near right end of crimson window (exact detail from BLOSM-964-20182!)
  ctx.fillStyle = '#f6e7d8';
  ctx.beginPath();
  ctx.arc(winX + winW * 0.94, winY + winH * 0.5, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Generates the lower satin brushed-aluminum nameplate bar with spaced crimson lettering:
 * "VINTAGE" (left) and "SKY BABY" (right) — exact modernist style of BLOSM-964-20182 with brand-safe wording!
 */
function createNameplateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const W = 2048;
  const H = 112;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, '#c6cacd');
  grad.addColorStop(0.25, '#dce0e2');
  grad.addColorStop(0.55, '#cdd1d4');
  grad.addColorStop(0.85, '#dce0e2');
  grad.addColorStop(1, '#c0c5c8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Fine horizontal brushed aluminum grain lines
  for (let y = 0; y < H; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(95,102,108,0.14)';
    ctx.fillRect(0, y, W, 1);
  }

  // Subtle top & bottom dark bevel shadow
  ctx.fillStyle = 'rgba(55,60,64,0.25)';
  ctx.fillRect(0, 0, W, 4);
  ctx.fillRect(0, H - 4, W, 4);

  // Widely tracked mid-century red sans-serif lettering matching BLOSM-964-20182 proportions
  const drawTracked = (text: string, startX: number, y: number, tracking: number) => {
    ctx.fillStyle = '#bd342b';
    ctx.font = '700 66px "DM Sans", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    let x = startX;
    for (const ch of text) {
      ctx.fillText(ch, x, y);
      x += ctx.measureText(ch).width + tracking;
    }
  };

  drawTracked('EVER  READY', 105, H * 0.54, 19);
  drawTracked('SKY  BABY', 1355, H * 0.54, 18);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates fine matte pebble-grain bump map for the 1960s black molded plastic rear case (BLOSM-964-20183).
 */
function createBlackPlasticBump(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgb(122,122,122)';
  ctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 12000; i++) {
    const x = (i * 157 + (i % 23) * 9) % S;
    const y = (i * 271 + (i % 17) * 11) % S;
    const r = 1.0 + (i % 3) * 0.55;
    ctx.fillStyle = i % 2 === 0 ? 'rgb(168,168,168)' : 'rgb(82,82,82)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2.5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates dark-brown phenolic interior chassis board texture with white SBY11437 serial sticker (BLOSM-964-20184).
 */
function createPcbSurfaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#4c3426');
  grad.addColorStop(0.5, '#432d21');
  grad.addColorStop(1, '#39251b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle phenolic fiber mottling & solder eyelets
  for (let i = 0; i < 90; i++) {
    const x = 40 + ((i * 113) % (W - 80));
    const y = 40 + ((i * 71) % (H - 80));
    ctx.fillStyle = '#9aa0a4';
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#251710';
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Signature white serial label peeking to the right of the speaker magnet ("SBY11437", exact detail from BLOSM-964-20184!)
  ctx.fillStyle = '#f2efe6';
  ctx.fillRect(W * 0.65, H * 0.28, 178, 66);
  ctx.fillStyle = '#2c3035';
  ctx.font = '700 30px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SBY11437', W * 0.65 + 89, H * 0.28 + 35);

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

export function createSkyBabyTextures(
  maxAnisotropy: number,
  initialStations: RadioStation[],
  initialBand: WavebandId = 'VHF',
): SkyBabyTextures {
  const dialW = 2048;
  const dialH = 256;
  const dialCanvas = document.createElement('canvas');
  dialCanvas.width = dialW;
  dialCanvas.height = dialH;
  const dialCtx = dialCanvas.getContext('2d')!;
  paintSkyBabyDialStrip(dialCtx, dialW, dialH, initialStations, initialBand);

  const dialStripAlbedo = new THREE.CanvasTexture(dialCanvas);
  dialStripAlbedo.colorSpace = THREE.SRGBColorSpace;
  dialStripAlbedo.anisotropy = maxAnisotropy;

  const nameplateAlbedo = createNameplateTexture(maxAnisotropy);
  const blackCaseBump = createBlackPlasticBump(maxAnisotropy);
  const pcbSurfaceAlbedo = createPcbSurfaceTexture(maxAnisotropy);
  const tabletop = createTabletopTextures(maxAnisotropy);

  const updateDial = (stations: RadioStation[], activeBand: WavebandId) => {
    paintSkyBabyDialStrip(dialCtx, dialW, dialH, stations, activeBand);
    dialStripAlbedo.needsUpdate = true;
  };

  return {
    dialStripAlbedo,
    nameplateAlbedo,
    blackCaseBump,
    pcbSurfaceAlbedo,
    tabletopAlbedo: tabletop.albedo,
    tabletopRoughness: tabletop.roughness,
    updateDial,
    dispose: () => {
      dialStripAlbedo.dispose();
      nameplateAlbedo.dispose();
      blackCaseBump.dispose();
      pcbSurfaceAlbedo.dispose();
      tabletop.albedo.dispose();
      tabletop.roughness.dispose();
    },
  };
}
